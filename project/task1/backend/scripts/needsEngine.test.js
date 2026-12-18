// Small unit test for the needs engine — no test framework needed, just
// Node's built-in assert. Run with: node scripts/needsEngine.test.js
const assert = require('assert');
const { computeNeeds, getGrowthStage } = require('../services/needsEngine');

const MOCK_ROSE = {
  _id: 'rose1', name: 'Rose Bush', category: 'shrub', waterNeeds: 'moderate',
  maintenanceLevel: 'high', size: 'small', wateringFrequencyDays: 7,
  pruningFrequencyDays: 21, fertilizingFrequencyDays: 21, minutesPerTask: 5,
  fertilizerType: 'balanced NPK', bestSeason: 'summer',
};

function daysBetween(a, b) { return Math.round((b - a) / 86400000); }

/* Test 1: getGrowthStage reports the right stage at the right age. */
(function testGrowthStageBoundaries() {
  const start = new Date('2026-01-01');
  assert.strictEqual(getGrowthStage(start, new Date('2026-01-01')).name, 'establishing');
  assert.strictEqual(getGrowthStage(start, new Date('2026-01-22')).name, 'establishing'); // week 3
  assert.strictEqual(getGrowthStage(start, new Date('2026-02-15')).name, 'growing'); // ~week 6
  assert.strictEqual(getGrowthStage(start, new Date('2026-06-01')).name, 'mature'); // ~week 21
  console.log('✓ getGrowthStage returns establishing/growing/mature at the right ages');
})();

/* Test 2: an establishing plant waters roughly twice as often as the same
   plant once it's mature (shorter interval between watering dates). */
(function testEstablishingWatersMoreThanMature() {
  const start = new Date('2026-01-01'); // so week 0-4 = establishing, week 17+ = mature within an 20-week horizon
  const analysis = { plants: [{ plant: MOCK_ROSE, count: 1 }], lawnArea: 0, hasSprinkler: false, climateZone: 'temperate', startDate: start };

  const needs = computeNeeds(analysis, 20); // wide horizon so we see both stages
  const waterings = needs.filter((n) => n.type === 'water').sort((a, b) => a.dueDate - b.dueDate);
  assert.ok(waterings.length >= 4, 'expected several watering events across 20 weeks');

  // first gap = establishing-stage interval, last gap = mature-stage interval
  const firstGap = daysBetween(waterings[0].dueDate, waterings[1].dueDate);
  const lastGap = daysBetween(waterings[waterings.length - 2].dueDate, waterings[waterings.length - 1].dueDate);

  assert.ok(firstGap < lastGap, `establishing gap (${firstGap}d) should be shorter than mature gap (${lastGap}d)`);
  console.log(`✓ establishing-stage watering gap (${firstGap}d) is shorter than mature-stage gap (${lastGap}d)`);
})();

/* Test 3: no fertilizing in the first 2 weeks, then it starts. */
(function testNoFertilizeFirstTwoWeeks() {
  const start = new Date('2026-01-01');
  const analysis = { plants: [{ plant: MOCK_ROSE, count: 1 }], lawnArea: 0, hasSprinkler: false, climateZone: 'temperate', startDate: start };
  const needs = computeNeeds(analysis, 8);
  const fertilizing = needs.filter((n) => n.type === 'fertilize');

  const twoWeeksIn = new Date(start); twoWeeksIn.setDate(twoWeeksIn.getDate() + 14);
  assert.ok(fertilizing.every((n) => n.dueDate >= twoWeeksIn), 'no fertilizing task should fall in the first 2 weeks');
  assert.ok(fertilizing.length > 0, 'fertilizing should start after week 2');
  console.log('✓ no fertilizing in the first 2 weeks, then it starts');
})();

console.log('\nAll needsEngine tests passed.');
