import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Spinner from "../components/Spinner";
import {
  TEAM_OPTIONS,
  getApplicantPositionLabel,
} from "../config/applicationForm";
import { getApplications } from "../services/applications";

const DEFAULT_POSITION_OPTIONS = ["Team Member", "Team Lead", "Team Co-Lead"];

/**
 * Reviewer and admin list of submitted applications with team, position, and status filters.
 */
export default function ReviewListPage() {
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [teamFilter, setTeamFilter] = useState("");
  const [positionFilter, setPositionFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    let active = true;

    async function loadApplications() {
      try {
        const list = await getApplications();
        if (active) {
          setApplications(list);
        }
      } catch (err) {
        if (active) {
          setError(err?.message || "Failed to load applications.");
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
  }, []);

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
    return Array.from(new Set(["submitted", ...fromData]));
  }, [applications]);

  const filteredApplications = useMemo(() => {
    return applications.filter((app) => {
      const appTeam = app.position || "";
      const appPosition = getApplicantPositionLabel(app);
      const appStatus = app.status || "submitted";

      if (teamFilter && appTeam !== teamFilter) return false;
      if (positionFilter && appPosition !== positionFilter) return false;
      if (statusFilter && appStatus !== statusFilter) return false;
      return true;
    });
  }, [applications, teamFilter, positionFilter, statusFilter]);

  const hasActiveFilters = Boolean(
    teamFilter || positionFilter || statusFilter
  );

  function clearFilters() {
    setTeamFilter("");
    setPositionFilter("");
    setStatusFilter("");
  }

  function handleRowKeyDown(event, id) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      navigate(`/review/${id}`);
    }
  }

  return (
    <main className="container page-screen">
      <section className="card page-card">
        <div className="page-header">
          <h1>Applications</h1>
          <p className="auth-subtitle">
            Review submitted applications. Select a row to view full answers and
            links.
          </p>
        </div>

        {error && (
          <p role="alert" className="alert-error">
            {error}
          </p>
        )}

        {loading ? (
          <Spinner label="Loading applications..." />
        ) : (
          <>
            <div className="filter-bar">
              <div className="filter-group">
                <label className="filter-label" htmlFor="filter-team">
                  Team
                </label>
                <select
                  id="filter-team"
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
                <label className="filter-label" htmlFor="filter-position">
                  Position
                </label>
                <select
                  id="filter-position"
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
                <label className="filter-label" htmlFor="filter-status">
                  Status
                </label>
                <select
                  id="filter-status"
                  className="input filter-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="">All statuses</option>
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status}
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
            ) : filteredApplications.length === 0 ? (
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
                      <th>Year</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredApplications.map((app) => {
                      const applicantName = app.answers?.fullName || "—";
                      const team = app.position || "—";
                      const position = getApplicantPositionLabel(app);
                      const year = app.answers?.currentYear || "—";
                      const status = app.status || "submitted";

                      return (
                        <tr
                          key={app.id}
                          className="table-row-clickable"
                          tabIndex={0}
                          onClick={() => navigate(`/review/${app.id}`)}
                          onKeyDown={(e) => handleRowKeyDown(e, app.id)}
                        >
                          <td>
                            <Link
                              to={`/review/${app.id}`}
                              className="row-link"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {applicantName}
                            </Link>
                          </td>
                          <td>{team}</td>
                          <td>{position}</td>
                          <td>{year}</td>
                          <td>
                            <span className="status-badge" data-status={status}>
                              {status}
                            </span>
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
