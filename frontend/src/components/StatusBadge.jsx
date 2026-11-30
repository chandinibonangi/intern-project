import React from 'react';

const STATUS_CONFIG = {
  waiting: {
    label: 'Waiting',
    badgeClass: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
    icon: 'bi-hourglass-split',
  },
  serving: {
    label: 'Now Serving',
    badgeClass: 'bg-success text-white',
    icon: 'bi-megaphone-fill',
  },
  completed: {
    label: 'Completed',
    badgeClass: 'bg-primary-subtle text-primary-emphasis border border-primary-subtle',
    icon: 'bi-check-circle-fill',
  },
  skipped: {
    label: 'Skipped',
    badgeClass: 'bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle',
    icon: 'bi-skip-forward-fill',
  },
  cancelled: {
    label: 'Cancelled',
    badgeClass: 'bg-danger-subtle text-danger-emphasis border border-danger-subtle',
    icon: 'bi-x-circle-fill',
  },
};

export default function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || {
    label: status,
    badgeClass: 'bg-light text-dark',
    icon: 'bi-info-circle',
  };

  return (
    <span className={`badge rounded-pill px-2 py-1 fw-semibold ${cfg.badgeClass}`}>
      <i className={`bi ${cfg.icon} me-1`}></i>
      {cfg.label}
    </span>
  );
}
