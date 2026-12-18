const express = require('express');
const rateLimit = require('express-rate-limit');
const { getClimateZone } = require('../controllers/climateController');

const router = express.Router();

// Public endpoint (no auth — Register needs it before a token exists).
// Rate-limited since it proxies an external API and takes free-text input.
const climateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many climate lookups. Please try again shortly.' },
});

router.get('/', climateLimiter, getClimateZone);

module.exports = router;
