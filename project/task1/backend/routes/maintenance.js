const express = require('express');
const { body } = require('express-validator');
const {
  getTasks,
  getUpcoming,
  createTask,
  updateTask,
  completeTask,
  deleteTask,
} = require('../controllers/maintenanceController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');

const router = express.Router();
router.use(protect);

const CATEGORIES = ['watering', 'mowing', 'fertilizing', 'pruning', 'pest-control', 'other'];
const FREQUENCIES = ['daily', 'weekly', 'fortnightly', 'monthly', 'seasonal', 'one-time'];
const PRIORITIES = ['low', 'medium', 'high'];

const createValidation = [
  body('title').trim().isLength({ min: 1, max: 200 }).withMessage('Title is required'),
  body('project').isMongoId().withMessage('A valid project is required'),
  body('nextDueDate').isISO8601().withMessage('A valid due date is required'),
  body('category').optional().isIn(CATEGORIES).withMessage('Invalid category'),
  body('frequency').optional().isIn(FREQUENCIES).withMessage('Invalid frequency'),
  body('priority').optional().isIn(PRIORITIES).withMessage('Invalid priority'),
];

const updateValidation = [
  body('title').optional().trim().isLength({ min: 1, max: 200 }).withMessage('Title cannot be empty'),
  body('nextDueDate').optional().isISO8601().withMessage('A valid due date is required'),
  body('category').optional().isIn(CATEGORIES).withMessage('Invalid category'),
  body('frequency').optional().isIn(FREQUENCIES).withMessage('Invalid frequency'),
  body('priority').optional().isIn(PRIORITIES).withMessage('Invalid priority'),
];

/* Specific sub-routes before /:id */
router.get('/upcoming', getUpcoming);

router.route('/')
  .get(getTasks)
  .post(createValidation, validate, createTask);

router.route('/:id')
  .patch(updateValidation, validate, updateTask)
  .delete(deleteTask);

router.patch('/:id/complete', completeTask);

module.exports = router;
