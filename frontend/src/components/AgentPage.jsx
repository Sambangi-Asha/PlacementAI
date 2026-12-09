
import { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";

import api from "../services/api";
import { errorMessage } from "../utils/helpers";

function AgentPage({
  title,
  endpoint,
  resultKey,
  fields,
  buttonText,
  buttonClass = "btn-primary",
}) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(
      fields.map((field) => [
        field.name,
        field.defaultValue ??
          field.options?.[0] ??
          "",
      ])
    )
  );

  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copyStatus, setCopyStatus] = useState("");

  const submitting = useRef(false);

  // ==========================================
  // UPDATE FORM VALUES
  // ==========================================

  const setValue = (name, value) => {
    setValues((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setResult("");
    setCopyStatus("");
  };

  // ==========================================
  // VALIDATE AND PREPARE REQUEST
  // ==========================================

  const preparePayload = () => {
    const payload = {};

    for (const field of fields) {
      const value = String(
        values[field.name] ?? ""
      ).trim();

      if (!value && field.required !== false) {
        throw new Error(
          `Please fill in: ${field.label}`
        );
      }

      if (field.type === "number") {
        if (!value && field.required === false) {
          continue;
        }

        const number = Number(value);

        if (!Number.isInteger(number)) {
          throw new Error(
            `${field.label} must be a whole number.`
          );
        }

        if (
          field.min !== undefined &&
          number < field.min
        ) {
          throw new Error(
            `${field.label} must be at least ${field.min}.`
          );
        }

        if (
          field.max !== undefined &&
          number > field.max
        ) {
          throw new Error(
            `${field.label} must not exceed ${field.max}.`
          );
        }

        payload[field.name] = number;
      } else {
        if (
          field.maxLength &&
          value.length > field.maxLength
        ) {
          throw new Error(
            `${field.label} exceeds the allowed length.`
          );
        }

        if (
          field.options &&
          !field.options.includes(value)
        ) {
          throw new Error(
            `Please select a valid ${field.label}.`
          );
        }

        payload[field.name] = value;
      }
    }

    return payload;
  };

  // ==========================================
  // GENERATE AI RESPONSE
  // ==========================================

  const submit = async (event) => {
    event.preventDefault();

    if (submitting.current) {
      return;
    }

    setError("");
    setResult("");
    setCopyStatus("");

    let payload;

    try {
      payload = preparePayload();
    } catch (err) {
      setError(err.message);
      return;
    }

    submitting.current = true;
    setLoading(true);

    try {
      const response = await api.post(
        endpoint,
        payload
      );

      if (response.data?.error) {
        setError(
          String(response.data.error)
        );

        return;
      }

      const output = response.data?.[resultKey];

      if (
        typeof output !== "string" ||
        !output.trim()
      ) {
        setError(
          "The AI service returned an empty or invalid response."
        );

        return;
      }

      setResult(output);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  // ==========================================
  // COPY GENERATED RESULT
  // ==========================================

  const copyResult = async () => {
    try {
      await navigator.clipboard.writeText(result);

      setCopyStatus("Copied successfully!");
    } catch {
      setCopyStatus(
        "Unable to copy. Please select and copy manually."
      );
    }
  };

  // ==========================================
  // RESET FORM
  // ==========================================

  const resetForm = () => {
    setValues(
      Object.fromEntries(
        fields.map((field) => [
          field.name,
          field.defaultValue ??
            field.options?.[0] ??
            "",
        ])
      )
    );

    setResult("");
    setError("");
    setCopyStatus("");
  };

  // ==========================================
  // USER INTERFACE
  // ==========================================

  return (
    <div className="container mt-5 mb-5">
      <div className="card shadow p-4">
        <h2 className="mb-4">{title}</h2>

        <form onSubmit={submit}>
          <fieldset disabled={loading}>
            {fields.map((field) => (
              <div
                className="mb-3"
                key={field.name}
              >
                <label
                  className="form-label"
                  htmlFor={`agent-${field.name}`}
                >
                  {field.label}

                  {field.required === false && (
                    <span className="text-muted ms-2 small">
                      (Optional)
                    </span>
                  )}
                </label>

                {field.options ? (
                  <select
                    id={`agent-${field.name}`}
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
                ) : field.type === "textarea" ? (
                  <textarea
                    id={`agent-${field.name}`}
                    className="form-control"
                    rows={field.rows || 3}
                    placeholder={field.placeholder}
                    maxLength={field.maxLength}
                    required={field.required !== false}
                    value={values[field.name]}
                    onChange={(event) =>
                      setValue(
                        field.name,
                        event.target.value
                      )
                    }
                  />
                ) : (
                  <input
                    id={`agent-${field.name}`}
                    className="form-control"
                    type={field.type || "text"}
                    placeholder={field.placeholder}
                    value={values[field.name]}
                    required={field.required !== false}
                    min={field.min}
                    max={field.max}
                    step={
                      field.type === "number"
                        ? 1
                        : undefined
                    }
                    maxLength={field.maxLength}
                    onChange={(event) =>
                      setValue(
                        field.name,
                        event.target.value
                      )
                    }
                  />
                )}

                {field.help && (
                  <div className="form-text">
                    {field.help}
                  </div>
                )}
              </div>
            ))}

            <div className="d-flex flex-wrap gap-2">
              <button
                type="submit"
                className={`btn ${buttonClass}`}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span
                      className="spinner-border spinner-border-sm me-2"
                      aria-hidden="true"
                    />

                    Generating...
                  </>
                ) : (
                  buttonText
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
            The AI agent is preparing your response.
            Please wait...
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

        {result && (
          <section className="mt-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
              <h4 className="mb-0">
                Generated Result
              </h4>

              <button
                type="button"
                className="btn btn-outline-primary btn-sm"
                onClick={copyResult}
              >
                Copy Result
              </button>
            </div>

            {copyStatus && (
              <div
                className="small text-muted mb-2"
                role="status"
              >
                {copyStatus}
              </div>
            )}

            <div className="border rounded p-4 bg-white ai-output overflow-auto">
              <ReactMarkdown skipHtml>
                {result}
              </ReactMarkdown>
            </div>

            <p className="text-muted small mt-3 mb-0">
              AI-generated content may contain errors.
              Verify important information before use.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}

export default AgentPage;
