import React from 'react';

export default function StatsCard({ title, value, subtitle, icon, colorClass = 'primary' }) {
  return (
    <div className="card sq-card sq-card-hover h-100">
      <div className="card-body d-flex align-items-center justify-content-between gap-3">
        <div>
          <p className="text-muted small fw-semibold text-uppercase mb-1">{title}</p>
          <h3 className="fw-bold mb-1">{value}</h3>
          {subtitle && <p className="text-muted small mb-0">{subtitle}</p>}
        </div>
        <div className={`sq-stat-icon bg-${colorClass} bg-opacity-10 text-${colorClass}`}>
          <i className={`bi ${icon}`}></i>
        </div>
      </div>
    </div>
  );
}
