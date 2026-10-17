import React, { useState, useEffect } from 'react';
import {
  GraduationCap, Calendar, Clock, Award, CheckCircle, AlertCircle,
  BookOpen, Video, FileText, Send, DollarSign, Download, Check, AlertTriangle
} from 'lucide-react';
import { studentsApi, attendanceApi, academicsApi, assessmentsApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import ReceiptModal from '../../components/ReceiptModal';

const StudentDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Leave Request Form State
  const [leaveForm, setLeaveForm] = useState({ start_date: '', end_date: '', reason: '' });
  const [leaveSubmitting, setLeaveSubmitting] = useState(false);
  const [leaveMsg, setLeaveMsg] = useState('');
  const [leaveList, setLeaveList] = useState([]);

  // Study Materials & Live Classes
  const [materials, setMaterials] = useState([]);
  const [liveClasses, setLiveClasses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [activeQuizzes, setActiveQuizzes] = useState([]);

  // Quiz Taking Modal / Screen
  const [takingQuiz, setTakingQuiz] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [quizResult, setQuizResult] = useState(null);

  // Selected Receipt Modal
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  useEffect(() => {
    loadStudentData();
  }, []);

  const loadStudentData = async () => {
    try {
      setLoading(true);
      const [dashRes, matRes, liveRes, assignRes, quizRes, leaveRes] = await Promise.all([
        studentsApi.getMeDashboard(),
        academicsApi.getStudyMaterials(),
        academicsApi.getLiveClasses(),
        assessmentsApi.getAssignments(),
        assessmentsApi.getAssessments(),
        attendanceApi.getLeaveRequests(),
      ]);

      setDashboardData(dashRes.data);
      setMaterials(matRes.data);
      setLiveClasses(liveRes.data);
      setAssignments(assignRes.data);
      setActiveQuizzes(quizRes.data);
      setLeaveList(leaveRes.data);
    } catch (err) {
      console.error('Failed to load student dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLeaveSubmit = async (e) => {
    e.preventDefault();
    setLeaveMsg('');
    try {
      setLeaveSubmitting(true);
      const res = await attendanceApi.submitLeaveRequest(leaveForm);
      setLeaveMsg('Leave request submitted successfully. Awaiting administrative review.');
      setLeaveForm({ start_date: '', end_date: '', reason: '' });
      // Refresh leave list
      const updated = await attendanceApi.getLeaveRequests();
      setLeaveList(updated.data);
    } catch (err) {
      console.error('Error submitting leave:', err);
      setLeaveMsg('Failed to submit leave request. Please check your dates.');
    } finally {
      setLeaveSubmitting(false);
    }
  };

  const handleStartQuiz = async (quizId) => {
    try {
      setLoading(true);
      const res = await assessmentsApi.getAssessmentDetail(quizId);
      setTakingQuiz(res.data);
      setQuizAnswers({});
      setQuizResult(null);
    } catch (err) {
      console.error('Failed to load quiz details:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitQuizAnswers = async () => {
    if (!takingQuiz) return;
    try {
      setSubmittingQuiz(true);
      const formattedAnswers = Object.entries(quizAnswers).map(([qId, opt]) => ({
        question_id: Number(qId),
        selected_option: opt,
      }));

      const res = await assessmentsApi.submitAssessment(takingQuiz.id, formattedAnswers);
      setQuizResult(res.data);
      // Reload dashboard results
      loadStudentData();
    } catch (err) {
      console.error('Quiz submission error:', err);
    } finally {
      setSubmittingQuiz(false);
    }
  };

  if (loading && !dashboardData) {
    return <LoadingSpinner label="Loading your personal student records..." />;
  }

  const p = dashboardData?.profile || {};
  const att = dashboardData?.attendance || {};
  const fees = dashboardData?.fees || {};
  const results = dashboardData?.results || [];
  const timetable = dashboardData?.timetable || [];

  return (
    <div style={{ padding: '1.5rem 0 5rem 0' }}>
      <div className="container">
        {/* Mobile-Priority Header Card */}
        <div className="card" style={{
          background: 'var(--gradient-dark)',
          color: '#FFFFFF',
          padding: '1.5rem',
          borderRadius: 'var(--radius-xl)',
          marginBottom: '1.5rem',
          boxShadow: 'var(--shadow-lg)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div style={{
                width: '50px',
                height: '50px',
                background: 'var(--gradient-primary)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: '700',
                fontSize: '1.2rem',
                color: '#fff',
                boxShadow: '0 4px 10px rgba(37, 99, 235, 0.4)'
              }}>
                {p.full_name ? p.full_name[0] : 'S'}
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#93C5FD', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Student Academic Portal
                </div>
                <h2 style={{ color: '#FFFFFF', fontSize: '1.35rem', marginBottom: '2px' }}>
                  {p.full_name || user?.first_name}
                </h2>
                <div style={{ fontSize: '0.85rem', color: '#CBD5E1' }}>
                  Roll No: <strong style={{ color: '#93C5FD' }}>{p.roll_number}</strong> | {p.class_name}
                </div>
              </div>
            </div>

            {/* Attendance Percentage Badge on Top */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: 'var(--radius-lg)',
              padding: '8px 16px',
              textAlign: 'center'
            }}>
              <span style={{ fontSize: '0.72rem', color: '#94A3B8', textTransform: 'uppercase', display: 'block' }}>Attendance</span>
              <strong style={{ fontSize: '1.25rem', color: att.percentage >= 75 ? '#4ADE80' : '#F87171' }}>
                {att.percentage || 0}%
              </strong>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Tabs (Scrollable Bar) */}
        <div style={{
          display: 'flex',
          overflowX: 'auto',
          gap: '8px',
          paddingBottom: '8px',
          marginBottom: '1.5rem',
          scrollbarWidth: 'none'
        }}>
          {[
            { id: 'overview', label: 'Overview', icon: BookOpen },
            { id: 'attendance', label: 'Attendance', icon: Calendar },
            { id: 'timetable', label: 'Timetable', icon: Clock },
            { id: 'quizzes', label: 'Quizzes & Tests', icon: Award },
            { id: 'assignments', label: 'Assignments', icon: FileText },
            { id: 'materials', label: 'Study Materials', icon: Video },
            { id: 'leave', label: 'Leave Requests', icon: Send },
            { id: 'fees', label: 'Fees & Receipts', icon: DollarSign },
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => { setActiveTab(tab.id); setTakingQuiz(null); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 16px',
                  borderRadius: 'var(--radius-full)',
                  border: isActive ? '2px solid var(--primary-blue)' : '1px solid var(--border-color)',
                  background: isActive ? 'var(--primary-blue)' : 'var(--card-bg)',
                  color: isActive ? '#FFFFFF' : 'var(--deep-navy)',
                  fontWeight: isActive ? '700' : '600',
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  minHeight: '44px'
                }}
              >
                <Icon size={16} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: Overview Screen */}
        {activeTab === 'overview' && (
          <div>
            {/* Quick KPI Stat Cards */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '1rem',
              marginBottom: '1.75rem'
            }}>
              <div className="card" style={{ padding: '1.25rem' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Class Sessions</span>
                <h3 style={{ fontSize: '1.5rem', color: 'var(--deep-navy)', marginTop: '4px' }}>
                  {att.total_sessions || 0}
                </h3>
                <span style={{ fontSize: '0.78rem', color: 'var(--badge-success)', fontWeight: '600' }}>
                  {att.present_days || 0} Present Days
                </span>
              </div>

              <div className="card" style={{ padding: '1.25rem' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Latest Test Score</span>
                <h3 style={{ fontSize: '1.5rem', color: 'var(--primary-blue)', marginTop: '4px' }}>
                  {results.length > 0 ? `${results[0].obtained_marks}/${results[0].total_marks}` : 'N/A'}
                </h3>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {results.length > 0 ? results[0].assessment_title : 'No tests evaluated yet'}
                </span>
              </div>

              <div className="card" style={{ padding: '1.25rem' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Pending Assignments</span>
                <h3 style={{ fontSize: '1.5rem', color: 'var(--purple)', marginTop: '4px' }}>
                  {assignments.length}
                </h3>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Due this week
                </span>
              </div>

              <div className="card" style={{ padding: '1.25rem' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Fee Balance</span>
                <h3 style={{ fontSize: '1.5rem', color: Number(fees.balance_remaining) > 0 ? 'var(--badge-danger)' : 'var(--badge-success)', marginTop: '4px' }}>
                  ₹{fees.balance_remaining || '0.00'}
                </h3>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {Number(fees.balance_remaining) > 0 ? 'Due for settlement' : 'Fully Cleared'}
                </span>
              </div>
            </div>

            {/* Two Column Layout on Desktop */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
              {/* Daily Schedule Card */}
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h3 style={{ fontSize: '1.15rem' }}>Today's Class Schedule</h3>
                  <button className="btn btn-outline btn-sm" onClick={() => setActiveTab('timetable')}>
                    Full Timetable
                  </button>
                </div>
                {timetable.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No classes scheduled today.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {timetable.slice(0, 3).map((item, idx) => (
                      <div key={idx} style={{
                        padding: '10px 14px',
                        background: 'var(--main-bg)',
                        borderRadius: 'var(--radius-md)',
                        borderLeft: '4px solid var(--primary-blue)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}>
                        <div>
                          <strong style={{ fontSize: '0.92rem', color: 'var(--deep-navy)' }}>{item.subject}</strong>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Faculty: {item.teacher}</div>
                        </div>
                        <div style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--primary-blue)' }}>
                          {item.start_time} – {item.end_time}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Published Marks Summary */}
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h3 style={{ fontSize: '1.15rem' }}>Recent Test Results</h3>
                  <button className="btn btn-outline btn-sm" onClick={() => setActiveTab('quizzes')}>
                    View All Tests
                  </button>
                </div>
                {results.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No test results published yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {results.slice(0, 3).map((r, idx) => (
                      <div key={idx} style={{
                        padding: '10px 14px',
                        background: 'var(--main-bg)',
                        borderRadius: 'var(--radius-md)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}>
                        <div>
                          <strong style={{ fontSize: '0.92rem', color: 'var(--deep-navy)' }}>{r.assessment_title}</strong>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{r.subject} • {r.submitted_at}</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <span style={{ fontSize: '1.05rem', fontWeight: '800', color: 'var(--badge-success)' }}>
                            {r.obtained_marks}/{r.total_marks}
                          </span>
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block' }}>
                            ({r.percentage}%)
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Attendance Records */}
        {activeTab === 'attendance' && (
          <div className="card">
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>My Attendance History</h3>

            {/* Summary Stat Bar */}
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '1rem',
              padding: '1rem',
              background: 'var(--main-bg)',
              borderRadius: 'var(--radius-lg)',
              marginBottom: '1.5rem'
            }}>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Scheduled:</span>
                <strong style={{ marginLeft: '6px' }}>{att.total_sessions || 0}</strong>
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Present:</span>
                <strong style={{ marginLeft: '6px', color: 'var(--badge-success)' }}>{att.present_days || 0}</strong>
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Absent:</span>
                <strong style={{ marginLeft: '6px', color: 'var(--badge-danger)' }}>{att.absent_days || 0}</strong>
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Approved Leave:</span>
                <strong style={{ marginLeft: '6px', color: 'var(--badge-info)' }}>{att.leave_days || 0}</strong>
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Attendance %:</span>
                <strong style={{ marginLeft: '6px', color: 'var(--primary-blue)' }}>{att.percentage || 0}%</strong>
              </div>
            </div>

            {/* Attendance Table */}
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Attendance Status</th>
                    <th>Session Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {att.records && att.records.length > 0 ? (
                    att.records.map((rec, i) => (
                      <tr key={i}>
                        <td style={{ fontWeight: '600' }}>{rec.date}</td>
                        <td><StatusBadge status={rec.status} /></td>
                        <td style={{ color: 'var(--text-muted)' }}>{rec.remarks || 'Regular evening class'}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="3" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                        No attendance records logged yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: Timetable */}
        {activeTab === 'timetable' && (
          <div className="card">
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1.25rem' }}>Weekly Class Timetable</h3>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Day</th>
                    <th>Subject</th>
                    <th>Time Slot</th>
                    <th>Room</th>
                    <th>Faculty</th>
                  </tr>
                </thead>
                <tbody>
                  {timetable.map((tt, i) => (
                    <tr key={i}>
                      <td style={{ fontWeight: '700', color: 'var(--deep-navy)' }}>{tt.day}</td>
                      <td><strong>{tt.subject}</strong></td>
                      <td style={{ color: 'var(--primary-blue)', fontWeight: '600' }}>{tt.start_time} – {tt.end_time}</td>
                      <td>{tt.room}</td>
                      <td>{tt.teacher}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 4: Quizzes & Interactive Test Taking */}
        {activeTab === 'quizzes' && (
          <div>
            {takingQuiz ? (
              /* Interactive Quiz Execution Screen */
              <div className="card" style={{ maxWidth: '720px', margin: '0 auto', padding: '2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                  <div>
                    <h3 style={{ fontSize: '1.3rem' }}>{takingQuiz.title}</h3>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      Total Questions: {takingQuiz.questions?.length} | Time Duration: {takingQuiz.duration_minutes} Mins
                    </div>
                  </div>
                  <button className="btn btn-secondary btn-sm" onClick={() => setTakingQuiz(null)}>
                    Exit Test
                  </button>
                </div>

                {quizResult ? (
                  /* Quiz Result Screen */
                  <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
                    <CheckCircle size={54} color="var(--badge-success)" style={{ margin: '0 auto 1rem auto' }} />
                    <h3 style={{ fontSize: '1.4rem', color: 'var(--deep-navy)', marginBottom: '0.5rem' }}>
                      Test Submitted Successfully!
                    </h3>
                    <div style={{ fontSize: '2rem', fontWeight: '800', color: 'var(--primary-blue)', margin: '1rem 0' }}>
                      {quizResult.obtained_marks} / {quizResult.total_marks} Marks
                    </div>
                    <div style={{ fontSize: '1.1rem', fontWeight: '600', color: 'var(--deep-navy)', marginBottom: '0.5rem' }}>
                      Score: {quizResult.percentage}%
                    </div>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: '1.5rem' }}>
                      Feedback: {quizResult.feedback}
                    </p>
                    <button className="btn btn-primary" onClick={() => { setTakingQuiz(null); setQuizResult(null); }}>
                      Back to Assessments
                    </button>
                  </div>
                ) : (
                  /* Question Answering Form */
                  <div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '2rem' }}>
                      {takingQuiz.questions?.map((q, idx) => (
                        <div key={q.id} style={{
                          padding: '1.25rem',
                          background: 'var(--main-bg)',
                          border: '1px solid var(--border-color)',
                          borderRadius: 'var(--radius-lg)'
                        }}>
                          <div style={{ fontWeight: '700', fontSize: '0.95rem', color: 'var(--deep-navy)', marginBottom: '1rem' }}>
                            Q{idx + 1}. {q.question_text}
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginLeft: '8px' }}>({q.marks} Marks)</span>
                          </div>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {['A', 'B', 'C', 'D'].map(opt => {
                              const optText = q[`option_${opt.toLowerCase()}`];
                              if (!optText) return null;
                              const isChecked = quizAnswers[q.id] === opt;

                              return (
                                <label
                                  key={opt}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '10px',
                                    padding: '10px 14px',
                                    borderRadius: 'var(--radius-md)',
                                    border: isChecked ? '2px solid var(--primary-blue)' : '1px solid var(--border-color)',
                                    background: isChecked ? 'var(--primary-blue-light)' : '#FFFFFF',
                                    cursor: 'pointer',
                                    fontSize: '0.9rem'
                                  }}
                                >
                                  <input
                                    type="radio"
                                    name={`question_${q.id}`}
                                    checked={isChecked}
                                    onChange={() => setQuizAnswers({ ...quizAnswers, [q.id]: opt })}
                                    style={{ accentColor: 'var(--primary-blue)', width: '18px', height: '18px' }}
                                  />
                                  <span><strong>{opt}.</strong> {optText}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    <button
                      className="btn btn-primary btn-lg"
                      onClick={handleSubmitQuizAnswers}
                      disabled={submittingQuiz || Object.keys(quizAnswers).length === 0}
                      style={{ width: '100%', justifyContent: 'center' }}
                    >
                      <span>{submittingQuiz ? 'Submitting Answers...' : 'Submit Assessment'}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* Quiz List */
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
                {activeQuizzes.map(quiz => (
                  <div key={quiz.id} className="card card-interactive">
                    <div style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--primary-blue)', textTransform: 'uppercase' }}>
                      {quiz.assessment_type}
                    </div>
                    <h3 style={{ fontSize: '1.2rem', margin: '6px 0' }}>{quiz.title}</h3>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                      Subject: {quiz.subject_name} • Duration: {quiz.duration_minutes} Mins • Total: {quiz.total_marks} Marks
                    </div>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => handleStartQuiz(quiz.id)}
                      style={{ width: '100%', justifyContent: 'center' }}
                    >
                      <span>Attempt Online Quiz</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 5: Assignments */}
        {activeTab === 'assignments' && (
          <div className="card">
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1.25rem' }}>Homework & Assignments</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {assignments.map(a => (
                <div key={a.id} style={{
                  padding: '1.25rem',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-lg)',
                  background: 'var(--main-bg)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
                    <div>
                      <h4 style={{ fontSize: '1.1rem', color: 'var(--deep-navy)' }}>{a.title}</h4>
                      <div style={{ fontSize: '0.82rem', color: 'var(--primary-blue)', fontWeight: '600' }}>
                        {a.subject_name} • Due Date: {a.due_date}
                      </div>
                    </div>
                    <span style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--text-muted)' }}>
                      Total: {a.total_marks} Marks
                    </span>
                  </div>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: '10px 0' }}>
                    {a.description}
                  </p>
                  {a.attachment_url && (
                    <a
                      href={a.attachment_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary btn-sm"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                    >
                      <Download size={15} />
                      <span>Download Assignment Sheet</span>
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 6: Study Materials & Live Classes */}
        {activeTab === 'materials' && (
          <div>
            {/* Live Class Links */}
            <div className="card" style={{ marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Video size={20} color="var(--badge-danger)" />
                <span>Live Doubt Clearing Sessions</span>
              </h3>
              {liveClasses.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No live sessions scheduled today.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {liveClasses.map(lc => (
                    <div key={lc.id} style={{
                      padding: '1rem',
                      background: 'var(--main-bg)',
                      borderRadius: 'var(--radius-md)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '12px'
                    }}>
                      <div>
                        <strong style={{ fontSize: '0.95rem', color: 'var(--deep-navy)' }}>{lc.title}</strong>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                          Faculty: {lc.teacher_name} • Scheduled: {new Date(lc.scheduled_at).toLocaleString()}
                        </div>
                      </div>
                      <a
                        href={lc.meeting_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary btn-sm"
                      >
                        Join Live Class
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Study Material Documents */}
            <div className="card">
              <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>Study Materials & Mind Maps</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {materials.map(m => (
                  <div key={m.id} style={{
                    padding: '1rem',
                    background: 'var(--main-bg)',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '10px'
                  }}>
                    <div>
                      <strong style={{ fontSize: '0.95rem' }}>{m.title}</strong>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        Subject: {m.subject_name} • {m.description}
                      </div>
                    </div>
                    {m.file_url && (
                      <a
                        href={m.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                      >
                        <Download size={14} />
                        <span>Download PDF</span>
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 7: Leave Requests */}
        {activeTab === 'leave' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
            <div className="card">
              <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>Submit Leave Request</h3>
              {leaveMsg && (
                <div style={{ padding: '0.75rem', background: 'var(--primary-blue-light)', color: 'var(--primary-blue)', borderRadius: 'var(--radius-md)', fontSize: '0.88rem', marginBottom: '1rem' }}>
                  {leaveMsg}
                </div>
              )}
              <form onSubmit={handleLeaveSubmit}>
                <div className="form-group">
                  <label className="form-label">Start Date *</label>
                  <input
                    type="date"
                    required
                    className="form-control"
                    value={leaveForm.start_date}
                    onChange={e => setLeaveForm({ ...leaveForm, start_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date *</label>
                  <input
                    type="date"
                    required
                    className="form-control"
                    value={leaveForm.end_date}
                    onChange={e => setLeaveForm({ ...leaveForm, end_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Reason *</label>
                  <textarea
                    required
                    className="form-textarea"
                    placeholder="e.g. Health fever or family function"
                    value={leaveForm.reason}
                    onChange={e => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={leaveSubmitting} style={{ width: '100%', justifyContent: 'center' }}>
                  {leaveSubmitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </form>
            </div>

            <div className="card">
              <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>Leave History & Approvals</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {leaveList.map(item => (
                  <div key={item.id} style={{
                    padding: '12px',
                    background: 'var(--main-bg)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-color)'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                      <strong>{item.start_date} to {item.end_date}</strong>
                      <StatusBadge status={item.status} />
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{item.reason}</div>
                    {item.admin_notes && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--primary-blue)', marginTop: '4px' }}>
                        Note: {item.admin_notes}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 8: Fees & Receipts */}
        {activeTab === 'fees' && (
          <div className="card">
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Tuition Fee Summary & Receipts</h3>
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '1.5rem',
              padding: '1.25rem',
              background: 'var(--main-bg)',
              borderRadius: 'var(--radius-lg)',
              marginBottom: '1.5rem'
            }}>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Agreed Monthly Fee:</span>
                <h4 style={{ fontSize: '1.2rem', color: 'var(--deep-navy)', marginTop: '2px' }}>₹{fees.agreed_monthly_fee}</h4>
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Amount Paid:</span>
                <h4 style={{ fontSize: '1.2rem', color: 'var(--badge-success)', marginTop: '2px' }}>₹{fees.total_paid}</h4>
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Remaining Balance:</span>
                <h4 style={{ fontSize: '1.2rem', color: Number(fees.balance_remaining) > 0 ? 'var(--badge-danger)' : 'var(--badge-success)', marginTop: '2px' }}>
                  ₹{fees.balance_remaining}
                </h4>
              </div>
            </div>

            {fees.latest_receipt && fees.latest_receipt !== 'N/A' && (
              <div>
                <h4 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Official Receipt</h4>
                <div style={{
                  padding: '12px 16px',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <strong>Receipt #{fees.latest_receipt}</strong>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Official Institutional Fee Receipt</div>
                  </div>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => setSelectedReceipt(fees.latest_receipt)}
                  >
                    View & Print Receipt
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Printable Receipt Modal */}
      {selectedReceipt && (
        <ReceiptModal
          isOpen={!!selectedReceipt}
          receiptNumber={selectedReceipt}
          onClose={() => setSelectedReceipt(null)}
        />
      )}
    </div>
  );
};

export default StudentDashboard;
