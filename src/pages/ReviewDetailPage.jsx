import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ScoringPanel from "../components/ScoringPanel";
import Spinner from "../components/Spinner";
import {
  getApplicantPositionLabel,
  getFieldsForApplicationType,
  inferApplicationType,
} from "../config/applicationForm";
import { useAuth } from "../context/authContext";
import { getApplication } from "../services/applications";

function isSafeExternalUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Detail view of a single application showing all fields, answers, and external links.
 */
export default function ReviewDetailPage() {
  const { id } = useParams();
  const { role } = useAuth();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const backTo = role === "admin" ? "/admin/summary" : "/review";
  const backLabel =
    role === "admin" ? "Back to summary" : "Back to applications";

  useEffect(() => {
    let active = true;

    async function loadApplication() {
      try {
        const data = await getApplication(id);
        if (active) {
          setApplication(data);
        }
      } catch (err) {
        if (active) {
          setError(err?.message || "Failed to load application.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadApplication();

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <main className="container page-screen">
        <section className="card page-card">
          <Spinner label="Loading application..." />
        </section>
      </main>
    );
  }

  if (error) {
    return (
      <main className="container page-screen">
        <section className="card page-card">
          <Link to={backTo} className="back-link">
            &larr; {backLabel}
          </Link>
          <p role="alert" className="alert-error">
            {error}
          </p>
        </section>
      </main>
    );
  }

  if (!application) {
    return (
      <main className="container page-screen">
        <section className="card page-card">
          <Link to={backTo} className="back-link">
            &larr; {backLabel}
          </Link>
          <h1>Application not found</h1>
          <p className="auth-subtitle">
            This application does not exist or may have been removed.
          </p>
        </section>
      </main>
    );
  }

  const appType = inferApplicationType(application);
  const fields = getFieldsForApplicationType(appType);
  const answerFields = fields.filter((field) => field.storage === "answers");
  const linkFields = fields.filter((field) => field.storage === "links");

  const knownAnswerKeys = new Set(answerFields.map((field) => field.id));
  const extraAnswers = Object.entries(application.answers || {}).filter(
    ([key]) => !knownAnswerKeys.has(key)
  );

  const knownLinkKeys = new Set(linkFields.map((field) => field.id));
  const extraLinks = Object.entries(application.links || {}).filter(
    ([key]) => !knownLinkKeys.has(key)
  );

  return (
    <main className="container page-screen">
      <div className="detail-stack">
        <section className="card page-card">
        <Link to={backTo} className="back-link">
          &larr; {backLabel}
        </Link>

        <div className="submitted-header">
          <div className="page-header">
            <h1>{application.answers?.fullName || "Applicant"}</h1>
            <p className="auth-subtitle">
              {application.position || "—"} &middot;{" "}
              {getApplicantPositionLabel(application)}
            </p>
          </div>
          <span
            className="status-badge"
            data-status={application.status || "submitted"}
          >
            {application.status || "submitted"}
          </span>
        </div>

        <div className="detail-section">
          <h2>Links</h2>
          <div className="summary-list">
            {linkFields.map((field) => {
              const href = application.links?.[field.id];
              return (
                <div key={field.id} className="summary-row">
                  <span className="summary-label">{field.label}</span>
                  <span className="summary-value">
                    {href && isSafeExternalUrl(href) ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="summary-link"
                      >
                        {href}
                      </a>
                    ) : (
                      href || "—"
                    )}
                  </span>
                </div>
              );
            })}

            {extraLinks.map(([key, href]) => (
              <div key={key} className="summary-row">
                <span className="summary-label">{key}</span>
                <span className="summary-value">
                  {href && isSafeExternalUrl(href) ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="summary-link"
                    >
                      {href}
                    </a>
                  ) : (
                    href || "—"
                  )}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="detail-section">
          <h2>Answers</h2>
          <div className="summary-list">
            {answerFields.map((field) => (
              <div key={field.id} className="summary-row">
                <span className="summary-label">{field.label}</span>
                <span className="summary-value">
                  {application.answers?.[field.id] || "—"}
                </span>
              </div>
            ))}

            {extraAnswers.map(([key, value]) => (
              <div key={key} className="summary-row">
                <span className="summary-label">{key}</span>
                <span className="summary-value">{value || "—"}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ScoringPanel application={application} />
      </div>
    </main>
  );
}
