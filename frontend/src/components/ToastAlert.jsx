import React from 'react';

export default function ToastAlert({ alert, onClose }) {
  if (!alert || !alert.message) return null;

  const isError = alert.type === 'danger' || alert.type === 'error';
  const bsType = isError ? 'danger' : alert.type || 'success';
  const icon = isError
    ? 'bi-exclamation-triangle-fill'
    : bsType === 'info'
      ? 'bi-info-circle-fill'
      : 'bi-check-circle-fill';

  return (
    <div
      className={`alert alert-${bsType} alert-dismissible fade show d-flex align-items-center gap-2 shadow-sm`}
      role="alert"
    >
      <i className={`bi ${icon} fs-5`}></i>
      <div className="flex-grow-1 fw-medium">{alert.message}</div>
      {onClose && (
        <button
          type="button"
          className="btn-close"
          aria-label="Close"
          onClick={onClose}
        ></button>
      )}
    </div>
  );
}
