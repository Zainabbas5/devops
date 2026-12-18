const express = require('express');
const { body } = require('express-validator');
const { getEstimate, saveEstimate } = require('../controllers/estimateController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');

const router = express.Router();
router.use(protect);

const estimateValidation = [
  body('lineItems')
    .isArray()
    .withMessage('lineItems must be an array'),
  body('lineItems.*.itemName')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Each line item must have a non-empty itemName'),
  body('lineItems.*.unitCost')
    .isFloat({ min: 0 })
    .withMessage('Each line item unitCost must be a non-negative number'),
];

router
  .route('/:projectId')
  .get(getEstimate)
  .post(estimateValidation, validate, saveEstimate);

module.exports = router;
