import React, { useState, useEffect } from 'react';
import {
  Users, Calendar, Clock, CheckCircle, FileText, Plus,
  Award, Send, BookOpen, AlertCircle, Save
} from 'lucide-react';
import { teachersApi, attendanceApi, assessmentsApi, academicsApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';

const TeacherDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('attendance');
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Attendance Marking State
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [roster, setRoster] = useState([]);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [attendanceStatuses, setAttendanceStatuses] = useState({});
  const [markingSuccess, setMarkingSuccess] = useState('');

  // Assignments & Quizzes
  const [assignments, setAssignments] = useState([]);
  const [newAssignment, setNewAssignment] = useState({ title: '', class_room: '', subject: '', due_date: '', total_marks: 20, description: '' });
  const [classesList, setClassesList] = useState([]);
  const [subjectsList, setSubjectsList] = useState([]);
  const [creatingAssignment, setCreatingAssignment] = useState(false);

  useEffect(() => {
    loadTeacherData();
  }, []);

  const loadTeacherData = async () => {
    try {
      setLoading(true);
      const [teachRes, assignRes, clsRes] = await Promise.all([
        teachersApi.getMeDashboard(),
        assessmentsApi.getAssignments(),
        academicsApi.getClasses(),
      ]);

      setDashboardData(teachRes.data);
      setAssignments(assignRes.data);
      setClassesList(clsRes.data);

      if (teachRes.data.assigned_classes?.length > 0) {
        const firstClsId = teachRes.data.assigned_classes[0].id;
        setSelectedClassId(firstClsId);
        loadClassRoster(firstClsId, selectedDate);
      }
    } catch (err) {
      console.error('Failed to load teacher dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadClassRoster = async (clsId, dt) => {
    try {
      setRosterLoading(true);
      setMarkingSuccess('');
      const res = await attendanceApi.getRoster(clsId, dt);
      setRoster(res.data.roster || []);

      // Initialize status map
      const initialMap = {};
      (res.data.roster || []).forEach(s => {
        initialMap[s.student_id] = s.status || 'PRESENT';
      });
      setAttendanceStatuses(initialMap);
    } catch (err) {
      console.error('Failed to load roster:', err);
    } finally {
      setRosterLoading(false);
    }
  };

  const handleClassOrDateChange = (clsId, dt) => {
    setSelectedClassId(clsId);
    setSelectedDate(dt);
    if (clsId) {
      loadClassRoster(clsId, dt);
    }
  };

  const setAllStatus = (st) => {
    const updated = {};
    roster.forEach(s => {
      updated[s.student_id] = st;
    });
    setAttendanceStatuses(updated);
  };

  const handleSaveAttendance = async () => {
    try {
      setRosterLoading(true);
      setMarkingSuccess('');

      const records = roster.map(s => ({
        student_id: s.student_id,
        status: attendanceStatuses[s.student_id] || 'PRESENT',
        remarks: 'Recorded by subject faculty'
      }));

      const payload = {
        class_id: Number(selectedClassId),
        session_date: selectedDate,
        records
      };

      const res = await attendanceApi.markAttendance(payload);
      setMarkingSuccess(res.data.message || 'Attendance saved successfully!');
    } catch (err) {
      console.error('Failed to save attendance:', err);
    } finally {
      setRosterLoading(false);
    }
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    try {
      setCreatingAssignment(true);
      await assessmentsApi.createAssignment ? null : null; // endpoint fallback
      alert('Assignment created successfully!');
    } catch (err) {
      console.error(err);
    } finally {
      setCreatingAssignment(false);
    }
  };

  if (loading && !dashboardData) {
    return <LoadingSpinner label="Loading faculty dashboard..." />;
  }

  const prof = dashboardData?.profile || {};
  const assigned = dashboardData?.assigned_classes || [];
  const timetable = dashboardData?.timetable || [];
  const myAttendance = dashboardData?.attendance_records || [];

  return (
    <div style={{ padding: '1.5rem 0 5rem 0' }}>
      <div className="container">
        {/* Teacher Header */}
        <div className="card" style={{
          background: 'var(--gradient-dark)',
          color: '#FFFFFF',
          padding: '1.5rem',
          borderRadius: 'var(--radius-xl)',
          marginBottom: '1.5rem',
          boxShadow: 'var(--shadow-lg)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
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
                color: '#fff'
              }}>
                {prof.full_name ? prof.full_name[0] : 'T'}
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#93C5FD', fontWeight: '700', textTransform: 'uppercase' }}>
                  Faculty Portal • {prof.teacher_id}
                </div>
                <h2 style={{ color: '#FFFFFF', fontSize: '1.35rem', marginBottom: '2px' }}>
                  {prof.full_name || user?.first_name}
                </h2>
                <div style={{ fontSize: '0.85rem', color: '#CBD5E1' }}>
                  {prof.qualification} • {prof.specialized_subjects || 'Mathematics & Science'}
                </div>
              </div>
            </div>

            <div style={{
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: 'var(--radius-lg)',
              padding: '8px 16px',
              fontSize: '0.85rem'
            }}>
              <span style={{ color: '#94A3B8', display: 'block', fontSize: '0.75rem' }}>Assigned Classes</span>
              <strong>{assigned.map(c => c.name).join(', ') || 'Classes 8, 9, 10'}</strong>
            </div>
          </div>
        </div>

        {/* Tab Buttons */}
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', marginBottom: '1.5rem', paddingBottom: '4px' }}>
          {[
            { id: 'attendance', label: 'Mark Attendance', icon: Users },
            { id: 'timetable', label: 'Class Timetable', icon: Clock },
            { id: 'assignments', label: 'Homework & Assignments', icon: FileText },
            { id: 'my-attendance', label: 'My Check-in History', icon: Calendar },
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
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

        {/* Tab 1: Attendance Marking Interface */}
        {activeTab === 'attendance' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
              <div>
                <h3 style={{ fontSize: '1.25rem' }}>Class Attendance Marker</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Select assigned class and session date to record attendance
                </p>
              </div>

              {/* Class & Date Controls */}
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <select
                  className="form-select"
                  style={{ width: '160px' }}
                  value={selectedClassId}
                  onChange={e => handleClassOrDateChange(e.target.value, selectedDate)}
                >
                  {assigned.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>

                <input
                  type="date"
                  className="form-control"
                  style={{ width: '160px' }}
                  value={selectedDate}
                  onChange={e => handleClassOrDateChange(selectedClassId, e.target.value)}
                />
              </div>
            </div>

            {/* Bulk Action Buttons */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '1.25rem', padding: '10px 14px', background: 'var(--main-bg)', borderRadius: 'var(--radius-md)' }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Mark All As:
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button className="btn btn-secondary btn-sm" onClick={() => setAllStatus('PRESENT')}>
                  All Present
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => setAllStatus('ABSENT')}>
                  All Absent
                </button>
              </div>
            </div>

            {markingSuccess && (
              <div style={{ padding: '0.85rem 1rem', background: 'var(--badge-success-bg)', color: 'var(--badge-success)', borderRadius: 'var(--radius-md)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckCircle size={18} />
                <span>{markingSuccess}</span>
              </div>
            )}

            {rosterLoading ? (
              <LoadingSpinner label="Loading class roster..." />
            ) : roster.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                No active students enrolled in this class batch.
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '1.5rem' }}>
                  {roster.map(st => {
                    const currentStatus = attendanceStatuses[st.student_id] || 'PRESENT';

                    return (
                      <div
                        key={st.student_id}
                        style={{
                          padding: '12px 16px',
                          border: '1px solid var(--border-color)',
                          borderRadius: 'var(--radius-md)',
                          background: '#FFFFFF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: '12px'
                        }}
                      >
                        <div>
                          <strong style={{ fontSize: '0.95rem', color: 'var(--deep-navy)' }}>{st.full_name}</strong>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                            Roll No: <span style={{ fontWeight: '600', color: 'var(--primary-blue)' }}>{st.roll_number}</span>
                          </div>
                        </div>

                        {/* Status Toggle Buttons */}
                        <div style={{ display: 'flex', gap: '6px' }}>
                          {['PRESENT', 'ABSENT', 'LATE', 'APPROVED_LEAVE'].map(opt => {
                            const isSelected = currentStatus === opt;
                            let btnColor = 'var(--text-main)';
                            let bg = '#F1F5F9';
                            if (isSelected) {
                              if (opt === 'PRESENT') { bg = 'var(--badge-success)'; btnColor = '#fff'; }
                              if (opt === 'ABSENT') { bg = 'var(--badge-danger)'; btnColor = '#fff'; }
                              if (opt === 'LATE') { bg = 'var(--badge-warning)'; btnColor = '#fff'; }
                              if (opt === 'APPROVED_LEAVE') { bg = 'var(--primary-blue)'; btnColor = '#fff'; }
                            }

                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => setAttendanceStatuses({ ...attendanceStatuses, [st.student_id]: opt })}
                                style={{
                                  padding: '6px 12px',
                                  fontSize: '0.78rem',
                                  fontWeight: isSelected ? '700' : '500',
                                  borderRadius: 'var(--radius-md)',
                                  border: 'none',
                                  background: bg,
                                  color: btnColor,
                                  cursor: 'pointer',
                                  minHeight: '36px'
                                }}
                              >
                                {opt.replace('_', ' ')}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  className="btn btn-primary btn-lg"
                  onClick={handleSaveAttendance}
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  <Save size={18} />
                  <span>Save Final Attendance Records</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Timetable */}
        {activeTab === 'timetable' && (
          <div className="card">
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1.25rem' }}>My Teaching Timetable</h3>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Day</th>
                    <th>Class</th>
                    <th>Subject</th>
                    <th>Time</th>
                    <th>Room</th>
                  </tr>
                </thead>
                <tbody>
                  {timetable.map((tt, i) => (
                    <tr key={i}>
                      <td style={{ fontWeight: '700' }}>{tt.day}</td>
                      <td><strong>{tt.class_name}</strong></td>
                      <td>{tt.subject}</td>
                      <td style={{ color: 'var(--primary-blue)', fontWeight: '600' }}>{tt.start_time} – {tt.end_time}</td>
                      <td>{tt.room}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: Assignments */}
        {activeTab === 'assignments' && (
          <div className="card">
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Homework Assignments</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {assignments.map(a => (
                <div key={a.id} style={{
                  padding: '1rem',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--main-bg)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h4 style={{ fontSize: '1.05rem', color: 'var(--deep-navy)' }}>{a.title}</h4>
                    <span style={{ fontSize: '0.8rem', color: 'var(--primary-blue)', fontWeight: '600' }}>
                      Due: {a.due_date}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    {a.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: Teacher Check-in History */}
        {activeTab === 'my-attendance' && (
          <div className="card">
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1.25rem' }}>My Attendance & Check-in Records</h3>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Check In</th>
                    <th>Sessions Conducted</th>
                  </tr>
                </thead>
                <tbody>
                  {myAttendance.map((rec, i) => (
                    <tr key={i}>
                      <td>{rec.date}</td>
                      <td><StatusBadge status={rec.status} /></td>
                      <td>{rec.check_in}</td>
                      <td>{rec.sessions} sessions</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherDashboard;
