const bcrypt = require('bcryptjs');
const Student = require('../models/Student');
const Admin = require('../models/Admin');
const { signAuthToken } = require('../middleware/authMiddleware');
const { asyncHandler } = require('../middleware/errorMiddleware');

/**
 * POST /api/auth/student/register
 * Registers a new student with secure bcrypt password hashing.
 */
const registerStudent = asyncHandler(async (req, res) => {
  const { name, collegeId, email, password, academicStream, phone } = req.body;

  const normalizedCollegeId = String(collegeId).trim().toUpperCase();
  const normalizedEmail = String(email).trim().toLowerCase();

  const existingStudent = await Student.findOne({
    $or: [{ collegeId: normalizedCollegeId }, { email: normalizedEmail }],
  });

  if (existingStudent) {
    const conflictField =
      existingStudent.collegeId === normalizedCollegeId ? 'College ID' : 'Email';
    return res.status(409).json({
      success: false,
      message: `A student with this ${conflictField} is already registered.`,
    });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const student = await Student.create({
    name: String(name).trim(),
    collegeId: normalizedCollegeId,
    email: normalizedEmail,
    passwordHash,
    academicStream: academicStream ? String(academicStream).trim() : 'General',
    phone: phone ? String(phone).trim() : '',
  });

  const token = signAuthToken({
    id: student._id.toString(),
    role: 'student',
    collegeId: student.collegeId,
  });

  return res.status(201).json({
    success: true,
    message: 'Student registration successful.',
    token,
    user: student.toSafeJSON(),
  });
});

/**
 * POST /api/auth/student/login
 * Authenticates a student using either College ID or Email plus password.
 */
const loginStudent = asyncHandler(async (req, res) => {
  const { identifier, password } = req.body;
  const rawIdentifier = String(identifier).trim();

  const student = await Student.findOne({
    $or: [
      { collegeId: rawIdentifier.toUpperCase() },
      { email: rawIdentifier.toLowerCase() },
    ],
  });

  if (!student) {
    return res.status(401).json({
      success: false,
      message: 'Invalid College ID/Email or password.',
    });
  }

  const isPasswordValid = await student.comparePassword(password);
  if (!isPasswordValid) {
    return res.status(401).json({
      success: false,
      message: 'Invalid College ID/Email or password.',
    });
  }

  const token = signAuthToken({
    id: student._id.toString(),
    role: 'student',
    collegeId: student.collegeId,
  });

  return res.status(200).json({
    success: true,
    message: 'Student login successful.',
    token,
    user: student.toSafeJSON(),
  });
});

/**
 * POST /api/auth/admin/login
 * Authenticates an admin using either Admin ID or Email plus password.
 */
const loginAdmin = asyncHandler(async (req, res) => {
  const { identifier, password } = req.body;
  const rawIdentifier = String(identifier).trim();

  const admin = await Admin.findOne({
    $or: [
      { adminId: rawIdentifier.toUpperCase() },
      { email: rawIdentifier.toLowerCase() },
    ],
  });

  if (!admin) {
    return res.status(401).json({
      success: false,
      message: 'Invalid Admin credentials.',
    });
  }

  const isPasswordValid = await admin.comparePassword(password);
  if (!isPasswordValid) {
    return res.status(401).json({
      success: false,
      message: 'Invalid Admin credentials.',
    });
  }

  const token = signAuthToken({
    id: admin._id.toString(),
    role: 'admin',
    adminId: admin.adminId,
  });

  return res.status(200).json({
    success: true,
    message: 'Admin login successful.',
    token,
    user: admin.toSafeJSON(),
  });
});

/**
 * GET /api/auth/me
 * Returns the currently authenticated user profile from the JWT.
 */
const getCurrentUser = asyncHandler(async (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
});

module.exports = {
  registerStudent,
  loginStudent,
  loginAdmin,
  getCurrentUser,
};
