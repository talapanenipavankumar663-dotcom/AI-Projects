import React, { useState, useEffect } from 'react';
import {
  X, BookOpen, Clock, Calendar, Users, Cpu, FileText,
  Video, CheckCircle, Sparkles, ExternalLink, ArrowRight, ShieldCheck
} from 'lucide-react';
import { academicsApi } from '../api';
import LoadingSpinner from './LoadingSpinner';

const ClassDetailModal = ({ classId, isOpen, onClose, onOpenEnrollmentModal, onOpenAppointmentModal }) => {
  const [classData, setClassData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (!isOpen || !classId) return;

    const fetchDetail = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await academicsApi.getClassDetail(classId);
        setClassData(res.data);
      } catch (err) {
        console.error('Failed to load class details:', err);
        setError('Could not load detailed class information from the database.');
      } finally {
        setLoading(false);
      }
    };

    fetchDetail();
  }, [isOpen, classId]);

  if (!isOpen) return null;

  const cl = classData?.class || {};
  const subjects = classData?.subjects || [];
  const timetables = classData?.timetables || [];
  const aiProgram = classData?.ai_program;
  const recordedLessons = classData?.recorded_lessons || [];
  const studyMaterials = classData?.study_materials || [];
  const schedSummary = classData?.schedule_summary || {};

  return (
    <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-content" style={{ maxWidth: '850px', maxHeight: '90vh', overflowY: 'auto' }} role="dialog" aria-modal="true">
        {/* Header */}
        <div className="modal-header" style={{ position: 'sticky', top: 0, background: 'var(--card-bg)', zIndex: 10, borderBottom: '1px solid var(--border-color)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '42px',
              height: '42px',
              background: 'var(--gradient-primary)',
              borderRadius: '12px',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: '800',
              fontSize: '1.1rem'
            }}>
              {cl.grade_number || 10}
            </div>
            <div>
              <h3 style={{ fontSize: '1.3rem', color: 'var(--deep-navy)', marginBottom: '2px' }}>
                {cl.name || `Class ${cl.grade_number}`} Academic Program
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Sri Pragna Tuition Center • Mon–Sat Batches • Founder: Lekkala Venkateshulu (M.A., B.Ed.)
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close modal"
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
            <X size={22} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="modal-body" style={{ padding: '1.25rem 1.5rem' }}>
          {loading ? (
            <div style={{ padding: '3rem 0', textAlign: 'center' }}>
              <LoadingSpinner label="Loading class syllabus, timetable, and learning resources..." />
            </div>
          ) : error ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--badge-danger)' }}>
              <p>{error}</p>
              <button className="btn btn-secondary btn-sm" onClick={onClose} style={{ marginTop: '1rem' }}>Close</button>
            </div>
          ) : (
            <div>
              {/* Internal Tab Navigation */}
              <div style={{
                display: 'flex',
                gap: '8px',
                overflowX: 'auto',
                borderBottom: '1px solid var(--border-color)',
                paddingBottom: '8px',
                marginBottom: '1.25rem'
              }}>
                {[
                  { id: 'overview', label: 'Overview & Schedule', icon: BookOpen },
                  { id: 'subjects', label: `Subjects (${subjects.length})`, icon: FileText },
                  { id: 'timetable', label: 'Weekly Timetable', icon: Clock },
                  ...(aiProgram ? [{ id: 'ai-program', label: 'Special AI Program ✨', icon: Cpu }] : []),
                  { id: 'recordings', label: `Recorded Classes (${recordedLessons.length})`, icon: Video },
                  { id: 'materials', label: `Study Notes (${studyMaterials.length})`, icon: FileText },
                ].map(t => {
                  const Icon = t.icon;
                  const isActive = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 14px',
                        borderRadius: 'var(--radius-full)',
                        border: isActive ? '1px solid var(--primary-blue)' : '1px solid transparent',
                        background: isActive ? 'var(--primary-blue-light)' : 'transparent',
                        color: isActive ? 'var(--primary-blue)' : 'var(--text-main)',
                        fontWeight: isActive ? '700' : '500',
                        fontSize: '0.86rem',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      <Icon size={15} />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Tab 1: Overview & Schedule */}
              {activeTab === 'overview' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div style={{
                    background: 'var(--gradient-dark)',
                    color: '#fff',
                    borderRadius: 'var(--radius-lg)',
                    padding: '1.5rem',
                    position: 'relative'
                  }}>
                    <span style={{ fontSize: '0.75rem', color: '#93C5FD', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Academic Structure
                    </span>
                    <h4 style={{ color: '#fff', fontSize: '1.2rem', margin: '4px 0 8px 0' }}>
                      Class {cl.grade_number} Academic Foundation Program
                    </h4>
                    <p style={{ color: '#CBD5E1', fontSize: '0.9rem', lineHeight: '1.6' }}>
                      Structured curriculum designed by Principal Lekkala Venkateshulu (20 Years Experience) covering state board syllabus with daily evening classes, practice problem sheets, and weekend science experiments.
                    </p>
                  </div>

                  {/* Schedule Details Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
                    <div className="card" style={{ padding: '1rem', background: 'var(--main-bg)' }}>
                      <strong style={{ display: 'block', fontSize: '0.92rem', color: 'var(--deep-navy)', marginBottom: '4px' }}>
                        🌅 Evening Batch (Main Core)
                      </strong>
                      <span style={{ fontSize: '0.85rem', color: 'var(--primary-blue)', fontWeight: '700' }}>
                        {schedSummary.evening_batch || '5:00 PM – 9:30 PM'}
                      </span>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                        Monday to Saturday comprehensive subject teaching & homework assistance.
                      </p>
                    </div>

                    <div className="card" style={{ padding: '1rem', background: 'var(--main-bg)' }}>
                      <strong style={{ display: 'block', fontSize: '0.92rem', color: 'var(--deep-navy)', marginBottom: '4px' }}>
                        🌄 Morning & Exam Drills
                      </strong>
                      <span style={{ fontSize: '0.85rem', color: 'var(--purple)', fontWeight: '700' }}>
                        {schedSummary.morning_batch || 'Admin Configurable'}
                      </span>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                        Configured by administration for board examination intensive revision and doubt solving.
                      </p>
                    </div>

                    <div className="card" style={{ padding: '1rem', background: 'var(--main-bg)' }}>
                      <strong style={{ display: 'block', fontSize: '0.92rem', color: 'var(--deep-navy)', marginBottom: '4px' }}>
                        📝 Daily Practice Sessions
                      </strong>
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-main)' }}>
                        {schedSummary.practice_sessions}
                      </span>
                    </div>

                    <div className="card" style={{ padding: '1rem', background: 'var(--main-bg)' }}>
                      <strong style={{ display: 'block', fontSize: '0.92rem', color: 'var(--deep-navy)', marginBottom: '4px' }}>
                        🔬 Weekend Practicals & Activities
                      </strong>
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-main)' }}>
                        {schedSummary.practical_sessions}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Subjects */}
              {activeTab === 'subjects' && (
                <div>
                  <h4 style={{ fontSize: '1.05rem', color: 'var(--deep-navy)', marginBottom: '0.75rem' }}>
                    Curriculum Subjects for Class {cl.grade_number}
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                    {subjects.map(s => (
                      <div key={s.id} className="card" style={{ padding: '1rem', borderLeft: '4px solid var(--primary-blue)' }}>
                        <div style={{ fontWeight: '700', fontSize: '0.95rem', color: 'var(--deep-navy)' }}>
                          {s.name}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                          Code: {s.code || `SUB-${s.id}`}
                        </div>
                        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '6px', lineHeight: '1.4' }}>
                          {s.description || 'Full syllabus coverage with textbook questions, formula sheets, and weekly unit tests.'}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tab 3: Weekly Timetable */}
              {activeTab === 'timetable' && (
                <div>
                  <h4 style={{ fontSize: '1.05rem', color: 'var(--deep-navy)', marginBottom: '0.75rem' }}>
                    Monday to Saturday Timetable (Evening Schedule)
                  </h4>
                  {timetables.length === 0 ? (
                    <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                      No active timetable scheduled for this class yet. Administrator will publish real batch times.
                    </div>
                  ) : (
                    <div style={{ overflowX: 'auto' }}>
                      <table className="table" style={{ width: '100%', fontSize: '0.88rem' }}>
                        <thead>
                          <tr>
                            <th>Day of Week</th>
                            <th>Subject</th>
                            <th>Time Slot</th>
                            <th>Faculty</th>
                            <th>Room / Lab</th>
                          </tr>
                        </thead>
                        <tbody>
                          {timetables.map(t => (
                            <tr key={t.id}>
                              <td><strong>{t.day_of_week}</strong></td>
                              <td><span className="badge badge-primary">{t.subject_name}</span></td>
                              <td>{t.start_time} – {t.end_time}</td>
                              <td>{t.teacher_name || 'Sri Pragna Faculty'}</td>
                              <td>{t.room || 'Main Hall'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 4: Special AI Program */}
              {activeTab === 'ai-program' && aiProgram && (
                <div>
                  <div style={{
                    background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(37, 99, 235, 0.1) 100%)',
                    border: '1px solid rgba(139, 92, 246, 0.25)',
                    borderRadius: 'var(--radius-lg)',
                    padding: '1.25rem',
                    marginBottom: '1.25rem'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--purple)', fontWeight: '700', fontSize: '0.85rem' }}>
                      <Sparkles size={18} />
                      <span>Special AI Learning Program (Classes 7–10)</span>
                    </div>
                    <h4 style={{ fontSize: '1.15rem', color: 'var(--deep-navy)', margin: '4px 0 6px 0' }}>
                      {aiProgram.title}
                    </h4>
                    <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                      {aiProgram.overview}
                    </p>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {aiProgram.modules.map((m, idx) => (
                      <div key={idx} className="card" style={{ padding: '1rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
                          <strong style={{ fontSize: '0.95rem', color: 'var(--deep-navy)' }}>
                            {idx + 1}. {m.title}
                          </strong>
                          {m.status && (
                            <span style={{
                              fontSize: '0.72rem',
                              fontWeight: '700',
                              padding: '2px 8px',
                              borderRadius: '999px',
                              background: '#FEF3C7',
                              color: '#B45309',
                              border: '1px solid #FCD34D'
                            }}>
                              {m.status}
                            </span>
                          )}
                        </div>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px', lineHeight: '1.5' }}>
                          {m.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tab 5: Recorded Classes */}
              {activeTab === 'recordings' && (
                <div>
                  <h4 style={{ fontSize: '1.05rem', color: 'var(--deep-navy)', marginBottom: '0.75rem' }}>
                    Recorded Lessons for Class {cl.grade_number}
                  </h4>
                  {recordedLessons.length === 0 ? (
                    <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
                      <Video size={42} color="var(--text-light)" style={{ margin: '0 auto 0.75rem auto' }} />
                      <h4 style={{ fontSize: '1.1rem', color: 'var(--deep-navy)', marginBottom: '4px' }}>No Recorded Lessons Available</h4>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', maxWidth: '400px', margin: '0 auto' }}>
                        Video lessons for Class {cl.grade_number} are uploaded by faculty as each topic completes. Check back after upcoming class sessions.
                      </p>
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
                      {recordedLessons.map(rec => (
                        <div key={rec.id} className="card" style={{ display: 'flex', flexDirection: 'column', padding: '1rem' }}>
                          <span className="badge badge-primary" style={{ alignSelf: 'flex-start', marginBottom: '6px' }}>
                            {rec.subject_name}
                          </span>
                          <strong style={{ fontSize: '0.95rem', color: 'var(--deep-navy)', marginBottom: '4px' }}>
                            {rec.title}
                          </strong>
                          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', flex: 1, marginBottom: '10px', lineHeight: '1.4' }}>
                            {rec.description}
                          </p>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
                            Duration: {rec.duration_minutes} mins • Teacher: {rec.teacher_name || 'Faculty'}
                          </div>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <a
                              href={rec.video_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-primary btn-sm"
                              style={{ flex: 1, justifyContent: 'center' }}
                            >
                              <Video size={14} />
                              <span>Watch Video</span>
                            </a>
                            {rec.study_material_url && (
                              <a
                                href={rec.study_material_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-secondary btn-sm"
                                title="Study notes PDF"
                              >
                                <ExternalLink size={14} />
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 6: Study Materials */}
              {activeTab === 'materials' && (
                <div>
                  <h4 style={{ fontSize: '1.05rem', color: 'var(--deep-navy)', marginBottom: '0.75rem' }}>
                    Study Notes & Reference Materials
                  </h4>
                  {studyMaterials.length === 0 ? (
                    <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
                      <FileText size={42} color="var(--text-light)" style={{ margin: '0 auto 0.75rem auto' }} />
                      <h4 style={{ fontSize: '1.1rem', color: 'var(--deep-navy)', marginBottom: '4px' }}>No Study Materials Uploaded</h4>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        Study materials and problem sheets for Class {cl.grade_number} will appear here.
                      </p>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {studyMaterials.map(m => (
                        <div key={m.id} className="card" style={{ padding: '0.85rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <strong style={{ fontSize: '0.92rem', color: 'var(--deep-navy)', display: 'block' }}>{m.title}</strong>
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Subject: {m.subject_name}</span>
                          </div>
                          {m.file_url && (
                            <a href={m.file_url} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
                              <ExternalLink size={14} />
                              <span>Open Notes</span>
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="modal-footer" style={{ position: 'sticky', bottom: 0, background: 'var(--card-bg)', zIndex: 10, borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <button className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              className="btn btn-outline"
              onClick={() => {
                onClose();
                if (onOpenAppointmentModal) onOpenAppointmentModal();
              }}
            >
              <Calendar size={16} />
              <span>Book Appointment</span>
            </button>
            <button
              className="btn btn-primary"
              onClick={() => {
                onClose();
                if (onOpenEnrollmentModal) onOpenEnrollmentModal(cl.grade_number, cl.name);
              }}
            >
              <span>Enroll for Class {cl.grade_number}</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClassDetailModal;
