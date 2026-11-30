import React, { useEffect, useMemo, useState } from 'react';
import api, { getApiErrorMessage } from '../services/api';
import StatsCard from '../components/StatsCard';
import ToastAlert from '../components/ToastAlert';

export default function QueueDisplayPage() {
  const [board, setBoard] = useState({ summary: {}, departmentQueues: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedCode, setSelectedCode] = useState('ALL');
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadBoard = async () => {
    try {
      const res = await api.get('/tokens/queue-board');
      setBoard({
        summary: res.data.summary || {},
        departmentQueues: res.data.departmentQueues || [],
      });
      setLastUpdated(new Date());
      setError('');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to refresh live queue board.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBoard();
    const timer = setInterval(loadBoard, 5000);
    return () => clearInterval(timer);
  }, []);

  const filteredQueues = useMemo(() => {
    return board.departmentQueues.filter((item) => {
      const matchesDept =
        selectedCode === 'ALL' || item.department.code === selectedCode;
      if (!matchesDept) return false;

      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      const inDept = item.department.name.toLowerCase().includes(q);
      const inServing =
        item.currentlyServing?.tokenNumber?.toLowerCase().includes(q) ||
        item.currentlyServing?.studentName?.toLowerCase().includes(q);
      const inUpcoming = item.upcomingTokens.some(
        (t) =>
          t.tokenNumber.toLowerCase().includes(q) ||
          t.studentName.toLowerCase().includes(q)
      );
      return inDept || inServing || inUpcoming;
    });
  }, [board.departmentQueues, search, selectedCode]);

  const { summary } = board;

  return (
    <div className="container py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <span className="sq-live-dot"></span>
            <span className="text-success fw-semibold small text-uppercase">
              Live Queue Status Display
            </span>
          </div>
          <h2 className="fw-bold mb-0">Campus Digital Token Display Board</h2>
          <p className="text-muted small mb-0">
            Auto-refreshes every 5 seconds
            {lastUpdated && ` • Last updated: ${lastUpdated.toLocaleTimeString()}`}
          </p>
        </div>

        <button
          type="button"
          className="btn btn-outline-primary btn-sm fw-semibold"
          onClick={loadBoard}
        >
          <i className="bi bi-arrow-clockwise me-1"></i>Refresh Now
        </button>
      </div>

      {error && (
        <ToastAlert alert={{ type: 'danger', message: error }} onClose={() => setError('')} />
      )}

      {/* Top Summary */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <StatsCard
            title="Total Tokens"
            value={summary.totalTokens ?? 0}
            icon="bi-ticket-perforated-fill"
            colorClass="primary"
          />
        </div>
        <div className="col-6 col-lg-3">
          <StatsCard
            title="Now Serving"
            value={summary.servingCount ?? 0}
            icon="bi-broadcast"
            colorClass="success"
          />
        </div>
        <div className="col-6 col-lg-3">
          <StatsCard
            title="Waiting"
            value={summary.waitingCount ?? 0}
            icon="bi-hourglass-split"
            colorClass="warning"
          />
        </div>
        <div className="col-6 col-lg-3">
          <StatsCard
            title="Completed"
            value={summary.completedCount ?? 0}
            icon="bi-check-circle-fill"
            colorClass="info"
          />
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="card sq-card mb-4">
        <div className="card-body">
          <div className="row g-2 align-items-center">
            <div className="col-md-6">
              <div className="input-group">
                <span className="input-group-text bg-white">
                  <i className="bi bi-search text-muted"></i>
                </span>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search token number (e.g. EXM-002), student, or department..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
            <div className="col-md-6 d-flex flex-wrap gap-1 justify-content-md-end">
              <button
                type="button"
                className={`btn btn-sm ${selectedCode === 'ALL' ? 'btn-primary' : 'btn-outline-secondary'}`}
                onClick={() => setSelectedCode('ALL')}
              >
                All Departments
              </button>
              {board.departmentQueues.map((q) => (
                <button
                  key={q.department._id}
                  type="button"
                  className={`btn btn-sm ${
                    selectedCode === q.department.code ? 'btn-primary' : 'btn-outline-secondary'
                  }`}
                  onClick={() => setSelectedCode(q.department.code)}
                >
                  {q.department.code}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status"></div>
          <p className="text-muted mt-2">Loading live queue board...</p>
        </div>
      ) : filteredQueues.length === 0 ? (
        <div className="card sq-card p-5 text-center text-muted">
          <i className="bi bi-search fs-1 mb-2"></i>
          <p className="mb-0">No matching queues or tokens found.</p>
        </div>
      ) : (
        <div className="row g-3">
          {filteredQueues.map((item) => (
            <div key={item.department._id} className="col-md-6 col-xl-4">
              <div className="card sq-card h-100">
                <div className="card-header bg-white d-flex justify-content-between align-items-center py-3">
                  <div>
                    <h5 className="fw-bold mb-0">{item.department.name}</h5>
                    <small className="text-muted">{item.department.counterNumber}</small>
                  </div>
                  <span
                    className={`badge rounded-pill ${
                      item.department.isOpen ? 'bg-success' : 'bg-danger'
                    }`}
                  >
                    {item.department.isOpen ? 'OPEN' : 'PAUSED'}
                  </span>
                </div>

                <div className="card-body">
                  {/* Currently Serving Box */}
                  <div
                    className={`p-3 rounded-3 text-center mb-3 ${
                      item.currentlyServing
                        ? 'bg-success-subtle border border-success-subtle'
                        : 'bg-light border'
                    }`}
                  >
                    <div className="small text-uppercase fw-bold text-muted mb-1">
                      Currently Serving
                    </div>
                    {item.currentlyServing ? (
                      <>
                        <div className="token-display-lg text-success">
                          {item.currentlyServing.tokenNumber}
                        </div>
                        <div className="small fw-semibold text-dark mt-1">
                          {item.currentlyServing.studentName}
                        </div>
                      </>
                    ) : (
                      <div className="fs-5 fw-semibold text-muted py-2">
                        No Active Token
                      </div>
                    )}
                  </div>

                  {/* Queue Counts */}
                  <div className="d-flex justify-content-between text-center bg-light rounded-3 p-2 mb-3 small">
                    <div className="flex-fill">
                      <div className="text-muted">Waiting</div>
                      <div className="fw-bold fs-6">{item.waitingCount}</div>
                    </div>
                    <div className="border-start flex-fill">
                      <div className="text-muted">Est. Wait</div>
                      <div className="fw-bold fs-6 text-primary">
                        {item.estimatedWaitMinutes} min
                      </div>
                    </div>
                    <div className="border-start flex-fill">
                      <div className="text-muted">Completed</div>
                      <div className="fw-bold fs-6 text-success">{item.completedCount}</div>
                    </div>
                  </div>

                  {/* Up Next List */}
                  <h6 className="small text-uppercase fw-bold text-muted mb-2">
                    Up Next in Queue
                  </h6>
                  {item.upcomingTokens.length === 0 ? (
                    <p className="small text-muted mb-0">Queue is currently empty.</p>
                  ) : (
                    <div className="d-flex flex-wrap gap-2">
                      {item.upcomingTokens.map((tok, idx) => (
                        <span
                          key={tok._id}
                          className={`badge px-2 py-2 token-mono ${
                            idx === 0
                              ? 'bg-warning-subtle text-warning-emphasis border border-warning'
                              : 'bg-light text-dark border'
                          }`}
                        >
                          {tok.tokenNumber}
                          {idx === 0 && ' (Next)'}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
