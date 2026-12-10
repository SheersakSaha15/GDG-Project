import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import { inferApplicationType } from "../config/applicationForm";
import { RUBRIC_KEYS } from "../config/rubrics";
import { db } from "../firebase";

/**
 * Maps an application document to its rubric document ID from `RUBRIC_KEYS`.
 *
 * @param {object} application
 * @returns {string}
 */
export function getRubricKey(application) {
  const type = inferApplicationType(application);
  if (type === "lead_co_lead") {
    const leadPosition = (application?.answers?.leadPosition || "").toLowerCase();
    if (leadPosition.includes("co-lead") || leadPosition.includes("co_lead")) {
      return RUBRIC_KEYS.CO_LEAD;
    }
    return RUBRIC_KEYS.TEAM_LEAD;
  }
  return RUBRIC_KEYS.TEAM_MEMBER;
}

/**
 * Fetches the current reviewer's score document for an application, or null if not yet submitted.
 *
 * @param {string} applicationId
 * @param {string} uid
 */
export async function getMyScore(applicationId, uid) {
  const scoreId = `${applicationId}_${uid}`;
  const snapshot = await getDoc(doc(db, "scores", scoreId));
  if (!snapshot.exists()) {
    return null;
  }
  return {
    id: snapshot.id,
    ...snapshot.data(),
  };
}

/**
 * Computes the total score across rubric criteria and saves `scores/{applicationId}_{reviewerUid}`.
 *
 * @param {object} params
 * @param {object} params.application
 * @param {object} params.rubric
 * @param {Record<string, number>} params.scores
 * @param {string} params.comment
 * @param {object} params.reviewer
 */
export async function submitScore({
  application,
  rubric,
  scores,
  comment,
  reviewer,
}) {
  const reviewerId = reviewer?.uid || reviewer?.id;
  const applicationId = application.id;
  const scoreId = `${applicationId}_${reviewerId}`;

  const cleanScores = {};
  let total = 0;
  let maxTotal = 0;

  for (const criterion of rubric?.criteria || []) {
    const value = Number(scores?.[criterion.id] ?? 0);
    const maxScore = Number(criterion.maxScore ?? 0);
    cleanScores[criterion.id] = value;
    total += value;
    maxTotal += maxScore;
  }

  const scoreData = {
    id: scoreId,
    applicationId,
    reviewerId,
    reviewerName: reviewer?.name || reviewer?.displayName || "",
    reviewerEmail: reviewer?.email || "",
    rubricId: rubric.id,
    rubricVersion: rubric.version ?? 1,
    scores: cleanScores,
    total,
    maxTotal,
    comment: (comment || "").trim(),
    submittedAt: serverTimestamp(),
  };

  await setDoc(doc(db, "scores", scoreId), scoreData);

  return {
    ...scoreData,
    submittedAt: new Date(),
  };
}

/**
 * Fetches all reviewer score documents for an application.
 * Call only after the current reviewer has submitted their own score (or as an admin).
 *
 * @param {string} applicationId
 */
export async function getScoresForApplication(applicationId) {
  const scoresQuery = query(
    collection(db, "scores"),
    where("applicationId", "==", applicationId)
  );
  const snapshot = await getDocs(scoresQuery);
  return snapshot.docs.map((scoreDoc) => ({
    id: scoreDoc.id,
    ...scoreDoc.data(),
  }));
}
