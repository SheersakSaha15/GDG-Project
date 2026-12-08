import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db } from "../firebase";

/**
 * Fetches the user's Firestore profile in `users/{uid}`, creating it on first login.
 * Existing documents are returned untouched so assigned roles are preserved.
 *
 * @param {import("firebase/auth").User} firebaseUser
 * @returns {Promise<{ id: string, name: string, email: string, role: string }>}
 */
export async function ensureUserProfile(firebaseUser) {
  const userRef = doc(db, "users", firebaseUser.uid);
  const snapshot = await getDoc(userRef);

  if (snapshot.exists()) {
    return snapshot.data();
  }

  const newUser = {
    id: firebaseUser.uid,
    name: firebaseUser.displayName || "",
    email: firebaseUser.email || "",
    role: "applicant",
  };

  await setDoc(userRef, newUser);
  return newUser;
}

/**
 * Returns the default landing route for a user's role.
 *
 * @param {string | null | undefined} role
 * @returns {string}
 */
export function getHomePathForRole(role) {
  if (role === "admin") return "/admin";
  if (role === "reviewer") return "/review";
  if (role === "applicant") return "/apply";
  return "/unauthorized";
}

/**
 * Fetches all user documents from the `users` collection.
 *
 * @returns {Promise<Array<{ id: string, name?: string, email?: string, role?: string }>>}
 */
export async function getAllUsers() {
  const snapshot = await getDocs(collection(db, "users"));
  return snapshot.docs.map((userDoc) => ({
    id: userDoc.id,
    ...userDoc.data(),
  }));
}

/**
 * Updates only the `role` field on `users/{uid}`.
 *
 * @param {string} uid
 * @param {"applicant" | "reviewer" | "admin"} role
 */
export async function updateUserRole(uid, role) {
  await updateDoc(doc(db, "users", uid), { role });
}
