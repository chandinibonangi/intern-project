const express = require('express');
const { body } = require('express-validator');
const {
  registerStudent,
  loginStudent,
  loginAdmin,
  getCurrentUser,
} = require('../controllers/authController');
const { requireAuth } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/errorMiddleware');

const router = express.Router();

// POST /api/auth/student/register
router.post(
  '/student/register',
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Full name must be between 2 and 100 characters.'),
    body('collegeId')
      .trim()
      .isLength({ min: 3, max: 30 })
      .withMessage('College ID must be between 3 and 30 characters.')
      .matches(/^[A-Za-z0-9_-]+$/)
      .withMessage('College ID can only contain letters, numbers, hyphens, and underscores.'),
    body('email').trim().isEmail().withMessage('Please enter a valid college email address.'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long.'),
    body('academicStream')
      .optional({ checkFalsy: true })
      .trim()
      .isLength({ max: 80 })
      .withMessage('Academic stream cannot exceed 80 characters.'),
    body('phone')
      .optional({ checkFalsy: true })
      .trim()
      .matches(/^[0-9+\-\s]{7,15}$/)
      .withMessage('Please enter a valid phone number.'),
  ],
  validateRequest,
  registerStudent
);

// POST /api/auth/student/login
router.post(
  '/student/login',
  [
    body('identifier').trim().notEmpty().withMessage('College ID or Email is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  validateRequest,
  loginStudent
);

// POST /api/auth/admin/login
router.post(
  '/admin/login',
  [
    body('identifier').trim().notEmpty().withMessage('Admin ID or Email is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  validateRequest,
  loginAdmin
);

// GET /api/auth/me
router.get('/me', requireAuth, getCurrentUser);

module.exports = router;
