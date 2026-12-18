// Rule-based climate zone classifier from latitude.
// This is a simplified, latitude-only approximation of climate bands
// (loosely inspired by Köppen zones), used as a fast, key-free fallback
// when we only have geocoded coordinates and no real temperature/rainfall data.
//
//   |latitude| < 23.5   -> tropical     (between the Tropics of Cancer/Capricorn)
//   |latitude| < 35     -> arid         (subtropical dry belt, e.g. Sahara, Arabia)
//   |latitude| < 55     -> temperate    (mid-latitudes, most of Europe/US)
//   |latitude| < 66.5   -> continental  (sub-arctic, cold winters)
//   otherwise           -> polar        (inside the polar circles)
const classifyByLatitude = (latitude) => {
  const abs = Math.abs(latitude);
  if (abs < 23.5) return 'tropical';
  if (abs < 35) return 'arid';
  if (abs < 55) return 'temperate';
  if (abs < 66.5) return 'continental';
  return 'polar';
};

module.exports = { classifyByLatitude };
