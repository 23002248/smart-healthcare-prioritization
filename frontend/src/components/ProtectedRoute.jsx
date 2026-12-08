import { Navigate } from 'react-router-dom';
import { getAuth, getDefaultRouteForRole } from '../utils/auth';

export default function ProtectedRoute({ allowedRoles, children }) {
  const auth = getAuth();

  if (!auth?.token) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(auth.role)) {
    return <Navigate to={getDefaultRouteForRole(auth.role)} replace />;
  }

  return children;
}
