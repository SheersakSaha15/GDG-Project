import { useEffect, useState } from "react";
import Spinner from "../components/Spinner";
import { RUBRIC_KEYS, RUBRIC_LABELS } from "../config/rubrics";
import { useAuth } from "../context/authContext";
import { getRubrics, saveRubric } from "../services/rubrics";

const RUBRIC_POSITIONS = [
  {
    slug: RUBRIC_KEYS.TEAM_LEAD,
    position: RUBRIC_LABELS[RUBRIC_KEYS.TEAM_LEAD],
    defaults: [
      { name: "Technical Depth & Role Knowledge", maxScore: 10 },
      { name: "Leadership & Delegation", maxScore: 10 },
      { name: "Relevant Experience", maxScore: 10 },
      { name: "Communication & Vision", maxScore: 5 },
    ],
  },
  {
    slug: RUBRIC_KEYS.CO_LEAD,
    position: RUBRIC_LABELS[RUBRIC_KEYS.CO_LEAD],
    defaults: [
      { name: "Technical Depth & Role Knowledge", maxScore: 10 },
      { name: "Collaboration & Delegation", maxScore: 10 },
      { name: "Relevant Experience", maxScore: 10 },
      { name: "Communication", maxScore: 5 },
    ],
  },
  {
    slug: RUBRIC_KEYS.TEAM_MEMBER,
    position: RUBRIC_LABELS[RUBRIC_KEYS.TEAM_MEMBER],
    defaults: [
      { name: "Core Skills & Fundamentals", maxScore: 10 },
      { name: "Projects & Practical Experience", maxScore: 10 },
      { name: "Motivation & Team Fit", maxScore: 5 },
    ],
  },
];

