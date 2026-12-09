
import { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";

import api from "../services/api";
import { cleanHtml, errorMessage } from "../utils/helpers";

// ==========================================
// DEFAULT FORM VALUES
// ==========================================

const INITIAL = {
  resume_text: "",
  language: "Python",
  difficulty: "Easy",
  role: "Software Developer",
  experience: "Fresher",
  skills: "Python, SQL",
  goal: "DSA",
  level: "Beginner",
  days: 30,
  company: "HCLTech",
  topic: "Percentages",
};

const LANGUAGES = ["Python", "Java", "C", "C++"];

const DIFFICULTIES = ["Easy", "Medium", "Hard"];

const LEVELS = [
  "Beginner",
  "Intermediate",
  "Advanced",
];

// ==========================================
// FIELD CONFIGURATION
// ==========================================

const FIELDS = [
  {
    name: "language",
    label: "Programming Language",
    options: LANGUAGES,
  },
  {
    name: "difficulty",
    label: "Coding and Aptitude Difficulty",
    options: DIFFICULTIES,
  },
  {
    name: "role",
    label: "Target Job Role",
    maxLength: 150,
    placeholder: "AI/ML Engineer",
  },
  {
    name: "experience",
    label: "Experience Level",
    maxLength: 100,
    placeholder: "Fresher",
  },
  {
    name: "skills",
    label: "Current Skills",
    maxLength: 1500,
    optional: true,
    multiline: true,
    placeholder: "Python, SQL, Machine Learning",
  },
  {
    name: "goal",
    label: "Learning Goal",
    maxLength: 300,
    placeholder: "Machine Learning",
  },
  {
    name: "level",
    label: "Current Learning Level",
    options: LEVELS,
  },
  {
    name: "days",
    label: "Preparation Days",
    type: "number",
  },
  {
    name: "company",
    label: "Target Company",
    maxLength: 150,
    placeholder: "Amazon",
  },
  {
    name: "topic",
    label: "Aptitude Topic",
    maxLength: 200,
    placeholder: "Percentages",
  },
];

// ==========================================
// REPORT CONFIGURATION
// ==========================================

const SECTIONS = [
  {
    key: "plan",
    title: "Integrated Preparation Plan",
  },
  {
    key: "resume",
    title: "Resume Analysis",
    html: true,
  },
  {
    key: "coding",
    title: "Coding Questions",
    html: true,
  },
  {
    key: "interview",
    title: "Interview Questions",
  },
  {
    key: "learning",
    title: "Learning Roadmap",
  },
  {
    key: "company",
    title: "Company Preparation",
  },
  {
    key: "aptitude",
    title: "Aptitude Questions",
  },
];

const AGENTS = SECTIONS.filter(
  (section) => section.key !== "plan"
);

// ==========================================
// VALIDATION
// ==========================================

function preparePayload(values) {
  const payload = {};

  for (const field of FIELDS) {
    const rawValue = values[field.name];

    if (field.type === "number") {
      const text = String(rawValue ?? "").trim();

      if (!text) {
        throw new Error(
          "Please enter the number of preparation days."
        );
      }

      const days = Number(text);

      if (
        !Number.isInteger(days) ||
        days < 1 ||
        days > 365
      ) {
        throw new Error(
          "Preparation days must be a whole number between 1 and 365."
        );
      }

      payload[field.name] = days;
      continue;
    }

    const value = String(rawValue ?? "").trim();

    if (!field.optional && !value) {
      throw new Error(
        `${field.label} is required.`
      );
    }

    if (
      field.maxLength &&
      Array.from(value).length > field.maxLength
    ) {
      throw new Error(
        `${field.label} must not exceed ${field.maxLength} characters.`
      );
    }

    if (
      field.options &&
      !field.options.includes(value)
    ) {
      throw new Error(
        `Please select a valid ${field.label.toLowerCase()}.`
      );
    }

    payload[field.name] = value;
  }

  const resume = String(
    values.resume_text ?? ""
  ).trim();

  if (Array.from(resume).length > 30000) {
    throw new Error(
      "Resume text must not exceed 30,000 characters."
    );
  }

  if (
    resume &&
    Array.from(resume).length < 50
  ) {
    throw new Error(
      "Resume text must contain at least 50 characters, or leave it empty."
    );
  }

  payload.resume_text = resume;

  return payload;
}

// ==========================================
// REPORT STATUS
// ==========================================



function getStatusDetails(status) {
  switch (status) {
    case "success":
      return {
        label: "Completed",
        className: "bg-success",
      };

    case "failed":
      return {
        label: "Failed",
        className: "bg-danger",
      };

    case "skipped":
      return {
        label: "Skipped",
        className: "bg-secondary",
      };

    default:
      return {
        label: "Unavailable",
        className: "bg-secondary",
      };
  }
}

function getErrorText(error) {
  if (typeof error === "string") {
    return error;
  }

  if (
    error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return "This agent could not complete its request.";
}

// ==========================================
// MAIN COMPONENT
// ==========================================


function getAgentMetadata(result, key) {
  const agents = result?.metadata?.agents;

  if (Array.isArray(agents)) {
    return agents.find(
      (agent) => agent.name === key
    ) || {};
  }

  return agents?.[key] || {};
}


function resolveAgentStatus(result, key, resumeIncluded) {
  const metadata = getAgentMetadata(result, key);
  const data = result[key];

  if (metadata.status === "failed" || data?.error) {
    return "failed";
  }

  if (metadata.status === "skipped") {
    return "skipped";
  }

  if (typeof data === "string" && data.trim()) {
    return "success";
  }

  if (key === "resume" && !resumeIncluded) {
    return "skipped";
  }

  return "unavailable";
}


function Orchestrator() {
  const [values, setValues] = useState({
    ...INITIAL,
  });

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const [submittedDays, setSubmittedDays] = useState(30);
  const [resumeIncluded, setResumeIncluded] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(null);

  const busyRef = useRef(false);
  const reportRefs = useRef({});

  // ==========================================
  // CLEAR OUTDATED RESULTS
  // ==========================================

  const clearResults = () => {
    setResult(null);
    setError("");
    setCopyStatus("");
    setElapsedSeconds(null);
  };

  const setValue = (name, value) => {
    if (busyRef.current) return;

    setValues((previous) => ({
      ...previous,
      [name]: value,
    }));

    clearResults();
  };

  // ==========================================
  // RUN ALL AGENTS
  // ==========================================

  const run = async (event) => {
    event.preventDefault();

    if (busyRef.current) return;

    clearResults();

    let payload;

    try {
      payload = preparePayload(values);
    } catch (validationError) {
      setError(validationError.message);
      return;
    }

    busyRef.current = true;

    setLoading(true);
    setSubmittedDays(payload.days);
    setResumeIncluded(Boolean(payload.resume_text));

    const startedAt = performance.now();

    try {
      const response = await api.post(
        "/orchestrator/run",
        payload
      );

      const data = response.data;

      if (
        !data ||
        typeof data !== "object" ||
        Array.isArray(data)
      ) {
        setError(
          "The orchestrator returned an invalid response."
        );
        return;
      }

      const hasAgentResults = AGENTS.some(
        (agent) =>
          Object.prototype.hasOwnProperty.call(
            data,
            agent.key
          )
      );

      if (!hasAgentResults) {
        setError(
          typeof data.error === "string"
            ? data.error
            : "No agent results were returned."
        );

        return;
      }

      setResult(data);

    } catch (err) {
      setError(errorMessage(err));

    } finally {
      setElapsedSeconds(
        Number(
          (
            (performance.now() - startedAt) /
            1000
          ).toFixed(2)
        )
      );

      busyRef.current = false;
      setLoading(false);
    }
  };

  // ==========================================
  // RESET FORM
  // ==========================================

  const resetForm = () => {
    if (busyRef.current) return;

    setValues({ ...INITIAL });
    setSubmittedDays(INITIAL.days);
    setResumeIncluded(false);

    clearResults();
  };

  // ==========================================
  // COPY REPORT
  // ==========================================

  const copyReport = async (section) => {
    const content =
      reportRefs.current[section.key]?.innerText;

    if (!content?.trim()) {
      setCopyStatus(
        "No report content is available to copy."
      );
      return;
    }

    try {
      await navigator.clipboard.writeText(content);

      setCopyStatus(
        `${section.title} copied successfully!`
      );
    } catch {
      setCopyStatus(
        "Unable to copy automatically. Please copy manually."
      );
    }
  };

  // ==========================================
  // RENDER FORM FIELD
  // ==========================================

  const renderField = (field) => {
    const id = `orchestrator-${field.name}`;

    return (
      <div
        key={field.name}
        className="col-md-6 mb-3"
      >
        <label
          htmlFor={id}
          className="form-label fw-semibold"
        >
          {field.label}
          {field.optional && (
            <span className="text-muted fw-normal">
              {" "}(optional)
            </span>
          )}
        </label>

        {field.options ? (

          <select
            id={id}
            className="form-select"
            value={values[field.name]}
            onChange={(event) =>
              setValue(
                field.name,
                event.target.value
              )
            }
          >
            {field.options.map((option) => (
              <option
                key={option}
                value={option}
              >
                {option}
              </option>
            ))}
          </select>

        ) : field.multiline ? (

          <textarea
            id={id}
            className="form-control"
            rows={3}
            value={values[field.name]}
            maxLength={field.maxLength}
            placeholder={field.placeholder}
            onChange={(event) =>
              setValue(
                field.name,
                event.target.value
              )
            }
          />

        ) : field.type === "number" ? (

          <>
            <input
              id={id}
              type="number"
              className="form-control"
              min={1}
              max={365}
              step={1}
              required
              value={values[field.name]}
              onChange={(event) =>
                setValue(
                  field.name,
                  event.target.value
                )
              }
            />

            <div className="form-text">
              Choose between 1 and 365 days.
            </div>
          </>

        ) : (

          <input
            id={id}
            type="text"
            className="form-control"
            required={!field.optional}
            maxLength={field.maxLength}
            placeholder={field.placeholder}
            value={values[field.name]}
            onChange={(event) =>
              setValue(
                field.name,
                event.target.value
              )
            }
          />

        )}
      </div>
    );
  };

  // ==========================================
  // EXECUTION SUMMARY
  // ==========================================

  const renderSummary = () => {
    const metadata = result.metadata || {};

    const agentStatuses = AGENTS.map(
      (agent) => ({
        ...agent,
        status: resolveAgentStatus(
          result,
          agent.key,
          resumeIncluded
        ),
      })
    );

    const successful = agentStatuses.filter(
      (agent) => agent.status === "success"
    ).length;

    const failed = agentStatuses.filter(
      (agent) => agent.status === "failed"
    ).length;

    const skipped = agentStatuses.filter(
      (agent) => agent.status === "skipped"
    ).length;

    const unavailable = agentStatuses.filter(
      (agent) => agent.status === "unavailable"
    ).length;

    const attempted = resumeIncluded ? 6 : 5;

    const completionPercentage = Math.round(
      (successful / attempted) * 100
    );

    const status =
      successful === attempted
        ? "complete"
        : successful > 0
          ? "partial"
          : "failed";

    const statusClass =
      status === "complete"
        ? "alert-success"
        : status === "partial"
          ? "alert-warning"
          : "alert-danger";

    const statusMessage =
      status === "complete"
        ? "All requested agents completed successfully."
        : status === "partial"
          ? "Some agents could not complete. Available reports are shown below."
          : "No requested agents completed successfully.";

    const duration =
      typeof metadata.duration_seconds === "number"
        ? metadata.duration_seconds
        : elapsedSeconds;

    return (
      <section className="card shadow-sm mb-4">

        <div className="card-body p-3 p-md-4">

          <h3 className="mb-3">
            Execution Summary
          </h3>

          <div
            className={`alert ${statusClass}`}
            role="status"
          >
            {statusMessage}
          </div>

          <div className="row g-3 mb-4">

            {[
              {
                label: "Requested",
                value: attempted,
                color: "text-primary",
              },
              {
                label: "Completed",
                value: successful,
                color: "text-success",
              },
              {
                label: "Failed",
                value: failed,
                color: "text-danger",
              },
              {
                label: "Skipped",
                value: skipped,
                color: "text-secondary",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="col-6 col-lg-3"
              >
                <div className="border rounded p-3 text-center h-100">

                  <div
                    className={`fs-2 fw-bold ${item.color}`}
                  >
                    {item.value}
                  </div>

                  <div className="small text-muted">
                    {item.label}
                  </div>

                </div>
              </div>
            ))}

          </div>

          <div className="d-flex justify-content-between mb-2">

            <span className="fw-semibold">
              Agent completion
            </span>

            <span>
              {completionPercentage}%
            </span>

          </div>

          <div
            className="progress mb-4"
            role="progressbar"
            aria-label="Agent completion"
            aria-valuenow={completionPercentage}
            aria-valuemin={0}
            aria-valuemax={100}
            style={{ height: "12px" }}
          >
            <div
              className="progress-bar bg-success"
              style={{
                width: `${completionPercentage}%`,
              }}
            />
          </div>

          {unavailable > 0 && (
            <div className="alert alert-warning">
              {unavailable} agent result(s) were
              unavailable.
            </div>
          )}

          <div className="row g-3 mb-4">

            <div className="col-md-4">
              <strong>Preparation duration:</strong>
              <div>
                {metadata.preparation_days ??
                  submittedDays} days
              </div>
            </div>

            <div className="col-md-4">
              <strong>Request duration:</strong>
              <div>
                {duration !== null
                  ? `${Number(duration).toFixed(2)} seconds`
                  : "Unavailable"}
              </div>
            </div>

            <div className="col-md-4">
              <strong>Execution mode:</strong>
              <div>
                {metadata.execution_mode === "parallel"
                  ? "Parallel"
                  : metadata.execution_mode === "sequential"
                    ? "Sequential"
                    : "Not reported"}

                {metadata.execution_mode === "parallel" &&
                  Number.isInteger(metadata.max_workers) && (
                    <div className="small text-muted">
                      Up to {metadata.max_workers} concurrent agents
                    </div>
                  )}
              </div>
            </div>

          </div>

          <h5>Individual Agent Status</h5>

          <div className="list-group list-group-flush">

            {agentStatuses.map((agent) => {
              const details = getStatusDetails(
                agent.status
              );

              return (
                <div
                  key={agent.key}
                  className="list-group-item d-flex justify-content-between align-items-center px-0"
                >
                  <div>
                    <span>{agent.title}</span>

                    {agent.status !== "skipped" &&
                      typeof getAgentMetadata(
                        result,
                        agent.key
                      ).duration_seconds === "number" && (
                        <div className="small text-muted">
                          {getAgentMetadata(
                            result,
                            agent.key
                          ).duration_seconds.toFixed(2)} seconds
                        </div>
                      )}
                  </div>

                  <span
                    className={`badge ${details.className}`}
                  >
                    {details.label}
                  </span>
                </div>
              );
            })}

          </div>

          <p className="small text-muted mt-3 mb-0">
            Completion indicates successful report
            generation, not verified placement readiness
            or guaranteed employment. Individual agent
            durations may overlap during parallel execution.
          </p>

        </div>

      </section>
    );
  };

  // ==========================================
  // RENDER INDIVIDUAL REPORT
  // ==========================================

  const renderSection = (section) => {
    const data = result[section.key];

    const isPlan = section.key === "plan";

    const status = isPlan
      ? (
          typeof data === "string" &&
          data.trim()
            ? "success"
            : "unavailable"
        )
      : resolveAgentStatus(
          result,
          section.key,
          resumeIncluded
        );

    const details = getStatusDetails(status);

    return (
      <section
        key={section.key}
        className="card shadow-sm mb-4"
      >

        <div className="card-header d-flex flex-wrap align-items-center justify-content-between gap-2">

          <h5 className="mb-0">
            {section.title}
          </h5>

          <div className="d-flex align-items-center gap-2">

            <span
              className={`badge ${details.className}`}
            >
              {details.label}
            </span>

            {status === "success" && (
              <button
                type="button"
                className="btn btn-outline-primary btn-sm"
                onClick={() => copyReport(section)}
              >
                Copy Report
              </button>
            )}

          </div>

        </div>

        <div
          className="card-body ai-output"
          ref={(element) => {
            reportRefs.current[section.key] = element;
          }}
        >

          {status === "failed" ? (

            <div className="alert alert-danger mb-0">
              {getErrorText(data?.error)}
            </div>

          ) : status === "skipped" ? (

            <div className="alert alert-secondary mb-0">
              {resumeIncluded
                ? "No resume analysis was returned."
                : "Resume analysis was skipped because no resume text was provided."}
            </div>

          ) : status === "unavailable" ? (

            <div className="alert alert-warning mb-0">
              This report is currently unavailable.
            </div>

          ) : section.html ? (

            <div
              dangerouslySetInnerHTML={{
                __html: cleanHtml(data),
              }}
            />

          ) : (

            <ReactMarkdown skipHtml>
              {data}
            </ReactMarkdown>

          )}

        </div>

      </section>
    );
  };

  // ==========================================
  // USER INTERFACE
  // ==========================================

  return (
    <div className="container mt-5 mb-5">

      <div className="card shadow p-3 p-md-4">

        <h2 className="text-center mb-2">
          🤖 AI Placement Orchestrator
        </h2>

        <p className="text-center text-muted mb-4">
          Coordinate specialized AI agents and generate
          an integrated placement preparation plan.
        </p>

        <div className="alert alert-info">

          <strong>How it works:</strong>

          <p className="mb-0 mt-1">
            Five preparation agents are requested by
            default. Providing resume text includes the
            sixth agent for resume analysis. The backend
            can process up to two agents concurrently.
          </p>

        </div>

        <form onSubmit={run}>

          <fieldset disabled={loading}>

            <div className="mb-4">

              <label
                htmlFor="orchestrator-resume"
                className="form-label fw-semibold"
              >
                Resume Text (Optional)
              </label>

              <textarea
                id="orchestrator-resume"
                className="form-control"
                rows={6}
                maxLength={30000}
                value={values.resume_text}
                placeholder="Paste your resume text here, or leave it empty to skip resume analysis."
                onChange={(event) =>
                  setValue(
                    "resume_text",
                    event.target.value
                  )
                }
              />

              <div className="d-flex justify-content-between mt-2">

                <small className="text-muted">
                  Plain text only
                </small>

                <small className="text-muted">
                  {values.resume_text.length.toLocaleString()}
                  {" / 30,000"}
                </small>

              </div>

              <div className="form-text">
                Resume text is sent to the configured
                Gemini AI service for analysis.
                Remove unnecessary personal or sensitive
                information before submitting.
              </div>

            </div>

            <hr />

            <h5 className="mb-3">
              Preparation Preferences
            </h5>

            <div className="row">
              {FIELDS.map(renderField)}
            </div>

            <div className="d-flex flex-wrap gap-2 mt-3">

              <button
                type="submit"
                className="btn btn-primary flex-grow-1"
                disabled={loading}
              >

                {loading ? (
                  <>
                    <span
                      className="spinner-border spinner-border-sm me-2"
                      aria-hidden="true"
                    />
                    Running AI Agents...
                  </>
                ) : (
                  "Run All Agents"
                )}

              </button>

              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={resetForm}
                disabled={loading}
              >
                Reset
              </button>

            </div>

          </fieldset>

        </form>

        {loading && (
          <div
            className="alert alert-info mt-4"
            role="status"
          >

            <h5>Generating your preparation plan</h5>

            <p className="mb-2">
              The agents are processing your request.
              This may take several minutes depending
              on AI service availability.
            </p>

            <div className="progress mb-2">
              <div
                className="progress-bar progress-bar-striped progress-bar-animated w-100"
              />
            </div>

            <small>
              Please keep this page open.
              Individual agent progress is not available
              until the backend returns its response.
            </small>

          </div>
        )}

        {error && (
          <div
            className="alert alert-danger mt-4"
            role="alert"
          >
            {error}
          </div>
        )}

      </div>

      {result && (
        <div className="mt-4">

          {renderSummary()}

          {copyStatus && (
            <div
              className="alert alert-info"
              role="status"
            >
              {copyStatus}
            </div>
          )}

          {SECTIONS.map(renderSection)}

          <div className="alert alert-secondary">

            <strong>Important:</strong>

            {" "}

            AI-generated recommendations, questions,
            company preparation guidance and resume
            scores may contain inaccuracies. Verify
            important information independently.

          </div>

        </div>
      )}

    </div>
  );
}

export default Orchestrator;