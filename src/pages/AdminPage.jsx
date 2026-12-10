import { useEffect, useRef, useState } from "react";
import Spinner from "../components/Spinner";
import { useAuth } from "../context/authContext";
import { getAllUsers, updateUserRole } from "../services/users";

const ROLES = ["applicant", "reviewer", "admin"];

/**
 * Admin console for viewing users and updating their recruitment roles.
 */
export default function AdminPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [updatingUid, setUpdatingUid] = useState(null);
  const successTimerRef = useRef(null);

  useEffect(() => {
    let active = true;

    async function loadUsers() {
      try {
        const list = await getAllUsers();
        if (active) {
          setUsers(list);
        }
      } catch (err) {
        if (active) {
          setError(err?.message || "Failed to load users.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadUsers();

    return () => {
      active = false;
      if (successTimerRef.current) {
        clearTimeout(successTimerRef.current);
      }
    };
  }, []);

  async function handleRoleChange(targetUser, nextRole) {
    if (targetUser.id === currentUser?.uid) return;

    setError("");
    setSuccess("");
    if (successTimerRef.current) {
      clearTimeout(successTimerRef.current);
    }

    setUpdatingUid(targetUser.id);
    try {
      await updateUserRole(targetUser.id, nextRole);
      setUsers((prev) =>
        prev.map((item) =>
          item.id === targetUser.id ? { ...item, role: nextRole } : item
        )
      );
      const label = targetUser.name || targetUser.email || targetUser.id;
      setSuccess(`Updated ${label}'s role to ${nextRole}.`);
      successTimerRef.current = setTimeout(() => {
        setSuccess("");
      }, 3000);
    } catch (err) {
      setError(err?.message || "Failed to update user role.");
    } finally {
      setUpdatingUid(null);
    }
  }

  return (
    <main className="container page-screen">
      <section className="card page-card">
        <div className="page-header">
          <h1>Admin Console</h1>
          <p className="auth-subtitle">
            Manage member roles across the chapter portal.
          </p>
        </div>

        {error && (
          <p role="alert" className="alert-error">
            {error}
          </p>
        )}

        {success && (
          <p role="status" className="alert-success">
            {success}
          </p>
        )}

        {loading ? (
          <Spinner label="Loading users..." />
        ) : users.length === 0 ? (
          <p className="auth-subtitle">No users found.</p>
        ) : (
          <div className="table-wrap">
            <table className="users-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Current role</th>
                  <th>Role</th>
                </tr>
              </thead>
              <tbody>
                {users.map((item) => {
                  const isSelf = item.id === currentUser?.uid;
                  const isUpdating = updatingUid === item.id;

                  return (
                    <tr key={item.id}>
                      <td>
                        <span>{item.name || "—"}</span>
                        {isSelf && <span className="self-tag">You</span>}
                      </td>
                      <td>{item.email || "—"}</td>
                      <td>
                        <span
                          className="role-pill"
                          data-role={item.role || "applicant"}
                        >
                          {item.role}
                        </span>
                      </td>
                      <td>
                        <select
                          className="input role-select"
                          value={item.role || "applicant"}
                          disabled={isSelf || isUpdating}
                          aria-label={`Role for ${item.name || item.email || item.id}`}
                          onChange={(e) =>
                            handleRoleChange(item, e.target.value)
                          }
                        >
                          {ROLES.map((roleOption) => (
                            <option key={roleOption} value={roleOption}>
                              {roleOption}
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
      </section>
    </main>
  );
}
