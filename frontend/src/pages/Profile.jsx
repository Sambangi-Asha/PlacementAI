import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { logout, userName, errorMessage } from "../utils/helpers";

const MODULES = new Set([
  "resume", "coding", "interview", "learning",
  "company", "aptitude", "orchestrator",
]);

function Profile() {
  const navigate = useNavigate();
  const name = userName().trim() || "Candidate";
  const initial = Array.from(name)[0].toUpperCase();

  const [count, setCount] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    api.get("/dashboard/progress", {
      signal: controller.signal,
    })
      .then(({ data }) => {
        if (!Array.isArray(data?.completed)) {
          throw new Error("Invalid progress response");
        }

        const valid = new Set(
          data.completed.filter((id) => MODULES.has(id))
        );

        if (!controller.signal.aborted) {
          setCount(valid.size);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(errorMessage(err));
        }
      });

    return () => controller.abort();
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  return (
    <main className="container py-4 placement-profile">

      <section className="profile-hero">
        <div className="profile-large-avatar">
          {initial}
        </div>

        <h1>{name}</h1>
        <p>PlacementAI Member</p>
        <span className="profile-member-label">
          Career Preparation Workspace
        </span>
      </section>

      <div className="row g-3 my-3">

        <div className="col-6">
          <div className="card p-3 text-center h-100">
            <strong className="profile-stat">
              {count === null ? "--" : `${count}/7`}
            </strong>
            <small className="text-muted">
              Modules explored
            </small>
          </div>
        </div>

        <div className="col-6">
          <div className="card p-3 text-center h-100">
            <strong className="profile-stat">
              {count === null
                ? "--"
                : `${Math.round(count / 7 * 100)}%`}
            </strong>
            <small className="text-muted">
              Exploration progress
            </small>
          </div>
        </div>

      </div>

      {error && (
        <div className="alert alert-warning" role="alert">
          {error}
        </div>
      )}

      <section className="card p-4 mb-3">
        <h2 className="h5">Account Information</h2>

        <small className="text-muted">Account name</small>
        <strong className="mb-3">{name}</strong>

        <small className="text-muted">Account type</small>
        <strong>Candidate</strong>
      </section>

      <section className="card p-4 mb-3">
        <h2 className="h5">Your Preparation</h2>

        <p className="text-muted small">
          Explore specialized AI agents and build
          your placement preparation skills.
        </p>

        <Link
          to="/dashboard"
          className="btn btn-outline-primary"
        >
          View Dashboard
        </Link>
      </section>

      <section className="card p-4 mb-3">
        <h2 className="h5">About PlacementAI</h2>

        <p className="text-muted small mb-2">
          An AI-powered placement preparation platform
          with six specialized agents and an integrated
          multi-agent orchestrator.
        </p>

        <small className="text-muted">
          Version 1.0
        </small>
      </section>

      <button
        type="button"
        className="btn btn-outline-danger w-100 py-3"
        onClick={handleLogout}
      >
        Sign Out
      </button>

    </main>
  );
}

export default Profile;
