import { useAuth } from "./context/authContext";
import LoginPage from "./pages/LoginPage";
import "./App.css";

function App() {
  const { user, profile, loading, error, signOutUser } = useAuth();

  if (loading) {
    return (
      <main className="auth-container">
        <p>Loading session...</p>
      </main>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <main className="auth-container">
      <h1>Signed in</h1>
      {profile ? (
        <div className="profile-card">
          <p>
            <strong>Name:</strong> {profile.name || "—"}
          </p>
          <p>
            <strong>Email:</strong> {profile.email || "—"}
          </p>
          <p>
            <strong>Role:</strong> {profile.role}
          </p>
        </div>
      ) : (
        <p>Signed in, but profile could not be loaded.</p>
      )}

      {error && (
        <p role="alert" className="auth-error">
          {error}
        </p>
      )}

      <button type="button" className="auth-button" onClick={signOutUser}>
        Sign out
      </button>
    </main>
  );
}

export default App;
