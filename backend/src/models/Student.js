const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/**
 * Student Schema
 * Stores registered college students who can log in and generate queue tokens.
 */
const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Student name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    collegeId: {
      type: String,
      required: [true, 'College ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
      minlength: [3, 'College ID must be at least 3 characters'],
      maxlength: [30, 'College ID cannot exceed 30 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    passwordHash: {
      type: String,
      required: true,
    },
    academicStream: {
      type: String,
      trim: true,
      default: 'General',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Compares a plaintext password against the stored bcrypt hash.
 */
studentSchema.methods.comparePassword = async function comparePassword(plainPassword) {
  return bcrypt.compare(plainPassword, this.passwordHash);
};

/**
 * Removes sensitive password hash when serializing student records.
 */
studentSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    collegeId: this.collegeId,
    email: this.email,
    academicStream: this.academicStream,
    phone: this.phone,
    role: 'student',
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('Student', studentSchema);
