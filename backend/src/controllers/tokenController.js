const Department = require('../models/Department');
const Token = require('../models/Token');
const { asyncHandler } = require('../middleware/errorMiddleware');
const {
  getTodayDateString,
  formatTokenNumber,
  calculateEstimatedWaitMinutes,
} = require('../utils/dateHelper');

/**
 * Helper to enrich a token document with real-time queue metrics (peopleAhead, estimatedWaitMinutes).
 */
async function enrichTokenWithQueuePosition(tokenObj, departmentAvgMinutes) {
  if (tokenObj.status !== 'waiting' && tokenObj.status !== 'serving') {
    return {
      ...tokenObj,
      peopleAhead: 0,
      estimatedWaitMinutes: 0,
      currentlyServingToken: null,
    };
  }

  const [peopleAheadCount, servingToken] = await Promise.all([
    tokenObj.status === 'waiting'
      ? Token.countDocuments({
          department: tokenObj.department,
          queueDate: tokenObj.queueDate,
          status: 'waiting',
          sequenceNumber: { $lt: tokenObj.sequenceNumber },
        })
      : Promise.resolve(0),
    Token.findOne({
      department: tokenObj.department,
      queueDate: tokenObj.queueDate,
      status: 'serving',
    })
      .select('tokenNumber studentName')
      .lean(),
  ]);

  const estimatedWaitMinutes =
    tokenObj.status === 'serving'
      ? 0
      : calculateEstimatedWaitMinutes(
          peopleAheadCount,
          departmentAvgMinutes,
          Boolean(servingToken)
        );

  return {
    ...tokenObj,
    peopleAhead: peopleAheadCount,
    estimatedWaitMinutes,
    currentlyServingToken: servingToken ? servingToken.tokenNumber : null,
  };
}

/**
 * POST /api/tokens
 * Student generates a new unique digital token for a selected department.
 * Prevents duplicate active tokens in the same department.
 */
const createToken = asyncHandler(async (req, res) => {
  const { departmentId, purpose, studentName, collegeId } = req.body;
  const today = getTodayDateString();

  // Verify the submitted identity matches the authenticated student if provided
  if (collegeId && String(collegeId).trim().toUpperCase() !== req.user.collegeId) {
    return res.status(403).json({
      success: false,
      message: 'College ID does not match your authenticated student account.',
    });
  }

  const department = await Department.findById(departmentId);
  if (!department) {
    return res.status(404).json({
      success: false,
      message: 'Selected department was not found.',
    });
  }

  if (!department.isOpen) {
    return res.status(400).json({
      success: false,
      message: `${department.name} queue is currently paused. Please try again later.`,
    });
  }

  // Prevent duplicate active token generation for the same department on the same day
  const existingActiveToken = await Token.findOne({
    student: req.user.id,
    department: department._id,
    queueDate: today,
    status: { $in: ['waiting', 'serving'] },
  });

  if (existingActiveToken) {
    return res.status(409).json({
      success: false,
      message: `Duplicate request prevented: You already have an active token (${existingActiveToken.tokenNumber}) in ${department.name}.`,
      existingToken: existingActiveToken,
    });
  }

  // Atomically generate next daily sequence number for this department
  let updatedDept;
  if (department.lastSequenceDate === today) {
    updatedDept = await Department.findOneAndUpdate(
      { _id: department._id, lastSequenceDate: today },
      { $inc: { lastSequenceNumber: 1 } },
      { new: true }
    );
  }

  if (!updatedDept) {
    updatedDept = await Department.findByIdAndUpdate(
      department._id,
      { $set: { lastSequenceDate: today, lastSequenceNumber: 1 } },
      { new: true }
    );
  }

  const sequenceNumber = updatedDept.lastSequenceNumber;
  const tokenNumber = formatTokenNumber(department.code, sequenceNumber);

  const createdToken = await Token.create({
    tokenNumber,
    sequenceNumber,
    queueDate: today,
    student: req.user.id,
    studentName: studentName ? String(studentName).trim() : req.user.name,
    collegeId: req.user.collegeId,
    department: department._id,
    departmentName: department.name,
    departmentCode: department.code,
    purpose: String(purpose).trim(),
    status: 'waiting',
  });

  const enriched = await enrichTokenWithQueuePosition(
    createdToken.toObject(),
    department.avgServiceMinutes
  );

  return res.status(201).json({
    success: true,
    message: `Token ${tokenNumber} generated successfully for ${department.name}.`,
    token: enriched,
  });
});

/**
 * GET /api/tokens/my
 * Returns the logged-in student's active tokens and token history with live queue position.
 */
