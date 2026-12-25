import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext';

// Wraps pages that need a logged-in user. Visitors go to /login and come back after.
// This only controls what the UI shows; the API checks the token on every request.
export default function ProtectedRoute() {
  const { user, loading, loggedOutByUser } = useAuth();
  const location = useLocation();

  if (loading) return <p className="page-message">Loading…</p>;
  if (!user) return <Navigate to="/login" replace state={loggedOutByUser ? undefined : { from: location }} />;
  return <Outlet />;
}