function createCriterionId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `crit_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function buildDefaultCriteria(defaults) {
  return defaults.map((item) => ({
    id: createCriterionId(),
    name: item.name,
    maxScore: item.maxScore,
  }));
}

function validateCriteria(criteria) {
  if (!criteria || criteria.length === 0) {
    return "Add at least one criterion before saving.";
  }

  const seenNames = new Set();
  for (const item of criteria) {
    const trimmed = (item.name || "").trim();
    if (!trimmed) {
      return "All criteria must have a non-empty name.";
    }

    const normalized = trimmed.toLowerCase();
    if (seenNames.has(normalized)) {
      return `Duplicate criterion name: "${trimmed}".`;
    }
    seenNames.add(normalized);

    const score = Number(item.maxScore);
    if (!Number.isInteger(score) || score < 1 || score > 10) {
      return `Max score for "${trimmed}" must be a whole number from 1 to 10.`;
    }
  }

  return "";
}

/**
 * Admin rubric editor for configuring criteria per position at /admin/rubrics.
 */
export default function RubricsPage() {
  const { user } = useAuth();
  const [rubricsBySlug, setRubricsBySlug] = useState({});
  const [drafts, setDrafts] = useState({});
  const [cardState, setCardState] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadRubrics() {
      try {
        const list = await getRubrics();
        if (!active) return;

        const bySlug = {};
        const initialDrafts = {};

        for (const config of RUBRIC_POSITIONS) {
          const match = list.find(
            (doc) => doc.id === config.slug || doc.position === config.position
          );
          if (match) {
            bySlug[config.slug] = match;
            initialDrafts[config.slug] = (match.criteria || []).map((c) => ({
              id: c.id || createCriterionId(),
              name: c.name || "",
              maxScore: c.maxScore ?? 10,
            }));
          }
        }

        setRubricsBySlug(bySlug);
        setDrafts(initialDrafts);
      } catch (err) {
        if (active) {
          setLoadError(err?.message || "Failed to load rubrics.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadRubrics();

    return () => {
      active = false;
    };
  }, []);

  function updateCardStatus(slug, patch) {
    setCardState((prev) => ({
      ...prev,
      [slug]: { ...(prev[slug] || {}), ...patch },
    }));
  }

  function updateDraftCriteria(slug, updater) {
    setDrafts((prev) => ({
      ...prev,
      [slug]: updater(prev[slug] || []),
    }));
    updateCardStatus(slug, { error: "", success: "" });
  }

  async function handleCreateDefault(config) {
    const defaultCriteria = buildDefaultCriteria(config.defaults);
    updateCardStatus(config.slug, { saving: true, error: "", success: "" });

    try {
      const saved = await saveRubric(
        config.slug,
        config.position,
        defaultCriteria,
        0,
        user.uid
      );
      setRubricsBySlug((prev) => ({ ...prev, [config.slug]: saved }));
      setDrafts((prev) => ({
        ...prev,
        [config.slug]: saved.criteria.map((c) => ({ ...c })),
      }));
      updateCardStatus(config.slug, {
        saving: false,
        success: `Created default rubric (v${saved.version}).`,
      });
    } catch (err) {
      updateCardStatus(config.slug, {
        saving: false,
        error: err?.message || "Failed to create default rubric.",
      });
    }
  }

  function handleAddCriterion(slug) {
    updateDraftCriteria(slug, (items) => [
      ...items,
      { id: createCriterionId(), name: "", maxScore: 10 },
    ]);
  }

  function handleRenameCriterion(slug, id, nextName) {
    updateDraftCriteria(slug, (items) =>
      items.map((item) => (item.id === id ? { ...item, name: nextName } : item))
    );
  }

  function handleMaxScoreChange(slug, id, rawValue) {
    const nextValue = rawValue === "" ? "" : Number(rawValue);
    updateDraftCriteria(slug, (items) =>
      items.map((item) =>
        item.id === id ? { ...item, maxScore: nextValue } : item
      )
    );
  }

  function handleMoveCriterion(slug, index, direction) {
    updateDraftCriteria(slug, (items) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= items.length) {
        return items;
      }
      const next = [...items];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  }

  function handleRemoveCriterion(slug, id) {
    updateDraftCriteria(slug, (items) =>
      items.filter((item) => item.id !== id)
    );
  }

  async function handleSaveRubric(config) {
    const criteria = drafts[config.slug] || [];
    const validationError = validateCriteria(criteria);
    if (validationError) {
      updateCardStatus(config.slug, { error: validationError, success: "" });
      return;
    }

    const cleanedCriteria = criteria.map((item) => ({
      id: item.id,
      name: item.name.trim(),
      maxScore: Number(item.maxScore),
    }));

    const existing = rubricsBySlug[config.slug];
    const docSlug = existing?.id || config.slug;
    const prevVersion = existing?.version || 0;

    updateCardStatus(config.slug, { saving: true, error: "", success: "" });

    try {
      const saved = await saveRubric(
        docSlug,
        config.position,
        cleanedCriteria,
        prevVersion,
        user.uid
      );
      setRubricsBySlug((prev) => ({ ...prev, [config.slug]: saved }));
      setDrafts((prev) => ({
        ...prev,
        [config.slug]: saved.criteria.map((c) => ({ ...c })),
      }));
      updateCardStatus(config.slug, {
        saving: false,
        success: `Saved rubric (v${saved.version}).`,
      });
    } catch (err) {
      updateCardStatus(config.slug, {
        saving: false,
        error: err?.message || "Failed to save rubric.",
      });
    }
  }

  return (
    <main className="container page-screen">
      <div className="rubrics-stack">
        <section className="card page-card">
          <div className="page-header">
            <h1>Scoring Rubrics</h1>
            <p className="auth-subtitle">
              Configure scoring criteria and max points (1–10) for each
              position. Existing criterion IDs stay fixed when renamed.
            </p>
          </div>

          {loadError && (
            <p role="alert" className="alert-error">
              {loadError}
            </p>
          )}

          {loading && <Spinner label="Loading rubrics..." />}
        </section>

        {!loading &&
          RUBRIC_POSITIONS.map((config) => {
            const saved = rubricsBySlug[config.slug];
            const criteria = drafts[config.slug] || [];
            const status = cardState[config.slug] || {};
            const isSaving = Boolean(status.saving);

            return (
              <section key={config.slug} className="card page-card">
                <div className="rubric-header">
                  <div>
                    <h2>{config.position}</h2>
                    <p className="auth-subtitle">
                      {saved
                        ? `${criteria.length} ${criteria.length === 1 ? "criterion" : "criteria"}`
                        : "Not configured yet"}
                    </p>
                  </div>
                  {saved && (
                    <span className="role-pill">v{saved.version || 1}</span>
                  )}
                </div>

                {status.error && (
                  <p role="alert" className="alert-error">
                    {status.error}
                  </p>
                )}

                {status.success && (
                  <p role="status" className="alert-success">
                    {status.success}
                  </p>
                )}

                {!saved ? (
                  <div className="rubric-empty">
                    <p className="auth-subtitle">
                      Create this rubric with default criteria to get started.
                    </p>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={isSaving}
                      onClick={() => handleCreateDefault(config)}
                    >
                      {isSaving ? "Creating..." : "Create default rubric"}
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="criteria-list">
                      {criteria.length === 0 ? (
                        <p className="auth-subtitle">
                          No criteria yet. Add at least one criterion to save.
                        </p>
                      ) : (
                        criteria.map((item, index) => (
                          <div key={item.id} className="criterion-row">
                            <span className="criterion-index">
                              {index + 1}.
                            </span>

                            <div className="criterion-name-wrap">
                              <input
                                type="text"
                                className="input"
                                value={item.name}
                                placeholder="Criterion name"
                                aria-label={`${config.position} criterion ${index + 1} name`}
                                disabled={isSaving}
                                onChange={(e) =>
                                  handleRenameCriterion(
                                    config.slug,
                                    item.id,
                                    e.target.value
                                  )
                                }
                              />
                            </div>

                            <div className="criterion-score-wrap">
                              <label
                                className="filter-label"
                                htmlFor={`score-${item.id}`}
                              >
                                Max (1–10)
                              </label>
                              <input
                                id={`score-${item.id}`}
                                type="number"
                                min={1}
                                max={10}
                                step={1}
                                className="input criterion-score-input"
                                value={item.maxScore}
                                disabled={isSaving}
                                onChange={(e) =>
                                  handleMaxScoreChange(
                                    config.slug,
                                    item.id,
                                    e.target.value
                                  )
                                }
                              />
                            </div>

                            <div className="criterion-actions">
                              <button
                                type="button"
                                className="btn btn-secondary btn-compact"
                                disabled={isSaving || index === 0}
                                aria-label={`Move ${item.name || "criterion"} up`}
                                onClick={() =>
                                  handleMoveCriterion(config.slug, index, -1)
                                }
                              >
                                &uarr;
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-compact"
                                disabled={
                                  isSaving || index === criteria.length - 1
                                }
                                aria-label={`Move ${item.name || "criterion"} down`}
                                onClick={() =>
                                  handleMoveCriterion(config.slug, index, 1)
                                }
                              >
                                &darr;
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-compact"
                                disabled={isSaving}
                                onClick={() =>
                                  handleRemoveCriterion(config.slug, item.id)
                                }
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="rubric-footer">
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={isSaving}
                        onClick={() => handleAddCriterion(config.slug)}
                      >
                        + Add criterion
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={isSaving}
                        onClick={() => handleSaveRubric(config)}
                      >
                        {isSaving ? "Saving..." : "Save rubric"}
                      </button>
                    </div>
                  </>
                )}
              </section>
            );
          })}
      </div>
    </main>
  );
}
