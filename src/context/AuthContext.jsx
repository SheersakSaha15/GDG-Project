import { useCallback, useEffect, useMemo, useState } from "react";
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
    let latestEventId = 0;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      const eventId = ++latestEventId;
      const isStale = () => !active || eventId !== latestEventId;

      if (isStale()) return;

      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setError("");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const userProfile = await ensureUserProfile(firebaseUser);
        if (isStale()) return;

        setUser(firebaseUser);
        setProfile(userProfile);
      } catch (err) {
        if (isStale()) return;

        setUser(firebaseUser);
        setProfile(null);
        setError(err?.message || "Failed to load user profile.");
      } finally {
        if (!isStale()) {
          setLoading(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setError("");
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      if (err?.code === "auth/popup-closed-by-user") {
        setError("Sign-in popup was closed before completing.");
        return;
      }
      if (err?.code === "auth/cancelled-popup-request") {
        setError("Sign-in was cancelled because another sign-in popup was opened.");
        return;
      }
      setError(err?.message || "Google sign-in failed.");
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setError("");
    try {
      await signOut(auth);
    } catch (err) {
      setError(err?.message || "Sign-out failed.");
    }
  }, []);

  const role = profile?.role ?? null;

  const value = useMemo(
    () => ({
      user,
      profile,
      role,
      loading,
      error,
      signInWithGoogle,
      signOutUser,
    }),
    [user, profile, role, loading, error, signInWithGoogle, signOutUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
