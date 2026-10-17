import axiosClient from './axiosClient';

// Auth API
export const authApi = {
  login: (credentials) => axiosClient.post('/auth/login/', credentials),
  register: (userData) => axiosClient.post('/auth/register/', userData),
  getMe: () => axiosClient.get('/auth/me/'),
  getCenterSettings: () => axiosClient.get('/auth/center-settings/'),
  updateCenterSettings: (data) => axiosClient.put('/auth/center-settings/', data),
  getAuditLogs: () => axiosClient.get('/auth/audit-logs/'),
};

// Appointments API
export const appointmentsApi = {
  getSlots: (date) => axiosClient.get('/appointments/slots/', { params: { date } }),
  book: (appointmentData) => axiosClient.post('/appointments/book/', appointmentData),
  getAdminList: (params) => axiosClient.get('/appointments/admin-list/', { params }),
  updateStatus: (id, data) => axiosClient.patch(`/appointments/${id}/status/`, data),
};

// Students API
export const studentsApi = {
  getStudents: (params) => axiosClient.get('/students/', { params }),
  getStudentDetail: (id) => axiosClient.get(`/students/${id}/`),
  updateStudent: (id, data) => axiosClient.patch(`/students/${id}/`, data),
  searchByRollNumber: (roll_number) => axiosClient.get('/students/search-roll/', { params: { roll_number } }),
  getMeDashboard: () => axiosClient.get('/students/me/'),
  submitEnrollment: (data) => axiosClient.post('/students/enroll/', data),
  getEnrollments: () => axiosClient.get('/students/enrollments/'),
  approveEnrollment: (id, data) => axiosClient.patch(`/students/enrollments/${id}/approve/`, data),
};

// Teachers API
export const teachersApi = {
  getTeachers: () => axiosClient.get('/teachers/'),
  getMeDashboard: () => axiosClient.get('/teachers/me/'),
};

// Academics API
export const academicsApi = {
  getClasses: () => axiosClient.get('/academics/classes/'),
  getClassDetail: (id) => axiosClient.get(`/academics/classes/${id}/`),
  createClass: (data) => axiosClient.post('/academics/classes/', data),
  updateClass: (id, data) => axiosClient.patch(`/academics/classes/${id}/`, data),
  deleteClass: (id) => axiosClient.delete(`/academics/classes/${id}/`),
  getSubjects: (params) => axiosClient.get('/academics/subjects/', { params }),
  createSubject: (data) => axiosClient.post('/academics/subjects/', data),
  getCourses: (params) => axiosClient.get('/academics/courses/', { params }),
  getCourseDetail: (id) => axiosClient.get(`/academics/courses/${id}/`),
  createCourse: (data) => axiosClient.post('/academics/courses/', data),
  updateCourse: (id, data) => axiosClient.patch(`/academics/courses/${id}/`, data),
  deleteCourse: (id) => axiosClient.delete(`/academics/courses/${id}/`),
  getTimetables: (params) => axiosClient.get('/academics/timetables/', { params }),
  createTimetable: (data) => axiosClient.post('/academics/timetables/', data),
  getStudyMaterials: (params) => axiosClient.get('/academics/study-materials/', { params }),
  getLiveClasses: () => axiosClient.get('/academics/live-classes/'),
  getRecordedLessons: (params) => axiosClient.get('/academics/recorded-lessons/', { params }),
  createRecordedLesson: (data) => axiosClient.post('/academics/recorded-lessons/', data),
  updateRecordedLesson: (id, data) => axiosClient.patch(`/academics/recorded-lessons/${id}/`, data),
  deleteRecordedLesson: (id) => axiosClient.delete(`/academics/recorded-lessons/${id}/`),
};

