import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { roleHome } from '../utils/format';

// Role-based route guard (client side; the API enforces the same rules).
export default function ProtectedRoute({ role }) {
  const { currentUser } = useSelector((s) => s.user);
  const location = useLocation();
  if (!currentUser) return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />;
  if (role && currentUser.roleName !== role) return <Navigate to={roleHome(currentUser.roleName)} replace />;
  return <Outlet />;
}
