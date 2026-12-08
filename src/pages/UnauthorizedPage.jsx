import { Link } from "react-router-dom";
import { useAuth } from "../context/authContext";
import { getHomePathForRole } from "../services/users";

/**
 * Shown when a signed-in user navigates to a route outside their role.
 */
export default function UnauthorizedPage() {
  const { user, role } = useAuth();
  const homePath = user ? getHomePathForRole(role) : "/login";

  return (
    <main className="container auth-screen">
      <section className="card auth-card">
        <h1>Access denied</h1>
        <p className="auth-subtitle">
          Your current role does not have permission to view this page.
        </p>
        <div className="auth-actions">
          <Link to={homePath} className="btn btn-primary">
            {user && role ? "Go to your dashboard" : "Back to sign in"}
          </Link>
        </div>
      </section>
    </main>
  );
}
