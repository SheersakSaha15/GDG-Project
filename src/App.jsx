import ChapterBadge from "./components/ChapterBadge";
import { useAuth } from "./context/authContext";
import LoginPage from "./pages/LoginPage";
import "./App.css";

function App() {
  const { user, profile, loading, error, signOutUser } = useAuth();

  if (loading) {
    return (
      <main className="container auth-screen">
        <section className="card auth-card">
          <ChapterBadge />
          <p className="auth-subtitle">Loading session...</p>
        </section>
      </main>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <main className="container auth-screen">
      <section className="card auth-card">
        <ChapterBadge />

        <h1>Signed in</h1>

        {profile ? (
          <div className="profile-list">
            <div className="profile-row">
              <span className="profile-label">Name</span>
              <span className="profile-value">{profile.name || "—"}</span>
            </div>
            <div className="profile-row">
              <span className="profile-label">Email</span>
              <span className="profile-value">{profile.email || "—"}</span>
            </div>
            <div className="profile-row">
              <span className="profile-label">Role</span>
              <span className="role-pill">{profile.role}</span>
            </div>
          </div>
        ) : (
          <p className="auth-subtitle">
            Signed in, but profile could not be loaded.
          </p>
        )}

        {error && (
          <p role="alert" className="alert-error">
            {error}
          </p>
        )}

        <div className="auth-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={signOutUser}
          >
            Sign out
          </button>
        </div>
      </section>
    </main>
  );
}

export default App;
