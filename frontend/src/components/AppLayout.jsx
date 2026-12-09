import { NavLink, Link, Outlet } from "react-router-dom";
import { userName } from "../utils/helpers";

const NAV_ITEMS = [
  { path: "/dashboard", label: "Home", icon: "home" },
  { path: "/coding", label: "Practice", icon: "code" },
  { path: "/orchestrator", label: "AI Hub", icon: "sparkles" },
  { path: "/profile", label: "Profile", icon: "user" },
];

function AppIcon({ name }) {
  const paths = {
    home: "M3 10l9-7 9 7v10h-6v-6H9v6H3z",
    code: "M8 6l-6 6 6 6M16 6l6 6-6 6M14 4l-4 16",
    sparkles: "M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z",
    user: "M20 21v-2a8 8 0 0 0-16 0v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
    logo: "M2 9l10-5 10 5-10 5zM6 11v6c4 3 8 3 12 0v-6M22 9v7",
  };

  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}

function AppLayout() {
  const name = userName().trim() || "Candidate";
  const initial = Array.from(name)[0].toUpperCase();

  return (
    <div className="placement-shell">

      <header className="placement-header">
        <div className="placement-header-inner">

          <Link
            to="/dashboard"
            className="placement-brand"
          >
            <span className="placement-logo">
              <AppIcon name="logo" />
            </span>

            <span>
              <span className="placement-brand-name">
                PlacementAI
              </span>

              <span className="placement-brand-caption">
                Your career companion
              </span>
            </span>
          </Link>

          <Link
            to="/profile"
            className="placement-avatar"
            aria-label={`Open profile for ${name}`}
            title={name}
          >
            {initial}
          </Link>

        </div>
      </header>

      <div className="placement-content">
        <Outlet />
      </div>

      <nav
        className="placement-bottom-nav"
        aria-label="Main navigation"
      >
        <div className="placement-nav-inner">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `placement-nav-item ${isActive ? "active" : ""}`
              }
            >
              <span className="placement-nav-icon">
                <AppIcon name={item.icon} />
              </span>

              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>

    </div>
  );
}

export default AppLayout;
