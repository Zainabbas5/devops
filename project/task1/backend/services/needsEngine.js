// Decides WHAT each plant (and the lawn) needs and WHEN, for every week of
// the plan horizon. All the actual thresholds/multipliers live in
// config/maintenanceRules.js — this file only applies them.
const { getPlantCareDefaults } = require('../utils/plantCareDefaults');
const rules = require('../config/maintenanceRules');

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function getSeason(date) {
  return rules.SEASON_BY_MONTH[date.getMonth()];
}

/* Growth stage for a plant at a given date, based on weeks since planting. */
function getGrowthStage(startDate, atDate) {
  const weekNumber = Math.max(0, Math.floor((atDate - startDate) / (7 * 86400000)));
  const stage = rules.GROWTH_STAGES.find((s) => weekNumber >= s.startWeek && weekNumber <= s.endWeek)
    || rules.GROWTH_STAGES[rules.GROWTH_STAGES.length - 1];
  return { name: stage.name, weekNumber };
}

function wateringReason(stageName, hasSprinkler) {
  if (stageName === 'establishing') return 'Plants are still establishing, so extra water';
  if (stageName === 'mature') return 'Mature plants need less frequent watering';
  if (hasSprinkler) return 'Sprinkler covers part of the need — light manual top-up';
  return 'Regular watering for healthy growth';
}

function computeWateringDates(plant, count, startDate, climateZone, hasSprinkler, horizonEnd) {
  const d = getPlantCareDefaults(plant);
  const dates = [];
  let cursor = new Date(startDate);
  while (cursor < horizonEnd) {
    const stage = getGrowthStage(startDate, cursor);
    const season = getSeason(cursor);
    let interval = d.wateringFrequencyDays * (rules.WATER_STAGE_FACTOR[stage.name] ?? 1);
    interval *= rules.CLIMATE_WATER_FACTOR[climateZone] ?? 1;
    interval *= rules.SEASON_WATER_FACTOR[season] ?? 1;
    if (hasSprinkler) interval *= rules.SPRINKLER_WATER_FACTOR;
    interval = Math.max(1, Math.round(interval));

    dates.push({
      type: 'water', plantName: plant.name, dueDate: new Date(cursor), minutes: d.minutesPerTask * count,
      reason: wateringReason(stage.name, hasSprinkler), level: plant.waterNeeds || 'moderate',
    });
    cursor = addDays(cursor, interval);
  }
  return dates;
}

function computeFertilizingDates(plant, count, startDate, climateZone, horizonEnd) {
  const d = getPlantCareDefaults(plant);
  const dates = [];
  let cursor = new Date(startDate);
  while (cursor < horizonEnd) {
    const stage = getGrowthStage(startDate, cursor);
    const season = getSeason(cursor);

    if (stage.name === 'establishing' && stage.weekNumber < rules.ESTABLISHING_NO_FERTILIZE_WEEKS) {
      cursor = addDays(cursor, 7); // check again next week — no fertilizer yet
      continue;
    }
    if (rules.FERTILIZE_BLOCKED.isBlocked(climateZone, season)) {
      cursor = addDays(cursor, 14); // extreme heat or frost — skip and recheck later
      continue;
    }

    const interval = Math.max(7, Math.round(d.fertilizingFrequencyDays * (rules.FERTILIZE_STAGE_FACTOR[stage.name] ?? 1)));
    dates.push({
      type: 'fertilize', plantName: plant.name, dueDate: new Date(cursor), minutes: Math.round(d.minutesPerTask * count * 0.6),
      reason: stage.name === 'growing' ? 'Growing season — plants need the most food now' : 'Scheduled feeding for steady growth',
      level: d.fertilizerType, fertilizerType: d.fertilizerType,
    });
    cursor = addDays(cursor, interval);
  }
  return dates;
}

function computePruningDates(plant, count, startDate, horizonEnd) {
  const d = getPlantCareDefaults(plant);
  if (!d.pruningFrequencyDays) return [];
  const dates = [];
  let cursor = new Date(startDate);
  while (cursor < horizonEnd) {
    const stage = getGrowthStage(startDate, cursor);
    const season = getSeason(cursor);

    if (stage.name !== rules.PRUNE_ONLY_IN_STAGE) { cursor = addDays(cursor, 7); continue; }
    if (season === d.bestSeason) { cursor = addDays(cursor, 14); continue; } // never prune in flowering season

    dates.push({
      type: 'prune', plantName: plant.name, dueDate: new Date(cursor), minutes: d.minutesPerTask * count,
      reason: 'Mature plant ready for shaping/maintenance pruning', level: 'prune',
    });
    cursor = addDays(cursor, d.pruningFrequencyDays);
  }
  return dates;
}

function computeMowingDates(lawnArea, startDate, horizonEnd) {
  if (!lawnArea) return [];
  const minutes = Math.min(90, Math.max(15, Math.round(lawnArea * 0.3)));
  const dates = [];
  let cursor = new Date(startDate);
  while (cursor < horizonEnd) {
    const interval = getSeason(cursor) === 'winter' ? 21 : 7;
    dates.push({ type: 'mow', plantName: null, dueDate: new Date(cursor), minutes, reason: 'Regular lawn mowing', level: 'lawn' });
    cursor = addDays(cursor, interval);
  }
  return dates;
}

/* Main entry: an analyzeDesign() result -> a flat list of dated needs across
   the plan horizon. Each need: { type, plantName, dueDate, minutes, reason,
   level, plantId, count, fertilizerType? } */
function computeNeeds(analysis, horizonWeeks = rules.PLAN_HORIZON_WEEKS) {
  const startDate = new Date(analysis.startDate);
  const horizonEnd = addDays(startDate, horizonWeeks * 7);
  const needs = [];

  for (const { plant, count } of analysis.plants) {
    const tag = (list) => list.map((n) => ({ ...n, count, plantId: plant._id || null }));
    needs.push(...tag(computeWateringDates(plant, count, startDate, analysis.climateZone, analysis.hasSprinkler, horizonEnd)));
    needs.push(...tag(computeFertilizingDates(plant, count, startDate, analysis.climateZone, horizonEnd)));
    needs.push(...tag(computePruningDates(plant, count, startDate, horizonEnd)));
  }

  needs.push(...computeMowingDates(analysis.lawnArea, startDate, horizonEnd).map((n) => ({ ...n, count: 1, plantId: null })));

  return needs;
}

module.exports = { computeNeeds, getGrowthStage, getSeason, addDays };
