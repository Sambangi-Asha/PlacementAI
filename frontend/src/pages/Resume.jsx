
import { useEffect, useRef, useState } from "react";

import api from "../services/api";
import { cleanHtml, errorMessage } from "../utils/helpers";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".pdf", ".docx"];
const DEFAULT_EXPIRATION = 900;

function Resume() {
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [report, setReport] = useState("");

  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  const [uploaded, setUploaded] = useState(false);
  const [expiresAt, setExpiresAt] = useState(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  const [copyStatus, setCopyStatus] = useState("");

  const fileInputRef = useRef(null);
  const reportRef = useRef(null);
  const busyRef = useRef(false);

  const busy = uploading || analyzing;

  // ==========================================
  // RESUME EXPIRATION COUNTDOWN
  // ==========================================

  useEffect(() => {
    if (!expiresAt || !uploaded) {
      return;
    }

    const timer = setInterval(() => {
      const remaining = Math.max(
        0,
        Math.ceil((expiresAt - Date.now()) / 1000)
      );

      setRemainingSeconds(remaining);

      if (remaining === 0) {
        setUploaded(false);
        setExpiresAt(null);
        setMessage("");

        setError(
          "Your uploaded resume has expired. Please upload it again."
        );
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [expiresAt, uploaded]);

  // ==========================================
  // FILE VALIDATION
  // ==========================================

  const validateFile = (selectedFile) => {
    if (!selectedFile) {
      return "Please choose a resume.";
    }

    const fileName = selectedFile.name.toLowerCase();

    const validExtension = ALLOWED_EXTENSIONS.some(
      (extension) => fileName.endsWith(extension)
    );

    if (!validExtension) {
      return "Only PDF and DOCX files are supported.";
    }

    if (selectedFile.size === 0) {
      return "The selected file is empty.";
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      return "The resume must not exceed 5 MB.";
    }

    return "";
  };

  // ==========================================
  // FILE SELECTION
  // ==========================================

  const handleFileChange = (event) => {
    if (busyRef.current) {
      return;
    }

    const selectedFile = event.target.files?.[0] || null;

    setFile(null);
    setMessage("");
    setError("");
    setReport("");
    setUploaded(false);
    setExpiresAt(null);
    setRemainingSeconds(0);
    setCopyStatus("");

    if (!selectedFile) {
      return;
    }

    const validationError = validateFile(selectedFile);

    if (validationError) {
      setError(validationError);
      event.target.value = "";
      return;
    }

    setFile(selectedFile);
  };

  // ==========================================
  // UPLOAD RESUME
  // ==========================================

  const uploadResume = async () => {
    if (busyRef.current) {
      return;
    }

    setError("");
    setMessage("");
    setReport("");
    setCopyStatus("");
    setUploaded(false);
    setExpiresAt(null);
    setRemainingSeconds(0);

    const validationError = validateFile(file);

    if (validationError) {
      setError(validationError);
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    busyRef.current = true;
    setUploading(true);

    try {
      const response = await api.post(
        "/resume/upload",
        formData
      );

      if (response.data?.error) {
        setError(String(response.data.error));
        return;
      }

      const serverExpiration = Number(
        response.data?.expires_in_seconds
      );

      const expiration =
        Number.isFinite(serverExpiration) &&
        serverExpiration > 0
          ? serverExpiration
          : DEFAULT_EXPIRATION;

      setUploaded(true);

      setExpiresAt(
        Date.now() + expiration * 1000
      );

      setRemainingSeconds(expiration);

      setMessage(
        "File uploaded successfully. Resume validation and analysis will begin when you click Analyze Resume."
      );

    } catch (err) {
      setError(errorMessage(err));

    } finally {
      busyRef.current = false;
      setUploading(false);
    }
  };

  // ==========================================
  // ANALYZE RESUME
  // ==========================================

  const analyzeResume = async () => {
    if (busyRef.current) {
      return;
    }

    setError("");
    setReport("");
    setCopyStatus("");

    if (!uploaded || !expiresAt) {
      setError("Please upload your resume first.");
      return;
    }

    if (Date.now() >= expiresAt) {
      setUploaded(false);
      setExpiresAt(null);
      setRemainingSeconds(0);
      setMessage("");

      setError(
        "Your uploaded resume has expired. Please upload it again."
      );

      return;
    }

    busyRef.current = true;
    setAnalyzing(true);

    // The backend consumes the uploaded resume
    // when an analysis request is processed.
    setUploaded(false);
    setExpiresAt(null);
    setRemainingSeconds(0);
    setMessage("");

    try {
      const response = await api.post(
        "/resume/analyze"
      );

      if (response.data?.error) {
        setError(
          `${response.data.error} Please upload the file again before retrying.`
        );

        return;
      }

      const analysis = response.data?.report;

      if (
        typeof analysis !== "string" ||
        !analysis.trim()
      ) {
        setError(
          "The AI service returned an invalid report. Please upload the file again."
        );

        return;
      }

      setReport(analysis);

      setMessage(
        "Resume analysis completed successfully."
      );

    } catch (err) {
      setError(
        `${errorMessage(err)} Please upload the file again before retrying.`
      );

    } finally {
      busyRef.current = false;
      setAnalyzing(false);
    }
  };

  // ==========================================
  // COPY REPORT AS PLAIN TEXT
  // ==========================================

  const copyReport = async () => {
    try {
      const text = reportRef.current?.innerText || "";

      if (!text.trim()) {
        setCopyStatus("No report content to copy.");
        return;
      }

      await navigator.clipboard.writeText(text);

      setCopyStatus("Report copied successfully!");

    } catch {
      setCopyStatus(
        "Unable to copy automatically. Please select and copy the report manually."
      );
    }
  };

  // ==========================================
  // RESET PAGE
  // ==========================================

  const resetPage = () => {
    if (busyRef.current) {
      return;
    }

    setFile(null);
    setMessage("");
    setError("");
    setReport("");
    setUploaded(false);
    setExpiresAt(null);
    setRemainingSeconds(0);
    setCopyStatus("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // ==========================================
  // FORMAT EXPIRATION TIMER
  // ==========================================

  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;

  const formattedTime =
    `${String(minutes).padStart(2, "0")}:` +
    `${String(seconds).padStart(2, "0")}`;

  // ==========================================
  // USER INTERFACE
  // ==========================================

  return (
    <div className="container mt-5 mb-5">

      <div className="card shadow-lg p-3 p-md-5">

        <h2 className="text-center mb-2">
          📄 AI Resume Analyzer
        </h2>

        <p className="text-center text-muted mb-4">
          Get resume feedback, an estimated ATS score,
          and personalized improvement suggestions.
        </p>

        <div className="alert alert-info">

          <strong>Privacy Information</strong>

          <p className="mb-0 mt-2 small">
            Extracted resume text is temporarily stored
            by the backend and sent to Gemini when
            analysis is requested. Uploaded resume text
            becomes unavailable for analysis after
            expiration or consumption. Remove unnecessary
            sensitive personal information before uploading.
          </p>

        </div>

        <div className="mb-4">

          <label
            className="form-label fw-semibold"
            htmlFor="resume-file"
          >
            Upload Resume
          </label>

          <input
            id="resume-file"
            ref={fileInputRef}
            type="file"
            className="form-control"
            accept=".pdf,.docx"
            disabled={busy}
            onChange={handleFileChange}
          />

          <div className="form-text">
            Supported formats: PDF and DOCX.
            Maximum file size: 5 MB.
          </div>

          {file && (
            <div className="border rounded p-3 mt-3 bg-light">

              <div className="text-break">
                <strong>Selected file:</strong> {file.name}
              </div>

              <small className="text-muted">
                File size: {(file.size / 1024).toFixed(2)} KB
              </small>

            </div>
          )}

        </div>

        <div className="d-flex flex-wrap gap-2">

          <button
            type="button"
            className="btn btn-primary"
            onClick={uploadResume}
            disabled={busy || !file || uploaded}
          >
            {uploading ? (
              <>
                <span
                  className="spinner-border spinner-border-sm me-2"
                  aria-hidden="true"
                />
                Uploading...
              </>
            ) : (
              "Upload Resume"
            )}
          </button>

          <button
            type="button"
            className="btn btn-success"
            onClick={analyzeResume}
            disabled={busy || !uploaded}
          >
            {analyzing ? (
              <>
                <span
                  className="spinner-border spinner-border-sm me-2"
                  aria-hidden="true"
                />
                Analyzing...
              </>
            ) : (
              "Analyze Resume"
            )}
          </button>

          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={resetPage}
            disabled={busy}
          >
            Reset
          </button>

        </div>

        {uploading && (
          <div className="alert alert-info mt-4" role="status">
            Uploading your file and extracting text.
            Please wait...
          </div>
        )}

        {analyzing && (
          <div className="alert alert-info mt-4" role="status">
            Validating and analyzing your resume.
            This may take some time.
          </div>
        )}

        {message && (
          <div className="alert alert-success mt-4" role="status">
            {message}
          </div>
        )}

        {uploaded && (
          <div
            className={`alert mt-3 ${
              remainingSeconds <= 60
                ? "alert-warning"
                : "alert-secondary"
            }`}
          >
            <strong>Resume expires in:</strong>{" "}
            {formattedTime}

            <div className="small mt-1">
              Analyze your resume before the upload expires.
            </div>
          </div>
        )}

        {error && (
          <div className="alert alert-danger mt-4" role="alert">
            {error}
          </div>
        )}

        {report && (
          <section className="mt-5">

            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">

              <h3 className="mb-0">
                AI Resume Analysis
              </h3>

              <button
                type="button"
                className="btn btn-outline-primary btn-sm"
                onClick={copyReport}
              >
                Copy Report
              </button>

            </div>

            {copyStatus && (
              <div
                className="small text-muted mb-3"
                role="status"
              >
                {copyStatus}
              </div>
            )}

            <div
              ref={reportRef}
              className="border rounded shadow-sm p-3 p-md-4 bg-light ai-output overflow-auto"
              style={{
                lineHeight: "1.8",
                maxHeight: "700px",
              }}
              dangerouslySetInnerHTML={{
                __html: cleanHtml(report),
              }}
            />

            <p className="small text-muted mt-3">
              ATS scores are estimates, not actual employer
              screening results. Verify all AI-generated
              suggestions before updating your resume.
            </p>

          </section>
        )}

      </div>

    </div>
  );
}

export default Resume;