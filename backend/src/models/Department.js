const mongoose = require('mongoose');

/**
 * Department Schema
 * Represents each college office/department maintaining its own independent queue.
 */
const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Department name is required'],
      unique: true,
      trim: true,
    },
    code: {
      type: String,
      required: [true, 'Department code is required'],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: 6,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    icon: {
      type: String,
      default: 'bi-building',
    },
    counterNumber: {
      type: String,
      default: 'Counter 1',
      trim: true,
    },
    avgServiceMinutes: {
      type: Number,
      default: 5,
      min: [1, 'Average service time must be at least 1 minute'],
      max: [120, 'Average service time cannot exceed 120 minutes'],
    },
    isOpen: {
      type: Boolean,
      default: true,
    },
    announcement: {
      type: String,
      default: '',
      trim: true,
      maxlength: 250,
    },
    // Tracks daily token sequence per department so token numbers stay clean (e.g. EXM-001)
    lastSequenceDate: {
      type: String,
      default: '',
    },
    lastSequenceNumber: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Department', departmentSchema);
