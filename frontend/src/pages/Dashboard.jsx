import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { userName, errorMessage } from "../utils/helpers";

const MODULES = [
  {
    id: "resume",
    title: "Resume",
    icon: "📄",
    description: "Build a stronger resume",
    color: "blue",
  },
  {
    id: "coding",
    title: "Coding",
    icon: "💻",
    description: "Practice and solve",
    color: "green",
  },
  {
    id: "interview",
    title: "Interview",
    icon: "🎤",
    description: "Prepare confidently",
    color: "purple",
  },
  {
    id: "learning",
    title: "Learning",
    icon: "📚",
    description: "Grow your skills",
    color: "orange",
  },
  {
    id: "company",
    title: "Company",
    icon: "🏢",
    description: "Explore employers",
    color: "cyan",
  },
  {
    id: "aptitude",
    title: "Aptitude",
    icon: "🧠",
    description: "Sharpen your logic",
    color: "pink",
  },
];

const TOTAL = MODULES.length + 1;

const VALID_MODULES = new Set([
  ...MODULES.map((module) => module.id),
  "orchestrator",
]);

function ProgressRing({ percentage }) {
  const radius = 43;
  const circumference = 2 * Math.PI * radius;

  return (
    <svg
      className="career-progress-ring"
      viewBox="0 0 110 110"
      role="img"
      aria-label={
        percentage === null
          ? "Progress unavailable"
          : `${percentage.toFixed(2)} percent explored`
      }
    >
      <circle
        cx="55"
        cy="55"
        r={radius}
        fill="none"
        stroke="rgba(255,255,255,0.20)"
        strokeWidth="9"
      />

      <circle
        cx="55"
        cy="55"
        r={radius}
        fill="none"
        stroke="white"
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={
          circumference *
          (1 - (percentage ?? 0) / 100)
        }
        transform="rotate(-90 55 55)"
      />

      <text
        x="55"
        y="55"
        textAnchor="middle"
        dominantBaseline="central"
        fill="white"
        fontSize="25"
        fontWeight="750"
      >
        {percentage === null
          ? "--"
          : `${Math.round(percentage)}%`}
      </text>
    </svg>
  );
}

function Dashboard() {
  const name = userName().trim() || "Candidate";

  const firstName = name.split(/\s+/)[0];

  const displayName =
    firstName.charAt(0).toUpperCase() +
    firstName.slice(1);

  const [progress, setProgress] = useState({
    completed: null,
    loading: true,
    error: "",
  });

  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProgress() {
      try {
        const { data } = await api.get(
          "/dashboard/progress",
          { signal: controller.signal }
        );

        if (!Array.isArray(data?.completed)) {
          throw new Error("Invalid progress response");
        }

        const completed = [
          ...new Set(
            data.completed.filter((id) =>
              VALID_MODULES.has(id)
            )
          ),
        ];

        if (!controller.signal.aborted) {
          setProgress({
            completed,
            loading: false,
            error: "",
          });
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setProgress({
            completed: null,
            loading: false,
            error: errorMessage(err),
          });
        }
      }
    }

    loadProgress();

    return () => controller.abort();
  }, [refreshKey]);

  const { completed, loading, error } = progress;

  const count = completed?.length ?? 0;

  const percentage =
    completed === null
      ? null
      : (count / TOTAL) * 100;

  const nextModule =
    completed === null
      ? null
      : MODULES.find(
          (module) => !completed.includes(module.id)
        );

  const nextPath = nextModule
    ? `/${nextModule.id}`
    : "/orchestrator";

  const refreshProgress = () => {
    setProgress({
      completed: null,
      loading: true,
      error: "",
    });

    setRefreshKey((value) => value + 1);
  };

  return (
    <main className="container career-dashboard">

      <section className="career-greeting">
        <div className="career-eyebrow">
          YOUR CAREER JOURNEY ✨
        </div>

        <h1>Hey, {displayName}! 👋</h1>

        <p>
          Small steps. Big career goals.
        </p>
      </section>

      <section className="career-hero">

        <div className="career-hero-content">

          <div className="career-hero-label">
            YOUR PROGRESS
          </div>

          <h2>
            {count === TOTAL
              ? "Amazing progress!"
              : "Keep growing!"}
          </h2>

          {loading ? (
            <p role="status">Loading progress...</p>
          ) : error ? (
            <p>Progress unavailable</p>
          ) : (
            <p>
              {count} of {TOTAL} modules explored
            </p>
          )}

          <button
            type="button"
            className="career-refresh"
            disabled={loading}
            onClick={refreshProgress}
          >
            ↻ Refresh progress
          </button>

        </div>

        <ProgressRing percentage={percentage} />

        <div className="career-hero-bottom">
          <span>
            {completed === null
              ? "Explore your AI toolkit"
              : nextModule
                ? `Up next: ${nextModule.title}`
                : "Continue your preparation"}
          </span>

          <Link to={nextPath}>
            {completed === null ? "Start" : "Continue"} →
          </Link>
        </div>

      </section>

      {error && (
        <div className="alert alert-warning mt-3" role="alert">
          {error}
        </div>
      )}

      <p className="career-progress-note">
        Progress measures module exploration, not skill
        mastery or placement readiness.
      </p>

      <section aria-labelledby="toolkit-heading">

        <div className="career-section-heading">
          <div>
            <h2 id="toolkit-heading">
              Your AI toolkit
            </h2>
            <p>Choose what you want to improve.</p>
          </div>

          <span>6 agents</span>
        </div>

        <div className="career-agent-grid">

          {MODULES.map((module) => {
            const explored =
              completed?.includes(module.id);

            return (
              <Link
                key={module.id}
                to={`/${module.id}`}
                className="career-agent-tile"
              >

                <div className="career-tile-top">

                  <div
                    className={
                      `agent-icon agent-icon-${module.color}`
                    }
                    aria-hidden="true"
                  >
                    {module.icon}
                  </div>

                  <span
                    className={
                      explored
                        ? "career-tile-done"
                        : "career-tile-arrow"
                    }
                    aria-hidden="true"
                  >
                    {explored ? "✓" : "↗"}
                  </span>

                </div>

                <h3>{module.title}</h3>

                <p>{module.description}</p>

                {completed !== null && (
                  <small
                    className={
                      explored
                        ? "career-status-done"
                        : "career-status-pending"
                    }
                  >
                    {explored
                      ? "Explored"
                      : "Not explored"}
                  </small>
                )}

              </Link>
            );
          })}

        </div>
      </section>

      <section className="career-orchestrator">

        <div className="career-orchestrator-top">

          <div
            className="career-orchestrator-icon"
            aria-hidden="true"
          >
            ✨
          </div>

          {completed !== null && (
            <span className="career-orchestrator-status">
              {completed.includes("orchestrator")
                ? "✓ Explored"
                : "Not explored"}
            </span>
          )}

        </div>

        <h2>AI Orchestrator</h2>

        <p>
          Six specialized agents. One personalized
          placement preparation plan.
        </p>

        <div className="career-feature-row">
          <span>Parallel AI</span>
          <span>Personalized plan</span>
        </div>

        <Link
          className="career-launch"
          to="/orchestrator"
        >
          Launch AI Assistant
          <span aria-hidden="true">→</span>
        </Link>

      </section>

      <footer className="career-footer">
        Built for your next career milestone.
        <br />
        Learn · Practice · Improve
      </footer>

    </main>
  );
}

export default Dashboard;
