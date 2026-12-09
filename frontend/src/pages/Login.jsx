
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useRef, useState } from "react";

import api from "../services/api";

import {
  errorMessage,
  saveLogin,
} from "../utils/helpers";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(
    location.state?.email || ""
  );

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [notice, setNotice] = useState(
    () => sessionStorage.getItem("auth_message") || ""
  );

  const [success, setSuccess] = useState(
    location.state?.success || ""
  );

  const submitting = useRef(false);

  // ==========================================
  // LOGIN HANDLER
  // ==========================================

  const handleLogin = async (event) => {
    event.preventDefault();

    if (submitting.current) {
      return;
    }

    setError("");
    setNotice("");
    setSuccess("");

    sessionStorage.removeItem("auth_message");

    const cleanEmail = email.trim();

    if (!cleanEmail || !password) {
      setError("Please enter your email and password.");
      return;
    }

    if (new TextEncoder().encode(password).length > 72) {
      setError("Password exceeds the supported length.");
      return;
    }

    submitting.current = true;
    setLoading(true);

    try {
      const response = await api.post("/auth/login", {
        email: cleanEmail,
        password,
      });

      const token = response.data?.access_token;

      if (typeof token !== "string" || !token.trim()) {
        setError("The server returned an invalid login response.");
        return;
      }

      saveLogin(token, response.data.name);

      navigate("/dashboard", {
        replace: true,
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
        style={{ maxWidth: "440px" }}
      >

        <h2 className="text-center mb-2">
          AI Placement Assistant
        </h2>

        <p className="text-center text-muted mb-4">
          Your personalized placement preparation platform
        </p>

        {notice && (
          <div className="alert alert-warning" role="alert">
            {notice}
          </div>
        )}

        {success && (
          <div className="alert alert-success" role="status">
            {success}
          </div>
        )}

        <form onSubmit={handleLogin}>

          <fieldset disabled={loading}>

            <div className="mb-3">

              <label
                className="form-label"
                htmlFor="login-email"
              >
                Email
              </label>

              <input
                id="login-email"
                type="email"
                className="form-control"
                value={email}
                autoComplete="email"
                placeholder="Enter your email"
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
                htmlFor="login-password"
              >
                Password
              </label>

              <div className="input-group">

                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  className="form-control"
                  value={password}
                  autoComplete="current-password"
                  placeholder="Enter your password"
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
                      ? "Hide password"
                      : "Show password"
                  }
                  aria-pressed={showPassword}
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                >
                  {showPassword ? "Hide" : "Show"}
                </button>

              </div>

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
              className="btn btn-primary w-100"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    aria-hidden="true"
                  />

                  Signing in...
                </>
              ) : (
                "Login"
              )}
            </button>

          </fieldset>

        </form>

        <p className="text-center mt-4 mb-0">
          Don't have an account?{" "}
          <Link to="/register">Register</Link>
        </p>

      </div>

    </div>
  );
}

export default Login;
