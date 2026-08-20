import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

// Public Pages
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import VerifyCertificate from './pages/VerifyCertificate';
import Timetable from './pages/Timetable';
import Messages from './pages/Messages';

// Student Pages
import StudentDashboard from './pages/student/Dashboard';
import Academics from './pages/student/Academics';
import Events from './pages/student/Events';
import Placements from './pages/student/Placements';
import Fees from './pages/student/Fees';
import Quiz from './pages/student/Quiz';
import XPStore from './pages/student/XPStore';
import Profile from './pages/student/Profile';

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard';
import AdminStudents from './pages/admin/Students';
import AdminTeachers from './pages/admin/Teachers';
import AdminAttendance from './pages/admin/Attendance';
import AdminFees from './pages/admin/Fees';
import AdminLeaves from './pages/admin/Leaves';
import AdminEvents from './pages/admin/Events';
import AdminPlacements from './pages/admin/Placements';
import AdminNotices from './pages/admin/Notices';
import AdminDocuments from './pages/admin/Documents';

// Teacher Pages
import TeacherDashboard from './pages/teacher/Dashboard';
import TeacherNotes from './pages/teacher/Notes';
import TeacherQuiz from './pages/teacher/Quiz';
import TeacherMarks from './pages/teacher/Marks';
import TeacherExamGenerator from './pages/teacher/ExamGenerator';

// Parent Pages
import ParentDashboard from './pages/parent/Dashboard';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/verify" element={<VerifyCertificate />} />

          {/* Shared Authenticated Routes */}
          <Route path="/timetable" element={
            <ProtectedRoute roles={['student', 'admin', 'teacher']}>
              <DashboardLayout><Timetable /></DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/messages" element={
            <ProtectedRoute roles={['student', 'admin', 'teacher']}>
              <DashboardLayout><Messages /></DashboardLayout>
            </ProtectedRoute>
          } />

          {/* Student Routes */}
          <Route path="/student" element={
            <ProtectedRoute roles={['student']}>
              <DashboardLayout><StudentDashboard /></DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/student/academics" element={
            <ProtectedRoute roles={['student']}>
              <DashboardLayout><Academics /></DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/student/events" element={
            <ProtectedRoute roles={['student']}>
              <DashboardLayout><Events /></DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/student/placements" element={
            <ProtectedRoute roles={['student']}>
              <DashboardLayout><Placements /></DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/student/fees" element={
            <ProtectedRoute roles={['student']}>
              <DashboardLayout><Fees /></DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/student/quiz" element={
            <ProtectedRoute roles={['student']}>
              <DashboardLayout><Quiz /></DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/student/store" element={
            <ProtectedRoute roles={['student']}>
              <DashboardLayout><XPStore /></DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/student/profile" element={
            <ProtectedRoute roles={['student']}>
              <DashboardLayout><Profile /></DashboardLayout>
            </ProtectedRoute>
          } />

          {/* Admin Routes */}
          <Route path="/admin" element={
            <ProtectedRoute roles={['admin']}>
              <DashboardLayout><AdminDashboard /></DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/admin/students" element={
            <ProtectedRoute roles={['admin']}>
              <DashboardLayout><AdminStudents /></DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/admin/teachers" element={
            <ProtectedRoute roles={['admin']}>
              <DashboardLayout><AdminTeachers /></DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/admin/attendance" element={
            <ProtectedRoute roles={['admin']}>
              <DashboardLayout><AdminAttendance /></DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/admin/fees" element={
            <ProtectedRoute roles={['admin']}>
              <DashboardLayout><AdminFees /></DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/admin/leaves" element={
            <ProtectedRoute roles={['admin']}>
              <DashboardLayout><AdminLeaves /></DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/admin/events" element={
            <ProtectedRoute roles={['admin']}>
              <DashboardLayout><AdminEvents /></DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/admin/placements" element={
            <ProtectedRoute roles={['admin']}>
              <DashboardLayout><AdminPlacements /></DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/admin/notices" element={
            <ProtectedRoute roles={['admin']}>
              <DashboardLayout><AdminNotices /></DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/admin/documents" element={
            <ProtectedRoute roles={['admin']}>
              <DashboardLayout><AdminDocuments /></DashboardLayout>
            </ProtectedRoute>
          } />

          {/* Teacher Routes */}
          <Route path="/teacher" element={
            <ProtectedRoute roles={['teacher']}>
              <DashboardLayout><TeacherDashboard /></DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/teacher/notes" element={
            <ProtectedRoute roles={['teacher']}>
              <DashboardLayout><TeacherNotes /></DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/teacher/quiz" element={
            <ProtectedRoute roles={['teacher']}>
              <DashboardLayout><TeacherQuiz /></DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/teacher/marks" element={
            <ProtectedRoute roles={['teacher']}>
              <DashboardLayout><TeacherMarks /></DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/teacher/exam" element={
            <ProtectedRoute roles={['teacher']}>
              <DashboardLayout><TeacherExamGenerator /></DashboardLayout>
            </ProtectedRoute>
          } />

          {/* Parent Routes */}
          <Route path="/parent" element={
            <ProtectedRoute roles={['parent']}>
              <DashboardLayout><ParentDashboard /></DashboardLayout>
            </ProtectedRoute>
          } />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
