
import { Link, useNavigate } from "react-router-dom";
import { useRef, useState } from "react";

import api from "../services/api";
import { errorMessage } from "../utils/helpers";

function Register() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submitting = useRef(false);

  // ==========================================
  // PASSWORD VALIDATION
  // ==========================================

  const passwordLength = Array.from(password).length;

  const passwordBytes =
    new TextEncoder().encode(password).length;

  const validLength =
    passwordLength >= 8 && passwordBytes <= 72;

  const passwordsMatch =
    password.length > 0 &&
    password === confirmPassword;

  // ==========================================
  // REGISTRATION HANDLER
  // ==========================================

  const handleRegister = async (event) => {
    event.preventDefault();

    if (submitting.current) {
      return;
    }

    setError("");

    const cleanName = username.trim();
    const cleanEmail = email.trim();

    if (
      !cleanName ||
      !cleanEmail ||
      !password ||
      !confirmPassword
    ) {
      setError("Please fill in all fields.");
      return;
    }

    if (cleanName.length > 100) {
      setError("Name must not exceed 100 characters.");
      return;
    }

    if (passwordLength < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (passwordBytes > 72) {
      setError("Password must not exceed 72 UTF-8 bytes.");
      return;
    }

    if (!passwordsMatch) {
      setError("Passwords do not match.");
      return;
    }

    submitting.current = true;
    setLoading(true);

    try {
      await api.post("/auth/register", {
        name: cleanName,
        email: cleanEmail,
        password,
      });

      sessionStorage.removeItem("auth_message");

      navigate("/", {
        replace: true,

        state: {
          email: cleanEmail,
          success:
            "Account created successfully! Please sign in.",
        },
      });

    } catch (err) {
      setError(errorMessage(err));

    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  // ==========================================
  // USER INTERFACE
  // ==========================================

  return (
    <div className="container d-flex justify-content-center align-items-center min-vh-100 py-4">

      <div
        className="card shadow p-4 w-100"
        style={{ maxWidth: "460px" }}
      >

        <h2 className="text-center mb-2">
          Create Account
        </h2>

        <p className="text-center text-muted mb-4">
          Start your personalized placement preparation
        </p>

        <form onSubmit={handleRegister}>

          <fieldset disabled={loading}>

            <div className="mb-3">

              <label
                className="form-label"
                htmlFor="register-name"
              >
                Full Name
              </label>

              <input
                id="register-name"
                type="text"
                className="form-control"
                value={username}
                placeholder="Enter your full name"
                autoComplete="name"
                maxLength={100}
                required
                onChange={(event) => {
                  setUsername(event.target.value);
                  setError("");
                }}
              />

            </div>

            <div className="mb-3">

              <label
                className="form-label"
                htmlFor="register-email"
              >
                Email
              </label>

              <input
                id="register-email"
                type="email"
                className="form-control"
                value={email}
                placeholder="Enter your email"
                autoComplete="email"
                required
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError("");
                }}
              />

            </div>

            <div className="mb-3">

              <label
                className="form-label"
                htmlFor="register-password"
              >
                Password
              </label>

              <div className="input-group">

                <input
                  id="register-password"
                  type={showPassword ? "text" : "password"}
                  className="form-control"
                  value={password}
                  placeholder="Create a password"
                  autoComplete="new-password"
                  required
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError("");
                  }}
                />

                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  aria-label={
                    showPassword
                      ? "Hide passwords"
                      : "Show passwords"
                  }
                  aria-pressed={showPassword}
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                >
                  {showPassword ? "Hide" : "Show"}
                </button>

              </div>

              <div className="form-text">
                Use at least 8 characters.
                A longer, unique password is recommended.
              </div>

              {password && (
                <div
                  className={`small mt-2 ${
                    validLength
                      ? "text-success"
                      : "text-danger"
                  }`}
                >
                  {validLength
                    ? "Password length requirement satisfied."
                    : "Use at least 8 characters and no more than 72 UTF-8 bytes."}
                </div>
              )}

            </div>

            <div className="mb-3">

              <label
                className="form-label"
                htmlFor="confirm-password"
              >
                Confirm Password
              </label>

              <input
                id="confirm-password"
                type={showPassword ? "text" : "password"}
                className="form-control"
                value={confirmPassword}
                placeholder="Re-enter your password"
                autoComplete="new-password"
                required
                onChange={(event) => {
                  setConfirmPassword(event.target.value);
                  setError("");
                }}
              />

              {confirmPassword && (
                <div
                  className={`small mt-2 ${
                    passwordsMatch
                      ? "text-success"
                      : "text-danger"
                  }`}
                >
                  {passwordsMatch
                    ? "Passwords match."
                    : "Passwords do not match."}
                </div>
              )}

            </div>

            {error && (
              <div
                className="alert alert-danger py-2"
                role="alert"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              className="btn btn-success w-100"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    aria-hidden="true"
                  />

                  Creating account...
                </>
              ) : (
                "Register"
              )}
            </button>

          </fieldset>

        </form>

        <p className="text-center mt-4 mb-0">
          Already have an account?{" "}
          <Link to="/">Login</Link>
        </p>

      </div>

    </div>
  );
}

export default Register;