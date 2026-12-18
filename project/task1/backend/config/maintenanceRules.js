// ─────────────────────────────────────────────────────────────────
// ONE place for every maintenance-scheduling number and rule.
// Change a rule here and it applies everywhere (needsEngine + scheduler).
// These are simple, documented heuristics for an FYP project — not real
// horticultural science — but every rule below is applied consistently.
// ─────────────────────────────────────────────────────────────────

/* How many weeks ahead we ever generate tasks for. */
const PLAN_HORIZON_WEEKS = 8;

/* Growth stages by plant age in weeks since the project started. "mature"
   has no end — it runs to the edge of the plan horizon and beyond. */
const GROWTH_STAGES = [
  { name: 'establishing', startWeek: 0, endWeek: 4 },
  { name: 'growing', startWeek: 5, endWeek: 16 },
  { name: 'mature', startWeek: 17, endWeek: Infinity },
];

/* Watering interval multiplier by growth stage (applied to the plant's base
   wateringFrequencyDays). < 1 = waters MORE often (shorter interval). */
const WATER_STAGE_FACTOR = { establishing: 0.5, growing: 1, mature: 1.3 };

/* Fertilizing interval multiplier by stage. Establishing plants get none for
   their first 2 weeks, then a light (long-interval) feed; growing plants are
   fed normally (their biggest feeding need); mature plants are fed less often. */
const FERTILIZE_STAGE_FACTOR = { establishing: 2.5, growing: 1, mature: 1.5 };
const ESTABLISHING_NO_FERTILIZE_WEEKS = 2;

/* Pruning only happens once a plant is mature. */
const PRUNE_ONLY_IN_STAGE = 'mature';

/* Season by calendar month (0 = Jan), northern-hemisphere assumption — a
   simplification documented in the README, not real local weather data. */
const SEASON_BY_MONTH = [
  'winter', 'winter', 'spring', 'spring', 'spring', 'summer',
  'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter',
];

/* Watering interval multiplier by climate zone x season — hot/dry zones and
   summer water more often (shorter interval); cold zones and winter less. */
const CLIMATE_WATER_FACTOR = { tropical: 0.8, arid: 0.7, temperate: 1, continental: 1.2, polar: 1.4 };
const SEASON_WATER_FACTOR = { spring: 0.85, summer: 0.7, autumn: 1.1, winter: 1.4 };

/* Zones/seasons where fertilizing basically stops (extreme heat or frost). */
const FERTILIZE_BLOCKED = {
  isBlocked(climateZone, season) {
    if (season === 'winter' && (climateZone === 'polar' || climateZone === 'continental')) return true;
    if (season === 'summer' && climateZone === 'arid') return true;
    return false;
  },
};

/* A sprinkler/fountain object on the canvas reduces (but doesn't remove) the
   need for manual watering tasks. */
const SPRINKLER_WATER_FACTOR = 1.6;

/* Generic stand-in care profile for canvas items not yet linked to a real
   catalog Plant (kind -> category/waterNeeds/maintenanceLevel/size). */
const GENERIC_PLANT_STANDINS = {
  tree: { category: 'tree', waterNeeds: 'moderate', maintenanceLevel: 'low', size: 'large', bestSeason: 'spring' },
  palm: { category: 'tree', waterNeeds: 'low', maintenanceLevel: 'low', size: 'large', bestSeason: 'summer' },
  shrub: { category: 'shrub', waterNeeds: 'moderate', maintenanceLevel: 'medium', size: 'medium', bestSeason: 'spring' },
  rose: { category: 'shrub', waterNeeds: 'moderate', maintenanceLevel: 'high', size: 'small', bestSeason: 'summer' },
  flower: { category: 'flower', waterNeeds: 'moderate', maintenanceLevel: 'medium', size: 'small', bestSeason: 'spring' },
  grass: { category: 'grass', waterNeeds: 'moderate', maintenanceLevel: 'medium', size: 'small', bestSeason: 'year-round' },
};

/* Base per-visit watering/pruning intervals (days) and minutes, used only
   when a plant document has no explicit value — see utils/plantCareDefaults.js. */
const WATER_INTERVAL_BY_NEED = { low: 14, moderate: 7, high: 3 };
const PRUNE_INTERVAL_BY_LEVEL = { low: 90, medium: 45, high: 21 };
const FERTILIZE_INTERVAL_BY_LEVEL = { low: 60, medium: 30, high: 21 };
const MINUTES_BY_SIZE = { small: 5, medium: 15, large: 30 };
const FERTILIZER_TYPE_BY_CATEGORY = {
  tree: 'balanced NPK', shrub: 'balanced NPK', flower: 'nitrogen rich',
  grass: 'nitrogen rich', groundcover: 'organic compost', climber: 'balanced NPK', 'water-plant': 'organic compost',
};
const NO_PRUNE_CATEGORIES = ['grass', 'flower', 'groundcover', 'water-plant'];

/* Time windows for the two slots the user can pick from. */
const TIME_SLOTS = {
  morning: { start: '06:00', end: '09:00' },
  evening: { start: '17:00', end: '20:00' },
};

/* Scheduling limits. */
const MAX_TASKS_PER_DAY = 3;
const DAY_CODES = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']; // matches Date#getDay()

module.exports = {
  PLAN_HORIZON_WEEKS, GROWTH_STAGES, WATER_STAGE_FACTOR, FERTILIZE_STAGE_FACTOR,
  ESTABLISHING_NO_FERTILIZE_WEEKS, PRUNE_ONLY_IN_STAGE, SEASON_BY_MONTH,
  CLIMATE_WATER_FACTOR, SEASON_WATER_FACTOR, FERTILIZE_BLOCKED, SPRINKLER_WATER_FACTOR,
  GENERIC_PLANT_STANDINS, WATER_INTERVAL_BY_NEED, PRUNE_INTERVAL_BY_LEVEL,
  FERTILIZE_INTERVAL_BY_LEVEL, MINUTES_BY_SIZE, FERTILIZER_TYPE_BY_CATEGORY,
  NO_PRUNE_CATEGORIES, TIME_SLOTS, MAX_TASKS_PER_DAY, DAY_CODES,
};
