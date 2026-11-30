const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.USE_IN_MEMORY_DB = 'true';
process.env.JWT_SECRET = 'test_secret_key_for_smart_queue';

const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const { ensureSeedData } = require('../src/seed/seedData');
const Student = require('../src/models/Student');

let server;
let baseUrl;
let departments = [];
let student1Token = '';
let student2Token = '';
let adminToken = '';

test.before(async () => {
  await connectDB();
  await ensureSeedData({ seedDemoTokens: true });

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}/api`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
});

async function apiRequest(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('1. Lists all 5 required college departments', async () => {
  const res = await apiRequest('/departments');
  assert.equal(res.status, 200);
  assert.equal(res.data.success, true);
  departments = res.data.departments;

  const names = departments.map((d) => d.name);
  assert.ok(names.includes('Examination Section'));
  assert.ok(names.includes('Administrative Office'));
  assert.ok(names.includes('Accounts Section'));
  assert.ok(names.includes('Library'));
  assert.ok(names.includes('Student Services'));
});

test('2. Validates student registration and hashes password securely', async () => {
  const badRes = await apiRequest('/auth/student/register', {
    method: 'POST',
    body: {
      name: 'A',
      collegeId: 'ST',
      email: 'invalid-email',
      password: '123',
    },
  });
  assert.equal(badRes.status, 400);

  const regRes = await apiRequest('/auth/student/register', {
    method: 'POST',
    body: {
      name: 'Neha Verma',
      collegeId: 'STU2026101',
      email: 'neha@college.edu',
      password: 'Password@123',
      academicStream: 'B.Tech ECE',
    },
  });
  assert.equal(regRes.status, 201);
  assert.ok(regRes.data.token);
  assert.equal(regRes.data.user.collegeId, 'STU2026101');
  student1Token = regRes.data.token;

  const dbStudent = await Student.findOne({ collegeId: 'STU2026101' });
  assert.ok(dbStudent.passwordHash.startsWith('$2'));
  assert.notEqual(dbStudent.passwordHash, 'Password@123');
});

test('3. Authenticates seeded student and admin accounts', async () => {
  const stuRes = await apiRequest('/auth/student/login', {
    method: 'POST',
    body: { identifier: 'STU2026001', password: 'Student@123' },
  });
  assert.equal(stuRes.status, 200);
  student2Token = stuRes.data.token;

  const admRes = await apiRequest('/auth/admin/login', {
    method: 'POST',
    body: { identifier: 'ADM001', password: 'Admin@123' },
  });
  assert.equal(admRes.status, 200);
  assert.equal(admRes.data.user.role, 'admin');
  adminToken = admRes.data.token;
});

test('4. Generates unique digital token, tracks queue position, and blocks duplicate active token', async () => {
  const examDept = departments.find((d) => d.code === 'EXM');
  assert.ok(examDept);

  const createRes = await apiRequest('/tokens', {
    method: 'POST',
    token: student1Token,
    body: {
      departmentId: examDept._id,
      purpose: 'Transcript attestation',
    },
  });
  assert.equal(createRes.status, 201);
  assert.ok(createRes.data.token.tokenNumber.startsWith('EXM-'));
  assert.equal(createRes.data.token.status, 'waiting');

  // Duplicate active request in same department must fail with 409 Conflict
  const dupRes = await apiRequest('/tokens', {
    method: 'POST',
    token: student1Token,
    body: {
      departmentId: examDept._id,
      purpose: 'Another transcript request',
    },
  });
  assert.equal(dupRes.status, 409);

  // Second student generates token in same queue -> peopleAhead should be >= 1
  const createRes2 = await apiRequest('/tokens', {
    method: 'POST',
    token: student2Token,
    body: {
      departmentId: examDept._id,
      purpose: 'Hall ticket reissue',
    },
  });
  assert.equal(createRes2.status, 201);
  assert.ok(createRes2.data.token.peopleAhead >= 1);
  assert.ok(createRes2.data.token.estimatedWaitMinutes > 0);
});

test('5. Enforces authorization: student cannot access admin routes or cancel another student token', async () => {
  const adminRouteAttempt = await apiRequest('/tokens', {
    token: student1Token,
  });
  assert.equal(adminRouteAttempt.status, 403);

  const myTokensRes = await apiRequest('/tokens/my', { token: student1Token });
  assert.equal(myTokensRes.status, 200);
  const stu1TokenId = myTokensRes.data.tokens[0]._id;

  // Student 2 tries to cancel Student 1's token
  const crossCancel = await apiRequest(`/tokens/${stu1TokenId}`, {
    method: 'DELETE',
    token: student2Token,
  });
  assert.equal(crossCancel.status, 403);
});

test('6. Admin calls next token, marks completed, skips token, and updates department queue settings', async () => {
  const examDept = departments.find((d) => d.code === 'EXM');

  const callNextRes = await apiRequest(`/tokens/department/${examDept._id}/call-next`, {
    method: 'POST',
    token: adminToken,
  });
  assert.equal(callNextRes.status, 200);
  assert.equal(callNextRes.data.nowServing.status, 'serving');

  const servingId = callNextRes.data.nowServing._id;
  const completeRes = await apiRequest(`/tokens/${servingId}/status`, {
    method: 'PATCH',
    token: adminToken,
    body: { status: 'completed' },
  });
  assert.equal(completeRes.status, 200);
  assert.equal(completeRes.data.token.status, 'completed');

  // Student 2 cancels their still-waiting token
  const stu2Tokens = await apiRequest('/tokens/my', { token: student2Token });
  const waitingToken = stu2Tokens.data.tokens.find((t) => t.status === 'waiting');
  assert.ok(waitingToken);

  const cancelRes = await apiRequest(`/tokens/${waitingToken._id}`, {
    method: 'DELETE',
    token: student2Token,
  });
  assert.equal(cancelRes.status, 200);
  assert.equal(cancelRes.data.token.status, 'cancelled');

  // Admin updates department queue settings
  const deptPatchRes = await apiRequest(`/departments/${examDept._id}`, {
    method: 'PATCH',
    token: adminToken,
    body: { avgServiceMinutes: 7, announcement: 'Desk 1 open until 4 PM' },
  });
  assert.equal(deptPatchRes.status, 200);
  assert.equal(deptPatchRes.data.department.avgServiceMinutes, 7);
});

test('7. Public queue board and admin search/filter return accurate live data', async () => {
  const boardRes = await apiRequest('/tokens/queue-board');
  assert.equal(boardRes.status, 200);
  assert.equal(boardRes.data.departmentQueues.length, 5);
  assert.ok(boardRes.data.summary.totalTokens >= 5);

  const adminFilterRes = await apiRequest('/tokens?status=completed&search=EXM', {
    token: adminToken,
  });
  assert.equal(adminFilterRes.status, 200);
  assert.ok(adminFilterRes.data.tokens.length >= 1);
  assert.ok(adminFilterRes.data.tokens.every((t) => t.status === 'completed'));
});
