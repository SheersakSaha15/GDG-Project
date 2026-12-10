import { useState } from "react";
import GdgLogo from "../components/GdgLogo";
import { useAuth } from "../context/authContext";

function GoogleMark() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.105-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.225 1.18-3.24 0-5.98-2.19-6.96-5.13H1.05v3.14C3.06 21.17 7.21 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.04 14.04A7.18 7.18 0 0 1 4.66 12c0-.71.13-1.4.38-2.04V6.82H1.05A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.05 5.18l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.06 2.83 1.05 6.82l3.99 3.14c.98-2.94 3.72-5.21 6.96-5.21Z"
      />
    </svg>
  );
}

/**
 * Two-panel branded Google sign-in page.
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
      <div className="login-layout card">
        <section className="login-brand-panel">
          <div className="brand-shapes" aria-hidden="true">
            <span className="brand-shape brand-shape-blue" />
            <span className="brand-shape brand-shape-red" />
            <span className="brand-shape brand-shape-yellow" />
            <span className="brand-shape brand-shape-green" />
          </div>

          <div className="login-brand-content">
            <div className="login-logo-badge">
              <GdgLogo size={64} />
            </div>
            <p className="login-chapter-tag">Google Developer Groups on Campus</p>
            <h1 className="login-brand-title">GDGC VIT Bhopal</h1>
            <p className="login-brand-purpose">
              One portal for chapter applications, blind reviews, and
              certificates.
            </p>
          </div>
        </section>

        <section className="login-auth-panel">
          <div className="login-auth-header">
            <h2>Sign in</h2>
            <p className="auth-subtitle">
              Continue with your Google account to access the chapter portal.
            </p>
          </div>

          <div className="auth-actions">
            <button
              type="button"
              className="btn btn-google"
              onClick={handleGoogleSignIn}
              disabled={submitting}
            >
              <GoogleMark />
              <span>
                {submitting ? "Signing in..." : "Sign in with Google"}
              </span>
            </button>
          </div>

          {error && (
            <p role="alert" className="alert-error">
              {error}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
