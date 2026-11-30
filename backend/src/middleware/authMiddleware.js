const jwt = require('jsonwebtoken');
const Student = require('../models/Student');
const Admin = require('../models/Admin');

const JWT_SECRET = process.env.JWT_SECRET || 'smart_queue_college_dev_secret_2026';

/**
 * Generates a signed JWT for either a student or an admin user.
 */
function signAuthToken(payload) {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

/**
 * Verifies the Authorization Bearer token and attaches req.user.
 */
async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.',
      });
    }

    const token = authHeader.slice(7).trim();
    const decoded = jwt.verify(token, JWT_SECRET);

    if (decoded.role === 'admin') {
      const admin = await Admin.findById(decoded.id);
      if (!admin) {
        return res.status(401).json({
          success: false,
          message: 'Admin account no longer exists.',
        });
      }
      req.user = admin.toSafeJSON();
      return next();
    }

    if (decoded.role === 'student') {
      const student = await Student.findById(decoded.id);
      if (!student) {
        return res.status(401).json({
          success: false,
          message: 'Student account no longer exists.',
        });
      }
      req.user = student.toSafeJSON();
      return next();
    }

    return res.status(401).json({
      success: false,
      message: 'Invalid authentication role.',
    });
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired session token. Please log in again.',
    });
  }
}

/**
 * Restricts route access to authenticated students only.
 */
function requireStudent(req, res, next) {
  if (!req.user || req.user.role !== 'student') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Student account required.',
    });
  }
  return next();
}

/**
 * Restricts route access to authenticated admins only.
 */
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Administrator privileges required.',
    });
  }
  return next();
}

module.exports = {
  signAuthToken,
  requireAuth,
  requireStudent,
  requireAdmin,
};
