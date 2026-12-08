import {
  collection,
  doc,
  getDocs,
  query,
  setDoc,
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
