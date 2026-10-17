import React from 'react';

const LoadingSpinner = ({ label = 'Loading...', size = '40px' }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem', gap: '0.75rem' }}>
      <progress
        aria-label={label}
        className="loading-spinner"
        style={{ '--size': size }}
      />
      {label && <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>{label}</span>}
    </div>
  );
};

export default LoadingSpinner;
