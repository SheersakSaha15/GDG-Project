import { useEffect, useState } from "react";
import { RUBRIC_KEYS, RUBRIC_LABELS } from "../config/rubrics";
import { useAuth } from "../context/authContext";
import { getRubric } from "../services/rubrics";
import {
  getMyScore,
  getRubricKey,
  getScoresForApplication,
  submitScore,
} from "../services/scores";
import Spinner from "./Spinner";

function computeMaxTotal(rubric, fallbackScore) {
  if (rubric?.criteria?.length) {
    return rubric.criteria.reduce(
      (sum, item) => sum + Number(item.maxScore || 0),
      0
    );
  }
  return Number(fallbackScore?.maxTotal || 0);
}

function renderScoreBreakdown(scoreDoc, rubric) {
  const criteria = rubric?.criteria || [];
  if (criteria.length > 0) {
    return criteria.map((criterion) => ({
      id: criterion.id,
      label: criterion.name,
      value: scoreDoc.scores?.[criterion.id] ?? "—",
      maxScore: criterion.maxScore,
    }));
  }

  return Object.entries(scoreDoc.scores || {}).map(([id, value]) => ({
    id,
    label: id,
    value,
    maxScore: null,
  }));
}

function computeAverageTotal(scores) {
  if (!scores.length) return 0;
  const totalSum = scores.reduce(
    (sum, item) => sum + Number(item.total || 0),
    0
  );
  return totalSum / scores.length;
}

function ReviewerScoresList({ scores, rubric, fallbackMaxTotal }) {
  return (
    <div className="peer-scores-list">
      {scores.map((scoreDoc) => {
        const breakdown = renderScoreBreakdown(scoreDoc, rubric);
        const itemMax = Number(scoreDoc.maxTotal || fallbackMaxTotal);
        return (
          <article key={scoreDoc.id} className="peer-score-card">
            <div className="peer-score-header">
              <strong>
                {scoreDoc.reviewerName ||
                  scoreDoc.reviewerEmail ||
                  scoreDoc.reviewerId}
              </strong>
              <span className="status-badge">
                {scoreDoc.total}
                {itemMax > 0 ? ` / ${itemMax}` : ""}
              </span>
            </div>

            <div className="peer-criteria-chips">
              {breakdown.map((entry) => (
                <span key={entry.id} className="peer-criterion-chip">
                  {entry.label}: {entry.value}
                  {entry.maxScore !== null ? `/${entry.maxScore}` : ""}
                </span>
              ))}
            </div>

            <p className="summary-value">{scoreDoc.comment || "No comment"}</p>
          </article>
        );
      })}
    </div>
  );
}

/**
 * Role-aware scoring panel for an application.
 * - Reviewers score blind until they submit, then see peer scores (blocked on own application).
 * - Admins see a read-only summary of all reviewers' scores with no form.
 */
