import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../services/api';
import ToastAlert from '../components/ToastAlert';

export default function AdminAuthPage() {
  const { user, loginAdmin } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState(null);

  if (user) {
    return (
      <Navigate
        to={user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard'}
        replace
      />
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAlert(null);

    if (!identifier.trim() || !password) {
      setAlert({ type: 'danger', message: 'Please enter Admin ID/Email and password.' });
      return;
    }

    setSubmitting(true);
    try {
      await loginAdmin(identifier.trim(), password);
      navigate('/admin/dashboard');
    } catch (err) {
      setAlert({
        type: 'danger',
        message: getApiErrorMessage(err, 'Admin login failed.'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAdmin = () => {
    setIdentifier('ADM001');
    setPassword('Admin@123');
    setAlert({
      type: 'info',
      message: 'Demo admin credentials filled (ADM001 / Admin@123). Click Sign In to open dashboard.',
    });
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-7 col-lg-5">
          <div className="card sq-card">
            <div className="card-header bg-white border-0 pt-4 px-4 pb-0 d-flex justify-content-between align-items-start gap-2">
              <div>
                <h4 className="fw-bold mb-1">
                  <i className="bi bi-shield-lock-fill text-primary me-2"></i>
                  Admin Staff Login
                </h4>
                <p className="text-muted small mb-0">
                  Authorized college staff portal to manage department queues.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-outline-primary btn-sm"
                onClick={fillDemoAdmin}
              >
                <i className="bi bi-lightning-charge me-1"></i>Demo Fill
              </button>
            </div>

            <div className="card-body p-4">
              <ToastAlert alert={alert} onClose={() => setAlert(null)} />

              <form onSubmit={handleSubmit} noValidate>
                <div className="mb-3">
                  <label htmlFor="adminIdentifier" className="form-label fw-semibold">
                    Admin ID or Email
                  </label>
                  <input
                    id="adminIdentifier"
                    type="text"
                    className="form-control"
                    placeholder="e.g. ADM001 or admin@college.edu"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="adminPassword" className="form-label fw-semibold">
                    Password
                  </label>
                  <div className="input-group">
                    <input
                      id="adminPassword"
                      type={showPassword ? 'text' : 'password'}
                      className="form-control"
                      placeholder="Enter admin password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setShowPassword((prev) => !prev)}
                    >
                      <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary w-100 py-2 fw-semibold"
                  disabled={submitting}
                >
                  {submitting ? 'Authenticating...' : 'Sign In to Admin Dashboard'}
                </button>
              </form>

              <div className="mt-3 p-3 bg-light rounded-3 small text-muted">
                <strong>Demo Admin Credentials:</strong> Admin ID <code>ADM001</code> (or{' '}
                <code>admin@college.edu</code>) • Password <code>Admin@123</code>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
