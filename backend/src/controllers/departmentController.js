const Department = require('../models/Department');
const Token = require('../models/Token');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { getTodayDateString, calculateEstimatedWaitMinutes } = require('../utils/dateHelper');

/**
 * GET /api/departments
 * Lists all college departments with real-time queue counts and currently serving token.
 */
const getDepartments = asyncHandler(async (req, res) => {
  const today = getTodayDateString();
  const departments = await Department.find().sort({ name: 1 }).lean();
  const todayTokens = await Token.find({ queueDate: today }).sort({ sequenceNumber: 1 }).lean();

  const enrichedDepartments = departments.map((dept) => {
    const deptTokens = todayTokens.filter(
      (t) => t.department.toString() === dept._id.toString()
    );
    const servingToken = deptTokens.find((t) => t.status === 'serving') || null;
    const waitingTokens = deptTokens.filter((t) => t.status === 'waiting');
    const completedCount = deptTokens.filter((t) => t.status === 'completed').length;
    const skippedCount = deptTokens.filter((t) => t.status === 'skipped').length;
    const cancelledCount = deptTokens.filter((t) => t.status === 'cancelled').length;

    return {
      ...dept,
      stats: {
        totalToday: deptTokens.length,
        waitingCount: waitingTokens.length,
        completedCount,
        skippedCount,
        cancelledCount,
        currentlyServing: servingToken ? servingToken.tokenNumber : null,
        currentlyServingStudent: servingToken ? servingToken.studentName : null,
        nextWaitingToken: waitingTokens.length > 0 ? waitingTokens[0].tokenNumber : null,
        estimatedWaitMinutes: calculateEstimatedWaitMinutes(
          waitingTokens.length,
          dept.avgServiceMinutes,
          Boolean(servingToken)
        ),
      },
    };
  });

  return res.status(200).json({
    success: true,
    departments: enrichedDepartments,
  });
});

/**
 * PATCH /api/departments/:id
 * Admin endpoint to manage queue information (open/pause status, avg service time, counter, announcement).
 */
const updateDepartmentQueueSettings = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { isOpen, avgServiceMinutes, counterNumber, announcement } = req.body;

  const department = await Department.findById(id);
  if (!department) {
    return res.status(404).json({
      success: false,
      message: 'Department not found.',
    });
  }

  if (typeof isOpen === 'boolean') {
    department.isOpen = isOpen;
  }
  if (avgServiceMinutes !== undefined) {
    department.avgServiceMinutes = Number(avgServiceMinutes);
  }
  if (counterNumber !== undefined) {
    department.counterNumber = String(counterNumber).trim();
  }
  if (announcement !== undefined) {
    department.announcement = String(announcement).trim();
  }

  await department.save();

  return res.status(200).json({
    success: true,
    message: `Queue settings updated for ${department.name}.`,
    department,
  });
});

module.exports = {
  getDepartments,
  updateDepartmentQueueSettings,
};