const getMyTokens = asyncHandler(async (req, res) => {
  const { status, departmentId, search } = req.query;

  const query = { student: req.user.id };
  if (status && status !== 'all') {
    query.status = status;
  }
  if (departmentId && departmentId !== 'all') {
    query.department = departmentId;
  }
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim(), 'i');
    query.$or = [
      { tokenNumber: regex },
      { departmentName: regex },
      { purpose: regex },
    ];
  }

  const [tokens, departments] = await Promise.all([
    Token.find(query).sort({ createdAt: -1 }).lean(),
    Department.find().select('avgServiceMinutes counterNumber').lean(),
  ]);

  const deptMap = new Map(departments.map((d) => [d._id.toString(), d]));

  const enrichedTokens = await Promise.all(
    tokens.map(async (tok) => {
      const deptInfo = deptMap.get(tok.department.toString()) || {};
      const enriched = await enrichTokenWithQueuePosition(tok, deptInfo.avgServiceMinutes || 5);
      return {
        ...enriched,
        counterNumber: deptInfo.counterNumber || 'Counter 1',
      };
    })
  );

  return res.status(200).json({
    success: true,
    tokens: enrichedTokens,
  });
});

/**
 * DELETE /api/tokens/:id
 * Student cancels their own token only if it has not yet been served (status === 'waiting').
 */
const cancelMyToken = asyncHandler(async (req, res) => {
  const token = await Token.findById(req.params.id);

  if (!token) {
    return res.status(404).json({
      success: false,
      message: 'Token not found.',
    });
  }

  // Prevent students from modifying or cancelling another student's token
  if (token.student.toString() !== String(req.user.id)) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: You cannot modify or cancel another student’s token.',
    });
  }

  if (token.status !== 'waiting') {
    return res.status(400).json({
      success: false,
      message: `Cannot cancel token ${token.tokenNumber} because its current status is "${token.status}".`,
    });
  }

  token.status = 'cancelled';
  token.cancelledAt = new Date();
  await token.save();

  return res.status(200).json({
    success: true,
    message: `Token ${token.tokenNumber} has been cancelled.`,
    token,
  });
});

/**
 * GET /api/tokens/queue-board
 * Public/shared endpoint providing live queue status across all college departments.
 */
const getQueueBoard = asyncHandler(async (req, res) => {
  const today = getTodayDateString();
  const [departments, todayTokens] = await Promise.all([
    Department.find().sort({ name: 1 }).lean(),
    Token.find({ queueDate: today }).sort({ sequenceNumber: 1 }).lean(),
  ]);

  const summary = {
    queueDate: today,
    totalTokens: todayTokens.length,
    waitingCount: todayTokens.filter((t) => t.status === 'waiting').length,
    servingCount: todayTokens.filter((t) => t.status === 'serving').length,
    completedCount: todayTokens.filter((t) => t.status === 'completed').length,
    skippedCount: todayTokens.filter((t) => t.status === 'skipped').length,
    cancelledCount: todayTokens.filter((t) => t.status === 'cancelled').length,
  };

  const departmentQueues = departments.map((dept) => {
    const deptTokens = todayTokens.filter(
      (t) => t.department.toString() === dept._id.toString()
    );
    const currentlyServing = deptTokens.find((t) => t.status === 'serving') || null;
    const waitingQueue = deptTokens.filter((t) => t.status === 'waiting');
    const completedCount = deptTokens.filter((t) => t.status === 'completed').length;

    return {
      department: {
        _id: dept._id,
        name: dept.name,
        code: dept.code,
        icon: dept.icon,
        counterNumber: dept.counterNumber,
        avgServiceMinutes: dept.avgServiceMinutes,
        isOpen: dept.isOpen,
        announcement: dept.announcement,
      },
      currentlyServing: currentlyServing
        ? {
            _id: currentlyServing._id,
            tokenNumber: currentlyServing.tokenNumber,
            studentName: currentlyServing.studentName,
            collegeId: currentlyServing.collegeId,
            purpose: currentlyServing.purpose,
            calledAt: currentlyServing.calledAt,
          }
        : null,
      waitingCount: waitingQueue.length,
      completedCount,
      totalToday: deptTokens.length,
      estimatedWaitMinutes: calculateEstimatedWaitMinutes(
        waitingQueue.length,
        dept.avgServiceMinutes,
        Boolean(currentlyServing)
      ),
      upcomingTokens: waitingQueue.slice(0, 6).map((t, index) => ({
        _id: t._id,
        tokenNumber: t.tokenNumber,
        studentName: t.studentName,
        collegeId: t.collegeId,
        peopleAhead: index,
        estimatedWaitMinutes: calculateEstimatedWaitMinutes(
          index,
          dept.avgServiceMinutes,
          Boolean(currentlyServing)
        ),
      })),
    };
  });

  return res.status(200).json({
    success: true,
    summary,
    departmentQueues,
  });
});

/**
 * GET /api/tokens
 * Admin endpoint to view all tokens with search, department, status, and date filters.
 */
