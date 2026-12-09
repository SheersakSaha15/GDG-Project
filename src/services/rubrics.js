import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db } from "../firebase";

/**
 * Fetches all rubric documents from the `rubrics` collection.
 *
 * @returns {Promise<Array<{ id: string, position: string, criteria: Array<{ name: string, maxScore: number }>, version?: number, updatedAt?: unknown, updatedBy?: string }>>}
 */
export async function getRubrics() {
  const snapshot = await getDocs(collection(db, "rubrics"));
  return snapshot.docs.map((rubricDoc) => ({
    id: rubricDoc.id,
    ...rubricDoc.data(),
  }));
}

/**
 * Fetches a single rubric document by slug, or returns null if it does not exist.
 *
 * @param {string} slug
 */
export async function getRubric(slug) {
  const snapshot = await getDoc(doc(db, "rubrics", slug));
  if (!snapshot.exists()) {
    return null;
  }
  return {
    id: snapshot.id,
    ...snapshot.data(),
  };
}

/**
 * Saves a rubric at `rubrics/{slug}` and increments its version.
 *
 * @param {string} slug
 * @param {string} position
 * @param {Array<{ name: string, maxScore: number }>} criteria
 * @param {number} prevVersion
 * @param {string} adminUid
 */
export async function saveRubric(
  slug,
  position,
  criteria,
  prevVersion,
  adminUid
) {
  const nextVersion = (Number(prevVersion) || 0) + 1;
  const rubricData = {
    id: slug,
    position,
    criteria,
    version: nextVersion,
    updatedAt: serverTimestamp(),
    updatedBy: adminUid,
  };

  await setDoc(doc(db, "rubrics", slug), rubricData);

  return {
    id: slug,
    position,
    criteria,
    version: nextVersion,
    updatedBy: adminUid,
  };
}
