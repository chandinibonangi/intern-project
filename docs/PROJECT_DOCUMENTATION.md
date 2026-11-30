# Project Documentation: Smart Queue Management System for College

## 1. Abstract
Colleges experience heavy student footfall at administrative counters such as the Examination Section, Administrative Office, Accounts Section, Library, and Student Services—especially during admissions, exam form submissions, fee deadlines, and certificate issuance. Traditional physical queues lead to overcrowding, wasted academic hours, lack of transparency regarding waiting times, and disorganized counter management.

The **Smart Queue Management System for College** is a responsive full-stack web application built with React.js, Bootstrap 5, Node.js, Express.js, and MongoDB. It digitizes campus queue management by allowing students to register, authenticate, select a department, generate a unique digital token online, monitor the number of students ahead of them, view estimated waiting times, and receive instant alerts when their token is called. Concurrently, college staff use a protected Admin Dashboard to view department-wise queues, call the next token, mark tokens completed or skipped, and configure counter availability.

---

## 2. Objectives
1. Eliminate long physical lines and crowding outside college administrative offices.
2. Provide students with real-time visibility into queue positions (`peopleAhead`), currently serving token numbers, and estimated waiting times.
3. Maintain separate, independent digital queues for each of the five core college departments.
4. Empower administrative staff with a structured dashboard to call, complete, skip, search, filter, and manage queues efficiently.
5. Enforce secure authentication, role-based authorization, password hashing, duplicate token prevention, and token ownership rules.
6. Ensure seamless responsiveness across desktop computers, laptops, tablets, and mobile phones.

---

## 3. System Modules

### 3.1 Student Module
- **Authentication**: Secure student registration and login using College ID or email and password (`bcryptjs` hashing + JWT).
- **Digital Token Generation**: Student selects a department and enters their purpose of visit (with College ID verification) to generate a daily unique sequential token (e.g., `EXM-001`, `ACC-002`).
- **Duplicate Request Prevention**: Blocks a student from holding multiple simultaneous active (`waiting` or `serving`) tokens in the same department.
- **Live Queue Tracking & Notification**: Polls live status every 5 seconds, calculates `peopleAhead` and `estimatedWaitMinutes`, and displays a prominent banner/audio alert when the student's token reaches `serving` status.
- **Token History & Cancellation**: Students can search/filter their token history and cancel any eligible `waiting` token.

### 3.2 Admin Module
- **Protected Admin Portal**: Dedicated admin login issuing role-scoped JWT tokens checked by `requireAdmin` middleware.
- **Live Metrics Dashboard**: Displays Total Tokens Generated, Currently Serving, Waiting Students, and Completed Tokens.
- **Department Queue Controls**: Dedicated action panels for Examination Section, Administrative Office, Accounts Section, Library, and Student Services to Call Next Token, Complete, Skip, Re-queue, Pause/Open queue, update average service minutes, and broadcast notices.
- **Token Search & Filtering**: Filter by status (`Pending`, `Waiting`, `Serving`, `Completed`, `Skipped`, `Cancelled`), department, date, or keyword search.

### 3.3 Public Live Queue Display Board (`/queue-display`)
- Auto-refreshing status board designed for campus display monitors or quick student lookups without requiring login.

---

## 4. Technologies Used
- **Frontend**: HTML5, CSS3, JavaScript (ES6+), React.js 18, React Router v6, Bootstrap 5, Bootstrap Icons, Axios, Vite.
- **Backend**: Node.js, Express.js, Express-Validator, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, CORS, dotenv.
- **Database**: MongoDB with Mongoose ODM (plus `mongodb-memory-server` option for local zero-setup testing).
- **Version Control & Deployment**: Git & GitHub, Netlify (Frontend SPA), Render / Node.js cloud host (Backend API), MongoDB Atlas (Cloud Database).

---

## 5. System Architecture

```text
+-------------------------------------------------------------------+
|                        Client Tier (Browser)                      |
|  React.js + Bootstrap 5 SPA (Desktop / Laptop / Tablet / Mobile)  |
|  - Home & Live Queue Board (/queue-display)                       |
|  - Student Portal (/student/auth, /student/dashboard)             |
|  - Admin Dashboard (/admin/login, /admin/dashboard)               |
+---------------------------------+---------------------------------+
                                  | HTTPS / REST JSON + JWT Bearer
                                  v
+-------------------------------------------------------------------+
|                    Application Tier (Node.js)                     |
|  Express.js REST API Server                                       |
|  - Validation Middleware (express-validator)                      |
|  - Auth & RBAC Middleware (JWT + requireStudent / requireAdmin)   |
|  - Controllers: authController, departmentController,             |
|                 tokenController                                   |
+---------------------------------+---------------------------------+
                                  | Mongoose ODM
                                  v
+-------------------------------------------------------------------+
|                      Database Tier (MongoDB)                      |
|  Collections: students | admins | departments | tokens            |
+-------------------------------------------------------------------+
```

