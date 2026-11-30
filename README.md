# Smart Queue Management System for College

A responsive full-stack web application built with **React.js, Bootstrap 5, Node.js, Express.js, and MongoDB** to eliminate long physical queues across college departments.

---

## Features Overview

### Student Module
- **Student Registration & Login** with form validation and `bcryptjs` password hashing.
- **Digital Token Generation** using student name, College ID, department selection, and visit purpose.
- **Duplicate Prevention**: Prevents generating a second active token in the same department while one is waiting or serving.
- **Live Queue Tracking**: Displays generated token number, people waiting ahead, currently serving token, and estimated wait time.
- **Serving Notification**: Visual alert banner (+ audio chime / browser alert) when the student's token is called to the counter.
- **Token History & Cancellation**: Search/filter past tokens and cancel eligible (`waiting`) tokens.

### Admin Module
- **Protected Admin Login & Dashboard** secured with JWT and role-based middleware.
- **Summary Cards**: Total tokens generated, currently serving, waiting students, and completed tokens.
- **Department-Wise Queue Control**: Call next token, mark completed, skip token, re-queue skipped tokens, and manage queue settings (open/paused toggle, counter name, average service time, announcements).
- **Search & Filter**: Filter tokens by status (`Pending`, `Waiting`, `Serving`, `Completed`, `Skipped`, `Cancelled`), department, date, or keyword.

### College Departments Supported
1. **Examination Section** (`EXM`)
2. **Administrative Office** (`ADM`)
3. **Accounts Section** (`ACC`)
4. **Library** (`LIB`)
5. **Student Services** (`STS`)

---

## Project Folder Structure

```text
smart-queue-management-system/
├── backend/
│   ├── src/
│   │   ├── config/db.js              # MongoDB + in-memory fallback connection
│   │   ├── controllers/              # Auth, Department, and Token business logic
│   │   ├── middleware/               # JWT auth guards and centralized error handling
│   │   ├── models/                   # Mongoose schemas (Student, Admin, Department, Token)
│   │   ├── routes/                   # Express REST API endpoints + validation
│   │   ├── seed/seedData.js          # Seeds 5 departments, demo users, and sample tokens
│   │   ├── utils/dateHelper.js       # Queue date, token formatting, and wait-time math
│   │   ├── app.js                    # Express application setup
│   │   └── server.js                 # Server startup and graceful shutdown
│   ├── tests/api.test.js             # Automated REST API integration tests
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/_redirects             # Netlify SPA routing fallback
│   ├── src/
│   │   ├── components/               # Reusable Navbar, StatsCard, StatusBadge, DepartmentCard, etc.
│   │   ├── context/AuthContext.jsx   # JWT session state management
│   │   ├── pages/                    # Home, QueueDisplay, StudentAuth/Dashboard, AdminAuth/Dashboard
│   │   ├── services/api.js           # Axios HTTP client with Bearer interceptor
│   │   ├── styles/custom.css         # Custom CSS3 + responsive media queries
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── netlify.toml                  # Netlify build & redirect config
│   ├── vite.config.js
│   └── package.json
├── docs/
│   └── PROJECT_DOCUMENTATION.md      # Complete academic & technical project report
├── render.yaml                       # Render Node.js deployment blueprint
└── .gitignore
```

---

## Sample Login Credentials

| Role | ID / Email | Password |
| :--- | :--- | :--- |
| **Student (Demo 1)** | `STU2026001` (or `aarav@college.edu`) | `Student@123` |
| **Student (Demo 2)** | `STU2026002` (or `priya@college.edu`) | `Student@123` |
| **Admin** | `ADM001` (or `admin@college.edu`) | `Admin@123` |

---

## Installation & Running Locally

### Prerequisites
- **Node.js** v18+ (tested on Node v26)
- **MongoDB** (local MongoDB Community Server, MongoDB Atlas URI, or built-in `USE_IN_MEMORY_DB=true` for instant zero-config local demo)

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
```
Edit `backend/.env`:
- To connect to local/Atlas MongoDB, set `USE_IN_MEMORY_DB=false` and set `MONGO_URI`.
- To run instantly without an external MongoDB service, keep `USE_IN_MEMORY_DB=true`.

Start the backend server:
```bash
npm run dev
```
Backend runs at `http://localhost:5000`.

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173` (Vite proxies `/api` to `http://localhost:5000`).

---

## Running Automated Tests

### Backend REST API Tests
```bash
cd backend
npm test
```

### Frontend Production Build Check
```bash
cd frontend
npm run build
```

---

## REST API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check |
| `POST` | `/api/auth/student/register` | Public | Register a student |
| `POST` | `/api/auth/student/login` | Public | Student login |
| `POST` | `/api/auth/admin/login` | Public | Admin login |
| `GET` | `/api/auth/me` | Authenticated | Get logged-in user profile |
| `GET` | `/api/departments` | Public | List 5 departments with live queue stats |
| `PATCH` | `/api/departments/:id` | Admin | Update open/paused status, avg wait time, counter, notice |
| `GET` | `/api/tokens/queue-board` | Public | Live display board across all departments |
| `POST` | `/api/tokens` | Student | Generate a new unique digital token |
| `GET` | `/api/tokens/my` | Student | View own tokens with live `peopleAhead` & wait estimate |
| `DELETE` | `/api/tokens/:id` | Student | Cancel own `waiting` token |
| `GET` | `/api/tokens` | Admin | View & filter all tokens |
| `POST` | `/api/tokens/department/:departmentId/call-next` | Admin | Complete current serving & call next waiting token |
| `PATCH` | `/api/tokens/:id/status` | Admin | Mark token `serving`, `completed`, `skipped`, or `waiting` |

---

## Deployment Guide (GitHub, Render/Railway & Netlify)

### 1. Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit: Smart Queue Management System"
git branch -M main
git remote add origin https://github.com/<your-username>/smart-queue-management-system.git
git push -u origin main
```

### 2. MongoDB Atlas Database
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user and allow network access (`0.0.0.0/0` for cloud hosting).
3. Copy the connection string (`mongodb+srv://...`).

### 3. Deploy Backend (Render)
1. Connect your GitHub repository in Render (uses root [`render.yaml`](./render.yaml)), or create a Web Service with Root Directory `backend`.
2. Build Command: `npm install --omit=dev`
3. Start Command: `npm start`
4. Set Environment Variables:
   - `NODE_ENV=production`
   - `USE_IN_MEMORY_DB=false`
   - `MONGO_URI=<your-mongodb-atlas-uri>`
   - `JWT_SECRET=<strong-random-secret>`
   - `CLIENT_ORIGIN=https://<your-netlify-site>.netlify.app`

### 4. Deploy Frontend (Netlify)
1. Connect your GitHub repository in Netlify.
2. Base directory: `frontend`
3. Build command: `npm run build`
4. Publish directory: `dist` (configured automatically in `frontend/netlify.toml`).
5. Set Environment Variable in Netlify:
   - `VITE_API_URL=https://<your-backend-service>.onrender.com/api`
6. Deploy and test live!
