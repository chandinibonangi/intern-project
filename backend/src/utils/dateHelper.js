/**
 * Returns today's date string in YYYY-MM-DD format (local server time).
 */
function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formats a sequential number into a department token code, e.g. EXM-001.
 */
function formatTokenNumber(departmentCode, sequenceNumber) {
  return `${departmentCode}-${String(sequenceNumber).padStart(3, '0')}`;
}

/**
 * Calculates estimated wait time in minutes based on waiting people ahead
 * and the department's average service time per student.
 */
function calculateEstimatedWaitMinutes(peopleAhead, avgServiceMinutes = 5, hasActiveServing = false) {
  const safeAhead = Math.max(0, Number(peopleAhead) || 0);
  const safeAvg = Math.max(1, Number(avgServiceMinutes) || 5);
  // If someone is currently being served, add roughly half a service cycle on top of full turns ahead
  const servingBuffer = hasActiveServing ? Math.ceil(safeAvg / 2) : 0;
  return safeAhead * safeAvg + servingBuffer;
}

module.exports = {
  getTodayDateString,
  formatTokenNumber,
  calculateEstimatedWaitMinutes,
};
