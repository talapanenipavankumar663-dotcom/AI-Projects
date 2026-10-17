import React, { useState, useEffect } from 'react';
import { X, Calendar, Clock, CheckCircle, AlertCircle, User, Phone, Mail, MapPin } from 'lucide-react';
import { appointmentsApi } from '../api';
import LoadingSpinner from './LoadingSpinner';

const AppointmentModal = ({ isOpen, onClose }) => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const defaultDateStr = tomorrow.toISOString().split('T')[0];

  const initialForm = {
    parent_name: '',
    student_name: '',
    parent_email: '',
    parent_phone: '',
    student_gender: 'PREFER_NOT_TO_SAY',
    class_to_join: 10,
    student_age: 15,
    address: '',
    appointment_date: defaultDateStr,
    slot: null, // { slot_start, slot_end }
    reason_or_doubt: '',
    additional_message: '',
    privacy_consent: false,
  };

  const [formData, setFormData] = useState(initialForm);
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  // Fetch available slots when appointment_date changes
  useEffect(() => {
    if (!isOpen || !formData.appointment_date) return;

    const loadSlots = async () => {
      try {
        setLoadingSlots(true);
        setErrorMsg('');
        const res = await appointmentsApi.getSlots(formData.appointment_date);
        setSlots(res.data);
        // Select first available slot by default if not set
        const firstAvailable = res.data.find(s => !s.is_booked);
        if (firstAvailable && (!formData.slot || formData.slot.is_booked)) {
          setFormData(prev => ({ ...prev, slot: firstAvailable }));
        }
      } catch (err) {
        console.error('Failed to load slots:', err);
      } finally {
        setLoadingSlots(false);
      }
    };

    loadSlots();
  }, [isOpen, formData.appointment_date]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!formData.slot) {
      setErrorMsg('Please select a preferred appointment time slot.');
      return;
    }

    if (!formData.privacy_consent) {
      setErrorMsg('You must agree to the privacy consent to submit an appointment request.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        parent_name: formData.parent_name,
        student_name: formData.student_name,
        parent_email: formData.parent_email,
        parent_phone: formData.parent_phone,
        student_gender: formData.student_gender,
        class_to_join: Number(formData.class_to_join),
        student_age: Number(formData.student_age),
        address: formData.address,
        appointment_date: formData.appointment_date,
        slot_start: formData.slot.slot_start,
        slot_end: formData.slot.slot_end,
        reason_or_doubt: formData.reason_or_doubt,
        additional_message: formData.additional_message,
        privacy_consent: formData.privacy_consent,
      };

      const res = await appointmentsApi.book(payload);
      setConfirmation(res.data);
    } catch (err) {
      console.error('Booking error:', err);
      if (err.response && err.response.data) {
        const d = err.response.data;
        const msg = typeof d === 'string' ? d : (d.slot || d.error || Object.values(d).flat().join(' '));
        setErrorMsg(msg || 'Failed to submit appointment. Please check the fields.');
      } else {
        setErrorMsg('Network error. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setFormData(initialForm);
    setConfirmation(null);
    setErrorMsg('');
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-content" style={{ maxWidth: '680px' }} role="dialog" aria-modal="true" aria-labelledby="modal-title">
        {/* Header */}
        <div className="modal-header">
          <div>
            <h3 id="modal-title" style={{ fontSize: '1.25rem', color: 'var(--deep-navy)' }}>
              {confirmation ? 'Appointment Confirmed' : 'Book an Appointment with Principal'}
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Meet Lekkala Venkateshulu (M.A., B.Ed., 20 Years Experience)
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close appointment modal"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-muted)',
              padding: '8px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="modal-body">
          {confirmation ? (
            /* Confirmation Screen */
            <div style={{ textAlign: 'center', padding: '1rem 0.5rem' }}>
              <div style={{
                width: '64px',
                height: '64px',
                background: 'var(--badge-success-bg)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1.25rem auto'
              }}>
                <CheckCircle size={36} color="var(--badge-success)" />
              </div>

              <h3 style={{ fontSize: '1.35rem', color: 'var(--deep-navy)', marginBottom: '0.5rem' }}>
                Appointment Request Received!
              </h3>

              <div style={{
                background: 'var(--main-bg)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-lg)',
                padding: '1.25rem',
                margin: '1.25rem 0',
                textAlign: 'left'
              }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', fontSize: '0.9rem' }}>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.8rem' }}>Booking Reference:</span>
                    <strong style={{ color: 'var(--primary-blue)', fontSize: '1.1rem' }}>
                      {confirmation.reference_number}
                    </strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.8rem' }}>Date:</span>
                    <strong>{formData.appointment_date}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.8rem' }}>Time Slot:</span>
                    <strong>{formData.slot?.label}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.8rem' }}>Student & Grade:</span>
                    <strong>{formData.student_name} (Class {formData.class_to_join})</strong>
                  </div>
                </div>

                <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)', fontSize: '0.85rem', color: 'var(--text-main)' }}>
                  <strong>Location:</strong> Sri Pragna Tuition Center, Near Sai Baba Temple, JNTUA Main Gate, Ananthapur.
                </div>
              </div>

              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: '1.5', marginBottom: '1.5rem' }}>
                An acknowledgement email with reference number has been sent to <strong>{formData.parent_email}</strong>.
                Our principal looks forward to guiding your child's academic journey.
              </p>

              <blockquote style={{
                fontStyle: 'italic',
                fontSize: '0.85rem',
                color: 'var(--primary-blue)',
                padding: '0.75rem',
                background: 'var(--primary-blue-light)',
                borderRadius: 'var(--radius-md)',
                marginBottom: '1rem'
              }}>
                "Education is not just about marks; it is about building knowledge, confidence, character, and a brighter future."
              </blockquote>

              <button className="btn btn-primary" onClick={handleReset} style={{ width: '100%', maxWidth: '280px' }}>
                Done
              </button>
            </div>
          ) : (
            /* Booking Form */
            <form onSubmit={handleSubmit}>
              {errorMsg && (
                <div style={{
                  padding: '0.85rem 1rem',
                  background: 'var(--badge-danger-bg)',
                  border: '1px solid rgba(220, 38, 38, 0.2)',
                  borderRadius: 'var(--radius-md)',
                  color: 'var(--badge-danger)',
                  fontSize: '0.9rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  marginBottom: '1.25rem'
                }}>
                  <AlertCircle size={18} style={{ flexShrink: 0 }} />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Grid 2 Columns on Desktop */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
                {/* Parent Name */}
                <div className="form-group">
                  <label className="form-label" htmlFor="parent_name">Parent / Guardian Full Name *</label>
                  <input
                    id="parent_name"
                    type="text"
                    required
                    className="form-control"
                    placeholder="e.g. Srinivasa Reddy"
                    value={formData.parent_name}
                    onChange={e => setFormData({ ...formData, parent_name: e.target.value })}
                  />
                </div>

                {/* Student Name */}
                <div className="form-group">
                  <label className="form-label" htmlFor="student_name">Student Full Name *</label>
                  <input
                    id="student_name"
                    type="text"
                    required
                    className="form-control"
                    placeholder="e.g. Sai Krishna Reddy"
                    value={formData.student_name}
                    onChange={e => setFormData({ ...formData, student_name: e.target.value })}
                  />
                </div>

                {/* Parent Email */}
                <div className="form-group">
                  <label className="form-label" htmlFor="parent_email">Parent Email Address *</label>
                  <input
                    id="parent_email"
                    type="email"
                    required
                    className="form-control"
                    placeholder="e.g. parent@example.com"
                    value={formData.parent_email}
                    onChange={e => setFormData({ ...formData, parent_email: e.target.value })}
                  />
                  <span className="form-hint">Confirmation & reminders will be sent here.</span>
                </div>

                {/* Parent Phone */}
                <div className="form-group">
                  <label className="form-label" htmlFor="parent_phone">Parent Phone Number *</label>
                  <input
                    id="parent_phone"
                    type="tel"
                    required
                    className="form-control"
                    placeholder="e.g. 98480 12345"
                    value={formData.parent_phone}
                    onChange={e => setFormData({ ...formData, parent_phone: e.target.value })}
                  />
                </div>

                {/* Student Gender */}
                <div className="form-group">
                  <label className="form-label" htmlFor="student_gender">Student Gender *</label>
                  <select
                    id="student_gender"
                    className="form-select"
                    value={formData.student_gender}
                    onChange={e => setFormData({ ...formData, student_gender: e.target.value })}
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
                  </select>
                </div>

                {/* Class to Join */}
                <div className="form-group">
                  <label className="form-label" htmlFor="class_to_join">Class / Grade to Join *</label>
                  <select
                    id="class_to_join"
                    className="form-select"
                    value={formData.class_to_join}
                    onChange={e => setFormData({ ...formData, class_to_join: Number(e.target.value) })}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(grade => (
                      <option key={grade} value={grade}>Class {grade}</option>
                    ))}
                  </select>
                </div>

                {/* Student Age */}
                <div className="form-group">
                  <label className="form-label" htmlFor="student_age">Student Age (Years) *</label>
                  <input
                    id="student_age"
                    type="number"
                    min="5"
                    max="18"
                    required
                    className="form-control"
                    value={formData.student_age}
                    onChange={e => setFormData({ ...formData, student_age: Number(e.target.value) })}
                  />
                </div>

                {/* Preferred Appointment Date */}
                <div className="form-group">
                  <label className="form-label" htmlFor="appointment_date">Preferred Date *</label>
                  <input
                    id="appointment_date"
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    required
                    className="form-control"
                    value={formData.appointment_date}
                    onChange={e => setFormData({ ...formData, appointment_date: e.target.value })}
                  />
                  <span className="form-hint">Appointments available Mon–Sun</span>
                </div>
              </div>

              {/* Full Address */}
              <div className="form-group">
                <label className="form-label" htmlFor="address">Residential Address *</label>
                <input
                  id="address"
                  type="text"
                  required
                  className="form-control"
                  placeholder="e.g. Near Sai Baba Temple, JNTUA Road, Ananthapur"
                  value={formData.address}
                  onChange={e => setFormData({ ...formData, address: e.target.value })}
                />
              </div>

              {/* Time Slots (5:30 PM to 9:30 PM) */}
              <div className="form-group">
                <label className="form-label">
                  Available Time Slot (5:30 PM – 9:30 PM) *
                </label>
                {loadingSlots ? (
                  <div style={{ padding: '1rem', textAlign: 'center' }}>
                    <LoadingSpinner label="Checking slot capacity..." size="28px" />
                  </div>
                ) : (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
                    gap: '0.5rem',
                    marginTop: '0.25rem'
                  }}>
                    {slots.map((slot) => {
                      const isSelected = formData.slot?.id === slot.id;
                      const isBooked = slot.is_booked;

                      return (
                        <button
                          key={slot.id}
                          type="button"
                          disabled={isBooked}
                          onClick={() => setFormData({ ...formData, slot })}
                          style={{
                            padding: '0.5rem',
                            fontSize: '0.8rem',
                            fontWeight: isSelected ? '700' : '500',
                            borderRadius: 'var(--radius-md)',
                            border: isSelected ? '2px solid var(--primary-blue)' : '1px solid var(--border-color)',
                            background: isBooked ? '#F1F5F9' : (isSelected ? 'var(--primary-blue-light)' : 'var(--card-bg)'),
                            color: isBooked ? 'var(--text-light)' : (isSelected ? 'var(--primary-blue)' : 'var(--deep-navy)'),
                            cursor: isBooked ? 'not-allowed' : 'pointer',
                            transition: 'all 0.15s ease',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '2px'
                          }}
                        >
                          <span>{slot.label}</span>
                          <span style={{ fontSize: '0.68rem', color: isBooked ? 'var(--badge-danger)' : 'var(--badge-success)' }}>
                            {isBooked ? 'Full' : 'Available'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Reason or Doubt */}
              <div className="form-group">
                <label className="form-label" htmlFor="reason_or_doubt">Reason for Appointment or Academic Doubt *</label>
                <textarea
                  id="reason_or_doubt"
                  required
                  className="form-textarea"
                  placeholder="e.g. Need guidance for 10th board preparation, strengthening mathematics foundation, and inquiry regarding weekend practical experiment sessions."
                  value={formData.reason_or_doubt}
                  onChange={e => setFormData({ ...formData, reason_or_doubt: e.target.value })}
                />
              </div>

              {/* Additional Message */}
              <div className="form-group">
                <label className="form-label" htmlFor="additional_message">Optional Additional Message</label>
                <input
                  id="additional_message"
                  type="text"
                  className="form-control"
                  placeholder="Any specific questions or prior school details..."
                  value={formData.additional_message}
                  onChange={e => setFormData({ ...formData, additional_message: e.target.value })}
                />
              </div>

              {/* Privacy Consent Checkbox */}
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', margin: '1rem 0' }}>
                <input
                  id="privacy_consent"
                  type="checkbox"
                  required
                  checked={formData.privacy_consent}
                  onChange={e => setFormData({ ...formData, privacy_consent: e.target.checked })}
                  style={{ width: '18px', height: '18px', marginTop: '2px', accentColor: 'var(--primary-blue)', cursor: 'pointer' }}
                />
                <label htmlFor="privacy_consent" style={{ fontSize: '0.82rem', color: 'var(--text-muted)', cursor: 'pointer' }}>
                  I consent to Sri Pragna Tuition Center contacting me via email and phone regarding my appointment and academic inquiries.
                </label>
              </div>

              {/* Submit Buttons */}
              <div className="modal-footer" style={{ margin: '0 -1.5rem -1.5rem -1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting || !formData.slot}>
                  {submitting ? 'Submitting...' : 'Confirm Appointment Request'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default AppointmentModal;
