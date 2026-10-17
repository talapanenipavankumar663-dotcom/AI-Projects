import React from 'react';
import { GraduationCap, Award, Compass, BookOpen, FlaskConical, Target, Calendar } from 'lucide-react';

const AboutPage = ({ onOpenAppointmentModal }) => {
  return (
    <div style={{ paddingBottom: '5rem' }}>
      {/* Header Banner */}
      <section style={{
        background: 'var(--gradient-dark)',
        color: '#FFFFFF',
        padding: '4rem 0 3.5rem 0',
        textAlign: 'center',
        position: 'relative'
      }}>
        <div className="container" style={{ maxWidth: '780px' }}>
          <div style={{
            display: 'inline-block',
            padding: '4px 14px',
            background: 'rgba(255, 255, 255, 0.1)',
            borderRadius: 'var(--radius-full)',
            fontSize: '0.82rem',
            fontWeight: '600',
            color: '#93C5FD',
            marginBottom: '1rem'
          }}>
            Established in 2025 • Ananthapur, Andhra Pradesh
          </div>
          <h1 style={{ color: '#FFFFFF', marginBottom: '1rem' }}>
            About Sri Pragna Tuition Center
          </h1>
          <p style={{ color: '#94A3B8', fontSize: '1.05rem', lineHeight: '1.6' }}>
            Built on a foundation of dedicated pedagogy, student discipline, hands-on scientific curiosity, and personalized evening mentoring.
          </p>
        </div>
      </section>

      {/* Founder & Principal Profile */}
      <section style={{ padding: '4.5rem 0', background: '#FFFFFF' }}>
        <div className="container">
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '3rem',
            alignItems: 'center'
          }}>
            {/* Founder Credentials Card */}
            <div className="card" style={{
              background: 'linear-gradient(180deg, #F8FAFC 0%, #EFF6FF 100%)',
              border: '2px solid #DBEAFE',
              borderRadius: 'var(--radius-xl)',
              padding: '2.5rem'
            }}>
              <div style={{
                width: '64px',
                height: '64px',
                background: 'var(--primary-blue)',
                color: '#fff',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.5rem',
                boxShadow: '0 8px 16px rgba(37, 99, 235, 0.25)'
              }}>
                <GraduationCap size={32} />
              </div>

              <div style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--primary-blue)', textTransform: 'uppercase', marginBottom: '4px' }}>
                Founder & Principal
              </div>
              <h2 style={{ fontSize: '1.75rem', marginBottom: '8px' }}>
                Lekkala Venkateshulu
              </h2>
              <div style={{ fontSize: '1rem', color: 'var(--deep-navy)', fontWeight: '600', marginBottom: '1.25rem' }}>
                Academic Qualifications: <strong>M.A., B.Ed.</strong><br />
                Teaching Experience: <strong>20 Years</strong>
              </div>

              <p style={{ fontSize: '0.92rem', color: 'var(--text-muted)', lineHeight: '1.7', marginBottom: '1.75rem' }}>
                With two decades of frontline teaching experience in Andhra Pradesh, Sri Lekkala Venkateshulu founded Sri Pragna Tuition Center in 2025 to create a nurturing evening academy where pupils from Class 1 through Class 10 receive the individual academic attention and concept clarity essential for long-term scholastic success.
              </p>

              <button className="btn btn-primary btn-sm" onClick={onOpenAppointmentModal} style={{ width: '100%' }}>
                <Calendar size={16} />
                <span>Book Appointment with Principal</span>
              </button>
            </div>

            {/* Teaching Philosophy */}
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--primary-blue)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '8px' }}>
                Educational Pedagogy
              </div>
              <h2 style={{ marginBottom: '1.25rem' }}>
                Our Student-Centered Learning Philosophy
              </h2>
              <p style={{ color: 'var(--text-muted)', lineHeight: '1.7', marginBottom: '1.5rem' }}>
                Education at Sri Pragna extends beyond memorizing textbook questions for examinations. We guide students to understand underlying scientific laws, mathematical logic, and language structures so that learning becomes an empowering habit.
              </p>

              {/* Quotations Highlight */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
                <div style={{
                  padding: '1rem 1.25rem',
                  borderLeft: '4px solid var(--primary-blue)',
                  background: 'var(--main-bg)',
                  borderRadius: '0 var(--radius-md) var(--radius-md) 0'
                }}>
                  <p style={{ fontStyle: 'italic', fontWeight: '500', color: 'var(--deep-navy)', fontSize: '0.95rem' }}>
                    "Every child can learn; every child deserves the opportunity to succeed."
                  </p>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>— Educational Principle</span>
                </div>

                <div style={{
                  padding: '1rem 1.25rem',
                  borderLeft: '4px solid var(--purple)',
                  background: 'var(--main-bg)',
                  borderRadius: '0 var(--radius-md) var(--radius-md) 0'
                }}>
                  <p style={{ fontStyle: 'italic', fontWeight: '500', color: 'var(--deep-navy)', fontSize: '0.95rem' }}>
                    "Success is the sum of small efforts, repeated day in and day out."
                  </p>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>— Guiding Motto for Academic Habits</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Academic Goals */}
      <section style={{ padding: '4.5rem 0', background: 'var(--main-bg)', borderTop: '1px solid var(--border-color)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: '680px', margin: '0 auto 3rem auto' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--primary-blue)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '8px' }}>
              Academic Development Goals
            </div>
            <h2>What We Strive to Build in Every Student</h2>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '1.5rem'
          }}>
            <div className="card" style={{ padding: '1.75rem' }}>
              <div style={{ width: '44px', height: '44px', background: 'var(--primary-blue-light)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
                <Target size={22} color="var(--primary-blue)" />
              </div>
              <h3 style={{ fontSize: '1.15rem', marginBottom: '0.5rem' }}>Root Concept Mastery</h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: '1.6' }}>
                Building robust mental models in Arithmetic, Algebra, Geometry, Physics, Chemistry, and Biology so students can tackle unfamiliar problems independently.
              </p>
            </div>

            <div className="card" style={{ padding: '1.75rem' }}>
              <div style={{ width: '44px', height: '44px', background: 'var(--purple-light)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
                <Compass size={22} color="var(--purple)" />
              </div>
              <h3 style={{ fontSize: '1.15rem', marginBottom: '0.5rem' }}>Self-Reliant Study Habits</h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: '1.6' }}>
                Instilling disciplined evening routines, structured notebook maintenance, handwriting refinement, and systematic homework execution.
              </p>
            </div>

            <div className="card" style={{ padding: '1.75rem' }}>
              <div style={{ width: '44px', height: '44px', background: 'var(--cyan-light)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
                <FlaskConical size={22} color="var(--cyan-accent)" />
              </div>
              <h3 style={{ fontSize: '1.15rem', marginBottom: '0.5rem' }}>Practical & Inquisitive Thinking</h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: '1.6' }}>
                Pairing textbook principles with hands-on experiment workshops, weekend strategy games, and open doubt clarification with faculty.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default AboutPage;
