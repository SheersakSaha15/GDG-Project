import { createContext, useContext } from "react";

export const AuthContext = createContext(null);

/**
 * Reads the current authentication state and actions from AuthProvider.
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return context;
}
