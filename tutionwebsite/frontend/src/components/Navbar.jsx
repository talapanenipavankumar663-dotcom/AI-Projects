import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, GraduationCap, Calendar, User, LogOut, LayoutDashboard, ChevronRight, Phone, Clock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';

const Navbar = ({ onOpenAppointmentModal }) => {
  const { user, isAuthenticated, logout, isAdmin, isTeacher, isStudent } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const drawerRef = useRef(null);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Handle escape key to dismiss mobile drawer (Modern Web Guidance)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getDashboardPath = () => {
    if (isAdmin) return '/admin';
    if (isTeacher) return '/teacher';
    if (isStudent) return '/student';
    return '/';
  };

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/about', label: 'About Us' },
    { to: '/classes', label: 'Classes & Courses' },
    { to: '/facilities', label: 'Facilities & Activities' },
    { to: '/contact', label: 'Contact' },
  ];

  return (
    <div style={{ position: 'sticky', top: 0, zIndex: 800 }}>
      {/* Top Notification / Contact Bar */}
      <div style={{
        background: 'var(--deep-navy)',
        color: '#E2E8F0',
        fontSize: '0.8rem',
        padding: '6px 0',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
      }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <a
              href="tel:+917674054426"
              style={{ color: '#93C5FD', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '5px', fontWeight: '700' }}
            >
              <Phone size={13} />
              <span>+91 76740 54426</span>
            </a>
            <span style={{ color: 'rgba(255,255,255,0.25)' }}>|</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#CBD5E1' }}>
              <Clock size={13} color="#93C5FD" />
              <span>Mon–Sun: 5:00 PM – 9:30 PM (IST)</span>
            </span>
            <span style={{ color: 'rgba(255,255,255,0.25)' }} className="desktop-nav">|</span>
            <span className="desktop-nav" style={{ color: '#94A3B8' }}>
              Near Sai Baba Temple, JNTUA Main Gate, Ananthapur
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{
              color: '#FCD34D',
              fontSize: '0.73rem',
              background: 'rgba(251, 191, 36, 0.12)',
              padding: '2px 8px',
              borderRadius: '4px',
              border: '1px solid rgba(251, 191, 36, 0.25)'
            }}>
              Email Verification Pending (contact@sripragna tution center)
            </span>
          </div>
        </div>
      </div>

      <header style={{
        background: 'rgba(255, 255, 255, 0.96)',
        backdropFilter: 'blur(10px)',
        borderBottom: '1px solid var(--border-color)',
        height: 'var(--nav-height)',
        display: 'flex',
        alignItems: 'center'
      }}>
        <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
        {/* Brand / Logo */}
        <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '42px',
            height: '42px',
            background: 'var(--gradient-primary)',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            boxShadow: '0 4px 10px rgba(37, 99, 235, 0.3)'
          }}>
            <GraduationCap size={24} />
          </div>
          <div>
            <div style={{ fontWeight: '800', fontSize: '1.15rem', color: 'var(--deep-navy)', letterSpacing: '-0.02em', lineHeight: '1.2' }}>
              SRI PRAGNA
            </div>
            <div style={{ fontSize: '0.72rem', fontWeight: '600', color: 'var(--primary-blue)', letterSpacing: '0.04em' }}>
              TUITION CENTER • EST. 2025
            </div>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav style={{ display: 'none', alignItems: 'center', gap: '22px' }} className="desktop-nav">
          {navLinks.map((link) => {
            const isActive = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                style={{
                  textDecoration: 'none',
                  fontSize: '0.94rem',
                  fontWeight: isActive ? '700' : '500',
                  color: isActive ? 'var(--primary-blue)' : 'var(--text-main)',
                  transition: 'color 0.15s ease',
                  position: 'relative'
                }}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop CTA / User Actions */}
        <div style={{ display: 'none', alignItems: 'center', gap: '12px' }} className="desktop-nav">
          <NotificationBell />

          <button
            className="btn btn-outline btn-sm"
            onClick={onOpenAppointmentModal}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Calendar size={15} />
            <span>Book Appointment</span>
          </button>

          {isAuthenticated ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Link to={getDashboardPath()} className="btn btn-primary btn-sm">
                <LayoutDashboard size={15} />
                <span>Dashboard</span>
              </Link>
              <button
                onClick={handleLogout}
                aria-label="Logout"
                title="Logout"
                style={{
                  background: 'none',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: '6px 10px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  color: 'var(--text-muted)'
                }}
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Link to="/login" className="btn btn-secondary btn-sm">
                Login
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Student Register
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Hamburger & Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }} className="mobile-nav-toggle">
          <NotificationBell />
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation drawer"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '8px',
              borderRadius: '8px',
              color: 'var(--deep-navy)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              minWidth: '44px',
              minHeight: '44px'
            }}
          >
            {mobileMenuOpen ? <X size={26} /> : <Menu size={26} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Backdrop & Menu (Modern Web Guidance) */}
      {mobileMenuOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            top: 'var(--nav-height)',
            background: 'rgba(15, 23, 42, 0.5)',
            backdropFilter: 'blur(4px)',
            zIndex: 799,
            display: 'flex',
            flexDirection: 'column'
          }}
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            ref={drawerRef}
            style={{
              background: 'var(--card-bg)',
              width: '100%',
              maxWidth: '380px',
              height: '100%',
              overflowY: 'auto',
              padding: '1.5rem',
              boxShadow: 'var(--shadow-xl)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.25rem',
              animation: 'slideRight 0.25s ease'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* User card if logged in */}
            {isAuthenticated && (
              <div style={{
                background: 'var(--main-bg)',
                padding: '1rem',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                gap: '10px'
              }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  background: 'var(--primary-blue)',
                  color: '#fff',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: '700'
                }}>
                  {user?.first_name ? user.first_name[0] : 'U'}
                </div>
                <div>
                  <div style={{ fontWeight: '700', fontSize: '0.95rem' }}>{user?.first_name} {user?.last_name}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--primary-blue)', fontWeight: '600' }}>
                    {user?.role} PORTAL
                  </div>
                </div>
              </div>
            )}

            {/* Nav links */}
            <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  style={{
                    textDecoration: 'none',
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-md)',
                    color: location.pathname === link.to ? 'var(--primary-blue)' : 'var(--deep-navy)',
                    background: location.pathname === link.to ? 'var(--primary-blue-light)' : 'transparent',
                    fontWeight: location.pathname === link.to ? '700' : '600',
                    fontSize: '1rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <span>{link.label}</span>
                  <ChevronRight size={16} color="var(--text-light)" />
                </Link>
              ))}
            </nav>

            <hr style={{ borderColor: 'var(--border-color)' }} />

            {/* CTAs in Mobile */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button
                className="btn btn-outline"
                style={{ width: '100%' }}
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAppointmentModal();
                }}
              >
                <Calendar size={18} />
                <span>Book Appointment</span>
              </button>

              {isAuthenticated ? (
                <>
                  <Link
                    to={getDashboardPath()}
                    className="btn btn-primary"
                    style={{ width: '100%' }}
                  >
                    <LayoutDashboard size={18} />
                    <span>Open Dashboard</span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="btn btn-secondary"
                    style={{ width: '100%', color: 'var(--badge-danger)' }}
                  >
                    <LogOut size={18} />
                    <span>Logout</span>
                  </button>
                </>
              ) : (
                <>
                  <Link to="/register" className="btn btn-primary" style={{ width: '100%' }}>
                    Student Registration
                  </Link>
                  <Link to="/login" className="btn btn-secondary" style={{ width: '100%' }}>
                    Login
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Embedded CSS for responsive navbar toggle */}
      <style>{`
        @media (min-width: 900px) {
          .desktop-nav {
            display: flex !important;
          }
          .mobile-nav-toggle {
            display: none !important;
          }
        }
        @keyframes slideRight {
          from { transform: translateX(-100%); }
          to { transform: translateX(0); }
        }
      `}</style>
    </header>
  </div>
  );
};

export default Navbar;
