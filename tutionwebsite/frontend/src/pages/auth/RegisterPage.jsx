import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { GraduationCap, ArrowRight, AlertCircle, CheckCircle } from 'lucide-react';
import { authApi } from '../../api';
import { useAuth } from '../../context/AuthContext';

const RegisterPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    username: '',
    phone: '',
    student_class: 10,
    parent_name: '',
    parent_phone: '',
    address: '',
    password: '',
    confirm_password: '',
  });

  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (formData.password !== formData.confirm_password) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    if (formData.password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        email: formData.email,
        username: formData.username || formData.email.split('@')[0],
        phone: formData.phone,
        role: 'STUDENT',
        student_class: Number(formData.student_class),
        parent_name: formData.parent_name,
        parent_phone: formData.parent_phone,
        address: formData.address,
        password: formData.password,
      };

      await authApi.register(payload);
      // Automatically log in after registration
      await login(formData.email, formData.password);
      navigate('/student');
    } catch (err) {
      console.error('Registration error:', err);
      if (err.response && err.response.data) {
        const d = err.response.data;
        const msg = typeof d === 'string' ? d : Object.values(d).flat().join(' ');
        setErrorMsg(msg || 'Registration failed. Please verify your entries.');
      } else {
        setErrorMsg('Network error. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{
      minHeight: 'calc(100vh - var(--nav-height) - 100px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2.5rem 1rem'
    }}>
      <div className="card" style={{ maxWidth: '620px', width: '100%', padding: '2.25rem 2rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            width: '54px',
            height: '54px',
            background: 'var(--gradient-primary)',
            borderRadius: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            margin: '0 auto 1rem auto'
          }}>
            <GraduationCap size={30} />
          </div>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '4px', color: 'var(--deep-navy)' }}>
            Student Portal Registration
          </h2>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            Create your account to track attendance, timetable, assignments, and test scores
          </p>
        </div>

        {errorMsg && (
          <div style={{
            padding: '0.85rem 1rem',
            background: 'var(--badge-danger-bg)',
            border: '1px solid rgba(220, 38, 38, 0.2)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--badge-danger)',
            fontSize: '0.88rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '1.25rem'
          }}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">First Name *</label>
              <input
                type="text"
                required
                className="form-control"
                placeholder="e.g. Sai"
                value={formData.first_name}
                onChange={e => setFormData({ ...formData, first_name: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Last Name *</label>
              <input
                type="text"
                required
                className="form-control"
                placeholder="e.g. Reddy"
                value={formData.last_name}
                onChange={e => setFormData({ ...formData, last_name: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Student Email *</label>
              <input
                type="email"
                required
                className="form-control"
                placeholder="e.g. saireddy@example.com"
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Student Phone Number</label>
              <input
                type="tel"
                className="form-control"
                placeholder="e.g. 98480 12345"
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Class / Grade *</label>
              <select
                className="form-select"
                value={formData.student_class}
                onChange={e => setFormData({ ...formData, student_class: Number(e.target.value) })}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(g => (
                  <option key={g} value={g}>Class {g}</option>
                ))}
              </select>
            </div>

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
              <label className="form-label">Parent Phone Number *</label>
              <input
                type="tel"
                required
                className="form-control"
                placeholder="e.g. 99890 54321"
                value={formData.parent_phone}
                onChange={e => setFormData({ ...formData, parent_phone: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Residential Address</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. Sai Nagar, Ananthapur"
                value={formData.address}
                onChange={e => setFormData({ ...formData, address: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password (Min 8 chars) *</label>
              <input
                type="password"
                required
                className="form-control"
                placeholder="••••••••"
                value={formData.password}
                onChange={e => setFormData({ ...formData, password: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Confirm Password *</label>
              <input
                type="password"
                required
                className="form-control"
                placeholder="••••••••"
                value={formData.confirm_password}
                onChange={e => setFormData({ ...formData, confirm_password: e.target.value })}
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
            style={{ width: '100%', marginTop: '1rem', justifyContent: 'center' }}
          >
            <span>{submitting ? 'Creating Student Account...' : 'Complete Registration'}</span>
            <ArrowRight size={16} />
          </button>
        </form>

        <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--primary-blue)', fontWeight: '600', textDecoration: 'none' }}>
            Sign in here
          </Link>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
