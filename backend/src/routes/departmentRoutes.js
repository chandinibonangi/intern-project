const express = require('express');
const { body } = require('express-validator');
const {
  getDepartments,
  updateDepartmentQueueSettings,
} = require('../controllers/departmentController');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/errorMiddleware');

const router = express.Router();

// GET /api/departments (public so landing page & queue board can display departments)
router.get('/', getDepartments);

// PATCH /api/departments/:id (protected admin route to manage queue settings)
router.patch(
  '/:id',
  requireAuth,
  requireAdmin,
  [
    body('isOpen').optional().isBoolean().withMessage('isOpen must be true or false.'),
    body('avgServiceMinutes')
      .optional()
      .isInt({ min: 1, max: 120 })
      .withMessage('Average service time must be between 1 and 120 minutes.'),
    body('counterNumber')
      .optional()
      .trim()
      .isLength({ min: 1, max: 60 })
      .withMessage('Counter name must be between 1 and 60 characters.'),
    body('announcement')
      .optional()
      .trim()
      .isLength({ max: 250 })
      .withMessage('Announcement cannot exceed 250 characters.'),
  ],
  validateRequest,
  updateDepartmentQueueSettings
);

module.exports = router;
