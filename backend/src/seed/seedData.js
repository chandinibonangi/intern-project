const bcrypt = require('bcryptjs');
const Department = require('../models/Department');
const Student = require('../models/Student');
const Admin = require('../models/Admin');
const Token = require('../models/Token');
const { getTodayDateString, formatTokenNumber } = require('../utils/dateHelper');

const DEFAULT_DEPARTMENTS = [
  {
    name: 'Examination Section',
    code: 'EXM',
    description: 'Hall tickets, mark sheets, transcript requests, and exam form verification.',
    icon: 'bi-journal-check',
    counterNumber: 'Counter 1 (Block A)',
    avgServiceMinutes: 6,
    isOpen: true,
    announcement: 'Bring your valid College ID card for mark sheet collection.',
  },
  {
    name: 'Administrative Office',
    code: 'ADM',
    description: 'Bonafide certificates, ID card issuance, transfers, and general documentation.',
    icon: 'bi-building-check',
    counterNumber: 'Counter 2 (Main Hall)',
    avgServiceMinutes: 5,
    isOpen: true,
    announcement: 'Bonafide requests are processed in serial token order.',
  },
  {
    name: 'Accounts Section',
    code: 'ACC',
    description: 'Tuition fee receipts, scholarship disbursements, no-dues clearance, and refunds.',
    icon: 'bi-cash-coin',
    counterNumber: 'Counter 3 (Finance Wing)',
    avgServiceMinutes: 4,
    isOpen: true,
    announcement: 'Keep fee challan or UPI reference ready at the counter.',
  },
  {
    name: 'Library',
    code: 'LIB',
    description: 'Book issue/return disputes, library card renewal, and thesis submission clearance.',
    icon: 'bi-book-half',
    counterNumber: 'Counter 4 (Central Library)',
    avgServiceMinutes: 3,
    isOpen: true,
    announcement: 'No-dues stamps are issued at Desk 4.',
  },
  {
    name: 'Student Services',
    code: 'STS',
    description: 'Hostel allotments, bus pass renewals, grievance desk, and counseling appointments.',
    icon: 'bi-people-fill',
    counterNumber: 'Counter 5 (Student Center)',
    avgServiceMinutes: 5,
    isOpen: true,
    announcement: 'Bus pass renewals open from 9:30 AM to 4:30 PM.',
  },
];

/**
 * Seeds default departments, demo students, demo admin, and initial sample tokens
 * if the database is currently empty. Safe to call on every startup (idempotent).
 */
async function ensureSeedData({ seedDemoTokens = true } = {}) {
  const today = getTodayDateString();

  // 1. Ensure all 5 core college departments exist
  const departmentsByCode = {};
  for (const deptDef of DEFAULT_DEPARTMENTS) {
    let dept = await Department.findOne({ code: deptDef.code });
    if (!dept) {
      dept = await Department.create({
        ...deptDef,
        lastSequenceDate: today,
        lastSequenceNumber: 0,
      });
    }
    departmentsByCode[dept.code] = dept;
  }

  // 2. Ensure demo admin exists
  let admin = await Admin.findOne({ adminId: 'ADM001' });
  if (!admin) {
    const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
    admin = await Admin.create({
      name: 'Dr. Kavita Sharma',
      adminId: 'ADM001',
      email: 'admin@college.edu',
      passwordHash: adminPasswordHash,
      role: 'super_admin',
    });
  }

  // 3. Ensure demo students exist
  const demoStudentsData = [
    {
      name: 'Aarav Mehta',
      collegeId: 'STU2026001',
      email: 'aarav@college.edu',
      academicStream: 'B.Tech Computer Science',
      phone: '9876543210',
    },
    {
      name: 'Priya Nair',
      collegeId: 'STU2026002',
      email: 'priya@college.edu',
      academicStream: 'B.Sc Data Science',
      phone: '9876543211',
    },
    {
      name: 'Rohan Kulkarni',
      collegeId: 'STU2026003',
      email: 'rohan@college.edu',
      academicStream: 'MBA Finance',
      phone: '9876543212',
    },
  ];

  const students = [];
  for (const stuData of demoStudentsData) {
    let student = await Student.findOne({ collegeId: stuData.collegeId });
    if (!student) {
      const passwordHash = await bcrypt.hash('Student@123', 10);
      student = await Student.create({
        ...stuData,
        passwordHash,
      });
    }
    students.push(student);
  }

  // 4. Seed realistic sample tokens if there are no tokens in the DB yet
  if (seedDemoTokens) {
    const existingTokens = await Token.countDocuments();
    if (existingTokens === 0) {
      const samplePlan = [
        {
          deptCode: 'EXM',
          student: students[1],
          purpose: 'Semester IV Consolidated Mark Sheet',
          status: 'completed',
          seq: 1,
        },
        {
          deptCode: 'EXM',
          student: students[2],
          purpose: 'Revaluation Form Verification',
          status: 'serving',
          seq: 2,
        },
        {
          deptCode: 'ACC',
          student: students[1],
          purpose: 'Tuition Fee Receipt Stamp',
          status: 'waiting',
          seq: 1,
        },
        {
          deptCode: 'LIB',
          student: students[2],
          purpose: 'Library No-Dues Clearance',
          status: 'serving',
          seq: 1,
        },
        {
          deptCode: 'ADM',
          student: students[1],
          purpose: 'Bonafide Certificate for Internship',
          status: 'completed',
          seq: 1,
        },
      ];

      const maxSeqByDept = {};
      for (const item of samplePlan) {
        const dept = departmentsByCode[item.deptCode];
        const now = new Date();
        await Token.create({
          tokenNumber: formatTokenNumber(dept.code, item.seq),
          sequenceNumber: item.seq,
          queueDate: today,
          student: item.student._id,
          studentName: item.student.name,
          collegeId: item.student.collegeId,
          department: dept._id,
          departmentName: dept.name,
          departmentCode: dept.code,
          purpose: item.purpose,
          status: item.status,
          calledAt: item.status === 'serving' || item.status === 'completed' ? now : null,
          completedAt: item.status === 'completed' ? now : null,
          servedBy: item.status === 'serving' || item.status === 'completed' ? admin._id : null,
        });
        maxSeqByDept[dept.code] = Math.max(maxSeqByDept[dept.code] || 0, item.seq);
      }

      for (const [code, maxSeq] of Object.entries(maxSeqByDept)) {
        await Department.updateOne(
          { code },
          { $set: { lastSequenceDate: today, lastSequenceNumber: maxSeq } }
        );
      }
    }
  }

  return { departmentsByCode, admin, students };
}

// Allow running directly via `npm run seed`
if (require.main === module) {
  require('dotenv').config();
  const { connectDB, disconnectDB } = require('../config/db');
  connectDB()
    .then(() => ensureSeedData())
    .then(() => {
      console.log('Seed data ensured successfully.');
      return disconnectDB();
    })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}

module.exports = {
  DEFAULT_DEPARTMENTS,
  ensureSeedData,
};
