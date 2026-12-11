import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Spinner from "../components/Spinner";
import {
  TEAM_OPTIONS,
  getApplicantPositionLabel,
} from "../config/applicationForm";
import {
  getApplications,
  updateApplicationStatus,
} from "../services/applications";
import { getRubrics } from "../services/rubrics";
import {
  aggregateScoresByApplication,
  getAllScores,
} from "../services/scores";

const DEFAULT_POSITION_OPTIONS = ["Team Member", "Team Lead", "Team Co-Lead"];
const DEFAULT_STATUS_OPTIONS = [
  "submitted",
  "under_review",
  "shortlisted",
  "accepted",
  "rejected",
];

function formatStatusLabel(status) {
  return status.replace(/_/g, " ");
}

/**
 * Admin summary dashboard ranking applications by average rubric score percentage
 * and allowing direct status updates.
 */
export default function AdminSummaryPage() {
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [scores, setScores] = useState([]);
  const [rubrics, setRubrics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [updatingIds, setUpdatingIds] = useState({});
  const [teamFilter, setTeamFilter] = useState("");
  const [positionFilter, setPositionFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    let active = true;

    async function loadSummaryData() {
      try {
        const [appList, scoreList, rubricList] = await Promise.all([
          getApplications(),
          getAllScores(),
          getRubrics(),
        ]);

        if (!active) return;

        setApplications(appList);
        setScores(scoreList);
        setRubrics(rubricList);
      } catch (err) {
        if (active) {
          setLoadError(err?.message || "Failed to load admin summary.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadSummaryData();

    return () => {
      active = false;
    };
  }, []);

  const aggregatedByAppId = useMemo(
    () => aggregateScoresByApplication(scores, rubrics, applications),
    [scores, rubrics, applications]
  );

  const teamOptions = useMemo(() => {
    const fromData = applications.map((app) => app.position).filter(Boolean);
    return Array.from(new Set([...TEAM_OPTIONS, ...fromData]));
  }, [applications]);

  const positionOptions = useMemo(() => {
    const fromData = applications
      .map((app) => getApplicantPositionLabel(app))
      .filter((val) => val && val !== "—");
    return Array.from(new Set([...DEFAULT_POSITION_OPTIONS, ...fromData]));
  }, [applications]);

  const statusOptions = useMemo(() => {
    const fromData = applications
      .map((app) => app.status || "submitted")
      .filter(Boolean);
    return Array.from(new Set([...DEFAULT_STATUS_OPTIONS, ...fromData]));
  }, [applications]);

  const rows = useMemo(() => {
    const filtered = applications.filter((app) => {
      const appTeam = app.position || "";
      const appPosition = getApplicantPositionLabel(app);
      const appStatus = app.status || "submitted";

      if (teamFilter && appTeam !== teamFilter) return false;
      if (positionFilter && appPosition !== positionFilter) return false;
      if (statusFilter && appStatus !== statusFilter) return false;
      return true;
    });

    return filtered
      .map((app) => {
        const summary = aggregatedByAppId[app.id];
        const reviewCount = summary?.count || 0;
        const averagePercent =
          reviewCount > 0 && summary?.percentage !== null
            ? summary.percentage
            : null;

        return {
          app,
          name: app.answers?.fullName || "—",
          team: app.position || "—",
          position: getApplicantPositionLabel(app),
          status: app.status || "submitted",
          reviewCount,
          averagePercent,
          averageTotal: summary?.averageTotal ?? null,
          maxTotal: summary?.maxTotal ?? 0,
        };
      })
      .sort((a, b) => {
        const aReviewed = a.averagePercent !== null;
        const bReviewed = b.averagePercent !== null;

        if (aReviewed && !bReviewed) return -1;
        if (!aReviewed && bReviewed) return 1;

        if (aReviewed && bReviewed && b.averagePercent !== a.averagePercent) {
          return b.averagePercent - a.averagePercent;
        }

        return a.name.localeCompare(b.name);
      });
  }, [
    applications,
    aggregatedByAppId,
    teamFilter,
    positionFilter,
    statusFilter,
  ]);

  const hasActiveFilters = Boolean(
    teamFilter || positionFilter || statusFilter
  );

  function clearFilters() {
    setTeamFilter("");
    setPositionFilter("");
    setStatusFilter("");
  }

  async function handleStatusChange(appId, previousStatus, nextStatus) {
    if (nextStatus === previousStatus) return;

    setActionError("");
    setUpdatingIds((prev) => ({ ...prev, [appId]: true }));
    setApplications((prev) =>
      prev.map((item) =>
        item.id === appId ? { ...item, status: nextStatus } : item
      )
    );

    try {
      await updateApplicationStatus(appId, nextStatus);
    } catch (err) {
      setApplications((prev) =>
        prev.map((item) =>
          item.id === appId ? { ...item, status: previousStatus } : item
        )
      );
      setActionError(err?.message || "Failed to update application status.");
    } finally {
      setUpdatingIds((prev) => {
        const next = { ...prev };
        delete next[appId];
        return next;
      });
    }
  }

  function handleRowClick(event, appId) {
    if (event.target.closest("a, select, button")) return;
    navigate(`/admin/summary/${appId}`);
  }

  function handleRowKeyDown(event, appId) {
    if (event.target.closest("a, select, button")) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      navigate(`/admin/summary/${appId}`);
    }
  }

  return (
    <main className="container page-screen">
      <section className="card page-card">
        <div className="page-header">
          <h1>Applications Summary</h1>
          <p className="auth-subtitle">
            Ranked by average reviewer score percentage. Unreviewed applications
            appear at the bottom.
          </p>
        </div>

        {loadError && (
          <p role="alert" className="alert-error">
            {loadError}
          </p>
        )}

        {actionError && (
          <p role="alert" className="alert-error">
            {actionError}
          </p>
        )}

        {loading ? (
          <Spinner label="Loading summary..." />
        ) : (
          <>
            <div className="filter-bar">
              <div className="filter-group">
                <label className="filter-label" htmlFor="summary-filter-team">
                  Team
                </label>
                <select
                  id="summary-filter-team"
                  className="input filter-select"
                  value={teamFilter}
                  onChange={(e) => setTeamFilter(e.target.value)}
                >
                  <option value="">All teams</option>
                  {teamOptions.map((team) => (
                    <option key={team} value={team}>
                      {team}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label
                  className="filter-label"
                  htmlFor="summary-filter-position"
                >
                  Position
                </label>
                <select
                  id="summary-filter-position"
                  className="input filter-select"
                  value={positionFilter}
                  onChange={(e) => setPositionFilter(e.target.value)}
                >
                  <option value="">All positions</option>
                  {positionOptions.map((pos) => (
                    <option key={pos} value={pos}>
                      {pos}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label className="filter-label" htmlFor="summary-filter-status">
                  Status
                </label>
                <select
                  id="summary-filter-status"
                  className="input filter-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="">All statuses</option>
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {formatStatusLabel(status)}
                    </option>
                  ))}
                </select>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  className="btn btn-secondary filter-clear"
                  onClick={clearFilters}
                >
                  Clear filters
                </button>
              )}
            </div>

            {applications.length === 0 ? (
              <p className="auth-subtitle">No applications submitted yet.</p>
            ) : rows.length === 0 ? (
              <p className="auth-subtitle">
                No applications match the selected filters.
              </p>
            ) : (
              <div className="table-wrap">
                <table className="users-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Team</th>
                      <th>Position</th>
                      <th>Reviews</th>
                      <th>Avg Score</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => {
                      const isUpdating = Boolean(updatingIds[row.app.id]);

                      return (
                        <tr
                          key={row.app.id}
                          className="table-row-clickable"
                          tabIndex={0}
                          onClick={(e) => handleRowClick(e, row.app.id)}
                          onKeyDown={(e) => handleRowKeyDown(e, row.app.id)}
                        >
                          <td>
                            <Link
                              to={`/admin/summary/${row.app.id}`}
                              className="row-link"
                            >
                              {row.name}
                            </Link>
                          </td>
                          <td>{row.team}</td>
                          <td>{row.position}</td>
                          <td>{row.reviewCount}</td>
                          <td>
                            {row.averagePercent !== null ? (
                              <span>
                                <strong>{row.averagePercent.toFixed(1)}%</strong>{" "}
                                <span className="field-helper">
                                  ({row.averageTotal.toFixed(1)}/{row.maxTotal})
                                </span>
                              </span>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td>
                            <select
                              className="input role-select"
                              value={row.status}
                              disabled={isUpdating}
                              aria-label={`Status for ${row.name}`}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) =>
                                handleStatusChange(
                                  row.app.id,
                                  row.status,
                                  e.target.value
                                )
                              }
                            >
                              {statusOptions.map((statusOption) => (
                                <option key={statusOption} value={statusOption}>
                                  {formatStatusLabel(statusOption)}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