export default function ScoringPanel({ application }) {
  const { user, profile, role } = useAuth();
  const [rubric, setRubric] = useState(null);
  const [myScore, setMyScore] = useState(null);
  const [allScores, setAllScores] = useState([]);
  const [scoresInput, setScoresInput] = useState({});
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingPeers, setLoadingPeers] = useState(false);
  const [error, setError] = useState("");
  const [peersError, setPeersError] = useState("");
  const [formError, setFormError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = role === "admin";
  const isReviewer = role === "reviewer";
  const isOwnApplication = Boolean(
    user?.uid && application?.applicantId && user.uid === application.applicantId
  );

  const rubricKey = getRubricKey(application);
  const rubricLabel = Object.values(RUBRIC_KEYS).includes(rubricKey)
    ? RUBRIC_LABELS[rubricKey]
    : rubricKey;

  useEffect(() => {
    if (!application?.id || !user?.uid) return;
    if (!isAdmin && (!isReviewer || isOwnApplication)) return;

    let active = true;

    async function loadInitial() {
      setLoading(true);
      setError("");
      setPeersError("");
      setAllScores([]);

      try {
        if (isAdmin) {
          const [loadedRubric, fetchedScores] = await Promise.all([
            getRubric(rubricKey),
            getScoresForApplication(application.id),
          ]);
          if (!active) return;
          setRubric(loadedRubric);
          setAllScores(fetchedScores);
          return;
        }

        const [loadedRubric, existingScore] = await Promise.all([
          getRubric(rubricKey),
          getMyScore(application.id, user.uid),
        ]);

        if (!active) return;

        setRubric(loadedRubric);
        setMyScore(existingScore);

        if (loadedRubric?.criteria) {
          const initialInputs = {};
          for (const criterion of loadedRubric.criteria) {
            initialInputs[criterion.id] = "";
          }
          setScoresInput(initialInputs);
        }

        if (existingScore) {
          setLoadingPeers(true);
          try {
            const fetchedScores = await getScoresForApplication(application.id);
            if (active) {
              setAllScores(fetchedScores);
            }
          } catch (peerErr) {
            if (active) {
              setPeersError(
                peerErr?.message || "Failed to load other reviewers' scores."
              );
            }
          } finally {
            if (active) {
              setLoadingPeers(false);
            }
          }
        }
      } catch (err) {
        if (active) {
          setError(err?.message || "Failed to load scoring panel.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadInitial();

    return () => {
      active = false;
    };
  }, [application?.id, isAdmin, isOwnApplication, isReviewer, rubricKey, user?.uid]);

  if (!isAdmin && !isReviewer) {
    return null;
  }

  if (isReviewer && isOwnApplication) {
    return (
      <section className="card page-card">
        <h2>Scoring</h2>
        <p className="auth-subtitle">
          You cannot score your own application.
        </p>
      </section>
    );
  }

  const criteria = rubric?.criteria || [];
  const maxTotal = computeMaxTotal(rubric, myScore || allScores[0]);

  const liveTotal = criteria.reduce((sum, criterion) => {
    const raw = scoresInput[criterion.id];
    if (raw === "" || raw === undefined) return sum;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? sum + parsed : sum;
  }, 0);

  function handleScoreChange(criterionId, nextValue) {
    setScoresInput((prev) => ({
      ...prev,
      [criterionId]: nextValue,
    }));
    setFormError("");
    setConfirming(false);
  }

  function handleCommentChange(nextValue) {
    setComment(nextValue);
    setFormError("");
    setConfirming(false);
  }

  function validateInputs() {
    for (const criterion of criteria) {
      const raw = scoresInput[criterion.id];
      if (raw === "" || raw === undefined) {
        return `Enter a score for "${criterion.name}".`;
      }
      const value = Number(raw);
      if (
        !Number.isInteger(value) ||
        value < 0 ||
        value > Number(criterion.maxScore)
      ) {
        return `Score for "${criterion.name}" must be a whole number from 0 to ${criterion.maxScore}.`;
      }
    }
    return "";
  }

  function handleReviewBeforeSubmit(event) {
    event.preventDefault();
    const validationError = validateInputs();
    if (validationError) {
      setFormError(validationError);
      return;
    }
    setFormError("");
    setConfirming(true);
  }

  async function handleConfirmSubmit() {
    if (!isReviewer || isOwnApplication) return;

    const validationError = validateInputs();
    if (validationError) {
      setFormError(validationError);
      setConfirming(false);
      return;
    }

    const numericScores = {};
    for (const criterion of criteria) {
      numericScores[criterion.id] = Number(scoresInput[criterion.id]);
    }

    setSubmitting(true);
    setFormError("");

    try {
      const savedScore = await submitScore({
        application,
        rubric,
        scores: numericScores,
        comment,
        reviewer: {
          uid: user.uid,
          name: profile?.name || user.displayName || "",
          email: profile?.email || user.email || "",
        },
      });

      setMyScore(savedScore);
      setConfirming(false);

      setLoadingPeers(true);
      setPeersError("");
      try {
        const fetchedScores = await getScoresForApplication(application.id);
        setAllScores(fetchedScores);
      } catch (peerErr) {
        setPeersError(
          peerErr?.message || "Failed to load other reviewers' scores."
        );
      } finally {
        setLoadingPeers(false);
      }
    } catch (err) {
      setFormError(err?.message || "Failed to submit score.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <section className="card page-card">
        <Spinner label="Loading scoring panel..." />
      </section>
    );
  }

  if (error) {
    return (
      <section className="card page-card">
        <h2>{isAdmin ? "All Scores" : "Scoring"}</h2>
        <p role="alert" className="alert-error">
          {error}
        </p>
      </section>
    );
  }

  if (isAdmin) {
    const adminAverage = computeAverageTotal(allScores);

    return (
      <section className="card page-card">
        <div className="scoring-header">
          <div className="page-header">
            <h2>All Scores ({allScores.length})</h2>
            <p className="auth-subtitle">
              {rubric ? `${rubric.position} rubric` : `${rubricLabel} rubric`}{" "}
              &middot; Read-only admin view
            </p>
          </div>
          {allScores.length > 0 && (
            <span className="role-pill">
              Avg total: {adminAverage.toFixed(1)}
              {maxTotal > 0 ? ` / ${maxTotal}` : ""}
            </span>
          )}
        </div>

        {allScores.length === 0 ? (
          <p className="auth-subtitle">
            No reviewers have scored this application yet.
          </p>
        ) : (
          <ReviewerScoresList
            scores={allScores}
            rubric={rubric}
            fallbackMaxTotal={maxTotal}
          />
        )}
      </section>
    );
  }

  if (!myScore && !rubric) {
    return (
      <section className="card page-card">
        <h2>Scoring</h2>
        <p className="auth-subtitle">
          No rubric is configured yet for {rubricLabel} (
          <code>{rubricKey}</code>). Ask an admin to set it up before scoring.
        </p>
      </section>
    );
  }

  if (!myScore) {
    return (
      <section className="card page-card">
        <div className="scoring-header">
          <div className="page-header">
            <h2>Score Application</h2>
            <p className="auth-subtitle">
              Rubric: {rubric.position} &middot; Other reviewers&apos; scores
              stay hidden until you submit yours.
            </p>
          </div>
          <span className="status-badge">
            Total: {liveTotal} / {maxTotal}
          </span>
        </div>

        <form className="app-form" onSubmit={handleReviewBeforeSubmit} noValidate>
          <div className="score-criteria-list">
            {criteria.map((criterion) => (
              <div key={criterion.id} className="score-criterion-row">
                <label
                  className="field-label"
                  htmlFor={`score-input-${criterion.id}`}
                >
                  {criterion.name}
                </label>

                <div className="score-input-group">
                  <input
                    id={`score-input-${criterion.id}`}
                    type="number"
                    min={0}
                    max={criterion.maxScore}
                    step={1}
                    className="input criterion-score-input"
                    value={scoresInput[criterion.id] ?? ""}
                    disabled={submitting}
                    onChange={(e) =>
                      handleScoreChange(criterion.id, e.target.value)
                    }
                  />
                  <span className="field-helper">/ {criterion.maxScore}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="form-field">
            <label className="field-label" htmlFor="scoring-comment">
              Comment
            </label>
            <textarea
              id="scoring-comment"
              className="input textarea"
              value={comment}
              placeholder="Share feedback on strengths, fit, or concerns..."
              disabled={submitting}
              onChange={(e) => handleCommentChange(e.target.value)}
            />
          </div>

          <div className="score-total-bar">
            <span>Live Total</span>
            <strong>
              {liveTotal} / {maxTotal}
            </strong>
          </div>

          {formError && (
            <p role="alert" className="alert-error">
              {formError}
            </p>
          )}

          {confirming ? (
            <div
              className="confirm-box"
              role="region"
              aria-label="Confirm score submission"
            >
              <p className="confirm-text">
                <strong>Confirm submission:</strong> Your score ({liveTotal} /{" "}
                {maxTotal}) is final and cannot be edited once submitted.
              </p>
              <div className="confirm-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={submitting}
                  onClick={handleConfirmSubmit}
                >
                  {submitting ? "Submitting..." : "Confirm final score"}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={submitting}
                  onClick={() => setConfirming(false)}
                >
                  Edit score
                </button>
              </div>
            </div>
          ) : (
            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                Submit score
              </button>
            </div>
          )}
        </form>
      </section>
    );
  }

  const combinedScores = allScores.some(
    (item) => item.id === myScore.id || item.reviewerId === user.uid
  )
    ? allScores
    : [myScore, ...allScores];

  const otherScores = combinedScores.filter(
    (item) => item.id !== myScore.id && item.reviewerId !== user.uid
  );

  const averageTotal = computeAverageTotal(combinedScores);
  const myBreakdown = renderScoreBreakdown(myScore, rubric);

  return (
    <section className="card page-card">
      <div className="scoring-header">
        <div className="page-header">
          <h2>Your Submitted Score</h2>
          <p className="auth-subtitle">
            {rubric ? `${rubric.position} rubric` : `${rubricLabel} rubric`}
          </p>
        </div>
        <span className="status-badge">
          {myScore.total} / {maxTotal}
        </span>
      </div>

      <div className="summary-list">
        {myBreakdown.map((entry) => (
          <div key={entry.id} className="summary-row">
            <span className="summary-label">{entry.label}</span>
            <span className="summary-value">
              {entry.value}
              {entry.maxScore !== null ? ` / ${entry.maxScore}` : ""}
            </span>
          </div>
        ))}
        <div className="summary-row">
          <span className="summary-label">Comment</span>
          <span className="summary-value">
            {myScore.comment || "No comment"}
          </span>
        </div>
      </div>

      <div className="detail-section">
        <div className="scoring-header">
          <h3>All Reviewers ({combinedScores.length})</h3>
          {!loadingPeers && !peersError && (
            <span className="role-pill">
              Avg total: {averageTotal.toFixed(1)}
              {maxTotal > 0 ? ` / ${maxTotal}` : ""}
            </span>
          )}
        </div>

        {loadingPeers ? (
          <Spinner label="Loading other reviewers' scores..." />
        ) : peersError ? (
          <p role="alert" className="alert-error">
            {peersError}
          </p>
        ) : otherScores.length === 0 ? (
          <p className="auth-subtitle">
            No other reviewers have submitted a score yet.
          </p>
        ) : (
          <ReviewerScoresList
            scores={otherScores}
            rubric={rubric}
            fallbackMaxTotal={maxTotal}
          />
        )}
      </div>
    </section>
  );
}
