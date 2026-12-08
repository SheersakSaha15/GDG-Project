import { useState } from "react";
import ChapterBadge from "../components/ChapterBadge";
import { useAuth } from "../context/authContext";

/**
 * Simple Google sign-in entry page.
 */
export default function LoginPage() {
  const { signInWithGoogle, error } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  async function handleGoogleSignIn() {
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="container auth-screen">
      <section className="card auth-card">
        <ChapterBadge />

        <h1>Recruitment &amp; Certificates</h1>
        <p className="auth-subtitle">
          Sign in with your Google account to continue.
        </p>

        <div className="auth-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleGoogleSignIn}
            disabled={submitting}
          >
            {submitting ? "Signing in..." : "Sign in with Google"}
          </button>
        </div>

        {error && (
          <p role="alert" className="alert-error">
            {error}
          </p>
        )}
      </section>
    </main>
  );
}
