const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    location: { type: String, default: '' },
    climateZone: {
      type: String,
      enum: ['tropical', 'arid', 'temperate', 'continental', 'polar'],
      default: 'temperate',
    },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    dimensions: {
      width: { type: Number, default: 10 },
      height: { type: Number, default: 10 },
    },
    status: {
      type: String,
      enum: ['planning', 'in-progress', 'completed'],
      default: 'planning',
    },
    startedAt: { type: Date, default: null },   // when the project first entered In Progress — the clock
    completedAt: { type: Date, default: null },  // the maintenance plan's growth-stage weeks count from this
    designJSON: { type: Object, default: null },
    thumbnail: { type: String, default: '' },
    totalCost: { type: Number, default: 0 },
    costBreakdown: { type: Object, default: null },
    // The ONLY maintenance input the user gives — everything else the engine
    // decides itself from the design, the plant catalog and the rules config.
    maintenancePreferences: {
      timeSlot: { type: String, enum: ['morning', 'evening', 'both'], default: null },
      freeDays: [{ type: String, enum: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] }],
    },
    plantsList: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Plant' }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Project', projectSchema);