// Attendance API
export const attendanceApi = {
  getRoster: (class_id, date) => axiosClient.get('/attendance/roster/', { params: { class_id, date } }),
  markAttendance: (payload) => axiosClient.post('/attendance/mark/', payload),
  getStudentHistory: (student_id) => axiosClient.get('/attendance/student-history/', { params: { student_id } }),
  getLeaveRequests: () => axiosClient.get('/attendance/leave-requests/'),
  submitLeaveRequest: (data) => axiosClient.post('/attendance/leave-requests/', data),
  updateLeaveRequest: (id, data) => axiosClient.patch(`/attendance/leave-requests/${id}/`, data),
  verifySmartAttendance: (payload) => axiosClient.post('/attendance/smart-verify/', payload),
  enrollFace: (payload) => axiosClient.post('/attendance/enroll-face/', payload),
  getManualRequests: () => axiosClient.get('/attendance/manual-requests/'),
  submitManualRequest: (data) => axiosClient.post('/attendance/manual-requests/', data),
  updateManualRequest: (id, data) => axiosClient.patch(`/attendance/manual-requests/${id}/`, data),
  getSmartLogs: (params) => axiosClient.get('/attendance/smart-logs/', { params }),
};

// Fees API
export const feesApi = {
  getStructures: () => axiosClient.get('/fees/structures/'),
  getInvoices: (params) => axiosClient.get('/fees/invoices/', { params }),
  generateBatchInvoices: (data) => axiosClient.post('/fees/invoices/', { ...data, generate_batch: true }),
  recordPayment: (paymentData) => axiosClient.post('/fees/payments/record/', paymentData),
  getPayments: () => axiosClient.get('/fees/payments/'),
  getReceipt: (receiptNumber) => axiosClient.get(`/fees/receipts/${receiptNumber}/`),
};

// Payroll API
export const payrollApi = {
  getStructures: () => axiosClient.get('/payroll/structures/'),
  calculatePreview: (params) => axiosClient.get('/payroll/calculator/', { params }),
  approvePayroll: (data) => axiosClient.post('/payroll/approve/', data),
  getRecords: (params) => axiosClient.get('/payroll/records/', { params }),
};

// Assessments API
export const assessmentsApi = {
  getAssessments: (params) => axiosClient.get('/assessments/', { params }),
  getAssessmentDetail: (id) => axiosClient.get(`/assessments/${id}/`),
  submitAssessment: (id, answers) => axiosClient.post(`/assessments/${id}/submit/`, { answers }),
  getResults: (id) => axiosClient.get(`/assessments/${id}/results/`),
  getAssignments: () => axiosClient.get('/assessments/assignments/'),
  submitAssignment: (id, data) => axiosClient.post(`/assessments/assignments/${id}/submit/`, data),
  gradeAssignment: (subId, data) => axiosClient.post(`/assessments/assignments/submissions/${subId}/grade/`, data),
  getMockInterviews: () => axiosClient.get('/assessments/mock-interviews/'),
};

// Notifications & Enquiries API
export const notificationsApi = {
  getNotifications: () => axiosClient.get('/notifications/'),
  markRead: (id) => axiosClient.post(`/notifications/${id}/mark-read/`),
  markAllRead: () => axiosClient.post('/notifications/mark-all-read/'),
  getHolidays: () => axiosClient.get('/notifications/holidays/'),
  createHoliday: (data) => axiosClient.post('/notifications/holidays/', data),
  submitContactEnquiry: (data) => axiosClient.post('/notifications/contact-enquiry/', data),
  getContactEnquiries: () => axiosClient.get('/notifications/contact-enquiries-admin/'),
  getEmailLogs: () => axiosClient.get('/notifications/email-logs/'),
};

// Reports API
export const reportsApi = {
  getDashboardStats: () => axiosClient.get('/reports/dashboard-stats/'),
  getAttendanceExportUrl: () => `${axiosClient.defaults.baseURL}/reports/export-attendance/`,
  getFeesExportUrl: () => `${axiosClient.defaults.baseURL}/reports/export-fees/`,
};
