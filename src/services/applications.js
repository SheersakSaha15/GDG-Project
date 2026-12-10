import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../firebase";

/**
 * Saves an application document to `applications/{uid}_{applicationType}`.
 *
 * @param {object} params
 * @param {string} params.uid
 * @param {"team_member" | "lead_co_lead"} params.applicationType
 * @param {string} params.position
 * @param {Record<string, string>} params.answers
 * @param {Record<string, string>} params.links
 */
export async function submitApplication({
  uid,
  applicationType,
  position,
  answers,
  links,
}) {
  const docId = `${uid}_${applicationType}`;
  const application = {
    id: docId,
    applicantId: uid,
    applicationType,
    position,
    answers,
    links,
    status: "submitted",
    submittedAt: new Date().toISOString(),
  };

  await setDoc(doc(db, "applications", docId), application);
  return application;
}

/**
 * Fetches all applications submitted by the given user.
 *
 * @param {string} uid
 */
export async function getMyApplications(uid) {
  const applicationsQuery = query(
    collection(db, "applications"),
    where("applicantId", "==", uid)
  );
  const snapshot = await getDocs(applicationsQuery);
  return snapshot.docs.map((appDoc) => ({
    id: appDoc.id,
    ...appDoc.data(),
  }));
}

/**
 * Fetches all applications for reviewer/admin review.
 */
export async function getApplications() {
  const snapshot = await getDocs(collection(db, "applications"));
  return snapshot.docs.map((appDoc) => ({
    id: appDoc.id,
    ...appDoc.data(),
  }));
}

/**
 * Fetches a single application document by ID, or null if it does not exist.
 *
 * @param {string} id
 */
export async function getApplication(id) {
  const snapshot = await getDoc(doc(db, "applications", id));
  if (!snapshot.exists()) {
    return null;
  }
  return {
    id: snapshot.id,
    ...snapshot.data(),
  };
}

/**
 * Updates only the `status` field on `applications/{id}`.
 *
 * @param {string} id
 * @param {string} status
 */
export async function updateApplicationStatus(id, status) {
  await updateDoc(doc(db, "applications", id), { status });
}
