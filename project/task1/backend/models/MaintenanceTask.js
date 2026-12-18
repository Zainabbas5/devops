const mongoose = require('mongoose');

const maintenanceTaskSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ['watering', 'mowing', 'fertilizing', 'pruning', 'pest-control', 'other'],
      default: 'other',
    },
    frequency: {
      type: String,
      enum: ['daily', 'weekly', 'fortnightly', 'monthly', 'seasonal', 'one-time'],
      default: 'weekly',
    },
    nextDueDate: {
      type: Date,
      required: true,
    },
    lastCompletedDate: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      default: '',
    },
    isCompleted: {
      type: Boolean,
      default: false,
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    // 'auto' tasks come from the generated schedule and are replaced whenever
    // it's regenerated; 'manual' tasks are user-created and never touched by that.
    source: {
      type: String,
      enum: ['manual', 'auto'],
      default: 'manual',
    },
    // Set on auto-generated tasks only — where/why/how-long the engine put it.
    timeSlot: { type: String, enum: ['morning', 'evening', null], default: null },
    durationMinutes: { type: Number, default: null },
    plantNames: [{ type: String }],
    reason: { type: String, default: '' },
  },
  { timestamps: true }
);

/* Index for fast per-user queries */
maintenanceTaskSchema.index({ user: 1, nextDueDate: 1 });
maintenanceTaskSchema.index({ user: 1, project: 1 });

module.exports = mongoose.model('MaintenanceTask', maintenanceTaskSchema);
