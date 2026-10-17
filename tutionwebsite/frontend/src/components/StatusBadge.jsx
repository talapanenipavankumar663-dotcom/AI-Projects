import React from 'react';

const StatusBadge = ({ status }) => {
  if (!status) return null;

  const s = status.toUpperCase();
  let type = 'info';

  if (['PRESENT', 'PAID', 'CONFIRMED', 'APPROVED', 'ACTIVE', 'COMPLETED'].includes(s)) {
    type = 'success';
  } else if (['ABSENT', 'FAILED', 'CANCELLED', 'REJECTED', 'OVERDUE', 'TERMINATED'].includes(s)) {
    type = 'danger';
  } else if (['PENDING', 'LATE', 'PARTIALLY_PAID', 'ON_LEAVE', 'HALF_DAY'].includes(s)) {
    type = 'warning';
  } else if (['APPROVED_LEAVE', 'SCHEDULED', 'UPCOMING', 'SUBMITTED', 'GRADED'].includes(s)) {
    type = 'info';
  }

  const formatText = (txt) => {
    return txt.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  };

  return (
    <span className={`badge badge-${type}`}>
      {formatText(status)}
    </span>
  );
};

export default StatusBadge;
