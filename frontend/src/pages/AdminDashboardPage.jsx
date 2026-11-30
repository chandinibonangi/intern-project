import React, { useCallback, useEffect, useState } from 'react';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatsCard from '../components/StatsCard';
import StatusBadge from '../components/StatusBadge';
import ToastAlert from '../components/ToastAlert';

export default function AdminDashboardPage() {
  const { user } = useAuth();

  const [departments, setDepartments] = useState([]);
  const [tokens, setTokens] = useState([]);
  const [summary, setSummary] = useState({
    totalTokens: 0,
    waitingCount: 0,
    servingCount: 0,
    completedCount: 0,
  });

  // Filters for token table
  const [deptFilter, setDeptFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState(''); // empty = today, 'all' = all dates
  const [search, setSearch] = useState('');

  // Queue settings modal state
  const [editingDept, setEditingDept] = useState(null);
  const [deptForm, setDeptForm] = useState({
    isOpen: true,
    avgServiceMinutes: 5,
    counterNumber: '',
    announcement: '',
  });

  const [loading, setLoading] = useState(true);
  const [busyDeptId, setBusyDeptId] = useState(null);
  const [alert, setAlert] = useState(null);

  const loadAdminData = useCallback(async () => {
    try {
      const params = {
        departmentId: deptFilter,
        status: statusFilter,
        search: search.trim() || undefined,
        date: dateFilter || undefined,
      };
      const [deptRes, tokRes] = await Promise.all([
        api.get('/departments'),
        api.get('/tokens', { params }),
      ]);
      setDepartments(deptRes.data.departments || []);
      setTokens(tokRes.data.tokens || []);
      setSummary(tokRes.data.summary || {});
    } catch (err) {
      setAlert({
        type: 'danger',
        message: getApiErrorMessage(err, 'Unable to load admin queue data.'),
      });
    } finally {
      setLoading(false);
    }
  }, [deptFilter, statusFilter, dateFilter, search]);

  useEffect(() => {
    loadAdminData();
    const timer = setInterval(loadAdminData, 8000);
    return () => clearInterval(timer);
  }, [loadAdminData]);

  const handleCallNext = async (deptId) => {
    setAlert(null);
    setBusyDeptId(deptId);
    try {
      const res = await api.post(`/tokens/department/${deptId}/call-next`);
      setAlert({
        type: res.data.nowServing ? 'success' : 'info',
        message: res.data.message,
      });
      await loadAdminData();
    } catch (err) {
      setAlert({
        type: 'danger',
        message: getApiErrorMessage(err, 'Failed to call next token.'),
      });
    } finally {
      setBusyDeptId(null);
    }
  };

  const handleUpdateTokenStatus = async (tokenId, status) => {
    setAlert(null);
    try {
      const res = await api.patch(`/tokens/${tokenId}/status`, { status });
      setAlert({ type: 'success', message: res.data.message });
      await loadAdminData();
    } catch (err) {
      setAlert({
        type: 'danger',
        message: getApiErrorMessage(err, 'Could not update token status.'),
      });
    }
  };

  const openManageDept = (dept) => {
    setEditingDept(dept);
    setDeptForm({
      isOpen: dept.isOpen,
      avgServiceMinutes: dept.avgServiceMinutes,
      counterNumber: dept.counterNumber || '',
      announcement: dept.announcement || '',
    });
  };

  const handleSaveDeptSettings = async (e) => {
    e.preventDefault();
    if (!editingDept) return;

    try {
      const res = await api.patch(`/departments/${editingDept._id}`, {
        isOpen: deptForm.isOpen,
        avgServiceMinutes: Number(deptForm.avgServiceMinutes),
        counterNumber: deptForm.counterNumber,
        announcement: deptForm.announcement,
      });
      setAlert({ type: 'success', message: res.data.message });
      setEditingDept(null);
      await loadAdminData();
    } catch (err) {
      setAlert({
        type: 'danger',
        message: getApiErrorMessage(err, 'Failed to update department queue info.'),
      });
    }
  };

  return (
    <div className="container py-4">
      {/* Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h3 className="fw-bold mb-1">
            <i className="bi bi-speedometer2 text-primary me-2"></i>
            Admin Queue Control Dashboard
          </h3>
          <p className="text-muted small mb-0">
            Signed in as <strong>{user?.name}</strong> ({user?.adminId}) • Manage all 5 department queues
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline-primary btn-sm fw-semibold"
          onClick={loadAdminData}
        >
          <i className="bi bi-arrow-clockwise me-1"></i>Refresh Data
        </button>
      </div>

      <ToastAlert alert={alert} onClose={() => setAlert(null)} />

      {/* Summary Cards */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <StatsCard
            title="Total Tokens"
            value={summary.totalTokens ?? 0}
            subtitle="Generated today"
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
        <div className="col-6 col-md-6 col-lg-3">
          <StatsCard
            title="Waiting Students"
            value={summary.waitingCount ?? 0}
            subtitle="Pending in queues"
            icon="bi-hourglass-split"
            colorClass="warning"
          />
        </div>
        <div className="col-6 col-md-6 col-lg-3">
          <StatsCard
            title="Completed Tokens"
            value={summary.completedCount ?? 0}
            subtitle="Served today"
            icon="bi-check-circle-fill"
            colorClass="info"
          />
        </div>
      </div>

      {/* Department-Wise Queue Controls */}
      <h5 className="fw-bold mb-3">Department-Wise Queue Controls</h5>
      <div className="row g-3 mb-4">
        {departments.map((dept) => {
          const stats = dept.stats || {};
          const servingTokenObj = tokens.find(
            (t) => t.department === dept._id && t.status === 'serving'
          );

          return (
            <div key={dept._id} className="col-md-6 col-xl-4">
              <div className="card sq-card h-100">
                <div className="card-header bg-white d-flex justify-content-between align-items-center py-3">
                  <div>
                    <h6 className="fw-bold mb-0">{dept.name}</h6>
                    <small className="text-muted">
                      {dept.counterNumber} • {dept.avgServiceMinutes} min/token
                    </small>
                  </div>
                  <span
                    className={`badge rounded-pill ${
                      dept.isOpen ? 'bg-success' : 'bg-danger'
                    }`}
                  >
                    {dept.isOpen ? 'Open' : 'Paused'}
                  </span>
                </div>

                <div className="card-body d-flex flex-column">
                  <div className="row g-2 text-center mb-3">
                    <div className="col-4">
                      <div className="p-2 rounded bg-light">
                        <div className="small text-muted">Serving</div>
                        <div className="fw-bold token-mono text-success">
                          {stats.currentlyServing || '---'}
                        </div>
                      </div>
                    </div>
                    <div className="col-4">
                      <div className="p-2 rounded bg-light">
                        <div className="small text-muted">Waiting</div>
                        <div className="fw-bold">{stats.waitingCount ?? 0}</div>
                      </div>
                    </div>
                    <div className="col-4">
                      <div className="p-2 rounded bg-light">
                        <div className="small text-muted">Next</div>
                        <div className="fw-bold token-mono text-primary">
                          {stats.nextWaitingToken || '---'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {stats.currentlyServingStudent && (
                    <div className="small bg-success-subtle text-success-emphasis rounded p-2 mb-3">
                      Serving: <strong>{stats.currentlyServingStudent}</strong> ({stats.currentlyServing})
                    </div>
                  )}

                  <div className="mt-auto d-flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm flex-grow-1 fw-semibold"
                      disabled={busyDeptId === dept._id}
                      onClick={() => handleCallNext(dept._id)}
                    >
                      <i className="bi bi-megaphone me-1"></i>
                      {busyDeptId === dept._id ? 'Calling...' : 'Call Next Token'}
                    </button>

                    {servingTokenObj && (
                      <>
                        <button
                          type="button"
                          className="btn btn-success btn-sm"
                          title="Mark current token completed"
                          onClick={() =>
                            handleUpdateTokenStatus(servingTokenObj._id, 'completed')
                          }
                        >
                          <i className="bi bi-check-lg"></i>
                        </button>
                        <button
                          type="button"
                          className="btn btn-warning btn-sm"
                          title="Skip current token"
                          onClick={() =>
                            handleUpdateTokenStatus(servingTokenObj._id, 'skipped')
                          }
                        >
                          <i className="bi bi-skip-forward-fill"></i>
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm"
                      title="Manage Queue Settings"
                      onClick={() => openManageDept(dept)}
                    >
                      <i className="bi bi-sliders"></i>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Inline Queue Settings Editor Panel */}
      {editingDept && (
        <div className="card sq-card border-primary mb-4">
          <div className="card-header bg-primary text-white d-flex justify-content-between align-items-center">
            <h6 className="fw-bold mb-0">
              <i className="bi bi-sliders me-2"></i>
              Manage Queue Information: {editingDept.name}
            </h6>
            <button
              type="button"
              className="btn-close btn-close-white"
              onClick={() => setEditingDept(null)}
            ></button>
          </div>
          <div className="card-body">
            <form onSubmit={handleSaveDeptSettings}>
              <div className="row g-3">
                <div className="col-md-3">
                  <label className="form-label fw-semibold small">Queue Status</label>
                  <select
                    className="form-select"
                    value={deptForm.isOpen ? 'open' : 'paused'}
                    onChange={(e) =>
                      setDeptForm({ ...deptForm, isOpen: e.target.value === 'open' })
                    }
                  >
                    <option value="open">Open (Accepting Tokens)</option>
                    <option value="paused">Paused (Closed Temporarily)</option>
                  </select>
                </div>
                <div className="col-md-3">
                  <label className="form-label fw-semibold small">
                    Avg Service Time (mins)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    className="form-control"
                    value={deptForm.avgServiceMinutes}
                    onChange={(e) =>
                      setDeptForm({ ...deptForm, avgServiceMinutes: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="col-md-3">
                  <label className="form-label fw-semibold small">Counter Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={deptForm.counterNumber}
                    onChange={(e) =>
                      setDeptForm({ ...deptForm, counterNumber: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="col-md-3">
                  <label className="form-label fw-semibold small">Notice / Announcement</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Optional notice for students"
                    value={deptForm.announcement}
                    onChange={(e) =>
                      setDeptForm({ ...deptForm, announcement: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="mt-3 d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-light border"
                  onClick={() => setEditingDept(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary fw-semibold">
                  Save Queue Settings
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* All Tokens Management Table */}
      <div className="card sq-card">
        <div className="card-header bg-white py-3">
          <div className="row g-2 align-items-center mb-2">
            <div className="col-md-4">
              <h5 className="fw-bold mb-0">
                <i className="bi bi-list-check text-primary me-2"></i>
                All Generated Tokens
              </h5>
            </div>
            <div className="col-md-3">
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="Search token, student, ID..."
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
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
              >
                <option value="">Today</option>
                <option value="all">All Dates</option>
              </select>
            </div>
          </div>

          <div className="d-flex flex-wrap gap-1">
            {[
              { id: 'all', label: 'All' },
              { id: 'pending', label: 'Pending (Waiting / Serving)' },
              { id: 'waiting', label: 'Waiting Only' },
              { id: 'serving', label: 'Serving' },
              { id: 'completed', label: 'Completed' },
              { id: 'skipped', label: 'Skipped' },
              { id: 'cancelled', label: 'Cancelled' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`btn btn-sm ${
                  statusFilter === tab.id ? 'btn-primary' : 'btn-outline-secondary'
                }`}
                onClick={() => setStatusFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 sq-table">
            <thead>
              <tr>
                <th>Token</th>
                <th>Student</th>
                <th>College ID</th>
                <th>Department</th>
                <th>Purpose</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center py-4">
                    <div className="spinner-border spinner-border-sm text-primary me-2"></div>
                    Loading tokens...
                  </td>
                </tr>
              ) : tokens.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-4 text-muted">
                    No tokens found matching the current filters.
                  </td>
                </tr>
              ) : (
                tokens.map((tok) => (
                  <tr key={tok._id}>
                    <td className="fw-bold token-mono text-primary">{tok.tokenNumber}</td>
                    <td className="fw-semibold">{tok.studentName}</td>
                    <td className="token-mono small">{tok.collegeId}</td>
                    <td className="small">{tok.departmentName}</td>
                    <td className="small text-muted">{tok.purpose}</td>
                    <td>
                      <StatusBadge status={tok.status} />
                    </td>
                    <td>
                      <div className="d-flex flex-wrap gap-1">
                        {tok.status === 'waiting' && (
                          <>
                            <button
                              type="button"
                              className="btn btn-outline-primary btn-sm"
                              onClick={() => handleUpdateTokenStatus(tok._id, 'serving')}
                            >
                              Serve
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-warning btn-sm"
                              onClick={() => handleUpdateTokenStatus(tok._id, 'skipped')}
                            >
                              Skip
                            </button>
                          </>
                        )}
                        {tok.status === 'serving' && (
                          <>
                            <button
                              type="button"
                              className="btn btn-success btn-sm"
                              onClick={() => handleUpdateTokenStatus(tok._id, 'completed')}
                            >
                              Complete
                            </button>
                            <button
                              type="button"
                              className="btn btn-warning btn-sm"
                              onClick={() => handleUpdateTokenStatus(tok._id, 'skipped')}
                            >
                              Skip
                            </button>
                          </>
                        )}
                        {tok.status === 'skipped' && (
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm"
                            onClick={() => handleUpdateTokenStatus(tok._id, 'waiting')}
                          >
                            Re-queue
                          </button>
                        )}
                        {(tok.status === 'completed' || tok.status === 'cancelled') && (
                          <span className="text-muted small">—</span>
                        )}
                      </div>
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
