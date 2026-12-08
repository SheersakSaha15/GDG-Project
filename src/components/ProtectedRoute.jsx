import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/authContext";
import Spinner from "./Spinner";

/**
 * Guards routes by authentication and allowed user roles.
 * Never redirects while auth state is still loading.
 */
export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, role, loading } = useAuth();

  if (loading) {
    return (
      <main className="container auth-screen">
        <Spinner label="Checking access..." />
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children ?? <Outlet />;
}
