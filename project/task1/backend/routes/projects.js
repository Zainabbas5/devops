const express = require('express');
const { body } = require('express-validator');
const {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
  saveDesign,
  getStats,
  getStatsOverview,
  duplicateProject,
} = require('../controllers/projectController');
const { getMaintenancePlan, generateMaintenancePlan } = require('../controllers/maintenanceController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');

const router = express.Router();
router.use(protect);

/* Validation for project creation */
const projectCreateValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Project name must be 2–100 characters'),
  body('dimensions.width')
    .isFloat({ min: 1, max: 500 })
    .withMessage('Width must be a number between 1 and 500'),
  body('dimensions.height')
    .isFloat({ min: 1, max: 500 })
    .withMessage('Height must be a number between 1 and 500'),
];

/* Stats — must be before /:id routes */
router.get('/stats', getStats);
router.get('/stats/overview', getStatsOverview);

/* CRUD */
router.route('/')
  .get(getProjects)
  .post(projectCreateValidation, validate, createProject);

router.route('/:id')
  .get(getProject)
  .put(updateProject)
  .delete(deleteProject);

/* Design save + duplicate */
router.put('/:id/design', saveDesign);
router.post('/:id/duplicate', duplicateProject);

/* Maintenance plan — the only input the user gives; the engine decides the rest. */
const maintenancePlanValidation = [
  body('timeSlot').isIn(['morning', 'evening', 'both']).withMessage('timeSlot must be morning, evening, or both'),
  body('freeDays').isArray({ min: 1 }).withMessage('Select at least one free day'),
  body('freeDays.*').isIn(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']).withMessage('Invalid day'),
];
router.get('/:id/maintenance-plan', getMaintenancePlan);
router.post('/:id/maintenance-plan/generate', maintenancePlanValidation, validate, generateMaintenancePlan);

module.exports = router;
