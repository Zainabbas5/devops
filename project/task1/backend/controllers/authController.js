const jwt = require('jsonwebtoken');
const User = require('../models/User');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE });

const formatUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  location: user.location,
  climateZone: user.climateZone,
  designStyle: user.designStyle,
  createdAt: user.createdAt,
});

/* POST /api/auth/register */
const register = async (req, res) => {
  const { name, email, password, location, climateZone } = req.body;
  try {
    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(409).json({ message: 'Email already registered' });
    }
    const user = await User.create({ name, email, password, location, climateZone });
    res.status(201).json({ token: generateToken(user._id), user: formatUser(user) });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/* POST /api/auth/login */
const login = async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    res.json({ token: generateToken(user._id), user: formatUser(user) });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/* GET /api/auth/me */
const getMe = async (req, res) => {
  res.json(formatUser(req.user));
};

/* PUT /api/auth/profile */
const updateProfile = async (req, res) => {
  try {
    const { name, location, climateZone, designStyle } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (location !== undefined) updates.location = location;
    if (climateZone !== undefined) updates.climateZone = climateZone;
    if (designStyle !== undefined) updates.designStyle = designStyle;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updates,
      { new: true, runValidators: true }
    ).select('-password');

    res.json(formatUser(user));
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/* PUT /api/auth/change-password */
const changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) {
      return res.status(400).json({ message: 'Both oldPassword and newPassword are required' });
    }
    if (newPassword.length < 8) {
      return res.status(422).json({ message: 'New password must be at least 8 characters' });
    }

    const user = await User.findById(req.user._id);
    if (!user || !(await user.matchPassword(oldPassword))) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/* DELETE /api/auth/account */
const deleteAccount = async (req, res) => {
  try {
    await User.findByIdAndDelete(req.user._id);
    res.json({ message: 'Account deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

module.exports = { register, login, getMe, updateProfile, changePassword, deleteAccount };
