import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../services/api';
import ToastAlert from '../components/ToastAlert';

export default function StudentAuthPage() {
  const { user, loginStudent, registerStudent } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState(null);

  const [loginForm, setLoginForm] = useState({
    identifier: '',
    password: '',
  });

  const [registerForm, setRegisterForm] = useState({
    name: '',
    collegeId: '',
    email: '',
    academicStream: 'B.Tech Computer Science',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  if (user) {
    return (
      <Navigate
        to={user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard'}
        replace
      />
    );
  }

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setAlert(null);

    if (!loginForm.identifier.trim() || !loginForm.password) {
      setAlert({ type: 'danger', message: 'Please enter your College ID/Email and password.' });
      return;
    }

    setSubmitting(true);
    try {
      await loginStudent(loginForm.identifier.trim(), loginForm.password);
      navigate('/student/dashboard');
    } catch (err) {
      setAlert({ type: 'danger', message: getApiErrorMessage(err, 'Login failed.') });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setAlert(null);

    const { name, collegeId, email, password, confirmPassword, academicStream, phone } =
      registerForm;

    if (name.trim().length < 2) {
      setAlert({ type: 'danger', message: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!/^[A-Za-z0-9_-]{3,30}$/.test(collegeId.trim())) {
      setAlert({
        type: 'danger',
        message: 'College ID must be 3-30 characters (letters, numbers, - or _).',
      });
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setAlert({ type: 'danger', message: 'Please enter a valid college email address.' });
      return;
    }
    if (password.length < 6) {
      setAlert({ type: 'danger', message: 'Password must be at least 6 characters.' });
      return;
    }
    if (password !== confirmPassword) {
      setAlert({ type: 'danger', message: 'Passwords do not match.' });
      return;
    }

    setSubmitting(true);
    try {
      await registerStudent({
        name: name.trim(),
        collegeId: collegeId.trim().toUpperCase(),
        email: email.trim(),
        password,
        academicStream,
        phone,
      });
      navigate('/student/dashboard');
    } catch (err) {
      setAlert({ type: 'danger', message: getApiErrorMessage(err, 'Registration failed.') });
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoStudent = () => {
    setMode('login');
    setLoginForm({
      identifier: 'STU2026001',
      password: 'Student@123',
    });
    setAlert({
      type: 'info',
      message: 'Demo student credentials filled (STU2026001 / Student@123). Click Login to continue.',
    });
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-8 col-lg-6">
          <div className="card sq-card overflow-hidden">
            <div className="card-header bg-white border-0 pt-4 px-4 pb-0">
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                <div>
                  <h4 className="fw-bold mb-1">
                    <i className="bi bi-mortarboard-fill text-primary me-2"></i>
                    Student Portal
                  </h4>
                  <p className="text-muted small mb-0">
                    Sign in or register to generate and track your digital queue tokens.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm"
                  onClick={fillDemoStudent}
                >
                  <i className="bi bi-lightning-charge me-1"></i>Demo Fill
                </button>
              </div>

              <ul className="nav nav-pills nav-fill bg-light p-1 rounded-3">
                <li className="nav-item">
                  <button
                    type="button"
                    className={`nav-link fw-semibold ${mode === 'login' ? 'active' : ''}`}
                    onClick={() => {
                      setMode('login');
                      setAlert(null);
                    }}
                  >
                    Student Login
                  </button>
                </li>
                <li className="nav-item">
                  <button
                    type="button"
                    className={`nav-link fw-semibold ${mode === 'register' ? 'active' : ''}`}
                    onClick={() => {
                      setMode('register');
                      setAlert(null);
                    }}
                  >
                    New Registration
                  </button>
                </li>
              </ul>
            </div>

            <div className="card-body p-4">
              <ToastAlert alert={alert} onClose={() => setAlert(null)} />

              {mode === 'login' ? (
                <form onSubmit={handleLoginSubmit} noValidate>
                  <div className="mb-3">
                    <label htmlFor="studentIdentifier" className="form-label fw-semibold">
                      College ID or Email
                    </label>
                    <input
                      id="studentIdentifier"
                      type="text"
                      className="form-control"
                      placeholder="e.g. STU2026001 or aarav@college.edu"
                      value={loginForm.identifier}
                      onChange={(e) =>
                        setLoginForm({ ...loginForm, identifier: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label htmlFor="studentLoginPassword" className="form-label fw-semibold">
                      Password
                    </label>
                    <div className="input-group">
                      <input
                        id="studentLoginPassword"
                        type={showPassword ? 'text' : 'password'}
                        className="form-control"
                        placeholder="Enter your password"
                        value={loginForm.password}
                        onChange={(e) =>
                          setLoginForm({ ...loginForm, password: e.target.value })
                        }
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
                    {submitting ? 'Signing in...' : 'Login to Student Portal'}
                  </button>

                  <div className="mt-3 p-3 bg-light rounded-3 small text-muted">
                    <strong>Demo Credentials:</strong> College ID <code>STU2026001</code> (or{' '}
                    <code>aarav@college.edu</code>) • Password <code>Student@123</code>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleRegisterSubmit} noValidate>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label htmlFor="regName" className="form-label fw-semibold">
                        Full Name *
                      </label>
                      <input
                        id="regName"
                        type="text"
                        className="form-control"
                        placeholder="e.g. Ananya Rao"
                        value={registerForm.name}
                        onChange={(e) =>
                          setRegisterForm({ ...registerForm, name: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label htmlFor="regCollegeId" className="form-label fw-semibold">
                        College ID *
                      </label>
                      <input
                        id="regCollegeId"
                        type="text"
                        className="form-control text-uppercase"
                        placeholder="e.g. STU2026099"
                        value={registerForm.collegeId}
                        onChange={(e) =>
                          setRegisterForm({ ...registerForm, collegeId: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label htmlFor="regEmail" className="form-label fw-semibold">
                        College Email *
                      </label>
                      <input
                        id="regEmail"
                        type="email"
                        className="form-control"
                        placeholder="ananya@college.edu"
                        value={registerForm.email}
                        onChange={(e) =>
                          setRegisterForm({ ...registerForm, email: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label htmlFor="regPhone" className="form-label fw-semibold">
                        Phone Number
                      </label>
                      <input
                        id="regPhone"
                        type="tel"
                        className="form-control"
                        placeholder="9876543210"
                        value={registerForm.phone}
                        onChange={(e) =>
                          setRegisterForm({ ...registerForm, phone: e.target.value })
                        }
                      />
                    </div>
                    <div className="col-12">
                      <label htmlFor="regStream" className="form-label fw-semibold">
                        Course / Academic Stream
                      </label>
                      <input
                        id="regStream"
                        type="text"
                        className="form-control"
                        placeholder="e.g. B.Tech Computer Science"
                        value={registerForm.academicStream}
                        onChange={(e) =>
                          setRegisterForm({ ...registerForm, academicStream: e.target.value })
                        }
                      />
                    </div>
                    <div className="col-md-6">
                      <label htmlFor="regPassword" className="form-label fw-semibold">
                        Password *
                      </label>
                      <input
                        id="regPassword"
                        type={showPassword ? 'text' : 'password'}
                        className="form-control"
                        placeholder="Min 6 characters"
                        value={registerForm.password}
                        onChange={(e) =>
                          setRegisterForm({ ...registerForm, password: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label htmlFor="regConfirmPassword" className="form-label fw-semibold">
                        Confirm Password *
                      </label>
                      <input
                        id="regConfirmPassword"
                        type={showPassword ? 'text' : 'password'}
                        className="form-control"
                        placeholder="Re-enter password"
                        value={registerForm.confirmPassword}
                        onChange={(e) =>
                          setRegisterForm({
                            ...registerForm,
                            confirmPassword: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary w-100 py-2 fw-semibold mt-4"
                    disabled={submitting}
                  >
                    {submitting ? 'Creating Account...' : 'Create Student Account'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
