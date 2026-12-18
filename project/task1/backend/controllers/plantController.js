const Plant = require('../models/Plant');

/* GET /api/plants */
const getPlants = async (req, res) => {
  try {
    const { category, sunRequirement, waterNeeds, climateZone, size, search } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (sunRequirement) filter.sunRequirement = sunRequirement;
    if (waterNeeds) filter.waterNeeds = waterNeeds;
    if (climateZone) filter.climateZones = climateZone;
    if (size) filter.size = size;
    if (search) filter.name = { $regex: search, $options: 'i' };
    const plants = await Plant.find(filter).sort({ name: 1 });
    res.json(plants);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* GET /api/plants/:id */
const getPlant = async (req, res) => {
  try {
    const plant = await Plant.findById(req.params.id);
    if (!plant) return res.status(404).json({ message: 'Plant not found' });
    res.json(plant);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* GET /api/plants/recommendations  (legacy — query params) */
const getRecommendations = async (req, res) => {
  try {
    const { climateZone, budget } = req.query;
    const maxBudget = parseFloat(budget || 9999);
    const filter = { costPerUnit: { $lte: maxBudget / 5 } };
    if (climateZone) filter.climateZones = climateZone;
    const plants = await Plant.find(filter).limit(12);
    res.json(plants);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* GET /api/plants/recommended
   Uses logged-in user's climateZone.
   Optional ?budget=500 filters by costPerUnit <= budget/12. */
const getRecommended = async (req, res) => {
  try {
    const userZone = req.user.climateZone;
    const budget = parseFloat(req.query.budget) || 0;

    const filter = {};
    if (userZone) filter.climateZones = userZone;
    if (budget > 0) filter.costPerUnit = { $lte: budget / 12 };

    let plants = await Plant.find(filter).sort({ costPerUnit: 1 }).limit(12);

    // Fallback: if user has a zone but 0 results, return cheapest overall
    if (plants.length === 0 && userZone) {
      const fallbackFilter = budget > 0 ? { costPerUnit: { $lte: budget / 12 } } : {};
      plants = await Plant.find(fallbackFilter).sort({ costPerUnit: 1 }).limit(12);
    }

    res.json(plants);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getPlants, getPlant, getRecommendations, getRecommended };
