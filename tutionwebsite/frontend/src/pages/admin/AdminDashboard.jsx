import React, { useState, useEffect } from 'react';
import {
  Users, DollarSign, Calendar, Clock, Search, FileText, CheckCircle,
  AlertCircle, Download, Settings, Award, Calculator, ShieldCheck, Mail, Printer, ArrowRight
} from 'lucide-react';
import {
  reportsApi, studentsApi, feesApi, payrollApi,
  appointmentsApi, notificationsApi, authApi, academicsApi
} from '../../api';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import ReceiptModal from '../../components/ReceiptModal';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Roll Number Search State (Section 9)
  const [searchRollInput, setSearchRollInput] = useState('SP2026-001');
  const [searchedStudentData, setSearchedStudentData] = useState(null);
  const [searchingRoll, setSearchingRoll] = useState(false);
  const [rollSearchError, setRollSearchError] = useState('');

  // Selected Receipt Modal
  const [viewingReceipt, setViewingReceipt] = useState(null);

  // Teacher Salary Calculator State (Section 11)
  const [teacherList, setTeacherList] = useState([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [salaryMonth, setSalaryMonth] = useState(10);
  const [salaryYear, setSalaryYear] = useState(2026);
  const [salaryPreview, setSalaryPreview] = useState(null);
  const [calculatingSalary, setCalculatingSalary] = useState(false);
  const [salaryBonus, setSalaryBonus] = useState('0.00');
  const [salaryDeduction, setSalaryDeduction] = useState('0.00');
  const [payrollApprovalMsg, setPayrollApprovalMsg] = useState('');

  // Appointments Management State
  const [appointmentsList, setAppointmentsList] = useState([]);
  const [appointmentFilter, setAppointmentFilter] = useState('');

  // Holidays Publisher State
  const [holidayForm, setHolidayForm] = useState({ title: '', reason: '', start_date: '', end_date: '', description: '', audience: 'ALL' });
  const [holidayMsg, setHolidayMsg] = useState('');

  // Record Payment Modal / Form State
  const [paymentForm, setPaymentForm] = useState({
    student_id: '',
    amount: '',
    payment_method: 'UPI',
    transaction_id: '',
    remarks: ''
  });
  const [paymentMsg, setPaymentMsg] = useState('');

  // Settings State
  const [settingsForm, setSettingsForm] = useState(null);
  const [settingsMsg, setSettingsMsg] = useState('');

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [statsRes, appRes, setRes] = await Promise.all([
        reportsApi.getDashboardStats(),
        appointmentsApi.getAdminList(),
        authApi.getCenterSettings(),
      ]);
      setStats(statsRes.data);
      setAppointmentsList(appRes.data);
      setSettingsForm(setRes.data);

      // Perform default roll number search on SP2026-001
      handleSearchRoll('SP2026-001');
    } catch (err) {
      console.error('Failed to load admin stats:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchRoll = async (rollNo) => {
    const target = rollNo || searchRollInput;
    if (!target) return;
    try {
      setSearchingRoll(true);
      setRollSearchError('');
      const res = await studentsApi.searchByRollNumber(target);
      setSearchedStudentData(res.data);
    } catch (err) {
      console.error('Roll number search error:', err);
      setRollSearchError(`Student with roll number '${target}' was not found in records.`);
      setSearchedStudentData(null);
    } finally {
      setSearchingRoll(false);
    }
  };

  const handleCalculateSalary = async () => {
    if (!selectedTeacherId) return;
    try {
      setCalculatingSalary(true);
      setPayrollApprovalMsg('');
      const res = await payrollApi.calculatePreview({
        teacher_id: selectedTeacherId,
        month: salaryMonth,
        year: salaryYear
      });
      setSalaryPreview(res.data);
      setSalaryDeduction(res.data.deductions_amount);
    } catch (err) {
      console.error('Salary calculation error:', err);
    } finally {
      setCalculatingSalary(false);
    }
  };

  const handleApprovePayroll = async () => {
    if (!salaryPreview) return;
    try {
      const payload = {
        teacher_id: salaryPreview.teacher_id,
        month: salaryMonth,
        year: salaryYear,
        base_salary: salaryPreview.base_salary,
        bonuses_amount: salaryBonus,
        deductions_amount: salaryDeduction,
        adjustments_amount: "0.00",
        notes: "Approved by Center Owner"
      };
      const res = await payrollApi.approvePayroll(payload);
      setPayrollApprovalMsg(res.data.message || 'Payroll approved successfully!');
    } catch (err) {
      console.error('Failed to approve payroll:', err);
    }
  };

  const handleUpdateAppointmentStatus = async (appId, newStatus) => {
    try {
      await appointmentsApi.updateStatus(appId, { status: newStatus });
      const updated = await appointmentsApi.getAdminList();
      setAppointmentsList(updated.data);
    } catch (err) {
      console.error('Failed to update appointment:', err);
    }
  };

  const handlePublishHoliday = async (e) => {
    e.preventDefault();
    try {
      await notificationsApi.createHoliday(holidayForm);
      setHolidayMsg('Holiday announcement published! In-app notifications delivered to audience.');
      setHolidayForm({ title: '', reason: '', start_date: '', end_date: '', description: '', audience: 'ALL' });
    } catch (err) {
      console.error(err);
      setHolidayMsg('Failed to publish holiday.');
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await authApi.updateCenterSettings(settingsForm);
      setSettingsMsg('Center information and settings updated successfully!');
    } catch (err) {
      console.error(err);
      setSettingsMsg('Failed to update settings.');
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    setPaymentMsg('');
    try {
      const res = await feesApi.recordPayment({
        student_id: Number(paymentForm.student_id),
        amount: paymentForm.amount,
        payment_method: paymentForm.payment_method,
        transaction_id: paymentForm.transaction_id,
        remarks: paymentForm.remarks
      });
      setPaymentMsg(`Payment saved! Official Receipt generated: ${res.data.receipt_number}`);
      setViewingReceipt(res.data.receipt_number);
      // Refresh searched student data if matches
      if (searchedStudentData && searchedStudentData.student?.id === Number(paymentForm.student_id)) {
        handleSearchRoll(searchedStudentData.student.roll_number);
      }
    } catch (err) {
      console.error('Error recording payment:', err);
      setPaymentMsg('Failed to record payment. Please check fields.');
    }
  };

  if (loading && !stats) {
    return <LoadingSpinner label="Loading center administrative records..." />;
  }

  const fin = stats?.finances || {};
  const stu = stats?.students || {};
  const todayAtt = stats?.today_attendance || {};
  const comm = stats?.communication || {};

  return (
    <div style={{ padding: '1.5rem 0 5rem 0' }}>
      <div className="container">
        {/* Admin Header */}
        <div className="card" style={{
          background: 'var(--gradient-dark)',
          color: '#FFFFFF',
          padding: '1.5rem',
          borderRadius: 'var(--radius-xl)',
          marginBottom: '1.5rem',
          boxShadow: 'var(--shadow-lg)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <div style={{ fontSize: '0.8rem', color: '#93C5FD', fontWeight: '700', textTransform: 'uppercase' }}>
                Center Owner & Management Portal
              </div>
              <h2 style={{ color: '#FFFFFF', fontSize: '1.4rem', margin: '2px 0' }}>
                Sri Pragna Tuition Center Dashboard
              </h2>
              <div style={{ fontSize: '0.85rem', color: '#CBD5E1' }}>
                Principal: Lekkala Venkateshulu (M.A., B.Ed.) • Near Sai Baba Temple, JNTUA Gate
              </div>
            </div>

            {/* Quick Export Actions */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <a
                href={reportsApi.getAttendanceExportUrl()}
                className="btn btn-secondary btn-sm"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Download size={14} />
                <span>Export Attendance CSV</span>
              </a>
              <a
                href={reportsApi.getFeesExportUrl()}
                className="btn btn-secondary btn-sm"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Download size={14} />
                <span>Export Fees CSV</span>
              </a>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', marginBottom: '1.5rem', paddingBottom: '4px' }}>
          {[
            { id: 'overview', label: 'Overview & Stats', icon: Users },
            { id: 'roll-search', label: 'Roll Number 360° Search', icon: Search },
            { id: 'fees', label: 'Fee Management', icon: DollarSign },
            { id: 'payroll', label: 'Teacher Salary Calculator', icon: Calculator },
            { id: 'appointments', label: 'Appointments Manager', icon: Calendar },
            { id: 'holidays', label: 'Publish Holidays', icon: Award },
            { id: 'settings', label: 'Website Settings', icon: Settings },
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

        {/* Tab 1: Real Stats Overview */}
        {activeTab === 'overview' && (
          <div>
            {/* KPI Cards Grid */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '1.25rem',
              marginBottom: '2rem'
            }}>
              <div className="card">
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Enrolled Students</span>
                <h3 style={{ fontSize: '1.8rem', color: 'var(--deep-navy)', marginTop: '4px' }}>
                  {stu.total || 0}
                </h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--badge-success)', fontWeight: '600' }}>
                  {stu.active || 0} Active Enrolled
                </span>
              </div>

              <div className="card">
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Fee Collections</span>
                <h3 style={{ fontSize: '1.8rem', color: 'var(--badge-success)', marginTop: '4px' }}>
                  ₹{fin.total_collected || '0.00'}
                </h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  This Month: ₹{fin.this_month_collected || '0.00'}
                </span>
              </div>

              <div className="card">
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Outstanding Fee Balance</span>
                <h3 style={{ fontSize: '1.8rem', color: Number(fin.outstanding_balance) > 0 ? 'var(--badge-danger)' : 'var(--badge-success)', marginTop: '4px' }}>
                  ₹{fin.outstanding_balance || '0.00'}
                </h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Across all classes
                </span>
              </div>

              <div className="card">
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Today's Student Attendance</span>
                <h3 style={{ fontSize: '1.8rem', color: 'var(--primary-blue)', marginTop: '4px' }}>
                  {todayAtt.present || 0} Present
                </h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--badge-danger)' }}>
                  {todayAtt.absent || 0} Absent • {todayAtt.on_leave || 0} On Leave
                </span>
              </div>
            </div>

            {/* Class-wise Distribution */}
            <div className="card" style={{ marginBottom: '2rem' }}>
              <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>Active Students by Class (Classes 1–10)</h3>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))',
                gap: '10px'
              }}>
                {stu.class_distribution?.map((item, idx) => (
                  <div key={idx} style={{
                    padding: '12px',
                    background: 'var(--main-bg)',
                    borderRadius: 'var(--radius-md)',
                    textAlign: 'center',
                    border: '1px solid var(--border-color)'
                  }}>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block' }}>{item.class_name}</span>
                    <strong style={{ fontSize: '1.3rem', color: 'var(--primary-blue)' }}>{item.count}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Section 9 Roll Number 360° Search */}
        {activeTab === 'roll-search' && (
          <div>
            <div className="card" style={{ marginBottom: '1.75rem', padding: '1.5rem' }}>
              <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>
                Student Roll Number 360-Degree Search
              </h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                Enter unique student roll number (e.g. <strong>SP2026-001</strong>, <strong>SP2026-002</strong>) to view complete authorized admission, fee payment allocations, and attendance breakdown.
              </p>

              <form onSubmit={e => { e.preventDefault(); handleSearchRoll(); }} style={{ display: 'flex', gap: '10px', maxWidth: '500px' }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. SP2026-001"
                  value={searchRollInput}
                  onChange={e => setSearchRollInput(e.target.value.toUpperCase())}
                />
                <button type="submit" className="btn btn-primary" disabled={searchingRoll}>
                  <Search size={16} />
                  <span>{searchingRoll ? 'Searching...' : 'Search'}</span>
                </button>
              </form>
            </div>

            {rollSearchError && (
              <div style={{ padding: '1rem', background: 'var(--badge-danger-bg)', color: 'var(--badge-danger)', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem' }}>
                {rollSearchError}
              </div>
            )}

            {searchedStudentData && (
              <div>
                {/* 1. Student Personal Information Card */}
                <div className="card" style={{ marginBottom: '1.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
                    <div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--primary-blue)', fontWeight: '700' }}>
                        ROLL NUMBER: {searchedStudentData.student?.roll_number}
                      </div>
                      <h3 style={{ fontSize: '1.4rem', color: 'var(--deep-navy)', marginTop: '2px' }}>
                        {searchedStudentData.student?.full_name}
                      </h3>
                      <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                        Grade: <strong>{searchedStudentData.student?.class_name}</strong> | Enrolled: {searchedStudentData.student?.admission_date}
                      </div>
                    </div>
                    <StatusBadge status={searchedStudentData.student?.enrollment_status} />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', fontSize: '0.88rem', padding: '1rem', background: 'var(--main-bg)', borderRadius: 'var(--radius-md)' }}>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Parent / Guardian:</span><br />
                      <strong>{searchedStudentData.student?.parent_name}</strong> ({searchedStudentData.student?.parent_phone})
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Residential Address:</span><br />
                      <strong>{searchedStudentData.student?.address}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Assigned Mentor:</span><br />
                      <strong>{searchedStudentData.student?.teacher_name || 'Principal Office'}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Agreed Monthly Fee:</span><br />
                      <strong style={{ color: 'var(--primary-blue)', fontSize: '1rem' }}>₹{searchedStudentData.fees?.agreed_monthly_fee}</strong>
                    </div>
                  </div>
                </div>

                {/* 2. Fee & Payment History (Section 9) */}
                <div className="card" style={{ marginBottom: '1.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
                    <h3 style={{ fontSize: '1.2rem' }}>Fee & Payment History</h3>
                    <div style={{ display: 'flex', gap: '1rem', fontSize: '0.9rem' }}>
                      <span>Payable: <strong>₹{searchedStudentData.fees?.total_payable}</strong></span>
                      <span>Paid: <strong style={{ color: 'var(--badge-success)' }}>₹{searchedStudentData.fees?.total_paid}</strong></span>
                      <span>Balance: <strong style={{ color: Number(searchedStudentData.fees?.outstanding_balance) > 0 ? 'var(--badge-danger)' : 'var(--badge-success)' }}>
                        ₹{searchedStudentData.fees?.outstanding_balance}
                      </strong></span>
                    </div>
                  </div>

                  <div className="table-responsive">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Payment Date</th>
                          <th>Receipt No</th>
                          <th>Payment Ref</th>
                          <th>Amount</th>
                          <th>Method</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {searchedStudentData.fees?.payments?.map((pay, i) => (
                          <tr key={i}>
                            <td style={{ fontWeight: '600' }}>{pay.payment_date}</td>
                            <td><strong style={{ color: 'var(--primary-blue)' }}>{pay.receipt_number}</strong></td>
                            <td style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{pay.payment_reference}</td>
                            <td style={{ fontWeight: '700', color: 'var(--badge-success)' }}>₹{pay.amount}</td>
                            <td>{pay.payment_method}</td>
                            <td><StatusBadge status={pay.status} /></td>
                            <td>
                              <button
                                className="btn btn-outline btn-sm"
                                onClick={() => setViewingReceipt(pay.receipt_number)}
                                style={{ padding: '4px 8px', fontSize: '0.78rem' }}
                              >
                                <Printer size={13} />
                                <span>Receipt</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 3. Attendance Breakdown (Section 9) */}
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h3 style={{ fontSize: '1.2rem' }}>Attendance Performance Breakdown</h3>
                    <div style={{ fontSize: '1.1rem', fontWeight: '800', color: 'var(--primary-blue)' }}>
                      {searchedStudentData.attendance?.attendance_percentage}% Overall
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', padding: '1rem', background: 'var(--main-bg)', borderRadius: 'var(--radius-md)', marginBottom: '1rem', fontSize: '0.88rem' }}>
                    <div>Total Sessions: <strong>{searchedStudentData.attendance?.total_sessions}</strong></div>
                    <div>Present Days: <strong style={{ color: 'var(--badge-success)' }}>{searchedStudentData.attendance?.present_days}</strong></div>
                    <div>Absent Days: <strong style={{ color: 'var(--badge-danger)' }}>{searchedStudentData.attendance?.absent_days}</strong></div>
                    <div>Consecutive Absences: <strong style={{ color: searchedStudentData.attendance?.consecutive_absences > 0 ? 'var(--badge-danger)' : 'inherit' }}>
                      {searchedStudentData.attendance?.consecutive_absences}
                    </strong></div>
                  </div>

                  <div className="table-responsive">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Status</th>
                          <th>Remarks</th>
                        </tr>
                      </thead>
                      <tbody>
                        {searchedStudentData.attendance?.recent_records?.map((rec, i) => (
                          <tr key={i}>
                            <td>{rec.date}</td>
                            <td><StatusBadge status={rec.status} /></td>
                            <td style={{ color: 'var(--text-muted)' }}>{rec.remarks || 'Regular classroom session'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Fee Management & Record Payment */}
        {activeTab === 'fees' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
            {/* Record Offline / Online Payment Form */}
            <div className="card">
              <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>Record Tuition Payment</h3>
              {paymentMsg && (
                <div style={{ padding: '0.85rem 1rem', background: 'var(--badge-success-bg)', color: 'var(--badge-success)', borderRadius: 'var(--radius-md)', marginBottom: '1rem' }}>
                  {paymentMsg}
                </div>
              )}

              <form onSubmit={handleRecordPayment}>
                <div className="form-group">
                  <label className="form-label">Student Roll Number / Name</label>
                  <select
                    className="form-select"
                    required
                    value={paymentForm.student_id}
                    onChange={e => setPaymentForm({ ...paymentForm, student_id: e.target.value })}
                  >
                    <option value="">Select Student...</option>
                    <option value="1">Sai Krishna Reddy (SP2026-001) - Class 10</option>
                    <option value="2">Ananya Sharma (SP2026-002) - Class 9</option>
                    <option value="3">Mohammed Farhan (SP2026-003) - Class 10</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Amount (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    className="form-control"
                    placeholder="e.g. 2000.00"
                    value={paymentForm.amount}
                    onChange={e => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Payment Method *</label>
                  <select
                    className="form-select"
                    value={paymentForm.payment_method}
                    onChange={e => setPaymentForm({ ...paymentForm, payment_method: e.target.value })}
                  >
                    <option value="CASH">Cash</option>
                    <option value="UPI">UPI / PhonePe / GPay</option>
                    <option value="BANK_TRANSFER">Bank Transfer / NEFT</option>
                    <option value="ONLINE">Online Payment Gateway</option>
                    <option value="CHEQUE">Cheque</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Transaction Reference ID (If UPI / Bank)</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. UPI202610168899"
                    value={paymentForm.transaction_id}
                    onChange={e => setPaymentForm({ ...paymentForm, transaction_id: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Remarks</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. October monthly fee received in full"
                    value={paymentForm.remarks}
                    onChange={e => setPaymentForm({ ...paymentForm, remarks: e.target.value })}
                  />
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                  <DollarSign size={16} />
                  <span>Submit Payment & Generate Receipt</span>
                </button>
              </form>
            </div>

            {/* Quick Summary of Financial Totals */}
            <div className="card">
              <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>Fee Reconciliation Overview</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ padding: '12px', background: 'var(--main-bg)', borderRadius: 'var(--radius-md)' }}>
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Total Invoiced To Date</span>
                  <div style={{ fontSize: '1.3rem', fontWeight: '800' }}>₹{fin.total_invoiced}</div>
                </div>
                <div style={{ padding: '12px', background: 'var(--main-bg)', borderRadius: 'var(--radius-md)' }}>
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Total Fees Collected & Disbursed</span>
                  <div style={{ fontSize: '1.3rem', fontWeight: '800', color: 'var(--badge-success)' }}>₹{fin.total_collected}</div>
                </div>
                <div style={{ padding: '12px', background: 'var(--main-bg)', borderRadius: 'var(--radius-md)' }}>
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Net Outstanding Balances</span>
                  <div style={{ fontSize: '1.3rem', fontWeight: '800', color: 'var(--badge-danger)' }}>₹{fin.outstanding_balance}</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Teacher Salary Calculator (Section 11) */}
        {activeTab === 'payroll' && (
          <div>
            <div className="card" style={{ marginBottom: '1.5rem', padding: '1.5rem' }}>
              <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>
                Teacher Salary Calculator & Payroll Approval
              </h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
                Calculates teacher compensation based on monthly base salary, working days, verified attendance records, and configurable deductions.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-end' }}>
                <div className="form-group" style={{ margin: 0, minWidth: '220px' }}>
                  <label className="form-label">Select Teacher</label>
                  <select
                    className="form-select"
                    value={selectedTeacherId}
                    onChange={e => setSelectedTeacherId(e.target.value)}
                  >
                    <option value="">Select Faculty...</option>
                    <option value="1">Ramesh Babu (TCH-001) - Mathematics & Science</option>
                  </select>
                </div>

                <div className="form-group" style={{ margin: 0, width: '130px' }}>
                  <label className="form-label">Month</label>
                  <select
                    className="form-select"
                    value={salaryMonth}
                    onChange={e => setSalaryMonth(Number(e.target.value))}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(m => (
                      <option key={m} value={m}>Month {m}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group" style={{ margin: 0, width: '120px' }}>
                  <label className="form-label">Year</label>
                  <input
                    type="number"
                    className="form-control"
                    value={salaryYear}
                    onChange={e => setSalaryYear(Number(e.target.value))}
                  />
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleCalculateSalary}
                  disabled={!selectedTeacherId || calculatingSalary}
                >
                  <Calculator size={16} />
                  <span>{calculatingSalary ? 'Calculating...' : 'Preview Salary'}</span>
                </button>
              </div>
            </div>

            {salaryPreview && (
              <div className="card" style={{ maxWidth: '720px', padding: '2rem' }}>
                <h3 style={{ fontSize: '1.3rem', marginBottom: '0.5rem' }}>
                  Payroll Breakdown: {salaryPreview.teacher_name} ({salaryPreview.pay_period})
                </h3>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
                  Salary Model: <strong>{salaryPreview.salary_type}</strong>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', padding: '1rem', background: 'var(--main-bg)', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', fontSize: '0.88rem' }}>
                  <div>Base Monthly Salary: <strong>₹{salaryPreview.base_salary}</strong></div>
                  <div>Scheduled Working Days: <strong>{salaryPreview.working_days}</strong></div>
                  <div>Verified Present Days: <strong style={{ color: 'var(--badge-success)' }}>{salaryPreview.present_days}</strong></div>
                  <div>Approved Paid Leaves: <strong>{salaryPreview.approved_paid_leave}</strong></div>
                  <div>Unpaid Absences: <strong style={{ color: 'var(--badge-danger)' }}>{salaryPreview.absent_days}</strong></div>
                </div>

                {/* Adjustments */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                  <div className="form-group">
                    <label className="form-label">Deductions (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-control"
                      value={salaryDeduction}
                      onChange={e => setSalaryDeduction(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Bonus / Incentive (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-control"
                      value={salaryBonus}
                      onChange={e => setSalaryBonus(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{
                  padding: '1.25rem',
                  background: 'var(--primary-blue-light)',
                  border: '1px solid rgba(37, 99, 235, 0.2)',
                  borderRadius: 'var(--radius-md)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1.5rem'
                }}>
                  <strong style={{ fontSize: '1.1rem', color: 'var(--deep-navy)' }}>Final Calculated Salary:</strong>
                  <span style={{ fontSize: '1.6rem', fontWeight: '800', color: 'var(--primary-blue)' }}>
                    ₹{(Number(salaryPreview.base_salary) + Number(salaryBonus || 0) - Number(salaryDeduction || 0)).toFixed(2)}
                  </span>
                </div>

                {payrollApprovalMsg && (
                  <div style={{ padding: '0.85rem 1rem', background: 'var(--badge-success-bg)', color: 'var(--badge-success)', borderRadius: 'var(--radius-md)', marginBottom: '1rem' }}>
                    {payrollApprovalMsg}
                  </div>
                )}

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleApprovePayroll}
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  <CheckCircle size={18} />
                  <span>Approve & Authorize Monthly Payroll</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Tab 5: Appointments Manager */}
        {activeTab === 'appointments' && (
          <div className="card">
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1.25rem' }}>Principal Appointment Requests</h3>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Date & Time</th>
                    <th>Parent Name</th>
                    <th>Student & Grade</th>
                    <th>Reason / Inquiries</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {appointmentsList.map(app => (
                    <tr key={app.id}>
                      <td><strong style={{ color: 'var(--primary-blue)' }}>{app.reference_number}</strong></td>
                      <td>
                        <strong>{app.appointment_date}</strong><br />
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{app.time_slot}</span>
                      </td>
                      <td>
                        {app.parent_name}<br />
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{app.parent_phone}</span>
                      </td>
                      <td>{app.student_name} (Class {app.class_to_join})</td>
                      <td style={{ fontSize: '0.85rem', maxWidth: '240px' }}>{app.reason_or_doubt}</td>
                      <td><StatusBadge status={app.status} /></td>
                      <td>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          {app.status === 'PENDING' && (
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={() => handleUpdateAppointmentStatus(app.id, 'CONFIRMED')}
                              style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                            >
                              Confirm
                            </button>
                          )}
                          {app.status !== 'CANCELLED' && app.status !== 'COMPLETED' && (
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleUpdateAppointmentStatus(app.id, 'CANCELLED')}
                              style={{ padding: '4px 8px', fontSize: '0.75rem', color: 'var(--badge-danger)' }}
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 6: Holidays & Announcements */}
        {activeTab === 'holidays' && (
          <div style={{ maxWidth: '620px' }}>
            <div className="card">
              <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Publish Holiday Announcement</h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
                Published holidays automatically dispatch in-app notification alerts with unread badge to students and faculty.
              </p>

              {holidayMsg && (
                <div style={{ padding: '0.85rem 1rem', background: 'var(--badge-success-bg)', color: 'var(--badge-success)', borderRadius: 'var(--radius-md)', marginBottom: '1rem' }}>
                  {holidayMsg}
                </div>
              )}

              <form onSubmit={handlePublishHoliday}>
                <div className="form-group">
                  <label className="form-label">Holiday Title *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    placeholder="e.g. Dasara Holiday Announcement"
                    value={holidayForm.title}
                    onChange={e => setHolidayForm({ ...holidayForm, title: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Reason *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    placeholder="e.g. Dasara Festival / Dussehra Celebrations"
                    value={holidayForm.reason}
                    onChange={e => setHolidayForm({ ...holidayForm, reason: e.target.value })}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Start Date *</label>
                    <input
                      type="date"
                      required
                      className="form-control"
                      value={holidayForm.start_date}
                      onChange={e => setHolidayForm({ ...holidayForm, start_date: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Date *</label>
                    <input
                      type="date"
                      required
                      className="form-control"
                      value={holidayForm.end_date}
                      onChange={e => setHolidayForm({ ...holidayForm, end_date: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Audience</label>
                  <select
                    className="form-select"
                    value={holidayForm.audience}
                    onChange={e => setHolidayForm({ ...holidayForm, audience: e.target.value })}
                  >
                    <option value="ALL">All Users (Students, Teachers & Parents)</option>
                    <option value="STUDENT">Students Only</option>
                    <option value="TEACHER">Teachers Only</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Detailed Notice</label>
                  <textarea
                    className="form-textarea"
                    placeholder="The tuition center will remain closed on the announced holiday. Regular classes will resume on Monday."
                    value={holidayForm.description}
                    onChange={e => setHolidayForm({ ...holidayForm, description: e.target.value })}
                  />
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                  <span>Publish Holiday Announcement</span>
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Tab 7: Website Settings */}
        {activeTab === 'settings' && settingsForm && (
          <div style={{ maxWidth: '680px' }}>
            <div className="card">
              <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Tuition Center Details & Settings</h3>
              {settingsMsg && (
                <div style={{ padding: '0.85rem 1rem', background: 'var(--badge-success-bg)', color: 'var(--badge-success)', borderRadius: 'var(--radius-md)', marginBottom: '1rem' }}>
                  {settingsMsg}
                </div>
              )}

              <form onSubmit={handleSaveSettings}>
                <div className="form-group">
                  <label className="form-label">Center Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={settingsForm.center_name || ''}
                    onChange={e => setSettingsForm({ ...settingsForm, center_name: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Tagline</label>
                  <input
                    type="text"
                    className="form-control"
                    value={settingsForm.tagline || ''}
                    onChange={e => setSettingsForm({ ...settingsForm, tagline: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Motivational Quotation</label>
                  <textarea
                    className="form-textarea"
                    value={settingsForm.motivational_quote || ''}
                    onChange={e => setSettingsForm({ ...settingsForm, motivational_quote: e.target.value })}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Contact Phone</label>
                    <input
                      type="text"
                      className="form-control"
                      value={settingsForm.contact_phone || ''}
                      onChange={e => setSettingsForm({ ...settingsForm, contact_phone: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Contact Email</label>
                    <input
                      type="email"
                      className="form-control"
                      value={settingsForm.contact_email || ''}
                      onChange={e => setSettingsForm({ ...settingsForm, contact_email: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Address Location</label>
                  <input
                    type="text"
                    className="form-control"
                    value={settingsForm.location_address || ''}
                    onChange={e => setSettingsForm({ ...settingsForm, location_address: e.target.value })}
                  />
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                  <Settings size={16} />
                  <span>Update Center Settings</span>
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* Printable Receipt Modal */}
      {viewingReceipt && (
        <ReceiptModal
          isOpen={!!viewingReceipt}
          receiptNumber={viewingReceipt}
          onClose={() => setViewingReceipt(null)}
        />
      )}
    </div>
  );
};

export default AdminDashboard;
