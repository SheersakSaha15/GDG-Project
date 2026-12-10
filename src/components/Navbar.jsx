import { NavLink } from "react-router-dom";
import { useAuth } from "../context/authContext";
import ChapterBadge from "./ChapterBadge";

const NAV_LINKS = [
  { to: "/apply", label: "Apply", roles: ["applicant"] },
  { to: "/review", label: "Review", roles: ["reviewer", "admin"] },
  { to: "/admin", label: "Admin", roles: ["admin"], end: true },
  { to: "/admin/rubrics", label: "Rubrics", roles: ["admin"] },
  { to: "/admin/summary", label: "Summary", roles: ["admin"] },
];

/**
 * Top navigation bar displaying links permitted for the current role plus sign out.
 */
export default function Navbar() {
  const { user, profile, role, signOutUser } = useAuth();

  if (!user) {
    return null;
  }

  const visibleLinks = NAV_LINKS.filter((item) => item.roles.includes(role));

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <div className="navbar-brand">
          <ChapterBadge />
        </div>

        <nav className="navbar-links" aria-label="Primary navigation">
          {visibleLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={Boolean(item.end)}
              className={({ isActive }) =>
                isActive ? "navbar-link navbar-link-active" : "navbar-link"
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="navbar-user">
          {profile?.name && (
            <span className="navbar-name">{profile.name}</span>
          )}
          {role && (
            <span className="role-pill" data-role={role}>
              {role}
            </span>
          )}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={signOutUser}
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
