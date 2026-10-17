import React, { useState } from 'react';
import { X, CheckCircle, AlertCircle, BookOpen } from 'lucide-react';
import { studentsApi } from '../api';

const EnrollmentModal = ({ isOpen, onClose, preselectedClass = 10, preselectedCourseTitle = '' }) => {
  const [formData, setFormData] = useState({
    parent_name: '',
    student_name: '',
    email: '',
    phone: '',
    gender: 'PREFER_NOT_TO_SAY',
    grade_requested: preselectedClass,
    student_age: 14,
    address: '',
    previous_school: '',
    reason_for_joining: preselectedCourseTitle ? `Interested in ${preselectedCourseTitle}` : '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successData, setSuccessData] = useState(null);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      setSubmitting(true);
      const res = await studentsApi.submitEnrollment(formData);
      setSuccessData(res.data);
    } catch (err) {
      console.error('Enrollment submission error:', err);
      setErrorMsg('Failed to submit enrollment application. Please review your entries.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDone = () => {
    setSuccessData(null);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-content" style={{ maxWidth: '620px' }}>
        <div className="modal-header">
          <div>
            <h3 style={{ fontSize: '1.25rem', color: 'var(--deep-navy)' }}>
              {successData ? 'Application Submitted' : 'Student Enrollment Application'}
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              {preselectedCourseTitle ? `Applying for ${preselectedCourseTitle}` : 'Admission for Academic Year 2026-27'}
            </p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '6px' }}>
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {successData ? (
            <div style={{ textAlign: 'center', padding: '1rem 0' }}>
              <CheckCircle size={48} color="var(--badge-success)" style={{ margin: '0 auto 1rem auto' }} />
              <h4 style={{ fontSize: '1.2rem', marginBottom: '0.5rem', color: 'var(--deep-navy)' }}>
                Application Registered Successfully!
              </h4>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
                Your Application Number is <strong>{successData.application_number}</strong>.
                Our admissions coordinator will contact you to schedule entrance orientation and confirm roll number assignment.
              </p>
              <button className="btn btn-primary" onClick={handleDone}>
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              {errorMsg && (
                <div style={{ padding: '0.75rem', background: 'var(--badge-danger-bg)', color: 'var(--badge-danger)', borderRadius: 'var(--radius-md)', marginBottom: '1rem', fontSize: '0.9rem' }}>
                  {errorMsg}
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Parent / Guardian Name *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    placeholder="e.g. Srinivasa Reddy"
                    value={formData.parent_name}
                    onChange={e => setFormData({ ...formData, parent_name: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Student Name *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    placeholder="e.g. Sai Krishna Reddy"
                    value={formData.student_name}
                    onChange={e => setFormData({ ...formData, student_name: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Email Address *</label>
                  <input
                    type="email"
                    required
                    className="form-control"
                    placeholder="e.g. parent@example.com"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Contact Phone Number *</label>
                  <input
                    type="tel"
                    required
                    className="form-control"
                    placeholder="e.g. 98480 12345"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Class to Join *</label>
                  <select
                    className="form-select"
                    value={formData.grade_requested}
                    onChange={e => setFormData({ ...formData, grade_requested: Number(e.target.value) })}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(g => (
                      <option key={g} value={g}>Class {g}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Student Age (Years) *</label>
                  <input
                    type="number"
                    min="5"
                    max="18"
                    required
                    className="form-control"
                    value={formData.student_age}
                    onChange={e => setFormData({ ...formData, student_age: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Residential Address in Ananthapur *</label>
                <input
                  type="text"
                  required
                  className="form-control"
                  placeholder="e.g. Near Sai Baba Temple, JNTUA Road, Ananthapur"
                  value={formData.address}
                  onChange={e => setFormData({ ...formData, address: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Current / Previous School (Optional)</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Sri Chaitanya School, Ananthapur"
                  value={formData.previous_school}
                  onChange={e => setFormData({ ...formData, previous_school: e.target.value })}
                />
              </div>

              <div className="modal-footer" style={{ margin: '1rem -1.5rem -1.5rem -1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit Application'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default EnrollmentModal;
