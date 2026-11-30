import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import QueueDisplayPage from './pages/QueueDisplayPage';
import StudentAuthPage from './pages/StudentAuthPage';
import StudentDashboardPage from './pages/StudentDashboardPage';
import AdminAuthPage from './pages/AdminAuthPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="d-flex flex-column min-vh-100">
          <Navbar />
          <main className="flex-grow-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/queue-display" element={<QueueDisplayPage />} />
              <Route path="/student/auth" element={<StudentAuthPage />} />
              <Route
                path="/student/dashboard"
                element={
                  <ProtectedRoute role="student">
                    <StudentDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/admin/login" element={<AdminAuthPage />} />
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute role="admin">
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <footer className="sq-footer py-3 mt-5">
            <div className="container d-flex flex-wrap justify-content-between align-items-center small gap-2">
              <span>
                <strong>Smart Queue Management System</strong> — College Campus Digital Token Portal
              </span>
              <span>React + Bootstrap 5 • Node.js + Express • MongoDB</span>
            </div>
          </footer>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
