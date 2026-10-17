import React from 'react';
import { FlaskConical, Gamepad2, BookOpen, Clock, Users, ShieldCheck, Calendar } from 'lucide-react';

const FacilitiesPage = ({ onOpenAppointmentModal }) => {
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
            Facilities & Extracurricular Activities
          </h1>
          <p style={{ color: '#94A3B8', fontSize: '1rem', lineHeight: '1.6' }}>
            A disciplined, well-equipped evening study environment integrating hands-on experiment demonstrations and weekend intellectual games.
          </p>
        </div>
      </section>

      <div className="container" style={{ marginTop: '3.5rem' }}>
        {/* Section 1: Hands-On Science Demonstrations */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '2.5rem',
          alignItems: 'center',
          marginBottom: '4rem'
        }}>
          <div>
            <div style={{
              width: '54px',
              height: '54px',
              background: 'rgba(6, 182, 212, 0.12)',
              borderRadius: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1rem'
            }}>
              <FlaskConical size={30} color="var(--cyan-accent)" />
            </div>
            <h2 style={{ marginBottom: '1rem' }}>
              Practical Science & Experiment Demonstrations
            </h2>
            <p style={{ color: 'var(--text-muted)', lineHeight: '1.7', marginBottom: '1.25rem' }}>
              Science should not be learned by merely copying notes from the blackboard. At Sri Pragna, students witness physical phenomena firsthand:
            </p>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.92rem' }}>
              <li style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--cyan-accent)' }}></span>
                <span><strong>Optics & Light:</strong> Prism dispersion, mirror reflections, and convex/concave lens refraction.</span>
              </li>
              <li style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--cyan-accent)' }}></span>
                <span><strong>Electrical Circuits:</strong> Hands-on Ohm's law, series vs parallel bulb setups, and electromagnetism.</span>
              </li>
              <li style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--cyan-accent)' }}></span>
                <span><strong>Chemical Reactions:</strong> Safe acid-base titration indicators and displacement observations.</span>
              </li>
              <li style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--cyan-accent)' }}></span>
                <span><strong>Microscopic Biology:</strong> Examining plant cell stomata and onion peel slides under the compound microscope.</span>
              </li>
            </ul>
          </div>

          <div className="card" style={{
            background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.08) 0%, rgba(37, 99, 235, 0.05) 100%)',
            border: '2px solid rgba(6, 182, 212, 0.25)',
            padding: '2.5rem',
            borderRadius: 'var(--radius-xl)'
          }}>
            <h3 style={{ fontSize: '1.3rem', marginBottom: '1rem', color: 'var(--deep-navy)' }}>
              "Tell me and I forget. Teach me and I remember. Involve me and I learn."
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: '1.7' }}>
              Our weekend experiment workshops demystify high-school physics and chemistry. When students see a prism refract white light into a rainbow or wire a complete DC circuit with their own hands, state board exam diagrams become effortless to reproduce.
            </p>
          </div>
        </div>

        {/* Section 2: Saturday & Sunday Educational Games */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '2.5rem',
          alignItems: 'center',
          marginBottom: '4rem'
        }}>
          <div className="card" style={{
            background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.08) 0%, rgba(239, 246, 255, 0.5) 100%)',
            border: '2px solid rgba(139, 92, 246, 0.25)',
            padding: '2.5rem',
            borderRadius: 'var(--radius-xl)'
          }}>
            <h3 style={{ fontSize: '1.3rem', marginBottom: '1rem', color: 'var(--deep-navy)' }}>
              Weekend Intellectual Stimulation
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: '1.7' }}>
              Every weekend afternoon, the tuition hall transitions into a collaborative strategy center where students participate in cognitive puzzles, chess tournaments, and spoken English confidence circles.
            </p>
          </div>

          <div>
            <div style={{
              width: '54px',
              height: '54px',
              background: 'rgba(139, 92, 246, 0.12)',
              borderRadius: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1rem'
            }}>
              <Gamepad2 size={30} color="var(--purple)" />
            </div>
            <h2 style={{ marginBottom: '1rem' }}>
              Saturday & Sunday Extracurricular Activities
            </h2>
            <p style={{ color: 'var(--text-muted)', lineHeight: '1.7', marginBottom: '1.25rem' }}>
              We balance rigorous academic drills with activities that sharpen logic, memory, and speaking courage:
            </p>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.92rem' }}>
              <li style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--purple)' }}></span>
                <span><strong>Chess Tournaments:</strong> Developing foresight, patience, and spatial calculation.</span>
              </li>
              <li style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--purple)' }}></span>
                <span><strong>Speed Mental Math Sprints:</strong> Fast Vedic arithmetic and multiplication tricks.</span>
              </li>
              <li style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--purple)' }}></span>
                <span><strong>Spoken English Circles:</strong> Overcoming hesitation in stage presence and vocabulary.</span>
              </li>
              <li style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--purple)' }}></span>
                <span><strong>Inter-Class Quiz Bowls:</strong> General knowledge and science trivia competitions.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* CTA */}
        <div className="card" style={{
          background: 'var(--gradient-primary)',
          color: '#FFFFFF',
          padding: '2.5rem',
          borderRadius: 'var(--radius-xl)',
          textAlign: 'center',
          boxShadow: 'var(--shadow-xl)'
        }}>
          <h2 style={{ color: '#FFFFFF', marginBottom: '0.75rem' }}>
            Experience the Sri Pragna Academic Atmosphere
          </h2>
          <p style={{ color: '#E2E8F0', fontSize: '1rem', maxWidth: '640px', margin: '0 auto 1.75rem auto' }}>
            Book an appointment with Principal Lekkala Venkateshulu to tour our classrooms, view our science experiment kits, and discuss your child's academic roadmap.
          </p>
          <button className="btn btn-secondary btn-lg" onClick={onOpenAppointmentModal}>
            <Calendar size={18} />
            <span>Book Appointment with Principal</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default FacilitiesPage;
