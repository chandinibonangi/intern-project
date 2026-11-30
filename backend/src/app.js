const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const departmentRoutes = require('./routes/departmentRoutes');
const tokenRoutes = require('./routes/tokenRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

// Configure CORS to allow local Vite dev server and deployed Netlify origin(s)
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (curl, mobile apps, server-to-server, tests)
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS policy'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check endpoint for monitoring & hosting platforms (Render/Railway)
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    service: 'Smart Queue Management System API',
    timestamp: new Date().toISOString(),
  });
});

// Core REST API routes
app.use('/api/auth', authRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/tokens', tokenRoutes);

// 404 & centralized error handlers
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
