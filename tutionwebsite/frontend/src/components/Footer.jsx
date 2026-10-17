import React from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, MapPin, Phone, Mail, Clock, Calendar } from 'lucide-react';

const Footer = ({ onOpenAppointmentModal }) => {
  return (
    <footer style={{
      background: 'var(--deep-navy)',
      color: '#E2E8F0',
      paddingTop: '4rem',
      paddingBottom: '2rem',
      marginTop: 'auto',
      borderTop: '1px solid #1E293B',
      position: 'relative',
      zIndex: 10
    }}>
      <div className="container">
        {/* Main 4-column Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '2.5rem',
          marginBottom: '3rem'
        }}>
          {/* Column 1: Institution Info */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '1rem' }}>
              <div style={{
                width: '38px',
                height: '38px',
                background: 'var(--gradient-primary)',
                borderRadius: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff'
              }}>
                <GraduationCap size={22} />
              </div>
              <div>
                <div style={{ fontWeight: '800', fontSize: '1.1rem', color: '#fff' }}>SRI PRAGNA</div>
                <div style={{ fontSize: '0.72rem', color: '#93C5FD', fontWeight: '600' }}>TUITION CENTER • EST. 2025</div>
              </div>
            </div>

            <p style={{ color: '#94A3B8', fontSize: '0.9rem', lineHeight: '1.6', marginBottom: '1.25rem' }}>
              Empowering students from Class 1 through Class 10 with concept mastery, disciplined study habits, and weekend practical experiment learning.
            </p>

            <div style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: 'var(--radius-md)',
              padding: '0.85rem 1rem',
              fontSize: '0.82rem',
              color: '#CBD5E1',
              fontStyle: 'italic'
            }}>
              "Education is not just about marks; it is about building knowledge, confidence, character, and a brighter future."
            </div>
          </div>

          {/* Column 2: Founder & Leadership */}
          <div>
            <h4 style={{ color: '#fff', fontSize: '1.05rem', marginBottom: '1.25rem', position: 'relative' }}>
              Center Leadership
            </h4>
            <div style={{
              background: 'rgba(37, 99, 235, 0.1)',
              border: '1px solid rgba(37, 99, 235, 0.25)',
              borderRadius: 'var(--radius-lg)',
              padding: '1.25rem',
              marginBottom: '1rem'
            }}>
              <div style={{ fontWeight: '700', fontSize: '1rem', color: '#FFFFFF', marginBottom: '4px' }}>
                Lekkala Venkateshulu
              </div>
              <div style={{ fontSize: '0.85rem', color: '#93C5FD', fontWeight: '600', marginBottom: '8px' }}>
                Founder & Principal (M.A., B.Ed.)
              </div>
              <div style={{ fontSize: '0.82rem', color: '#94A3B8', lineHeight: '1.5' }}>
                Over 20 years of dedicated teaching experience in state board academics, personalized mentoring, and holistic student development.
              </div>
            </div>
            <button
              onClick={onOpenAppointmentModal}
              className="btn btn-outline btn-sm"
              style={{ width: '100%', color: '#93C5FD', borderColor: '#3B82F6' }}
            >
              <Calendar size={15} />
              <span>Book Appointment with Principal</span>
            </button>
          </div>

          {/* Column 3: Quick Navigation */}
          <div>
            <h4 style={{ color: '#fff', fontSize: '1.05rem', marginBottom: '1.25rem' }}>
              Quick Links
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.9rem' }}>
              <li>
                <Link to="/" style={{ color: '#94A3B8', textDecoration: 'none', transition: 'color 0.15s' }}>
                  Home & Overview
                </Link>
              </li>
              <li>
                <Link to="/about" style={{ color: '#94A3B8', textDecoration: 'none' }}>
                  About Sri Pragna & Philosophy
                </Link>
              </li>
              <li>
                <Link to="/classes" style={{ color: '#94A3B8', textDecoration: 'none' }}>
                  Classes 1–10 Curriculum
                </Link>
              </li>
              <li>
                <Link to="/facilities" style={{ color: '#94A3B8', textDecoration: 'none' }}>
                  Practical Science & Weekend Games
                </Link>
              </li>
              <li>
                <Link to="/contact" style={{ color: '#94A3B8', textDecoration: 'none' }}>
                  Location Map & Contact Details
                </Link>
              </li>
              <li>
                <Link to="/login" style={{ color: '#94A3B8', textDecoration: 'none' }}>
                  Student & Teacher Portal Login
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Contact & Hours */}
          <div>
            <h4 style={{ color: '#fff', fontSize: '1.05rem', marginBottom: '1.25rem' }}>
              Center Address & Hours
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.88rem', color: '#94A3B8' }}>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                <MapPin size={18} color="#38BDF8" style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>Near Sai Baba Temple, JNTUA Main Gate, Ananthapur, Andhra Pradesh, India</span>
              </div>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <Clock size={18} color="#38BDF8" style={{ flexShrink: 0 }} />
                <span>Class Hours: Mon–Sun 5:00 PM – 9:30 PM</span>
              </div>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <Calendar size={18} color="#38BDF8" style={{ flexShrink: 0 }} />
                <span>Principal Appointments: 5:30 PM – 9:30 PM</span>
              </div>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <Phone size={18} color="#38BDF8" style={{ flexShrink: 0 }} />
                <span>Phone: <a href="tel:+917674054426" style={{ color: '#FFFFFF', fontWeight: '700', textDecoration: 'none' }}>+91 76740 54426</a></span>
              </div>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <Mail size={18} color="#38BDF8" style={{ flexShrink: 0 }} />
                <span>Email: contact@sripragna tution center <span style={{ fontSize: '0.74rem', color: '#FCD34D' }}>[Format Verification Pending]</span></span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div style={{
          borderTop: '1px solid #1E293B',
          paddingTop: '1.5rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          fontSize: '0.82rem',
          color: '#64748B'
        }}>
          <div>
            © 2026 Sri Pragna Tuition Center. All rights reserved. | Tagline: <strong>Learn with Confidence. Grow with Knowledge. Succeed with Sri Pragna.</strong>
          </div>
          <div>
            Designed with Blue, White & Purple Educational Design System • Mobile-First Responsive
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
