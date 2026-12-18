const { classifyByLatitude } = require('../utils/climateZone');

/* GET /api/climate?location=...
   Geocodes a place name with Open-Meteo's free geocoding API (no key needed),
   then classifies the climate zone from latitude. Public route — Register
   needs this before the user has an account/token. */
const getClimateZone = async (req, res) => {
  const location = (req.query.location || '').trim();
  if (!location) {
    return res.status(400).json({ message: 'location query param is required' });
  }

  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(location)}&count=1&language=en&format=json`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Geocoding service responded ${response.status}`);

    const data = await response.json();
    const match = data.results?.[0];
    if (!match) {
      return res.status(404).json({ message: `Could not find a location matching "${location}"` });
    }

    const { latitude, longitude } = match;
    res.json({ latitude, longitude, climateZone: classifyByLatitude(latitude) });
  } catch (err) {
    res.status(502).json({ message: 'Climate lookup failed — please pick a zone manually', error: err.message });
  }
};

module.exports = { getClimateZone };
