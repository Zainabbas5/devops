// Sensible default maintenance values, used whenever a Plant document doesn't
// have an explicit value set. All the actual numbers live in one place:
// config/maintenanceRules.js.
const {
  WATER_INTERVAL_BY_NEED, PRUNE_INTERVAL_BY_LEVEL, FERTILIZE_INTERVAL_BY_LEVEL,
  MINUTES_BY_SIZE, FERTILIZER_TYPE_BY_CATEGORY, NO_PRUNE_CATEGORIES, GROWTH_STAGES,
} = require('../config/maintenanceRules');

function getPlantCareDefaults(plant) {
  return {
    wateringFrequencyDays: plant.wateringFrequencyDays ?? WATER_INTERVAL_BY_NEED[plant.waterNeeds] ?? 7,
    pruningFrequencyDays: plant.pruningFrequencyDays ?? (
      NO_PRUNE_CATEGORIES.includes(plant.category) ? null : (PRUNE_INTERVAL_BY_LEVEL[plant.maintenanceLevel] ?? 45)
    ),
    fertilizingFrequencyDays: plant.fertilizingFrequencyDays ?? FERTILIZE_INTERVAL_BY_LEVEL[plant.maintenanceLevel] ?? 30,
    minutesPerTask: plant.minutesPerTask ?? MINUTES_BY_SIZE[plant.size] ?? 10,
    fertilizerType: plant.fertilizerType || FERTILIZER_TYPE_BY_CATEGORY[plant.category] || 'balanced NPK',
    bestSeason: plant.bestSeason || 'year-round',
    growthStages: (plant.growthStages && plant.growthStages.length)
      ? plant.growthStages
      : GROWTH_STAGES.map((s) => ({ name: s.name, startWeek: s.startWeek, endWeek: Number.isFinite(s.endWeek) ? s.endWeek : null })),
  };
}

module.exports = { getPlantCareDefaults };
