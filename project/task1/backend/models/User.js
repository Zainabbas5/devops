const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 50 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 8 },
    location: { type: String, default: '', trim: true },
    climateZone: {
      type: String,
      enum: ['tropical', 'arid', 'temperate', 'continental', 'polar'],
      default: 'temperate',
    },
    designStyle: {
      type: String,
      enum: ['cottage', 'modern', 'tropical', 'minimal', ''],
      default: 'modern',
    },
    avatar: { type: String, default: '' },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
