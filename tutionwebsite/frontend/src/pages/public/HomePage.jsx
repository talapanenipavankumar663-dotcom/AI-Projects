import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap, Calendar, BookOpen, Award, CheckCircle,
  FlaskConical, Gamepad2, Users, Compass, ArrowRight,
  ShieldCheck, HelpCircle, MapPin, Sparkles, ChevronDown, ChevronUp
} from 'lucide-react';

const HomePage = ({ onOpenAppointmentModal, onOpenEnrollmentModal }) => {
  const [selectedGrade, setSelectedGrade] = useState(10);
  const [openFaq, setOpenFaq] = useState(null);

  const classesData = [
    { grade: 1, subjects: ['English', 'Mathematics', 'Environmental Studies', 'Telugu'], focus: 'Foundational reading, writing, and early number skills.' },
    { grade: 2, subjects: ['English', 'Mathematics', 'Environmental Studies', 'Telugu'], focus: 'Basic problem-solving, sentence construction, and handwriting.' },
    { grade: 3, subjects: ['English', 'Mathematics', 'General Science', 'Social Studies', 'Telugu'], focus: 'Logical thinking, reading comprehension, and mental math.' },
    { grade: 4, subjects: ['English', 'Mathematics', 'Science', 'Social Studies', 'Telugu'], focus: 'Conceptual understanding and structured homework discipline.' },
    { grade: 5, subjects: ['English', 'Mathematics', 'Science', 'Social Studies', 'Telugu'], focus: 'Primary to middle school bridge, analytical question practice.' },
    { grade: 6, subjects: ['Mathematics', 'General Science', 'Social Studies', 'English', 'Telugu'], focus: 'Subject-specific note making and weekly review tests.' },
    { grade: 7, subjects: ['Mathematics', 'General Science', 'Social Studies', 'English', 'Telugu'], focus: 'Step-by-step math derivations and scientific principles.' },
    { grade: 8, subjects: ['Mathematics', 'Physical Science', 'Biological Science', 'Social Studies', 'English'], focus: 'High school transition, experimental demonstrations, and doubt solving.' },
    { grade: 9, subjects: ['Mathematics', 'Physical Science', 'Biological Science', 'Social Studies', 'English'], focus: 'Rigorous foundation for board examinations, diagram mastery, formula drills.' },
    { grade: 10, subjects: ['Mathematics', 'Physical Science', 'Biological Science', 'Social Studies', 'English'], focus: 'Intensive SSC / State Board revision, daily practice tests, previous year papers.' },
  ];

  const currentClassInfo = classesData.find(c => c.grade === selectedGrade);

  const faqs = [
    {
      q: "What classes are taught at Sri Pragna Tuition Center?",
      a: "We provide comprehensive evening academic tuition for students from Class 1 through Class 10 covering all primary subjects: Mathematics, Physical Science, Biological Science, Social Studies, English, and Telugu."
    },
    {
      q: "Who conducts the classes and oversees student progress?",
      a: "Our founder and principal, Lekkala Venkateshulu (M.A., B.Ed.), brings 20 years of dedicated teaching experience and personally oversees classroom standards, curriculum planning, and individual student progress."
    },
    {
      q: "What are the daily class timings?",
      a: "Tuition classes run Monday through Sunday from 5:00 PM to 9:30 PM. Specific batches are scheduled by class level to maintain comfortable batch sizes."
    },
    {
      q: "How can parents book an in-person meeting with the Principal?",
      a: "Parents can book an appointment directly through our online appointment system available on this website for evening consultation slots between 5:30 PM and 9:30 PM."
    },
    {
      q: "What extracurricular and practical learning activities take place on weekends?",
      a: "On Saturdays and Sundays, students participate in hands-on science experiments, chess, educational memory games, mental math quizzes, and spoken English confidence sessions to complement standard textbook learning."
    },
    {
      q: "How do parents and students track attendance, homework, and marks?",
      a: "Enrolled students receive a persistent roll number and account on this academic portal to view daily attendance percentages, timetables, homework assignments, test marks, and study materials."
    }
  ];

  return (
    <div>
      {/* Hero Section */}
      <section style={{
        position: 'relative',
        padding: 'clamp(3rem, 7vw, 5.5rem) 0 3.5rem 0',
        background: 'var(--gradient-hero)',
        borderBottom: '1px solid var(--border-color)',
        overflow: 'hidden'
      }}>
        <div className="bg-orb-container">
          <div className="bg-orb-top"></div>
          <div className="bg-orb-left"></div>
        </div>

        <div className="container">
          <div style={{ maxWidth: '820px', margin: '0 auto', textAlign: 'center' }}>
            {/* Pill Tag */}
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 16px',
              background: 'rgba(37, 99, 235, 0.08)',
              border: '1px solid rgba(37, 99, 235, 0.2)',
              borderRadius: 'var(--radius-full)',
              color: 'var(--primary-blue)',
              fontSize: '0.85rem',
              fontWeight: '600',
              marginBottom: '1.25rem'
            }}>
              <Sparkles size={16} />
              <span>Sri Pragna Tuition Center • Established 2025 • Ananthapur</span>
            </div>

            {/* Main Hero Heading */}
            <h1 style={{ marginBottom: '1.25rem' }}>
              A Strong Foundation Today.<br />
              <span className="text-gradient">A Successful Tomorrow.</span>
            </h1>

            {/* Tagline */}
            <div style={{
              fontSize: 'clamp(1.05rem, 2.5vw, 1.28rem)',
              fontWeight: '700',
              color: 'var(--deep-navy)',
              marginBottom: '1rem'
            }}>
              Learn with Confidence. Grow with Knowledge. Succeed with Sri Pragna.
            </div>

            {/* Supporting Content */}
            <p style={{
              fontSize: '1.05rem',
              color: 'var(--text-muted)',
              lineHeight: '1.7',
              marginBottom: '2rem',
              maxWidth: '700px',
              marginLeft: 'auto',
              marginRight: 'auto'
            }}>
              Dedicated evening school tuition for Class 1 to Class 10 in Ananthapur. Led by experienced educator <strong>Lekkala Venkateshulu (M.A., B.Ed., 20 Years Experience)</strong>, we focus on personalized concept mastery, discipline, practical experiment activities, and weekend educational enrichment.
            </p>

            {/* CTA Buttons */}
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '12px',
              justifyContent: 'center',
              marginBottom: '2.5rem'
            }}>
              <button
                className="btn btn-primary btn-lg"
                onClick={() => onOpenEnrollmentModal(10, 'General Enrollment')}
              >
                <span>Enroll Student</span>
                <ArrowRight size={18} />
              </button>
              <Link to="/classes" className="btn btn-secondary btn-lg">
                <BookOpen size={18} />
                <span>Explore Classes 1–10</span>
              </Link>
              <button
                className="btn btn-outline btn-lg"
                onClick={onOpenAppointmentModal}
              >
                <Calendar size={18} />
                <span>Meet Principal</span>
              </button>
            </div>

            {/* Motivational Quote Banner */}
            <div style={{
              background: 'var(--card-bg)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              padding: '1.25rem 1.75rem',
              boxShadow: 'var(--shadow-sm)',
              maxWidth: '720px',
              margin: '0 auto',
              textAlign: 'center'
            }}>
              <p style={{ fontStyle: 'italic', fontSize: '0.98rem', color: 'var(--deep-navy)', fontWeight: '500' }}>
                "Education is not just about marks; it is about building knowledge, confidence, character, and a brighter future."
              </p>
              <span style={{ fontSize: '0.8rem', color: 'var(--primary-blue)', fontWeight: '600', marginTop: '6px', display: 'block' }}>
                — Sri Pragna Institutional Philosophy
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Principal Introduction Section */}
      <section style={{ padding: '4.5rem 0', background: '#FFFFFF' }}>
        <div className="container">
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '2.5rem',
            alignItems: 'center'
          }}>
            {/* Principal Visual Card */}
            <div style={{
              background: 'var(--gradient-dark)',
              color: '#FFFFFF',
              borderRadius: 'var(--radius-xl)',
              padding: '2.5rem 2rem',
              boxShadow: 'var(--shadow-xl)',
              position: 'relative',
              overflow: 'hidden'
            }}>
              <div style={{
                position: 'absolute',
                top: '-30px',
                right: '-30px',
                width: '180px',
                height: '180px',
                background: 'rgba(139, 92, 246, 0.25)',
                borderRadius: '50%',
                filter: 'blur(30px)'
              }}></div>

              <div style={{
                width: '70px',
                height: '70px',
                background: 'rgba(255, 255, 255, 0.1)',
                border: '2px solid rgba(255, 255, 255, 0.2)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.5rem'
              }}>
                <GraduationCap size={36} color="#60A5FA" />
              </div>

              <div style={{ fontSize: '0.82rem', fontWeight: '700', color: '#93C5FD', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '6px' }}>
                Founder & Principal
              </div>
              <h3 style={{ color: '#FFFFFF', fontSize: '1.65rem', marginBottom: '8px' }}>
                Lekkala Venkateshulu
              </h3>
              <div style={{ fontSize: '0.98rem', color: '#E2E8F0', fontWeight: '500', marginBottom: '1.25rem' }}>
                Qualifications: <strong>M.A., B.Ed.</strong> | Experience: <strong>20 Years</strong>
              </div>

              <p style={{ color: '#94A3B8', fontSize: '0.9rem', lineHeight: '1.6', marginBottom: '1.75rem' }}>
                A seasoned educationist with two decades of classroom leadership in Ananthapur, specializing in strengthening student foundations, building academic self-confidence, and guiding pupils toward board examination success.
              </p>

              <button
                className="btn btn-primary btn-sm"
                onClick={onOpenAppointmentModal}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <Calendar size={16} />
                <span>Schedule In-Person Meeting (5:30–9:30 PM)</span>
              </button>
            </div>

            {/* Principal Narrative & Core Commitments */}
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--primary-blue)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '8px' }}>
                Leadership & Teaching Philosophy
              </div>
              <h2 style={{ marginBottom: '1.25rem' }}>
                Personalized Academic Guidance Backed by Two Decades of Experience
              </h2>
              <p style={{ color: 'var(--text-muted)', lineHeight: '1.7', marginBottom: '1.25rem' }}>
                At Sri Pragna Tuition Center, we believe that no child is weak; every child learns at their own pace when supported by clear explanations, genuine encouragement, and consistent practice.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginTop: '1.5rem' }}>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                  <CheckCircle size={20} color="var(--primary-blue)" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.92rem', color: 'var(--deep-navy)' }}>Concept-First Learning</strong>
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Focusing on root fundamentals rather than rote memorization.</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                  <CheckCircle size={20} color="var(--primary-blue)" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.92rem', color: 'var(--deep-navy)' }}>Daily Academic Discipline</strong>
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Regular revision, supervised homework drills, and doubt clarification.</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                  <CheckCircle size={20} color="var(--primary-blue)" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.92rem', color: 'var(--deep-navy)' }}>Weekend Science Experiments</strong>
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Hands-on experiments making textbook physics and chemistry come alive.</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                  <CheckCircle size={20} color="var(--primary-blue)" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.92rem', color: 'var(--deep-navy)' }}>Extracurricular Enrichment</strong>
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Saturday & Sunday chess, memory puzzles, and confidence speaking.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Classes 1 to 10 Interactive Overview */}
      <section style={{ padding: '4.5rem 0', background: 'var(--main-bg)', borderTop: '1px solid var(--border-color)', borderBottom: '1px solid var(--border-color)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: '680px', margin: '0 auto 3rem auto' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--primary-blue)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '8px' }}>
              Classes 1 Through 10
            </div>
            <h2>Tailored Batches for Every Academic Stage</h2>
            <p style={{ color: 'var(--text-muted)', marginTop: '8px' }}>
              Select a class below to view the subjects covered, learning focus, and specialized batch schedules.
            </p>
          </div>

          {/* Grade Selector Tabs (Touch Friendly 10 Buttons) */}
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '8px',
            marginBottom: '2rem'
          }}>
            {classesData.map(c => (
              <button
                key={c.grade}
                type="button"
                onClick={() => setSelectedGrade(c.grade)}
                style={{
                  minWidth: '50px',
                  minHeight: '44px',
                  padding: '8px 16px',
                  borderRadius: 'var(--radius-md)',
                  fontWeight: selectedGrade === c.grade ? '700' : '600',
                  fontSize: '0.92rem',
                  border: selectedGrade === c.grade ? '2px solid var(--primary-blue)' : '1px solid var(--border-color)',
                  background: selectedGrade === c.grade ? 'var(--primary-blue)' : 'var(--card-bg)',
                  color: selectedGrade === c.grade ? '#FFFFFF' : 'var(--deep-navy)',
                  cursor: 'pointer',
                  boxShadow: selectedGrade === c.grade ? '0 4px 12px rgba(37, 99, 235, 0.25)' : 'var(--shadow-sm)',
                  transition: 'all 0.15s ease'
                }}
              >
                Class {c.grade}
              </button>
            ))}
          </div>

          {/* Active Class Highlight Card */}
          {currentClassInfo && (
            <div className="card" style={{
              maxWidth: '860px',
              margin: '0 auto',
              padding: '2rem',
              borderRadius: 'var(--radius-xl)',
              background: '#FFFFFF',
              boxShadow: 'var(--shadow-md)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.4rem', color: 'var(--deep-navy)' }}>
                    Class {currentClassInfo.grade} Academic Program
                  </h3>
                  <div style={{ fontSize: '0.85rem', color: 'var(--primary-blue)', fontWeight: '600', marginTop: '2px' }}>
                    Standard Batch • Monday through Sunday 5:00 PM – 9:30 PM
                  </div>
                </div>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => onOpenEnrollmentModal(currentClassInfo.grade, `Class ${currentClassInfo.grade} Enrollment`)}
                >
                  <span>Enroll for Class {currentClassInfo.grade}</span>
                  <ArrowRight size={15} />
                </button>
              </div>

              <div style={{ fontSize: '0.95rem', color: 'var(--text-main)', marginBottom: '1.5rem' }}>
                <strong>Learning Focus:</strong> {currentClassInfo.focus}
              </div>

              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
                  Core Subjects Taught
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {currentClassInfo.subjects.map((sub, i) => (
                    <span
                      key={i}
                      style={{
                        padding: '6px 14px',
                        borderRadius: 'var(--radius-full)',
                        background: 'var(--purple-light)',
                        color: 'var(--purple)',
                        border: '1px solid rgba(139, 92, 246, 0.2)',
                        fontWeight: '600',
                        fontSize: '0.85rem'
                      }}
                    >
                      {sub}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Practical Learning & Weekend Activities Section */}
      <section style={{ padding: '4.5rem 0', background: '#FFFFFF' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 3rem auto' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--primary-blue)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '8px' }}>
              Beyond The Textbook
            </div>
            <h2>Practical Science & Weekend Extracurriculars</h2>
            <p style={{ color: 'var(--text-muted)', marginTop: '8px' }}>
              True understanding blossoms when theoretical formulas are tested with real hands-on experiments and active minds.
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '1.75rem'
          }}>
            {/* Card 1: Practical Science */}
            <div className="card card-interactive" style={{ padding: '2rem' }}>
              <div style={{
                width: '52px',
                height: '52px',
                background: 'rgba(6, 182, 212, 0.12)',
                borderRadius: '14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.25rem'
              }}>
                <FlaskConical size={28} color="var(--cyan-accent)" />
              </div>
              <h3 style={{ fontSize: '1.2rem', marginBottom: '0.75rem' }}>
                Practical Experiments & Science Workshops
              </h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: '1.6' }}>
                Students observe and conduct live science demonstrations — light refraction, circuit wiring, chemical indicators, and microscope plant inspections — transforming abstract concepts into vivid memories.
              </p>
            </div>

            {/* Card 2: Saturday & Sunday Activities */}
            <div className="card card-interactive" style={{ padding: '2rem' }}>
              <div style={{
                width: '52px',
                height: '52px',
                background: 'rgba(139, 92, 246, 0.12)',
                borderRadius: '14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.25rem'
              }}>
                <Gamepad2 size={28} color="var(--purple)" />
              </div>
              <h3 style={{ fontSize: '1.2rem', marginBottom: '0.75rem' }}>
                Saturday & Sunday Educational Games
              </h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: '1.6' }}>
                Weekend afternoons feature strategic chess tournaments, spatial puzzle solving, mental arithmetic sprints, and general knowledge quizzes that sharpen cognitive focus and camaraderie.
              </p>
            </div>

            {/* Card 3: Spoken English & Confidence */}
            <div className="card card-interactive" style={{ padding: '2rem' }}>
              <div style={{
                width: '52px',
                height: '52px',
                background: 'rgba(37, 99, 235, 0.12)',
                borderRadius: '14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.25rem'
              }}>
                <Award size={28} color="var(--primary-blue)" />
              </div>
              <h3 style={{ fontSize: '1.2rem', marginBottom: '0.75rem' }}>
                Communication & Character Building
              </h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: '1.6' }}>
                Public speaking circles, student presentations, and value-based character discussions cultivate articulation, poise, and self-belief in young scholars.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Us Section (Genuine Data Only) */}
      <section style={{ padding: '4.5rem 0', background: 'var(--main-bg)', borderTop: '1px solid var(--border-color)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: '680px', margin: '0 auto 3rem auto' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--primary-blue)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '8px' }}>
              Institutional Principles
            </div>
            <h2>Why Families in Ananthapur Trust Sri Pragna</h2>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '1.5rem'
          }}>
            <div className="card" style={{ padding: '1.5rem' }}>
              <div style={{ fontWeight: '700', fontSize: '1.1rem', color: 'var(--deep-navy)', marginBottom: '0.5rem' }}>
                1. 20 Years Teaching Leadership
              </div>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: '1.6' }}>
                Guided by founder Lekkala Venkateshulu (M.A., B.Ed.), students learn under proven academic pedagogy honed over two decades.
              </p>
            </div>

            <div className="card" style={{ padding: '1.5rem' }}>
              <div style={{ fontWeight: '700', fontSize: '1.1rem', color: 'var(--deep-navy)', marginBottom: '0.5rem' }}>
                2. Disciplined Daily Study Routine
              </div>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: '1.6' }}>
                Scheduled evening classes ensure children cultivate regular study habits, finish school homework with clarity, and avoid last-minute exam panic.
              </p>
            </div>

            <div className="card" style={{ padding: '1.5rem' }}>
              <div style={{ fontWeight: '700', fontSize: '1.1rem', color: 'var(--deep-navy)', marginBottom: '0.5rem' }}>
                3. Individual Doubt Clearing
              </div>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: '1.6' }}>
                Small batch sizes ensure every student can ask questions without hesitation and receive personalized guidance.
              </p>
            </div>

            <div className="card" style={{ padding: '1.5rem' }}>
              <div style={{ fontWeight: '700', fontSize: '1.1rem', color: 'var(--deep-navy)', marginBottom: '0.5rem' }}>
                4. Transparent Parent Engagement
              </div>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: '1.6' }}>
                Open evening appointment slots with the Principal ensure parents stay genuinely informed about their child's real learning progress.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <section style={{ padding: '4.5rem 0', background: '#FFFFFF' }}>
        <div className="container" style={{ maxWidth: '800px' }}>
          <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--primary-blue)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '8px' }}>
              Got Questions?
            </div>
            <h2>Frequently Asked Questions</h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <div
                  key={index}
                  style={{
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-lg)',
                    overflow: 'hidden',
                    background: isOpen ? 'var(--main-bg)' : '#FFFFFF',
                    transition: 'background 0.2s ease'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    style={{
                      width: '100%',
                      padding: '1.25rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      textAlign: 'left',
                      fontWeight: '700',
                      fontSize: '1rem',
                      color: 'var(--deep-navy)'
                    }}
                  >
                    <span>{faq.q}</span>
                    {isOpen ? <ChevronUp size={20} color="var(--primary-blue)" /> : <ChevronDown size={20} color="var(--text-muted)" />}
                  </button>

                  {isOpen && (
                    <div style={{ padding: '0 1.25rem 1.25rem 1.25rem', color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: '1.6' }}>
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Location Map & Visit Card */}
      <section style={{ padding: '4.5rem 0', background: 'var(--main-bg)', borderTop: '1px solid var(--border-color)' }}>
        <div className="container">
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '2.5rem',
            alignItems: 'center'
          }}>
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--primary-blue)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '8px' }}>
                Center Location
              </div>
              <h2 style={{ marginBottom: '1rem' }}>Visit Sri Pragna Tuition Center</h2>
              <p style={{ color: 'var(--text-muted)', lineHeight: '1.6', marginBottom: '1.5rem' }}>
                Conveniently located near Sai Baba Temple, JNTUA Main Gate in Ananthapur, providing a safe, peaceful, and accessible study environment for students across town.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.92rem', marginBottom: '1.75rem' }}>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                  <MapPin size={20} color="var(--primary-blue)" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span>Near Sai Baba Temple, JNTUA Main Gate, Ananthapur, Andhra Pradesh, India</span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <a
                  href="https://www.google.com/maps/search/?api=1&query=Sai+Baba+Temple+JNTUA+Main+Gate+Ananthapur+Andhra+Pradesh"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary"
                >
                  <MapPin size={16} />
                  <span>Open in Google Maps / Directions</span>
                </a>
                <button className="btn btn-primary" onClick={onOpenAppointmentModal}>
                  <Calendar size={16} />
                  <span>Book Appointment</span>
                </button>
              </div>
            </div>

            {/* Map Card */}
            <div className="card" style={{ padding: '8px', overflow: 'hidden', height: '340px' }}>
              <iframe
                title="Sri Pragna Tuition Center Location Map"
                src="https://maps.google.com/maps?q=JNTUA+Main+Gate+Sai+Baba+Temple+Anantapur+Andhra+Pradesh&t=&z=15&ie=UTF8&iwloc=&output=embed"
                width="100%"
                height="100%"
                style={{ border: 0, borderRadius: 'var(--radius-lg)' }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              ></iframe>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
