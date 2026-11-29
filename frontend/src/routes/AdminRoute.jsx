import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingState from '../components/common/LoadingState';
import Forbidden from '../pages/Forbidden';

/**
 * Only admins can see the wrapped pages. This is for a better user experience only:
 * the real protection is authorize('admin') on every backend admin route.
 */
export default function AdminRoute() {
  const { user, checking, isAdmin } = useAuth();
  const location = useLocation();

  if (checking) return <LoadingState label="Checking your session…" className="min-h-[50vh]" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (!isAdmin) return <Forbidden />;
  return <Outlet />;
}