---

## 6. MongoDB Database Design

### 6.1 `students` Collection
| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | ObjectId | Primary key |
| `name` | String | Required, 2–100 chars |
| `collegeId` | String | Required, unique, uppercase (e.g., `STU2026001`) |
| `email` | String | Required, unique, lowercase |
| `passwordHash` | String | Required, bcrypt hash |
| `academicStream` | String | Optional student course/stream |
| `phone` | String | Optional contact number |
| `createdAt`, `updatedAt` | Date | Managed by Mongoose timestamps |

### 6.2 `admins` Collection
| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | ObjectId | Primary key |
| `name` | String | Required |
| `adminId` | String | Required, unique, uppercase (e.g., `ADM001`) |
| `email` | String | Required, unique, lowercase |
| `passwordHash` | String | Required, bcrypt hash |
| `role` | String | `'super_admin'` or `'department_admin'` |
| `assignedDepartment` | ObjectId | Optional reference to `Department` |

### 6.3 `departments` Collection
| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | ObjectId | Primary key |
| `name` | String | Unique (`Examination Section`, `Administrative Office`, `Accounts Section`, `Library`, `Student Services`) |
| `code` | String | Unique short prefix (`EXM`, `ADM`, `ACC`, `LIB`, `STS`) |
| `description` | String | Counter service summary |
| `counterNumber` | String | Physical counter label |
| `avgServiceMinutes` | Number | Used to estimate student wait time |
| `isOpen` | Boolean | Controls whether queue accepts new tokens |
| `announcement` | String | Notice shown to students |
| `lastSequenceDate` | String | `YYYY-MM-DD` for daily token numbering |
| `lastSequenceNumber` | Number | Atomic daily counter |

### 6.4 `tokens` Collection
| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | ObjectId | Primary key |
| `tokenNumber` | String | Formatted daily code (e.g., `EXM-003`) |
| `sequenceNumber` | Number | Numeric queue position within department & day |
| `queueDate` | String | `YYYY-MM-DD` |
| `student` | ObjectId | Reference to `Student` |
| `studentName`, `collegeId` | String | Snapshot for fast queue display |
| `department` | ObjectId | Reference to `Department` |
| `departmentName`, `departmentCode` | String | Snapshot for fast filtering |
| `purpose` | String | Reason for counter visit |
| `status` | String | `'waiting'`, `'serving'`, `'completed'`, `'skipped'`, `'cancelled'` |
| `calledAt`, `completedAt`, `skippedAt`, `cancelledAt` | Date | Lifecycle audit timestamps |
| `servedBy` | ObjectId | Reference to `Admin` |

---

## 7. Security & Validation Measures
- **Password Hashing**: Passwords are never stored in plaintext; `bcryptjs` with salt rounds (`10`) hashes all student and admin passwords.
- **Role-Based Route Protection**: JWT authentication verifies identity and separates `student` and `admin` privileges.
- **Ownership Verification**: On `DELETE /api/tokens/:id`, the backend verifies `token.student === req.user.id` and rejects unauthorized attempts with HTTP `403`.
- **Duplicate Token Protection**: Creating a token checks for existing `waiting` or `serving` tokens for the same student and department on the current date and rejects duplicates with HTTP `409`.
- **Input Validation**: Both frontend forms and backend `express-validator` rules sanitize and validate all user input.

---

## 8. Results & Testing Summary
- Automated integration tests in `backend/tests/api.test.js` verify department seeding, student registration & bcrypt hashing, student/admin login, unique token generation, duplicate request rejection (`409`), RBAC & cross-student cancellation protection (`403`), admin queue advancement (`call-next`, `completed`, `skipped`), department queue settings updates, and live queue board queries.
- Frontend builds cleanly with Vite (`npm run build`) and adapts seamlessly across desktop, tablet, and mobile viewports.

---

## 9. Conclusion
The Smart Queue Management System successfully modernizes campus counter operations by replacing physical waiting lines with an organized, transparent, and responsive digital queue platform. Students save valuable time with live queue visibility and instant serving notifications, while college administrators gain centralized control and accurate operational metrics across every department.
