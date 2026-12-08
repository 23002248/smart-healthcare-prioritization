import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import AdminUsersPage from './pages/AdminUsersPage';
import DoctorQueuePage from './pages/DoctorQueuePage';
import LoginPage from './pages/LoginPage';
import NurseAssessmentPage from './pages/NurseAssessmentPage';
import PatientHistoryPage from './pages/PatientHistoryPage';
import PatientRegistrationPage from './pages/PatientRegistrationPage';
import { getAuth, getDefaultRouteForRole } from './utils/auth';

function HomeRedirect() {
  const auth = getAuth();
  if (!auth?.token) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getDefaultRouteForRole(auth.role)} replace />;
}

function AppShell({ children }) {
  return (
    <>
      <Navbar />
      <main className="app-container">{children}</main>
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<HomeRedirect />} />

      <Route
        path="/nurse/register"
        element={
          <ProtectedRoute allowedRoles={['NURSE']}>
            <AppShell>
              <PatientRegistrationPage />
            </AppShell>
          </ProtectedRoute>
        }
      />

      <Route
        path="/nurse/assessment"
        element={
          <ProtectedRoute allowedRoles={['NURSE']}>
            <AppShell>
              <NurseAssessmentPage />
            </AppShell>
          </ProtectedRoute>
        }
      />

      <Route
        path="/doctor/queue"
        element={
          <ProtectedRoute allowedRoles={['DOCTOR']}>
            <AppShell>
              <DoctorQueuePage />
            </AppShell>
          </ProtectedRoute>
        }
      />

      <Route
        path="/history"
        element={
          <ProtectedRoute allowedRoles={['NURSE', 'DOCTOR']}>
            <AppShell>
              <PatientHistoryPage />
            </AppShell>
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/users"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <AppShell>
              <AdminUsersPage />
            </AppShell>
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}
