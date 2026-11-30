import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import DepartmentCard from '../components/DepartmentCard';
import StatsCard from '../components/StatsCard';
import ToastAlert from '../components/ToastAlert';

export default function HomePage() {
  const { isStudent, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [departments, setDepartments] = useState([]);
  const [summary, setSummary] = useState({
    totalTokens: 0,
    waitingCount: 0,
    servingCount: 0,
    completedCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOverview = async () => {
    try {
      const [deptRes, boardRes] = await Promise.all([
        api.get('/departments'),
        api.get('/tokens/queue-board'),
      ]);
      setDepartments(deptRes.data.departments || []);
      setSummary(boardRes.data.summary || {});
      setError('');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load live campus queue overview.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
    const timer = setInterval(fetchOverview, 10000);
    return () => clearInterval(timer);
  }, []);

  const handleSelectDepartment = (dept) => {
    if (isStudent) {
      navigate('/student/dashboard', { state: { preselectedDeptId: dept._id } });
    } else {
      navigate('/student/auth');
    }
  };

  return (
    <div className="container py-4">
      {/* Hero Section */}
      <section className="sq-hero p-4 p-md-5 mb-4">
        <div className="row align-items-center g-4">
          <div className="col-lg-8">
            <span className="badge bg-white bg-opacity-25 text-white rounded-pill px-3 py-2 mb-3">
              <span className="sq-live-dot me-2"></span>
              Smart Queue Management System for College
            </span>
            <h1 className="display-6 fw-bold mb-3">
              Skip Long Campus Lines with Instant Digital Queue Tokens
            </h1>
            <p className="lead text-white-50 mb-4" style={{ maxWidth: '42rem' }}>
              Generate digital tokens online for the Examination Section, Administrative Office,
              Accounts Section, Library, and Student Services. Track live counter progress and
              know exactly when it is your turn.
            </p>
            <div className="d-flex flex-wrap gap-2 sq-mobile-stack">
              {isStudent ? (
                <Link to="/student/dashboard" className="btn btn-light btn-lg fw-semibold text-primary">
                  <i className="bi bi-ticket-perforated me-2"></i>Go to Student Dashboard
                </Link>
              ) : isAdmin ? (
                <Link to="/admin/dashboard" className="btn btn-light btn-lg fw-semibold text-primary">
                  <i className="bi bi-speedometer2 me-2"></i>Go to Admin Dashboard
                </Link>
              ) : (
                <Link to="/student/auth" className="btn btn-light btn-lg fw-semibold text-primary">
                  <i className="bi bi-mortarboard-fill me-2"></i>Student Portal (Login / Register)
                </Link>
              )}
              <Link to="/queue-display" className="btn btn-outline-light btn-lg fw-semibold">
                <i className="bi bi-display me-2"></i>Live Queue Display
              </Link>
              {!isAdmin && !isStudent && (
                <Link to="/admin/login" className="btn btn-outline-light btn-lg">
                  <i className="bi bi-shield-lock me-2"></i>Admin Login
                </Link>
              )}
            </div>
          </div>

          <div className="col-lg-4">
            <div className="bg-white bg-opacity-10 rounded-4 p-3 p-md-4 border border-white border-opacity-25">
              <h6 className="fw-bold text-uppercase small text-white-50 mb-3">
                How It Works
              </h6>
              <ul className="list-unstyled mb-0 d-flex flex-column gap-3 small">
                <li className="d-flex align-items-start gap-2">
                  <span className="badge bg-light text-primary rounded-circle">1</span>
                  <span>Log in or register using your College ID and select a department.</span>
                </li>
                <li className="d-flex align-items-start gap-2">
                  <span className="badge bg-light text-primary rounded-circle">2</span>
                  <span>Receive a unique digital token and live estimated wait time.</span>
                </li>
                <li className="d-flex align-items-start gap-2">
                  <span className="badge bg-light text-primary rounded-circle">3</span>
                  <span>Get notified immediately when the counter calls your token.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <ToastAlert alert={{ type: 'danger', message: error }} onClose={() => setError('')} />
      )}

      {/* Summary Dashboard Cards */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <StatsCard
            title="Tokens Today"
            value={summary.totalTokens ?? 0}
            subtitle="Generated across campus"
            icon="bi-ticket-detailed-fill"
            colorClass="primary"
          />
        </div>
        <div className="col-6 col-lg-3">
          <StatsCard
            title="Currently Serving"
            value={summary.servingCount ?? 0}
            subtitle="Active at counters"
            icon="bi-megaphone-fill"
            colorClass="success"
          />
        </div>
        <div className="col-6 col-lg-3">
          <StatsCard
            title="Waiting Students"
            value={summary.waitingCount ?? 0}
            subtitle="In active queues"
            icon="bi-people-fill"
            colorClass="warning"
          />
        </div>
        <div className="col-6 col-lg-3">
          <StatsCard
            title="Completed"
            value={summary.completedCount ?? 0}
            subtitle="Served today"
            icon="bi-check2-circle"
            colorClass="info"
          />
        </div>
      </div>

      {/* Department-Wise Queues */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div>
          <h4 className="fw-bold mb-0">College Departments &amp; Live Queues</h4>
          <p className="text-muted small mb-0">
            Each office maintains an independent digital queue updated in real time.
          </p>
        </div>
        <Link to="/queue-display" className="btn btn-outline-primary btn-sm fw-semibold">
          <i className="bi bi-arrows-fullscreen me-1"></i>Open Full Queue Board
        </Link>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status"></div>
          <p className="text-muted mt-2">Loading department queues...</p>
        </div>
      ) : (
        <div className="row g-3">
          {departments.map((dept) => (
            <div key={dept._id} className="col-md-6 col-lg-4">
              <DepartmentCard
                department={dept}
                onSelect={handleSelectDepartment}
                actionLabel={isStudent ? 'Generate Token Here' : 'Login to Book Token'}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
