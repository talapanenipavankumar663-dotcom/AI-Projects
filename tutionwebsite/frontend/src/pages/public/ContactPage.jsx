import React, { useState } from 'react';
import { MapPin, Phone, Mail, Clock, Calendar, Send, CheckCircle, AlertCircle } from 'lucide-react';
import { notificationsApi } from '../../api';

const ContactPage = ({ onOpenAppointmentModal }) => {
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    try {
      setSubmitting(true);
      const res = await notificationsApi.submitContactEnquiry(formData);
      setSuccessMsg(res.data.message || 'Your message has been received! Our office will get back to you shortly.');
      setFormData({ full_name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      console.error('Contact form submission error:', err);
      setErrorMsg('Failed to send your message. Please check the fields and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ paddingBottom: '5rem' }}>
      {/* Header */}
      <section style={{
        background: 'var(--gradient-dark)',
        color: '#FFFFFF',
        padding: '3.5rem 0 3rem 0',
        textAlign: 'center'
      }}>
        <div className="container" style={{ maxWidth: '780px' }}>
          <h1 style={{ color: '#FFFFFF', marginBottom: '0.75rem' }}>
            Contact Sri Pragna Tuition Center
          </h1>
          <p style={{ color: '#94A3B8', fontSize: '1rem', lineHeight: '1.6' }}>
            Get in touch with our administrative office or schedule an evening consultation with Principal Lekkala Venkateshulu.
          </p>
        </div>
      </section>

      <div className="container" style={{ marginTop: '3.5rem' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '2.5rem'
        }}>
          {/* Contact Details & Map Column */}
          <div>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '1.25rem' }}>
              Center Information & Address
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '2rem' }}>
              <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                <div style={{ width: '42px', height: '42px', background: 'var(--primary-blue-light)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <MapPin size={22} color="var(--primary-blue)" />
                </div>
                <div>
                  <strong style={{ display: 'block', fontSize: '0.95rem', color: 'var(--deep-navy)' }}>Address</strong>
                  <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    Sri Pragna Tuition Center, Near Sai Baba Temple, JNTUA Main Gate, Ananthapur, Andhra Pradesh, India
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                <div style={{ width: '42px', height: '42px', background: 'var(--purple-light)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Clock size={22} color="var(--purple)" />
                </div>
                <div>
                  <strong style={{ display: 'block', fontSize: '0.95rem', color: 'var(--deep-navy)' }}>Center Hours</strong>
                  <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    Classes: Monday to Sunday: 5:00 PM – 9:30 PM<br />
                    Principal Appointments: Monday to Sunday: 5:30 PM – 9:30 PM
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                <div style={{ width: '42px', height: '42px', background: 'var(--cyan-light)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Phone size={22} color="var(--cyan-accent)" />
                </div>
                <div>
                  <strong style={{ display: 'block', fontSize: '0.95rem', color: 'var(--deep-navy)' }}>Contact Phone</strong>
                  <span style={{ fontSize: '0.95rem', color: 'var(--primary-blue)', fontWeight: '700' }}>
                    <a href="tel:+917674054426" style={{ textDecoration: 'none', color: 'inherit' }}>+91 76740 54426</a>
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                <div style={{ width: '42px', height: '42px', background: 'rgba(37, 99, 235, 0.1)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Mail size={22} color="var(--primary-blue)" />
                </div>
                <div>
                  <strong style={{ display: 'block', fontSize: '0.95rem', color: 'var(--deep-navy)' }}>Email Address</strong>
                  <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    contact@sripragna tution center <span style={{ fontSize: '0.78rem', color: '#D97706', fontWeight: '600', display: 'block' }}>[Pending Verification - Provided with spaces; Delivery configured once exact address confirmed]</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Meet Principal Card */}
            <div className="card" style={{
              background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.08) 0%, rgba(139, 92, 246, 0.08) 100%)',
              border: '1px solid #CBD5E1',
              padding: '1.5rem',
              marginBottom: '2rem'
            }}>
              <h3 style={{ fontSize: '1.15rem', marginBottom: '0.5rem', color: 'var(--deep-navy)' }}>
                Meet Founder & Principal
              </h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                Have specific concerns regarding your child's academic development? Schedule an evening in-person consultation directly with Sri Lekkala Venkateshulu (M.A., B.Ed., 20 Years Experience).
              </p>
              <button className="btn btn-primary btn-sm" onClick={onOpenAppointmentModal}>
                <Calendar size={16} />
                <span>Book Appointment (5:30–9:30 PM)</span>
              </button>
            </div>

            {/* Embedded Responsive Google Map */}
            <div className="card" style={{ padding: '8px', overflow: 'hidden', height: '280px' }}>
              <iframe
                title="Sri Pragna Location Map"
                src="https://maps.google.com/maps?q=JNTUA+Main+Gate+Sai+Baba+Temple+Anantapur+Andhra+Pradesh&t=&z=15&ie=UTF8&iwloc=&output=embed"
                width="100%"
                height="100%"
                style={{ border: 0, borderRadius: 'var(--radius-md)' }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              ></iframe>
            </div>
            <div style={{ marginTop: '8px', textAlign: 'right' }}>
              <a
                href="https://www.google.com/maps/search/?api=1&query=Sai+Baba+Temple+JNTUA+Main+Gate+Ananthapur+Andhra+Pradesh"
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: '0.85rem', color: 'var(--primary-blue)', fontWeight: '600', textDecoration: 'none' }}
              >
                Open in Google Maps / Directions →
              </a>
            </div>
          </div>

          {/* Contact Enquiry Form Column */}
          <div>
            <div className="card" style={{ padding: '2rem' }}>
              <h2 style={{ fontSize: '1.4rem', marginBottom: '0.5rem' }}>
                Send Us an Enquiry
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                Fill out the message form below and our staff will respond promptly.
              </p>

              {successMsg && (
                <div style={{
                  padding: '1rem',
                  background: 'var(--badge-success-bg)',
                  border: '1px solid rgba(22, 163, 74, 0.2)',
                  borderRadius: 'var(--radius-md)',
                  color: 'var(--badge-success)',
                  fontSize: '0.9rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '1.25rem'
                }}>
                  <CheckCircle size={20} />
                  <span>{successMsg}</span>
                </div>
              )}

              {errorMsg && (
                <div style={{
                  padding: '1rem',
                  background: 'var(--badge-danger-bg)',
                  border: '1px solid rgba(220, 38, 38, 0.2)',
                  borderRadius: 'var(--radius-md)',
                  color: 'var(--badge-danger)',
                  fontSize: '0.9rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '1.25rem'
                }}>
                  <AlertCircle size={20} />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    placeholder="e.g. Srinivasa Reddy"
                    value={formData.full_name}
                    onChange={e => setFormData({ ...formData, full_name: e.target.value })}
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
                  <label className="form-label">Phone Number (Optional)</label>
                  <input
                    type="tel"
                    className="form-control"
                    placeholder="e.g. 98480 12345"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Subject *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    placeholder="e.g. Inquiry about Class 10 Board Batch timings"
                    value={formData.subject}
                    onChange={e => setFormData({ ...formData, subject: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Message *</label>
                  <textarea
                    required
                    className="form-textarea"
                    placeholder="Write your questions or notes here..."
                    value={formData.message}
                    onChange={e => setFormData({ ...formData, message: e.target.value })}
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  <Send size={16} />
                  <span>{submitting ? 'Sending Enquiry...' : 'Submit Message'}</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactPage;
