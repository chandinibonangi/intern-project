import React from 'react';

export default function DepartmentCard({ department, onSelect, actionLabel }) {
  const stats = department.stats || {};

  return (
    <div className="card sq-card sq-card-hover h-100">
      <div className="card-body d-flex flex-column">
        <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
          <div className="d-flex align-items-center gap-2">
            <div className="sq-stat-icon bg-primary bg-opacity-10 text-primary" style={{ width: 42, height: 42, fontSize: '1.15rem' }}>
              <i className={`bi ${department.icon || 'bi-building'}`}></i>
            </div>
            <div>
              <h6 className="fw-bold mb-0">{department.name}</h6>
              <small className="text-muted">
                Code: <span className="token-mono fw-semibold">{department.code}</span> • {department.counterNumber}
              </small>
            </div>
          </div>
          <span
            className={`badge rounded-pill ${
              department.isOpen ? 'bg-success-subtle text-success-emphasis' : 'bg-danger-subtle text-danger-emphasis'
            }`}
          >
            {department.isOpen ? 'Open' : 'Paused'}
          </span>
        </div>

        <p className="text-muted small mb-3">{department.description}</p>

        <div className="row g-2 text-center mb-3 mt-auto">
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
              <div className="fw-bold text-dark">{stats.waitingCount ?? 0}</div>
            </div>
          </div>
          <div className="col-4">
            <div className="p-2 rounded bg-light">
              <div className="small text-muted">Est. Wait</div>
              <div className="fw-bold text-primary">{stats.estimatedWaitMinutes ?? 0}m</div>
            </div>
          </div>
        </div>

        {department.announcement && (
          <div className="small text-muted bg-info-subtle bg-opacity-25 rounded px-2 py-1 mb-3">
            <i className="bi bi-info-circle me-1 text-info"></i>
            {department.announcement}
          </div>
        )}

        {onSelect && (
          <button
            type="button"
            className="btn btn-outline-primary btn-sm w-100 fw-semibold"
            disabled={!department.isOpen}
            onClick={() => onSelect(department)}
          >
            <i className="bi bi-plus-circle me-1"></i>
            {department.isOpen ? actionLabel || 'Generate Token Here' : 'Queue Currently Paused'}
          </button>
        )}
      </div>
    </div>
  );
}