const getAllTokensAdmin = asyncHandler(async (req, res) => {
  const { departmentId, status, search, date } = req.query;
  const query = {};

  if (date !== 'all') {
    query.queueDate = date || getTodayDateString();
  }

  if (departmentId && departmentId !== 'all') {
    query.department = departmentId;
  }

  if (status && status !== 'all') {
    if (status === 'pending') {
      query.status = { $in: ['waiting', 'serving'] };
    } else if (status === 'finished') {
      query.status = { $in: ['completed', 'skipped', 'cancelled'] };
    } else {
      query.status = status;
    }
  }

  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim(), 'i');
    query.$or = [
      { tokenNumber: regex },
      { studentName: regex },
      { collegeId: regex },
      { purpose: regex },
      { departmentName: regex },
    ];
  }

  const today = getTodayDateString();
  const [tokens, todayTokens] = await Promise.all([
    Token.find(query).sort({ queueDate: -1, sequenceNumber: 1, createdAt: 1 }).lean(),
    Token.find({ queueDate: today }).lean(),
  ]);

  const summary = {
    totalTokens: todayTokens.length,
    waitingCount: todayTokens.filter((t) => t.status === 'waiting').length,
    servingCount: todayTokens.filter((t) => t.status === 'serving').length,
    completedCount: todayTokens.filter((t) => t.status === 'completed').length,
    skippedCount: todayTokens.filter((t) => t.status === 'skipped').length,
    cancelledCount: todayTokens.filter((t) => t.status === 'cancelled').length,
  };

  return res.status(200).json({
    success: true,
    count: tokens.length,
    summary,
    tokens,
  });
});

/**
 * POST /api/tokens/department/:departmentId/call-next
 * Admin calls the next waiting token in a specific department.
 * If a token is currently serving in that department, it is marked completed first.
 */
const callNextTokenForDepartment = asyncHandler(async (req, res) => {
  const { departmentId } = req.params;
  const today = getTodayDateString();

  const department = await Department.findById(departmentId);
  if (!department) {
    return res.status(404).json({
      success: false,
      message: 'Department not found.',
    });
  }

  // Complete any currently serving token in this department before calling the next
  const currentServing = await Token.findOne({
    department: department._id,
    queueDate: today,
    status: 'serving',
  });

  if (currentServing) {
    currentServing.status = 'completed';
    currentServing.completedAt = new Date();
    currentServing.servedBy = req.user.id;
    await currentServing.save();
  }

  // Find earliest waiting token in queue order
  const nextToken = await Token.findOne({
    department: department._id,
    queueDate: today,
    status: 'waiting',
  }).sort({ sequenceNumber: 1 });

  if (!nextToken) {
    return res.status(200).json({
      success: true,
      message: currentServing
        ? `Completed ${currentServing.tokenNumber}. No more waiting tokens in ${department.name}.`
        : `No waiting tokens in ${department.name}.`,
      previousCompleted: currentServing || null,
      nowServing: null,
    });
  }

  nextToken.status = 'serving';
  nextToken.calledAt = new Date();
  nextToken.servedBy = req.user.id;
  await nextToken.save();

  return res.status(200).json({
    success: true,
    message: `Now serving ${nextToken.tokenNumber} (${nextToken.studentName}) in ${department.name}.`,
    previousCompleted: currentServing || null,
    nowServing: nextToken,
  });
});

/**
 * PATCH /api/tokens/:id/status
 * Admin updates token status: 'serving', 'completed', 'skipped', or 'waiting' (re-queue).
 */
const updateTokenStatusAdmin = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, adminNotes } = req.body;

  const allowedStatuses = ['waiting', 'serving', 'completed', 'skipped'];
  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({
      success: false,
      message: `Invalid status. Allowed values: ${allowedStatuses.join(', ')}`,
    });
  }

  const token = await Token.findById(id);
  if (!token) {
    return res.status(404).json({
      success: false,
      message: 'Token not found.',
    });
  }

  if (token.status === 'cancelled') {
    return res.status(400).json({
      success: false,
      message: 'Cancelled tokens cannot be modified.',
    });
  }

  if (status === 'serving') {
    const existingServing = await Token.findOne({
      _id: { $ne: token._id },
      department: token.department,
      queueDate: token.queueDate,
      status: 'serving',
    });

    if (existingServing) {
      return res.status(409).json({
        success: false,
        message: `Token ${existingServing.tokenNumber} is currently being served in ${token.departmentName}. Mark it completed or skipped first.`,
      });
    }
    token.calledAt = new Date();
  }

  if (status === 'completed') {
    token.completedAt = new Date();
    if (!token.calledAt) token.calledAt = new Date();
  }

  if (status === 'skipped') {
    token.skippedAt = new Date();
  }

  token.status = status;
  token.servedBy = req.user.id;
  if (adminNotes !== undefined) {
    token.adminNotes = String(adminNotes).trim();
  }

  await token.save();

  return res.status(200).json({
    success: true,
    message: `Token ${token.tokenNumber} marked as ${status}.`,
    token,
  });
});

module.exports = {
  createToken,
  getMyTokens,
  cancelMyToken,
  getQueueBoard,
  getAllTokensAdmin,
  callNextTokenForDepartment,
  updateTokenStatusAdmin,
};
