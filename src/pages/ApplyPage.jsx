import { useEffect, useState } from "react";
import Spinner from "../components/Spinner";
import {
  APPLICATION_TYPES,
  getFieldsForApplicationType,
} from "../config/applicationForm";
import { useAuth } from "../context/authContext";
import { getMyApplications, submitApplication } from "../services/applications";

const REG_NO_PATTERN = /^\d{2}[A-Za-z]{3}\d{4,5}$/;
const VIT_EMAIL_PATTERN = /^[^\s@]+@vitbhopal\.ac\.in$/i;

function isValidHttpsUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

function inferApplicationType(app) {
  if (app.applicationType) return app.applicationType;
  if (app.id?.endsWith("_lead_co_lead")) return "lead_co_lead";
  return "team_member";
}

function validateForm(fields, values) {
  const errors = {};

  for (const field of fields) {
    const rawValue = (values[field.id] || "").trim();

    if (field.required && !rawValue) {
      errors[field.id] = `${field.label} is required.`;
      continue;
    }

    if (field.allowOther && rawValue === "Other") {
      const otherText = (values[`${field.id}Other`] || "").trim();
      if (!otherText) {
        errors[field.id] = "Please specify your current year.";
        continue;
      }
    }

    if (!rawValue) {
      continue;
    }

    if (field.id === "registrationNumber" && !REG_NO_PATTERN.test(rawValue)) {
      errors[field.id] =
        "Enter a valid registration number (e.g. 25BCE10267).";
    } else if (field.id === "collegeEmail" && !VIT_EMAIL_PATTERN.test(rawValue)) {
      errors[field.id] = "Use your @vitbhopal.ac.in email address.";
    } else if (field.type === "url" && !isValidHttpsUrl(rawValue)) {
      errors[field.id] = "Enter a valid https:// link.";
    }
  }

  return errors;
}

/**
 * Applicant page for submitting a Core Team / Lead application or viewing status.
 */
