const mongoose = require('mongoose');

const plantSchema = new mongoose.Schema({
  name: { type: String, required: true },
  scientificName: { type: String, default: '' },
  category: {
    type: String,
    enum: ['tree', 'shrub', 'flower', 'grass', 'groundcover', 'climber', 'water-plant'],
    required: true,
  },
  description: { type: String, default: '' },
  image: { type: String, default: '' },
  sunRequirement: {
    type: String,
    enum: ['full-sun', 'partial-shade', 'full-shade'],
    required: true,
  },
  waterNeeds: {
    type: String,
    enum: ['low', 'moderate', 'high'],
    required: true,
  },
  climateZones: [
    {
      type: String,
      enum: ['tropical', 'arid', 'temperate', 'continental', 'polar'],
    },
  ],
  size: {
    type: String,
    enum: ['small', 'medium', 'large'],
    required: true,
  },
  costPerUnit: { type: Number, required: true },
  maintenanceLevel: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium',
  },
  tags: [String],
  canvasIcon: { type: String, default: '🌿' },
  color: { type: String, default: '#4CAF50' },
  // Maintenance scheduling — optional; sensible defaults are derived from
  // waterNeeds/maintenanceLevel/size/category when absent (see utils/plantCareDefaults.js).
  wateringFrequencyDays: { type: Number },
  pruningFrequencyDays: { type: Number },
  fertilizingFrequencyDays: { type: Number },
  minutesPerTask: { type: Number },
  fertilizerType: { type: String, default: '' },
  bestSeason: {
    type: String,
    enum: ['spring', 'summer', 'autumn', 'winter', 'year-round'],
    default: 'year-round',
  },
  // Age-based care stages, in weeks since planting. Defaults to the same
  // 3 stages every plant uses (config/maintenanceRules.js) unless overridden.
  growthStages: [{
    name: { type: String },
    startWeek: { type: Number },
    endWeek: { type: Number, default: null }, // null = runs indefinitely (mature)
  }],
});

module.exports = mongoose.model('Plant', plantSchema);
