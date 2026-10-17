import React, { useState } from 'react';
import { Calendar, X, Sparkles } from 'lucide-react';

const AppointmentBanner = ({ onOpenAppointmentModal }) => {
  const [isVisible, setIsVisible] = useState(true);

  if (!isVisible) {
    // Reopen pill button when dismissed
    return (
      <button
        onClick={() => setIsVisible(true)}
        aria-label="Reopen appointment banner"
        style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          zIndex: 900,
          background: 'var(--gradient-primary)',
          color: '#fff',
          border: 'none',
          borderRadius: '999px',
          padding: '10px 18px',
          fontSize: '0.88rem',
          fontWeight: '600',
          cursor: 'pointer',
          boxShadow: 'var(--shadow-lg)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          animation: 'fadeIn 0.3s ease'
        }}
      >
        <Calendar size={18} />
        <span>Meet Principal</span>
      </button>
    );
  }

  return (
    <div
      className="appointment-banner"
      style={{
        position: 'fixed',
        bottom: '20px',
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'min(92%, 780px)',
        zIndex: 900,
        background: 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(8px)',
        border: '1px solid #CBD5E1',
        borderRadius: 'var(--radius-xl)',
        padding: '14px 20px',
        boxShadow: '0 12px 30px rgba(15, 23, 42, 0.15)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
        flexWrap: 'wrap',
        animation: 'slideUp 0.35s ease'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: '1 1 320px' }}>
        <div style={{
          width: '42px',
          height: '42px',
          background: 'var(--primary-blue-light)',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0
        }}>
          <Sparkles size={20} color="var(--primary-blue)" />
        </div>
        <div>
          <div style={{ fontWeight: '700', fontSize: '0.98rem', color: 'var(--deep-navy)' }}>
            Have Questions About Your Child's Education? Meet Our Principal.
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            In-person consultation Mon–Sun, 5:30 PM – 9:30 PM with Lekkala Venkateshulu (M.A., B.Ed.)
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
        <button
          className="btn btn-primary btn-sm"
          onClick={onOpenAppointmentModal}
        >
          <Calendar size={15} />
          <span>Book an Appointment</span>
        </button>
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => setIsVisible(false)}
          title="Dismiss banner"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};

export default AppointmentBanner;
