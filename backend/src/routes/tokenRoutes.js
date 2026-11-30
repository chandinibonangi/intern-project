const express = require('express');
const { body } = require('express-validator');
const {
  createToken,
  getMyTokens,
  cancelMyToken,
  getQueueBoard,
  getAllTokensAdmin,
  callNextTokenForDepartment,
  updateTokenStatusAdmin,
} = require('../controllers/tokenController');
const {
  requireAuth,
  requireStudent,
  requireAdmin,
} = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/errorMiddleware');

const router = express.Router();

// Public live queue status display board
router.get('/queue-board', getQueueBoard);

// Student endpoints (protected)
router.get('/my', requireAuth, requireStudent, getMyTokens);

router.post(
  '/',
  requireAuth,
  requireStudent,
  [
    body('departmentId').notEmpty().withMessage('Please select a department.'),
    body('purpose')
      .trim()
      .isLength({ min: 3, max: 200 })
      .withMessage('Purpose of visit must be between 3 and 200 characters.'),
    body('studentName')
      .optional({ checkFalsy: true })
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Student name must be between 2 and 100 characters.'),
    body('collegeId')
      .optional({ checkFalsy: true })
      .trim()
      .isLength({ min: 3, max: 30 })
      .withMessage('College ID must be valid.'),
  ],
  validateRequest,
  createToken
);

router.delete('/:id', requireAuth, requireStudent, cancelMyToken);

// Admin endpoints (protected)
router.get('/', requireAuth, requireAdmin, getAllTokensAdmin);

router.post(
  '/department/:departmentId/call-next',
  requireAuth,
  requireAdmin,
  callNextTokenForDepartment
);

router.patch(
  '/:id/status',
  requireAuth,
  requireAdmin,
  [
    body('status')
      .isIn(['waiting', 'serving', 'completed', 'skipped'])
      .withMessage('Status must be waiting, serving, completed, or skipped.'),
    body('adminNotes')
      .optional()
      .trim()
      .isLength({ max: 250 })
      .withMessage('Admin notes cannot exceed 250 characters.'),
  ],
  validateRequest,
  updateTokenStatusAdmin
);

module.exports = router;
