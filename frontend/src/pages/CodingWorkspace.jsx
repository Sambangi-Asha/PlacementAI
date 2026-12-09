
import {
  useLocation,
  useNavigate,
  Navigate,
} from "react-router-dom";

import {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";

import Editor from "@monaco-editor/react";
import api from "../services/api";
import { cleanHtml, errorMessage } from "../utils/helpers";

const ASSESSMENT_SECONDS =  30*60;
const CLOUD_DEMO_MODE =
  import.meta.env.VITE_CLOUD_DEMO_MODE === "true";

const MAX_CODE_LENGTH = 20000;
const MAX_INPUT_LENGTH = 10000;

const EDITOR_LANGUAGE = {
  Python: "python",
  Java: "java",
  C: "c",
  "C++": "cpp",
};

function CodingWorkspace() {
  const location = useLocation();
  const navigate = useNavigate();

  const state = location.state;

  const question = state?.question || "";
  const language = state?.language || "";
  const difficulty = state?.difficulty || "";
  const questionNumber = state?.questionNumber || 1;

  const [code, setCode] = useState("");
  const [stdin, setStdin] = useState("");

  const [evaluation, setEvaluation] = useState("");
  const [runResult, setRunResult] = useState(null);

  const [running, setRunning] = useState(false);
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [copyStatus, setCopyStatus] = useState("");

  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const [deadline] = useState(
    () => Date.now() + ASSESSMENT_SECONDS * 1000
  );

  const [timeLeft, setTimeLeft] = useState(
    ASSESSMENT_SECONDS
  );

  const codeRef = useRef("");
  const busyRef = useRef(false);
  const autoSubmitted = useRef(false);
  const evaluatedCodeRef = useRef(null);
  const evaluationRef = useRef(null);

  const busy = running || loading;
  const expired = timeLeft === 0;

  // ==========================================
  // DEADLINE-BASED TIMER
  // ==========================================

  useEffect(() => {
    const updateTimer = () => {
      setTimeLeft(
        Math.max(
          0,
          Math.ceil((deadline - Date.now()) / 1000)
        )
      );
    };

    updateTimer();

    const timer = setInterval(updateTimer, 1000);

    return () => clearInterval(timer);
  }, [deadline]);

  // ==========================================
  // VALIDATE CODE
  // ==========================================

  const validateCode = (answer) => {
    if (!answer.trim()) {
      return "Please write your code first.";
    }

    if (Array.from(answer).length > MAX_CODE_LENGTH) {
      return "Code must not exceed 20,000 characters.";
    }

    return "";
  };

  // ==========================================
  // AI EVALUATION
  // ==========================================

  const submitAnswer = useCallback(async (automatic = false) => {
    if (busyRef.current) return;

    const answer = codeRef.current;

    setError("");
    setCopyStatus("");

    if (!automatic && Date.now() >= deadline) {
      setError("Assessment time has expired.");
      return;
    }

    const validationError = validateCode(answer);

    if (validationError) {
      setError(validationError);
      return;
    }

    busyRef.current = true;

    setLoading(true);
    setEvaluation("");
    evaluatedCodeRef.current = null;

    setNotice(
      automatic
        ? "Time expired. Automatically evaluating your answer."
        : "Evaluating your submitted code."
    );

    try {
      const response = await api.post("/evaluate", {
        question,
        answer,
      });

      const result = response.data?.evaluation;

      if (typeof result !== "string" || !result.trim()) {
        setError("The AI service returned an invalid evaluation.");
        return;
      }

      evaluatedCodeRef.current = answer;
      setEvaluation(result);

      setNotice(
        automatic
          ? "Assessment ended. Automatic evaluation completed."
          : "AI evaluation completed."
      );
    } catch (err) {
      setError(errorMessage(err));
      setNotice("");
    } finally {
      busyRef.current = false;
      setLoading(false);
    }
  }, [question, deadline]);

  // ==========================================
  // AUTOMATIC SUBMISSION
  // ==========================================

  useEffect(() => {
    if (
      !expired ||
      busy ||
      busyRef.current ||
      autoSubmitted.current ||
      !question
    ) {
      return;
    }

    autoSubmitted.current = true;

    if (!codeRef.current.trim()) {
      setNotice("Time expired. No code was submitted.");
      return;
    }

    if (evaluatedCodeRef.current === codeRef.current) {
      setNotice(
        "Assessment ended. Your latest evaluation is available."
      );
      return;
    }

    void submitAnswer(true);
  }, [expired, busy, question, submitAnswer]);

  // ==========================================
  // EDITOR CHANGE HANDLER
  // ==========================================

  const handleCodeChange = (value) => {
    if (busyRef.current || Date.now() >= deadline) {
      return;
    }

    const updatedCode = value || "";

    codeRef.current = updatedCode;
    evaluatedCodeRef.current = null;

    setCode(updatedCode);
    setEvaluation("");
    setRunResult(null);
    setError("");
    setNotice("");
    setCopyStatus("");
    setConfirmReset(false);
    setConfirmLeave(false);
  };

  // ==========================================
  // STANDARD INPUT CHANGE HANDLER
  // ==========================================

  const handleInputChange = (event) => {
    if (busyRef.current || Date.now() >= deadline) {
      return;
    }

    setStdin(event.target.value);
    setRunResult(null);
    setError("");
    setCopyStatus("");
  };

  // ==========================================
  // DOCKER CODE EXECUTION
  // ==========================================

  const runCode = async () => {
    if (CLOUD_DEMO_MODE) {
      setError("Program execution is available in the local Docker installation. AI evaluation remains available online.");
      return;
    }

    if (busyRef.current) return;

    setError("");
    setNotice("");
    setRunResult(null);
    setCopyStatus("");

    if (Date.now() >= deadline) {
      setError("Assessment time has expired.");
      return;
    }

    const validationError = validateCode(codeRef.current);

    if (validationError) {
      setError(validationError);
      return;
    }

    if (Array.from(stdin).length > MAX_INPUT_LENGTH) {
      setError("Program input must not exceed 10,000 characters.");
      return;
    }

    busyRef.current = true;
    setRunning(true);

    try {
      const response = await api.post("/run-code", {
        language,
        code: codeRef.current,
        stdin,
      });

      const result = response.data;

      if (!result || typeof result !== "object") {
        setError("The compiler returned an invalid response.");
        return;
      }

      const hasKnownField = [
        "output",
        "error",
        "compile_error",
        "runtime_error",
      ].some((key) => typeof result[key] === "string");

      if (!hasKnownField) {
        setError("The compiler returned an unexpected response.");
        return;
      }

      setRunResult(result);
    } catch (err) {
      setRunResult({
        error: errorMessage(err),
      });
    } finally {
      busyRef.current = false;
      setRunning(false);
    }
  };

  // ==========================================
  // RESET WORKSPACE
  // ==========================================

  const resetWorkspace = () => {
    if (busyRef.current || Date.now() >= deadline) {
      return;
    }

    codeRef.current = "";
    evaluatedCodeRef.current = null;

    setCode("");
    setStdin("");
    setEvaluation("");
    setRunResult(null);
    setError("");
    setCopyStatus("");
    setConfirmReset(false);
    setConfirmLeave(false);

    setNotice(
      "Workspace cleared. The assessment timer has not been reset."
    );
  };

  // ==========================================
  // COPY UTILITIES
  // ==========================================

  const copyText = async (text, label) => {
    if (!text?.trim()) {
      setCopyStatus("No content available to copy.");
      return;
    }

    try {
      await navigator.clipboard.writeText(text);

      setCopyStatus(`${label} copied successfully!`);
    } catch {
      setCopyStatus(
        "Unable to copy automatically. Please copy manually."
      );
    }
  };

  // ==========================================
  // BACK NAVIGATION
  // ==========================================

  const goBack = () => {
    if (busyRef.current) return;

    if (code.trim() && !confirmLeave) {
      setConfirmLeave(true);
      return;
    }

    navigate("/coding");
  };

  // ==========================================
  // TIMER FORMATTING
  // ==========================================

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    return (
      `${String(minutes).padStart(2, "0")}:` +
      `${String(remaining).padStart(2, "0")}`
    );
  };

  // ==========================================
  // ROUTE VALIDATION
  // ==========================================

  if (
    !state ||
    !question ||
    !EDITOR_LANGUAGE[language]
  ) {
    return <Navigate to="/coding" replace />;
  }

  // ==========================================
  // USER INTERFACE
  // ==========================================

  return (
    <div className="container-fluid mt-4 mb-5">

      <div className="card shadow-lg">

        <div className="card-header bg-dark text-white">

          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">

            <h3 className="mb-0">
              💻 AI Coding Assessment
            </h3>

            <div
              className={
                timeLeft <= 300
                  ? "text-danger fw-bold fs-4"
                  : "text-warning fw-bold fs-4"
              }
              aria-label="Remaining assessment time"
            >
              ⏱ {formatTime(timeLeft)}
            </div>

          </div>

        </div>

        <div className="card-body p-3 p-md-4">

          {expired && (
            <div className="alert alert-warning" role="status">
              Assessment time has expired.
              Code editing and execution are disabled.
            </div>
          )}

          <div className="row g-3">

            <div className="col-lg-8">

              <h4>Question {questionNumber}</h4>

              <div
                className="border rounded p-3 p-md-4 bg-light ai-output"
                style={{ lineHeight: "1.8" }}
                dangerouslySetInnerHTML={{
                  __html: cleanHtml(question),
                }}
              />

            </div>

            <div className="col-lg-4">

              <div className="card h-100">

                <div className="card-body">

                  <h5>Assessment Details</h5>

                  <p className="mb-2">
                    <strong>Language:</strong> {language}
                  </p>

                  <p>
                    <strong>Difficulty:</strong> {difficulty}
                  </p>

                  <hr />

                  <h5>Coding Guidelines</h5>

                  <ul>
                    <li>Read the complete problem statement.</li>
                    <li>Follow the required input and output format.</li>
                    <li>Write a complete executable program for Run Code.</li>
                    <li>For Java, use Main as the main class.</li>
                    <li>Handle constraints and edge cases.</li>
                    <li>Use meaningful variable names.</li>
                    <li>Test your solution with sample inputs.</li>
                  </ul>

                  <p className="small text-muted mb-0">
                    AI evaluation is a static review, not an
                    automated hidden-test judge.
                  </p>

                </div>

              </div>

            </div>

          </div>

          <hr className="my-4" />

          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">

            <h4 className="mb-0">Code Editor</h4>

            <button
              type="button"
              className="btn btn-outline-primary btn-sm"
              disabled={!code.trim()}
              onClick={() => copyText(code, "Code")}
            >
              Copy Code
            </button>

          </div>

          <div className="border rounded overflow-hidden">

            <Editor
              height="500px"
              language={EDITOR_LANGUAGE[language]}
              theme="vs-dark"
              value={code}
              onChange={handleCodeChange}
              loading={<div className="p-4">Loading editor...</div>}
              options={{
                fontSize: 15,
                minimap: { enabled: false },
                automaticLayout: true,
                scrollBeyondLastLine: false,
                readOnly: busy || expired,
                wordWrap: "on",
                tabSize: 4,
              }}
            />

          </div>

          <div className="small text-muted mt-2">
            {Array.from(code).length.toLocaleString()} / 20,000 characters
          </div>

          <div className="mt-4">

            <label
              className="form-label fw-semibold"
              htmlFor="program-input"
            >
              Program Input (stdin) — Optional
            </label>

            <textarea
              id="program-input"
              className="form-control font-monospace"
              rows={4}
              value={stdin}
              maxLength={MAX_INPUT_LENGTH}
              disabled={busy || expired}
              onChange={handleInputChange}
              placeholder={"Example:\n5\n1 2 3 4 5"}
            />

            <div className="form-text">
              Enter the exact input expected by your program.
              Interactive input during execution is not supported.
            </div>

          </div>

          <div className="d-flex flex-wrap gap-2 mt-4">

            {CLOUD_DEMO_MODE && (
              <div className="alert alert-info w-100" role="note">
                <strong>Cloud Demo Mode</strong>
                <div>
                  Program execution is available in the local Docker
                  installation. AI-powered code evaluation remains
                  available in this live demo.
                </div>
              </div>
            )}

            <button
              type="button"
              className="btn btn-success"
              onClick={runCode}
              disabled={CLOUD_DEMO_MODE || busy || expired || !code.trim()}
            >
              {running ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    aria-hidden="true"
                  />
                  Running...
                </>
              ) : (
                "▶ Run Code"
              )}
            </button>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => submitAnswer(false)}
              disabled={busy || expired || !code.trim()}
            >
              {loading ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    aria-hidden="true"
                  />
                  Evaluating...
                </>
              ) : (
                "Submit Answer"
              )}
            </button>

            <button
              type="button"
              className="btn btn-outline-warning"
              onClick={() => setConfirmReset(true)}
              disabled={busy || expired}
            >
              Reset
            </button>

            <button
              type="button"
              className="btn btn-outline-secondary ms-auto"
              onClick={goBack}
              disabled={busy}
            >
              ← Back
            </button>

          </div>

          {confirmReset && !expired && (
            <div className="alert alert-warning mt-3">

              <p>
                Clear code, program input, compiler output
                and evaluation? The timer will continue.
              </p>

              <div className="d-flex gap-2">

                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={resetWorkspace}
                  disabled={busy}
                >
                  Confirm Reset
                </button>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setConfirmReset(false)}
                >
                  Cancel
                </button>

              </div>

            </div>
          )}

          {confirmLeave && (
            <div className="alert alert-warning mt-3">

              <p>
                Leaving this workspace will discard
                your current code and results.
              </p>

              <div className="d-flex gap-2">

                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => navigate("/coding")}
                  disabled={busy}
                >
                  Leave Workspace
                </button>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setConfirmLeave(false)}
                >
                  Stay Here
                </button>

              </div>

            </div>
          )}

          {running && (
            <div className="alert alert-info mt-3" role="status">
              Executing your program inside Docker.
              Please wait...
            </div>
          )}

          {notice && (
            <div className="alert alert-info mt-3" role="status">
              {notice}
            </div>
          )}

          {error && (
            <div className="alert alert-danger mt-3" role="alert">
              {error}
            </div>
          )}

          {copyStatus && (
            <div className="small text-muted mt-3" role="status">
              {copyStatus}
            </div>
          )}

          {runResult && (
            <section className="mt-4">

              <h4>Execution Result</h4>

              {runResult.error && (
                <div className="alert alert-danger">
                  {runResult.error}
                </div>
              )}

              {runResult.compile_error && (
                <>
                  <h6>Compilation Error</h6>

                  <pre className="bg-dark text-danger p-3 rounded overflow-auto">
                    {runResult.compile_error}
                  </pre>
                </>
              )}

              {typeof runResult.output === "string" && (
                <>
                  <h6>Program Output / Diagnostics</h6>

                  <pre
                    className="bg-dark text-light p-3 rounded overflow-auto"
                    style={{
                      maxHeight: "350px",
                      whiteSpace: "pre-wrap",
                      overflowWrap: "anywhere",
                    }}
                  >
                    {runResult.output || "(No output)"}
                  </pre>
                </>
              )}

              {runResult.runtime_error && (
                <>
                  <h6>Runtime / Execution Diagnostics</h6>

                  <pre className="bg-dark text-danger p-3 rounded overflow-auto">
                    {runResult.runtime_error}
                  </pre>
                </>
              )}

              <p className="small text-muted">
                Inspect the output for correctness and errors.
                Receiving output does not guarantee that the
                solution passed the problem requirements.
              </p>

            </section>
          )}

          {evaluation && (
            <section className="mt-5">

              <div className="card">

                <div className="card-header bg-success text-white d-flex flex-wrap justify-content-between align-items-center gap-2">

                  <h4 className="mb-0">
                    📊 Evaluation Report
                  </h4>

                  <button
                    type="button"
                    className="btn btn-light btn-sm"
                    onClick={() =>
                      copyText(
                        evaluationRef.current?.innerText,
                        "Evaluation"
                      )
                    }
                  >
                    Copy Evaluation
                  </button>

                </div>

                <div
                  ref={evaluationRef}
                  className="card-body ai-output"
                  dangerouslySetInnerHTML={{
                    __html: cleanHtml(evaluation),
                  }}
                />

                <div className="card-footer small text-muted">
                  AI-generated static evaluation.
                  Scores are estimates and do not represent
                  verified hidden-test results.
                </div>

              </div>

            </section>
          )}

        </div>

      </div>

    </div>
  );
}

export default CodingWorkspace;
