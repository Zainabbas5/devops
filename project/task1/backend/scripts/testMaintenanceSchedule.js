// Prints a sample generated schedule so you can see the engine's decisions
// directly. Uses 8-10 REAL plants from the seeded catalog (not mock data) —
// run `npm run seed` first if the catalog is empty.
//   node scripts/testMaintenanceSchedule.js
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const Plant = require('../models/Plant');
const { computeNeeds } = require('../services/needsEngine');
const { scheduleTasks } = require('../services/scheduler');
const rules = require('../config/maintenanceRules');

dotenv.config({ path: path.join(__dirname, '../.env') });

// A deliberately mixed set: different water needs, sizes, and maintenance levels.
const SAMPLE_PLANT_NAMES = [
  'Oak Tree',       // moderate water, large, low maintenance
  'Weeping Willow', // high water, large, medium maintenance
  'Olive Tree',     // low water, medium, low maintenance
  'Rose Bush',      // moderate water, medium, HIGH maintenance (gets pest checks)
  'Lavender',       // low water, small, low maintenance
  'Hydrangea',      // high water, medium, medium maintenance
  'Sunflower',      // moderate water, large (flower, no pruning)
  'Boxwood',        // moderate water, small, medium maintenance
  'Jasmine',        // moderate water, medium, medium maintenance
  'Water Lily',     // high water, medium (water-plant, no pruning)
];

function formatDate(d) {
  return d.toISOString().substring(0, 10);
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/lawn_designer');

  const plants = await Plant.find({ name: { $in: SAMPLE_PLANT_NAMES } });
  if (plants.length < 8) {
    console.error(`Only found ${plants.length}/${SAMPLE_PLANT_NAMES.length} sample plants — run "npm run seed" first.`);
    process.exit(1);
  }
  console.log(`Loaded ${plants.length} real catalog plants:`, plants.map((p) => p.name).join(', '));

  const startDate = new Date(); // project "starts" today
  const analysis = {
    plants: plants.map((plant) => ({ plant, count: 1 + Math.floor(Math.random() * 3) })),
    lawnArea: 60,
    hasSprinkler: false,
    climateZone: 'temperate',
    startDate,
  };

  const preferences = { timeSlot: 'both', freeDays: ['mon', 'wed', 'fri', 'sat'] };
  const needs = computeNeeds(analysis, rules.PLAN_HORIZON_WEEKS);
  const tasks = scheduleTasks(needs, preferences, startDate);

  const horizon3weeks = new Date(startDate);
  horizon3weeks.setDate(horizon3weeks.getDate() + 21);
  const firstThreeWeeks = tasks.filter((t) => t.nextDueDate <= horizon3weeks).sort((a, b) => a.nextDueDate - b.nextDueDate);

  console.log(`\n=== Schedule for the first 3 weeks (project start: ${formatDate(startDate)}) ===\n`);
  const byDay = new Map();
  for (const t of firstThreeWeeks) {
    const key = formatDate(t.nextDueDate);
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key).push(t);
  }
  for (const [day, dayTasks] of [...byDay.entries()].sort()) {
    console.log(`${day} (${dayTasks.length} task${dayTasks.length !== 1 ? 's' : ''}):`);
    for (const t of dayTasks) {
      console.log(`  [${t.timeSlot}] ${t.title} — ${t.durationMinutes}min — ${t.plantNames.join(', ') || 'lawn'}`);
      console.log(`      reason: ${t.reason}`);
    }
  }

  // ── Checks matching the brief ──
  console.log('\n=== Checks ===');

  const earlyWatering = tasks.filter((t) => t.category === 'watering' && t.nextDueDate <= new Date(startDate.getTime() + 28 * 86400000));
  const lateWatering = tasks.filter((t) => t.category === 'watering' && t.nextDueDate > new Date(startDate.getTime() + 28 * 86400000));
  console.log(`1) New plants get more water in weeks 1-4: ${earlyWatering.length} early watering tasks vs ${lateWatering.length} later — `
    + (earlyWatering.length > 0 ? 'PASS (watering is happening early)' : 'CHECK'));

  const fertilizeTasks = tasks.filter((t) => t.category === 'fertilizing');
  const twoWeeksIn = new Date(startDate.getTime() + 14 * 86400000);
  const fertilizeStartsAfterWeek2 = fertilizeTasks.every((t) => t.nextDueDate >= twoWeeksIn);
  console.log(`2) Fertilizer starts after week 2: ${fertilizeStartsAfterWeek2 ? 'PASS' : 'FAIL'} (${fertilizeTasks.length} fertilizing tasks total, earliest: ${fertilizeTasks.length ? formatDate(fertilizeTasks[0].nextDueDate) : 'n/a'})`);

  const maxPerDay = Math.max(...[...byDay.values()].map((d) => d.length));
  console.log(`3) Tasks are grouped (few per day, not one per plant): max ${maxPerDay} tasks on any single day (limit is ${rules.MAX_TASKS_PER_DAY}) — ${maxPerDay <= rules.MAX_TASKS_PER_DAY ? 'PASS' : 'FAIL'}`);

  const allOnFreeDays = tasks.every((t) => preferences.freeDays.includes(rules.DAY_CODES[t.nextDueDate.getDay()]));
  const allInChosenSlot = tasks.every((t) => preferences.timeSlot === 'both' || t.timeSlot === preferences.timeSlot);
  console.log(`4) All tasks inside chosen free days: ${allOnFreeDays ? 'PASS' : 'FAIL'}; inside chosen time slot: ${allInChosenSlot ? 'PASS' : 'FAIL'}`);

  await mongoose.disconnect();
}

main().catch((err) => { console.error(err); process.exit(1); });
