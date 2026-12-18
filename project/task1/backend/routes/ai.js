const express = require('express');
const { generateDesign, plantAdvice, chat } = require('../controllers/aiController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

router.post('/design',       generateDesign);
router.post('/plant-advice', plantAdvice);
router.post('/chat',         chat);

module.exports = router;
