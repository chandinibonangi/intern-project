import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatsCard from '../components/StatsCard';
import StatusBadge from '../components/StatusBadge';
import ToastAlert from '../components/ToastAlert';

const QUICK_PURPOSES = [
  'Mark Sheet / Hall Ticket',
  'Bonafide Certificate',
  'Fee Receipt / No-Dues',
  'Library Card / Clearance',
  'Hostel / Bus Pass Service',
];

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const location = useLocation();

  const [departments, setDepartments] = useState([]);
  const [tokens, setTokens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState(null);

  // Token Generation Form State
  const [studentName, setStudentName] = useState(user?.name || '');
  const [collegeId, setCollegeId] = useState(user?.collegeId || '');
  const [departmentId, setDepartmentId] = useState(
    location.state?.preselectedDeptId || ''
  );
  const [purpose, setPurpose] = useState('');

  // History Search & Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');

  const prevServingIdsRef = useRef(new Set());

  const playNotificationSound = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } catch {
      // Ignore audio restrictions if user has not interacted yet
    }
  };

  const loadDashboardData = useCallback(async () => {
    try {
      const [deptRes, tokenRes] = await Promise.all([
        api.get('/departments'),
        api.get('/tokens/my'),
      ]);

      const fetchedDepts = deptRes.data.departments || [];
      const fetchedTokens = tokenRes.data.tokens || [];

      setDepartments(fetchedDepts);
      setTokens(fetchedTokens);

      setDepartmentId((prev) => {
        if (prev && fetchedDepts.some((d) => d._id === prev)) return prev;
        const firstOpen = fetchedDepts.find((d) => d.isOpen);
        return firstOpen?._id || fetchedDepts[0]?._id || '';
      });

      // Detect newly served tokens to alert the student immediately
      const currentServing = fetchedTokens.filter((t) => t.status === 'serving');
      const newlyCalled = currentServing.filter(
        (t) => !prevServingIdsRef.current.has(t._id)
      );
      if (newlyCalled.length > 0 && prevServingIdsRef.current.size > 0) {
        playNotificationSound();
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('Your Queue Token is Being Served!', {
            body: `Token ${newlyCalled[0].tokenNumber} (${newlyCalled[0].departmentName}) is now being called.`,
          });
        }
      }
      prevServingIdsRef.current = new Set(currentServing.map((t) => t._id));
    } catch (err) {
      setAlert({
        type: 'danger',
        message: getApiErrorMessage(err, 'Unable to load your queue dashboard.'),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
    const timer = setInterval(loadDashboardData, 5000);
    return () => clearInterval(timer);
  }, [loadDashboardData]);

  const handleGenerateToken = async (e) => {
    e.preventDefault();
    setAlert(null);

    if (!studentName.trim() || !collegeId.trim()) {
      setAlert({ type: 'danger', message: 'Student name and College ID are required.' });
      return;
    }
    if (!departmentId) {
      setAlert({ type: 'danger', message: 'Please select a department.' });
      return;
    }
    if (purpose.trim().length < 3) {
      setAlert({
        type: 'danger',
        message: 'Please enter the purpose of your visit (at least 3 characters).',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/tokens', {
        studentName: studentName.trim(),
        collegeId: collegeId.trim().toUpperCase(),
        departmentId,
        purpose: purpose.trim(),
      });
      setAlert({
        type: 'success',
        message: `Digital Token Generated: ${res.data.token.tokenNumber} for ${res.data.token.departmentName}!`,
      });
      setPurpose('');
      await loadDashboardData();
    } catch (err) {
      setAlert({
        type: 'danger',
        message: getApiErrorMessage(err, 'Could not generate token.'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelToken = async (tokenId, tokenNumber) => {
    setAlert(null);
    try {
      await api.delete(`/tokens/${tokenId}`);
      setAlert({
        type: 'info',
        message: `Token ${tokenNumber} has been cancelled.`,
      });
      await loadDashboardData();
    } catch (err) {
      setAlert({
        type: 'danger',
        message: getApiErrorMessage(err, 'Unable to cancel token.'),
      });
    }
  };

  const activeTokens = useMemo(
    () => tokens.filter((t) => t.status === 'waiting' || t.status === 'serving'),
    [tokens]
  );

  const servingNowTokens = useMemo(
    () => activeTokens.filter((t) => t.status === 'serving'),
    [activeTokens]
  );

  const completedCount = useMemo(
    () => tokens.filter((t) => t.status === 'completed').length,
    [tokens]
  );

  const filteredHistory = useMemo(() => {
    return tokens.filter((tok) => {
      if (statusFilter !== 'all' && tok.status !== statusFilter) return false;
      if (deptFilter !== 'all' && tok.department !== deptFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const match =
          tok.tokenNumber.toLowerCase().includes(q) ||
          tok.departmentName.toLowerCase().includes(q) ||
          tok.purpose.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [tokens, statusFilter, deptFilter, search]);

  const selectedDeptObj = departments.find((d) => d._id === departmentId);

  return (
    <div className="container py-4">
      {/* Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h3 className="fw-bold mb-1">Welcome, {user?.name}</h3>
          <p className="text-muted small mb-0">
            College ID: <span className="token-mono fw-semibold">{user?.collegeId}</span> •{' '}
            {user?.academicStream || 'Student'} • Live updates every 5s
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline-primary btn-sm"
          onClick={loadDashboardData}
        >
          <i className="bi bi-arrow-clockwise me-1"></i>Refresh Queue Status
        </button>
      </div>

      {/* Prominent Notification Banner When Student Token is Being Served */}
      {servingNowTokens.map((tok) => (
        <div key={tok._id} className="sq-serving-banner p-3 p-md-4 mb-4">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
            <div className="d-flex align-items-center gap-3">
              <div className="bg-white text-success rounded-circle d-flex align-items-center justify-content-center" style={{ width: 52, height: 52 }}>
                <i className="bi bi-megaphone-fill fs-4"></i>
              </div>
              <div>
                <div className="text-uppercase small fw-bold opacity-75">
                  Attention! Your Token is Being Served Now
                </div>
                <h4 className="fw-bold mb-0">
                  Token <span className="token-mono">{tok.tokenNumber}</span> — {tok.departmentName}
                </h4>
                <div className="small opacity-90">
                  Please proceed immediately to <strong>{tok.counterNumber}</strong>.
                </div>
              </div>
            </div>
            <span className="badge bg-white text-success px-3 py-2 fs-6 fw-bold">
              PROCEED TO COUNTER
            </span>
          </div>
        </div>
      ))}

      <ToastAlert alert={alert} onClose={() => setAlert(null)} />

      {/* Student Stats */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3">
          <StatsCard
            title="Active Tokens"
            value={activeTokens.length}
            icon="bi-ticket-perforated-fill"
            colorClass="primary"
          />
        </div>
        <div className="col-6 col-md-3">
          <StatsCard
            title="Being Served"
            value={servingNowTokens.length}
            icon="bi-megaphone-fill"
            colorClass="success"
          />
        </div>
        <div className="col-6 col-md-3">
          <StatsCard
            title="Total Requests"
            value={tokens.length}
            icon="bi-clock-history"
            colorClass="info"
          />
        </div>
        <div className="col-6 col-md-3">
          <StatsCard
            title="Completed"
            value={completedCount}
            icon="bi-check-circle-fill"
            colorClass="success"
          />
        </div>
      </div>

      <div className="row g-4 mb-4">
        {/* Generate Digital Token Card */}
        <div className="col-lg-5">
          <div className="card sq-card h-100">
            <div className="card-header bg-white py-3">
              <h5 className="fw-bold mb-0">
                <i className="bi bi-plus-circle-fill text-primary me-2"></i>
                Generate Digital Token
              </h5>
            </div>
            <div className="card-body">
              <form onSubmit={handleGenerateToken}>
                <div className="row g-2 mb-3">
                  <div className="col-sm-7">
                    <label htmlFor="stuName" className="form-label fw-semibold small">
                      Student Name
                    </label>
                    <input
                      id="stuName"
                      type="text"
                      className="form-control"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-sm-5">
                    <label htmlFor="stuCollegeId" className="form-label fw-semibold small">
                      College ID
                    </label>
                    <input
                      id="stuCollegeId"
                      type="text"
                      className="form-control token-mono"
                      value={collegeId}
                      readOnly
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <label htmlFor="deptSelect" className="form-label fw-semibold small">
                    Select College Department
                  </label>
                  <select
                    id="deptSelect"
                    className="form-select"
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    required
                  >
                    {departments.map((dept) => (
                      <option key={dept._id} value={dept._id} disabled={!dept.isOpen}>
                        {dept.name} ({dept.code}) — {dept.stats?.waitingCount ?? 0} waiting
                        {!dept.isOpen ? ' [PAUSED]' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedDeptObj && (
                  <div className="bg-light rounded-3 p-3 mb-3 small">
                    <div className="d-flex justify-content-between mb-1">
                      <span className="text-muted">Counter Location:</span>
                      <span className="fw-semibold">{selectedDeptObj.counterNumber}</span>
                    </div>
                    <div className="d-flex justify-content-between mb-1">
                      <span className="text-muted">Currently Serving:</span>
                      <span className="fw-bold token-mono text-success">
                        {selectedDeptObj.stats?.currentlyServing || 'None'}
                      </span>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span className="text-muted">Estimated Wait Time:</span>
                      <span className="fw-bold text-primary">
                        ~{selectedDeptObj.stats?.estimatedWaitMinutes ?? 0} mins
                      </span>
                    </div>
                  </div>
                )}

                <div className="mb-3">
                  <label htmlFor="visitPurpose" className="form-label fw-semibold small">
                    Purpose of Visit
                  </label>
                  <input
                    id="visitPurpose"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Bonafide certificate collection"
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    required
                  />
                  <div className="d-flex flex-wrap gap-1 mt-2">
                    {QUICK_PURPOSES.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        className="btn btn-light btn-sm border text-muted py-0 px-2"
                        style={{ fontSize: '0.75rem' }}
                        onClick={() => setPurpose(preset)}
                      >
                        + {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary w-100 py-2 fw-semibold"
                  disabled={submitting || !selectedDeptObj?.isOpen}
                >
                  <i className="bi bi-ticket-perforated me-2"></i>
                  {submitting ? 'Generating Token...' : 'Generate Unique Token'}
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Active Queue Status Cards */}
        <div className="col-lg-7">
          <div className="card sq-card h-100">
            <div className="card-header bg-white py-3 d-flex justify-content-between align-items-center">
              <h5 className="fw-bold mb-0">
                <i className="bi bi-broadcast text-success me-2"></i>
                Your Active Queue Status
              </h5>
              <span className="badge bg-primary-subtle text-primary-emphasis">
                {activeTokens.length} Active
              </span>
            </div>
            <div className="card-body">
              {loading ? (
                <div className="text-center py-5">
                  <div className="spinner-border text-primary" role="status"></div>
                </div>
              ) : activeTokens.length === 0 ? (
                <div className="text-center py-5 text-muted">
                  <i className="bi bi-ticket-detailed fs-1 d-block mb-2 opacity-50"></i>
                  <h6 className="fw-semibold">No Active Tokens Right Now</h6>
                  <p className="small mb-0">
                    Use the form on the left to generate a digital token for any department.
                  </p>
                </div>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {activeTokens.map((tok) => (
                    <div
                      key={tok._id}
                      className={`p-3 rounded-4 border ${
                        tok.status === 'serving'
                          ? 'border-success bg-success-subtle bg-opacity-25'
                          : 'border-primary-subtle bg-light'
                      }`}
                    >
                      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                        <div>
                          <div className="text-muted small fw-semibold">
                            {tok.departmentName} • {tok.counterNumber}
                          </div>
                          <div className="token-display-lg text-primary">
                            {tok.tokenNumber}
                          </div>
                        </div>
                        <div className="d-flex flex-column align-items-end gap-2">
                          <StatusBadge status={tok.status} />
                          {tok.status === 'waiting' && (
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => handleCancelToken(tok._id, tok.tokenNumber)}
                            >
                              <i className="bi bi-x-circle me-1"></i>Cancel Token
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="small text-muted mb-3">
                        <strong>Purpose:</strong> {tok.purpose}
                      </div>

                      <div className="row g-2 text-center">
                        <div className="col-4">
                          <div className="bg-white rounded-3 p-2 border">
                            <div className="small text-muted">People Ahead</div>
                            <div className="fs-5 fw-bold text-dark">
                              {tok.status === 'serving' ? 0 : tok.peopleAhead}
                            </div>
                          </div>
                        </div>
                        <div className="col-4">
                          <div className="bg-white rounded-3 p-2 border">
                            <div className="small text-muted">Est. Wait</div>
                            <div className="fs-5 fw-bold text-primary">
                              {tok.status === 'serving'
                                ? 'Your Turn!'
                                : `${tok.estimatedWaitMinutes} min`}
                            </div>
                          </div>
                        </div>
                        <div className="col-4">
                          <div className="bg-white rounded-3 p-2 border">
                            <div className="small text-muted">Now Serving</div>
                            <div className="fs-5 fw-bold token-mono text-success">
                              {tok.currentlyServingToken || '---'}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Token History Table */}
      <div className="card sq-card">
        <div className="card-header bg-white py-3">
          <div className="row g-2 align-items-center">
            <div className="col-md-4">
              <h5 className="fw-bold mb-0">
                <i className="bi bi-clock-history text-primary me-2"></i>
                Token History
              </h5>
            </div>
            <div className="col-md-3">
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="Search token or purpose..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="col-md-3">
              <select
                className="form-select form-select-sm"
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
              >
                <option value="all">All Departments</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <select
                className="form-select form-select-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Statuses</option>
                <option value="waiting">Waiting</option>
                <option value="serving">Serving</option>
                <option value="completed">Completed</option>
                <option value="skipped">Skipped</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 sq-table">
            <thead>
              <tr>
                <th>Token</th>
                <th>Department</th>
                <th>Purpose</th>
                <th>Status</th>
                <th>Queue Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredHistory.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-4 text-muted">
                    No tokens match your filter criteria.
                  </td>
                </tr>
              ) : (
                filteredHistory.map((tok) => (
                  <tr key={tok._id}>
                    <td className="fw-bold token-mono text-primary">{tok.tokenNumber}</td>
                    <td>{tok.departmentName}</td>
                    <td className="small">{tok.purpose}</td>
                    <td>
                      <StatusBadge status={tok.status} />
                    </td>
                    <td className="small text-muted">{tok.queueDate}</td>
                    <td>
                      {tok.status === 'waiting' ? (
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          onClick={() => handleCancelToken(tok._id, tok.tokenNumber)}
                        >
                          Cancel
                        </button>
                      ) : (
                        <span className="text-muted small">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
