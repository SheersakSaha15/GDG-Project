import { useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { auth, googleProvider } from "../firebase";
import { ensureUserProfile } from "../services/users";
import { AuthContext } from "./authContext";

/**
 * Provides Firebase Auth state, Firestore user profile, and Google sign-in/out actions.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!active) return;

      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      setUser(firebaseUser);
      setError("");

      try {
        const userProfile = await ensureUserProfile(firebaseUser);
        if (active) {
          setProfile(userProfile);
        }
      } catch (err) {
        if (active) {
          setProfile(null);
          setError(err?.message || "Failed to load user profile.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  async function signInWithGoogle() {
    setError("");
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      if (err?.code === "auth/popup-closed-by-user") {
        setError("Sign-in popup was closed before completing.");
        return;
      }
      setError(err?.message || "Google sign-in failed.");
    }
  }

  async function signOutUser() {
    setError("");
    try {
      await signOut(auth);
    } catch (err) {
      setError(err?.message || "Sign-out failed.");
    }
  }

  return (
    <AuthContext.Provider
      value={{ user, profile, loading, error, signInWithGoogle, signOutUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}
