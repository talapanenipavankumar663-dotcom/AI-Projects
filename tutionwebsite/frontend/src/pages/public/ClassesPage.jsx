import React, { useState, useEffect } from 'react';
import {
  BookOpen, Users, Calendar, Clock, ArrowRight, Filter, Search,
  Cpu, Sparkles, Video, FileText, CheckCircle, ExternalLink
} from 'lucide-react';
import { academicsApi } from '../../api';
import LoadingSpinner from '../../components/LoadingSpinner';
import ClassDetailModal from '../../components/ClassDetailModal';

const ClassesPage = ({ onOpenEnrollmentModal, onOpenAppointmentModal }) => {
  const [courses, setCourses] = useState([]);
  const [classes, setClasses] = useState([]);
  const [recordedLessons, setRecordedLessons] = useState([]);
  const [selectedGrade, setSelectedGrade] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClassIdForModal, setSelectedClassIdForModal] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [coursesRes, classesRes, recRes] = await Promise.all([
          academicsApi.getCourses(),
          academicsApi.getClasses(),
          academicsApi.getRecordedLessons(),
        ]);
        setCourses(coursesRes.data || []);
        setClasses(classesRes.data || []);
        setRecordedLessons(recRes.data || []);
      } catch (err) {
        console.error('Failed to load classes and courses:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const classDescriptions = {
    1: 'Foundational reading, writing, and early number concepts with personalized attention.',
    2: 'Sentence formation, mental arithmetic drills, and environmental observation.',
    3: 'Problem-solving logic, reading comprehension, and structured homework guidance.',
    4: 'Conceptual foundation in basic physical science, Telugu literature, and arithmetic.',
    5: 'Primary-to-middle school bridge, analytical question practice, and speed tests.',
    6: 'Subject-specific notebook discipline, weekly tests, and experimental science basics.',
    7: 'Step-by-step math derivations, physics fundamentals, and Junior AI introductory module.',
    8: 'High school transition, science experiment labs, and everyday AI practical applications.',
    9: 'Rigorous pre-board examination foundation, diagram mastery, formula drills, and AI coding.',
    10: 'Intensive SSC / State Board revision, daily practice papers, previous year questions, and AI projects.'
  };

  const filteredClasses = classes.filter((cl) => {
    if (selectedGrade !== 'ALL' && cl.grade_number !== Number(selectedGrade)) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = cl.name.toLowerCase().includes(q);
      const matchDesc = classDescriptions[cl.grade_number]?.toLowerCase().includes(q);
      return matchName || matchDesc;
    }
    return true;
  });

  const filteredCourses = courses.filter((c) => {
    const matchesGrade = selectedGrade === 'ALL' || c.class_room === Number(selectedGrade) || c.class_name?.includes(selectedGrade);
    const matchesSearch = !searchQuery ||
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.subject_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesGrade && matchesSearch;
  });

  const filteredRecordings = recordedLessons.filter((rec) => {
    const matchesGrade = selectedGrade === 'ALL' || rec.class_name?.includes(`Class ${selectedGrade}`);
    const matchesSearch = !searchQuery ||
      rec.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rec.subject_name?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesGrade && matchesSearch;
  });

  return (
    <div style={{ paddingBottom: '5rem' }}>
      {/* Header */}
      <section style={{
        background: 'var(--gradient-dark)',
        color: '#FFFFFF',
        padding: '3.5rem 0 3rem 0',
        textAlign: 'center'
      }}>
        <div className="container" style={{ maxWidth: '820px' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '4px 14px',
            background: 'rgba(56, 189, 248, 0.15)',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            borderRadius: '999px',
            fontSize: '0.82rem',
            color: '#38BDF8',
            marginBottom: '1rem',
            fontWeight: '600'
          }}>
            <Sparkles size={15} />
            <span>Class 1 to Class 10 • State Board & Foundation Curriculum</span>
          </div>
          <h1 style={{ color: '#FFFFFF', marginBottom: '0.75rem', fontSize: 'clamp(1.8rem, 4vw, 2.4rem)' }}>
            Classes & Academic Programs
          </h1>
          <p style={{ color: '#94A3B8', fontSize: '1.02rem', lineHeight: '1.6', maxWidth: '720px', margin: '0 auto' }}>
            Structured curriculum for Class 1 through Class 10 with verified syllabus, daily 45-minute practice drills, weekend practical experiment activities, and special AI learning for secondary grades.
          </p>
        </div>
      </section>

      <div className="container" style={{ marginTop: '2.5rem' }}>
        {/* Filters Bar */}
        <div className="card" style={{ padding: '1.25rem', marginBottom: '2.5rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', justifyContent: 'space-between' }}>
            {/* Search */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: '1 1 240px' }}>
              <Search size={18} color="var(--text-muted)" />
              <input
                type="text"
                placeholder="Search class, subject, or topic..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{
                  border: 'none',
                  outline: 'none',
                  fontSize: '0.95rem',
                  width: '100%',
                  background: 'transparent'
                }}
              />
            </div>

            {/* Grade Filter Chips */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              <button
                type="button"
                onClick={() => setSelectedGrade('ALL')}
                style={{
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-full)',
                  fontSize: '0.85rem',
                  fontWeight: selectedGrade === 'ALL' ? '700' : '500',
                  border: '1px solid var(--border-color)',
                  background: selectedGrade === 'ALL' ? 'var(--primary-blue)' : 'var(--card-bg)',
                  color: selectedGrade === 'ALL' ? '#FFFFFF' : 'var(--deep-navy)',
                  cursor: 'pointer'
                }}
              >
                All Classes
              </button>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((grade) => (
                <button
                  key={grade}
                  type="button"
                  onClick={() => setSelectedGrade(String(grade))}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 'var(--radius-full)',
                    fontSize: '0.85rem',
                    fontWeight: selectedGrade === String(grade) ? '700' : '500',
                    border: '1px solid var(--border-color)',
                    background: selectedGrade === String(grade) ? 'var(--primary-blue)' : 'var(--card-bg)',
                    color: selectedGrade === String(grade) ? '#FFFFFF' : 'var(--deep-navy)',
                    cursor: 'pointer'
                  }}
                >
                  Class {grade}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Section 1: All Classes (Classes 1 to 10 Directory) */}
        <div style={{ marginBottom: '3.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <span style={{ fontSize: '0.8rem', color: 'var(--primary-blue)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Standard Grade Levels
              </span>
              <h2 style={{ fontSize: '1.5rem', color: 'var(--deep-navy)', margin: '2px 0 0 0' }}>
                Classes 1 to 10 Academic Batches
              </h2>
            </div>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Click any class card to view full timetable, syllabus & resources
            </span>
          </div>

          {loading ? (
            <LoadingSpinner label="Loading classes from database..." />
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '1.5rem'
            }}>
              {filteredClasses.map((cl) => {
                const hasAi = cl.grade_number >= 7;
                return (
                  <div
                    key={cl.id}
                    className="card card-interactive"
                    onClick={() => setSelectedClassIdForModal(cl.id)}
                    style={{
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      padding: '1.5rem',
                      border: '1px solid var(--border-color)',
                      transition: 'transform 0.2s ease, box-shadow 0.2s ease'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                      <div style={{
                        width: '46px',
                        height: '46px',
                        background: 'var(--gradient-primary)',
                        borderRadius: '12px',
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: '800',
                        fontSize: '1.2rem',
                        boxShadow: '0 4px 10px rgba(37, 99, 235, 0.25)'
                      }}>
                        {cl.grade_number}
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                        <span style={{
                          padding: '3px 8px',
                          borderRadius: '999px',
                          background: 'var(--primary-blue-light)',
                          color: 'var(--primary-blue)',
                          fontSize: '0.74rem',
                          fontWeight: '700'
                        }}>
                          Mon–Sat Evening
                        </span>
                        {hasAi && (
                          <span style={{
                            padding: '3px 8px',
                            borderRadius: '999px',
                            background: '#F3E8FF',
                            color: '#7C3AED',
                            fontSize: '0.72rem',
                            fontWeight: '700',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}>
                            <Cpu size={12} />
                            <span>AI Program</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <h3 style={{ fontSize: '1.25rem', color: 'var(--deep-navy)', marginBottom: '0.4rem' }}>
                      {cl.name} Academic Program
                    </h3>

                    <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: '1.5', flex: 1, marginBottom: '1.25rem' }}>
                      {classDescriptions[cl.grade_number] || 'Comprehensive syllabus mastery, personalized mentoring, and daily homework guidance.'}
                    </p>

                    <div style={{
                      background: 'var(--main-bg)',
                      borderRadius: 'var(--radius-md)',
                      padding: '0.75rem 1rem',
                      fontSize: '0.8rem',
                      color: 'var(--text-main)',
                      marginBottom: '1rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Class Timings:</span>
                        <strong>5:00 PM – 9:30 PM (Evening)</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Batch Days:</span>
                        <strong>Mon – Sat + Sun Activities</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Classroom:</span>
                        <span>{cl.room_number || `Room ${cl.grade_number}`} (Max {cl.capacity || 30})</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ width: '100%', justifyContent: 'center' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedClassIdForModal(cl.id);
                      }}
                    >
                      <BookOpen size={15} />
                      <span>View Details, Subjects & Timetable</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Section 2: Special AI Learning Program (Classes 7–10) */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.06) 0%, rgba(139, 92, 246, 0.08) 100%)',
          border: '1px solid rgba(139, 92, 246, 0.25)',
          borderRadius: 'var(--radius-xl)',
          padding: '2rem',
          marginBottom: '3.5rem'
        }}>
          <div style={{ maxWidth: '800px', marginBottom: '1.5rem' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--purple)', fontWeight: '700', fontSize: '0.85rem', marginBottom: '6px' }}>
              <Cpu size={18} />
              <span>Future-Ready Skills • Classes 7, 8, 9 & 10</span>
            </div>
            <h2 style={{ fontSize: '1.5rem', color: 'var(--deep-navy)', marginBottom: '6px' }}>
              Sri Pragna Junior AI & Coding Scholars Program
            </h2>
            <p style={{ fontSize: '0.92rem', color: 'var(--text-muted)', lineHeight: '1.6' }}>
              Beyond textbook marks, Sri Pragna prepares young minds for the technology-driven world. Our weekend AI program instills analytical reasoning, computational problem-solving, and responsible digital citizenship.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
            {[
              {
                title: 'Introduction to AI',
                desc: 'How intelligent machines process information, neural intuition, and foundational concepts of data.'
              },
              {
                title: 'AI in Everyday Life',
                desc: 'Hands-on discovery of recommendation systems, speech recognition, smart maps, and computer vision.'
              },
              {
                title: 'Safe and Responsible AI Use',
                desc: 'Digital citizenship, privacy ethics, identifying misinformation, and responsible academic usage.'
              },
              {
                title: 'Beginner Coding & Problem-Solving',
                desc: 'Algorithmic thinking puzzles, flowcharts, logic building, and beginner Python syntax basics.'
              },
              {
                title: 'Practical Projects & Demonstrations',
                desc: 'Interactive experiments: rule-based chatbot modeling, image classification drills, and smart algorithms.'
              },
              {
                title: 'Guest Sessions by Software Engineers',
                desc: 'Interactive weekend Q&A and tech talks with software engineers and industry professionals.',
                status: 'Planned'
              }
            ].map((mod, idx) => (
              <div key={idx} className="card" style={{ padding: '1.25rem', background: '#FFFFFF' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '4px' }}>
                  <strong style={{ fontSize: '0.95rem', color: 'var(--deep-navy)' }}>
                    {idx + 1}. {mod.title}
                  </strong>
                  {mod.status && (
                    <span style={{
                      fontSize: '0.72rem',
                      fontWeight: '700',
                      padding: '2px 8px',
                      borderRadius: '999px',
                      background: '#FEF3C7',
                      color: '#B45309',
                      border: '1px solid #FCD34D'
                    }}>
                      {mod.status}
                    </span>
                  )}
                </div>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                  {mod.desc}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Section 3: Recorded Classes Library */}
        <div style={{ marginBottom: '3.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <span style={{ fontSize: '0.8rem', color: 'var(--primary-blue)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Digital Learning Portal
              </span>
              <h2 style={{ fontSize: '1.5rem', color: 'var(--deep-navy)', margin: '2px 0 0 0' }}>
                Recorded Classes & Study Notes
              </h2>
            </div>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              High-definition recorded lessons for revision and exam prep
            </span>
          </div>

          {filteredRecordings.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
              <Video size={48} color="var(--text-muted)" style={{ margin: '0 auto 1rem auto' }} />
              <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>No Recorded Classes Found</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', maxWidth: '450px', margin: '0 auto' }}>
                No recorded video lectures match your current filter. Please select "All Classes" or clear your search term.
              </p>
            </div>
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '1.5rem'
            }}>
              {filteredRecordings.map((rec) => (
                <div key={rec.id} className="card" style={{ display: 'flex', flexDirection: 'column', padding: '1.25rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                    <span className="badge badge-primary">{rec.class_name || 'Class Lesson'}</span>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={13} />
                      <span>{rec.duration_minutes} min</span>
                    </span>
                  </div>

                  <h3 style={{ fontSize: '1.05rem', color: 'var(--deep-navy)', marginBottom: '0.5rem' }}>
                    {rec.title}
                  </h3>
                  <div style={{ fontSize: '0.82rem', fontWeight: '600', color: 'var(--purple)', marginBottom: '0.75rem' }}>
                    Subject: {rec.subject_name}
                  </div>

                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.5', flex: 1, marginBottom: '1.25rem' }}>
                    {rec.description}
                  </p>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <a
                      href={rec.video_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary btn-sm"
                      style={{ flex: 1, justifyContent: 'center' }}
                    >
                      <Video size={15} />
                      <span>Play Lesson</span>
                    </a>
                    {rec.study_material_url && (
                      <a
                        href={rec.study_material_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                        title="Download Notes PDF"
                      >
                        <FileText size={15} />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Global Class Detail Modal */}
      {selectedClassIdForModal && (
        <ClassDetailModal
          classId={selectedClassIdForModal}
          isOpen={!!selectedClassIdForModal}
          onClose={() => setSelectedClassIdForModal(null)}
          onOpenEnrollmentModal={onOpenEnrollmentModal}
          onOpenAppointmentModal={onOpenAppointmentModal}
        />
      )}
    </div>
  );
};

export default ClassesPage;
