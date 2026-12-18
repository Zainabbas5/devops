const express = require('express');
const { getPlants, getPlant, getRecommendations, getRecommended } = require('../controllers/plantController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

router.get('/', getPlants);
router.get('/recommended', getRecommended);       // uses logged-in user's climateZone
router.get('/recommendations', getRecommendations); // legacy query-param based
router.get('/:id', getPlant);

module.exports = router;
