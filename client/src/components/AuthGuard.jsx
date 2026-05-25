import { Navigate, Outlet } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';

function AuthGuard() {
  const { session, isAdmin, isLoading } = useAdminAuth();

  // While the session is loading, render the dashboard optimistically.
  // If it turns out there's no session, the redirect below handles it.
  if (!isLoading && !session) {
    return <Navigate to="/admin/login" replace />;
  }

  if (!isLoading && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export default AuthGuard;