export default function ApplyPage() {
  const { user, profile } = useAuth();
  const [applicationType, setApplicationType] = useState("team_member");
  const [submittedByType, setSubmittedByType] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [values, setValues] = useState(() => ({
    fullName: profile?.name || user?.displayName || "",
    collegeEmail:
      user?.email && VIT_EMAIL_PATTERN.test(user.email) ? user.email : "",
  }));

  useEffect(() => {
    if (!user?.uid) return;
    let active = true;

    async function loadApplications() {
      try {
        const list = await getMyApplications(user.uid);
        if (!active) return;

        const mapped = {};
        for (const app of list) {
          mapped[inferApplicationType(app)] = app;
        }
        setSubmittedByType(mapped);

        if (mapped.team_member) {
          setApplicationType("team_member");
        } else if (mapped.lead_co_lead) {
          setApplicationType("lead_co_lead");
        }
      } catch (err) {
        if (active) {
          setLoadError(err?.message || "Failed to load your application.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadApplications();

    return () => {
      active = false;
    };
  }, [user?.uid]);

  const fields = getFieldsForApplicationType(applicationType);
  const existingApplication = submittedByType[applicationType] || null;
  const activeTypeInfo = APPLICATION_TYPES.find(
    (type) => type.id === applicationType
  );

  function handleTypeSwitch(nextType) {
    if (nextType === applicationType) return;
    setApplicationType(nextType);
    setFieldErrors({});
    setSubmitError("");

    const nextFields = getFieldsForApplicationType(nextType);
    const nextYearField = nextFields.find((f) => f.id === "currentYear");
    if (
      nextYearField &&
      values.currentYear &&
      values.currentYear !== "Other" &&
      !nextYearField.options.includes(values.currentYear)
    ) {
      setValues((prev) => ({ ...prev, currentYear: "" }));
    }
  }

  function handleChange(fieldId, nextValue) {
    setValues((prev) => ({ ...prev, [fieldId]: nextValue }));
    if (fieldErrors[fieldId]) {
      setFieldErrors((prev) => {
        const updated = { ...prev };
        delete updated[fieldId];
        return updated;
      });
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError("");

    const errors = validateForm(fields, values);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setSubmitError("Please fix the highlighted fields before submitting.");
      return;
    }

    const answers = {};
    const links = {};
    let position = "";

    for (const field of fields) {
      let cleanValue = (values[field.id] || "").trim();
      if (field.allowOther && cleanValue === "Other") {
        cleanValue = (values[`${field.id}Other`] || "").trim();
      }
      if (field.id === "registrationNumber") {
        cleanValue = cleanValue.toUpperCase();
      }
      if (field.id === "collegeEmail") {
        cleanValue = cleanValue.toLowerCase();
      }

      if (field.storage === "position") {
        position = cleanValue;
      } else if (field.storage === "links") {
        if (cleanValue) {
          links[field.id] = cleanValue;
        }
      } else {
        answers[field.id] = cleanValue;
      }
    }

    setSubmitting(true);
    try {
      const saved = await submitApplication({
        uid: user.uid,
        applicationType,
        position,
        answers,
        links,
      });
      setSubmittedByType((prev) => ({
        ...prev,
        [applicationType]: saved,
      }));
    } catch (err) {
      setSubmitError(err?.message || "Failed to submit application.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="container page-screen">
        <section className="card page-card">
          <Spinner label="Loading your application..." />
        </section>
      </main>
    );
  }

  return (
    <main className="container page-screen">
      <section className="card page-card">
        <div className="page-header">
          <h1>GDGC Core Team Application</h1>
          <p className="auth-subtitle">
            Choose an application track to apply or check your submission
            status.
          </p>
        </div>

        <div className="type-toggle" role="tablist" aria-label="Application type">
          {APPLICATION_TYPES.map((type) => {
            const isActive = type.id === applicationType;
            const isSubmitted = Boolean(submittedByType[type.id]);
            return (
              <button
                key={type.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={
                  isActive
                    ? "type-toggle-btn type-toggle-btn-active"
                    : "type-toggle-btn"
                }
                onClick={() => handleTypeSwitch(type.id)}
              >
                <span>{type.label}</span>
                {isSubmitted && (
                  <span className="type-submitted-dot">Submitted</span>
                )}
              </button>
            );
          })}
        </div>

        {activeTypeInfo && (
          <p className="auth-subtitle">{activeTypeInfo.description}</p>
        )}

        {loadError && (
          <p role="alert" className="alert-error">
            {loadError}
          </p>
        )}

        {existingApplication ? (
          <div className="submitted-view">
            <div className="submitted-header">
              <div>
                <h2>Submitted Application</h2>
                <p className="auth-subtitle">
                  Applied for <strong>{existingApplication.position}</strong>
                </p>
              </div>
              <span
                className="status-badge"
                data-status={existingApplication.status || "submitted"}
              >
                {existingApplication.status || "submitted"}
              </span>
            </div>

            <div className="summary-list">
              {fields.map((field) => {
                if (field.storage === "position") {
                  return (
                    <div key={field.id} className="summary-row">
                      <span className="summary-label">{field.label}</span>
                      <span className="summary-value">
                        {existingApplication.position || "—"}
                      </span>
                    </div>
                  );
                }

                if (field.storage === "links") {
                  const href = existingApplication.links?.[field.id];
                  return (
                    <div key={field.id} className="summary-row">
                      <span className="summary-label">{field.label}</span>
                      <span className="summary-value">
                        {href ? (
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="summary-link"
                          >
                            {href}
                          </a>
                        ) : (
                          "—"
                        )}
                      </span>
                    </div>
                  );
                }

                return (
                  <div key={field.id} className="summary-row">
                    <span className="summary-label">{field.label}</span>
                    <span className="summary-value">
                      {existingApplication.answers?.[field.id] || "—"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <form className="app-form" onSubmit={handleSubmit} noValidate>
            {fields.map((field) => {
              const errorMsg = fieldErrors[field.id];
              const value = values[field.id] || "";

              return (
                <div key={field.id} className="form-field">
                  {field.type === "radio" ? (
                    <span className="field-label" id={`${field.id}-label`}>
                      <span>{field.label}</span>
                      {field.required && (
                        <span className="required-mark" aria-hidden="true">
                          *
                        </span>
                      )}
                    </span>
                  ) : (
                    <label className="field-label" htmlFor={field.id}>
                      <span>{field.label}</span>
                      {field.required && (
                        <span className="required-mark" aria-hidden="true">
                          *
                        </span>
                      )}
                    </label>
                  )}

                  {field.helperText && (
                    <p className="field-helper">{field.helperText}</p>
                  )}

                  {field.type === "textarea" && (
                    <textarea
                      id={field.id}
                      className="input textarea"
                      value={value}
                      placeholder={field.placeholder || ""}
                      aria-invalid={Boolean(errorMsg)}
                      onChange={(e) => handleChange(field.id, e.target.value)}
                    />
                  )}

                  {field.type === "select" && (
                    <select
                      id={field.id}
                      className="input"
                      value={value}
                      aria-invalid={Boolean(errorMsg)}
                      onChange={(e) => handleChange(field.id, e.target.value)}
                    >
                      <option value="">Select an option</option>
                      {field.options.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  )}

                  {field.type === "radio" && (
                    <div
                      className="radio-group"
                      role="radiogroup"
                      aria-labelledby={`${field.id}-label`}
                    >
                      {field.options.map((option) => (
                        <label key={option} className="radio-option">
                          <input
                            type="radio"
                            name={field.id}
                            value={option}
                            checked={value === option}
                            onChange={(e) =>
                              handleChange(field.id, e.target.value)
                            }
                          />
                          <span>{option}</span>
                        </label>
                      ))}

                      {field.allowOther && (
                        <div className="radio-other-wrap">
                          <label className="radio-option">
                            <input
                              type="radio"
                              name={field.id}
                              value="Other"
                              checked={value === "Other"}
                              onChange={(e) =>
                                handleChange(field.id, e.target.value)
                              }
                            />
                            <span>Other</span>
                          </label>
                          {value === "Other" && (
                            <input
                              type="text"
                              className="input"
                              placeholder="Specify your current year / batch"
                              value={values[`${field.id}Other`] || ""}
                              aria-label={`${field.label} other`}
                              onChange={(e) =>
                                handleChange(
                                  `${field.id}Other`,
                                  e.target.value
                                )
                              }
                            />
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {(field.type === "text" ||
                    field.type === "email" ||
                    field.type === "url") && (
                    <input
                      id={field.id}
                      type={field.type}
                      className="input"
                      value={value}
                      placeholder={field.placeholder || ""}
                      aria-invalid={Boolean(errorMsg)}
                      onChange={(e) => handleChange(field.id, e.target.value)}
                    />
                  )}

                  {errorMsg && (
                    <p className="field-error" role="alert">
                      {errorMsg}
                    </p>
                  )}
                </div>
              );
            })}

            {submitError && (
              <p role="alert" className="alert-error">
                {submitError}
              </p>
            )}

            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting ? "Submitting..." : "Submit Application"}
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  );
}
