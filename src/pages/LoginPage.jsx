import { useState } from "react";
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
    <main className="auth-container">
      <h1>GDGC Recruitment &amp; Certificates</h1>
      <p>Sign in with your Google account to continue.</p>

      <button
        type="button"
        className="auth-button"
        onClick={handleGoogleSignIn}
        disabled={submitting}
      >
        {submitting ? "Signing in..." : "Sign in with Google"}
      </button>

      {error && (
        <p role="alert" className="auth-error">
          {error}
        </p>
      )}
    </main>
  );
}
