import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AppointmentBanner from './components/AppointmentBanner';
import AppointmentModal from './components/AppointmentModal';
import EnrollmentModal from './components/EnrollmentModal';

import HomePage from './pages/public/HomePage';
import AboutPage from './pages/public/AboutPage';
import ClassesPage from './pages/public/ClassesPage';
import FacilitiesPage from './pages/public/FacilitiesPage';
import ContactPage from './pages/public/ContactPage';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

import StudentDashboard from './pages/student/StudentDashboard';
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import AdminDashboard from './pages/admin/AdminDashboard';

import './styles/main.css';

// Route Guards
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
};

function AppContent() {
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const [enrollmentModalData, setEnrollmentModalData] = useState({ open: false, grade: 10, title: '' });

  const handleOpenEnrollment = (grade = 10, title = '') => {
    setEnrollmentModalData({ open: true, grade, title });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar onOpenAppointmentModal={() => setAppointmentModalOpen(true)} />

      <main style={{ flex: 1 }}>
        <Routes>
          <Route path="/" element={
            <HomePage
              onOpenAppointmentModal={() => setAppointmentModalOpen(true)}
              onOpenEnrollmentModal={handleOpenEnrollment}
            />
          } />
          <Route path="/about" element={
            <AboutPage onOpenAppointmentModal={() => setAppointmentModalOpen(true)} />
          } />
          <Route path="/classes" element={
            <ClassesPage
              onOpenEnrollmentModal={handleOpenEnrollment}
              onOpenAppointmentModal={() => setAppointmentModalOpen(true)}
            />
          } />
          <Route path="/facilities" element={
            <FacilitiesPage onOpenAppointmentModal={() => setAppointmentModalOpen(true)} />
          } />
          <Route path="/contact" element={
            <ContactPage onOpenAppointmentModal={() => setAppointmentModalOpen(true)} />
          } />
          <Route path="/appointment" element={
            <HomePage
              onOpenAppointmentModal={() => setAppointmentModalOpen(true)}
              onOpenEnrollmentModal={handleOpenEnrollment}
            />
          } />
          <Route path="/book-appointment" element={
            <HomePage
              onOpenAppointmentModal={() => setAppointmentModalOpen(true)}
              onOpenEnrollmentModal={handleOpenEnrollment}
            />
          } />

          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Role Protected Portals */}
          <Route path="/student" element={
            <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN']}>
              <StudentDashboard />
            </ProtectedRoute>
          } />
          <Route path="/teacher" element={
            <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
              <TeacherDashboard />
            </ProtectedRoute>
          } />
          <Route path="/admin" element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminDashboard />
            </ProtectedRoute>
          } />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <Footer onOpenAppointmentModal={() => setAppointmentModalOpen(true)} />

      {/* Floating Appointment Prompt */}
      <AppointmentBanner onOpenAppointmentModal={() => setAppointmentModalOpen(true)} />

      {/* Global Modals */}
      <AppointmentModal
        isOpen={appointmentModalOpen}
        onClose={() => setAppointmentModalOpen(false)}
      />

      <EnrollmentModal
        isOpen={enrollmentModalData.open}
        preselectedClass={enrollmentModalData.grade}
        preselectedCourseTitle={enrollmentModalData.title}
        onClose={() => setEnrollmentModalData({ open: false, grade: 10, title: '' })}
      />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <NotificationProvider>
          <AppContent />
        </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
