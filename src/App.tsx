import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/AppLayout';
import { AuthProvider, useAuth } from './context/AuthContext';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/app/DashboardPage';
import EmployeeAttendancePage from './pages/app/EmployeeAttendancePage';
import EmployeeRecapPage from './pages/app/EmployeeRecapPage';
import StudentAttendancePage from './pages/app/StudentAttendancePage';
import StudentRecapPage from './pages/app/StudentRecapPage';
import StudentsDataPage from './pages/app/StudentsDataPage';
import UserManagementPage from './pages/app/UserManagementPage';
import type { UserRole } from './shared/types';

function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: ReactNode;
  allowedRoles?: UserRole[];
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-red-700 border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/app" replace />;
  }

  return <AppLayout>{children}</AppLayout>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/app"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/absensi-karyawan"
            element={
              <ProtectedRoute>
                <EmployeeAttendancePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/absensi-siswa"
            element={
              <ProtectedRoute allowedRoles={['admin', 'guru']}>
                <StudentAttendancePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/rekap-siswa"
            element={
              <ProtectedRoute allowedRoles={['admin', 'guru']}>
                <StudentRecapPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/rekap-karyawan"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <EmployeeRecapPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/data-siswa"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <StudentsDataPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/users"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <UserManagementPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
