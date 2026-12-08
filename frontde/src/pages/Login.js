import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { API_BASE_URL, parseJsonSafe, useAuth } from "../context/AuthContext";
import "./AddEmployee.css";

function Login() {
  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [responseMessage, setResponseMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const redirectTimerRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { setEmployee } = useAuth();
  const redirectedFrom = location.state?.from;
  const routeLabels = {
    "/dashboard": "admin dashboard",
    "/intake": "vehicle intake",
    "/add-employee": "staff management",
  };
  const targetLabel = routeLabels[redirectedFrom] || redirectedFrom;

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setResponseMessage("");
    setIsError(false);

    const loginData = {
      email: emailAddress,
      password: password,
    };

    const apiUrl = `${API_BASE_URL}/login`;
    const requestOptions = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(loginData),
    };

    fetch(apiUrl, requestOptions)
      .then((res) =>
        parseJsonSafe(res).then((data) => ({ statusCode: res.status, data })),
      )
      .then(({ statusCode, data }) => {
        const succeeded = data.status === "success" && statusCode < 400;
        setIsError(!succeeded);
        setResponseMessage(data.message || "Login completed.");

        if (succeeded) {
          setEmployee(data.employee || null);
          const targetPath = redirectedFrom || "/";
          redirectTimerRef.current = setTimeout(() => {
            navigate(targetPath, { replace: true });
          }, 1500);
        }
      })
      .catch(() => {
        setIsError(true);
        setResponseMessage(
          "Unable to reach the garage API server. Confirm the backend is running.",
        );
      })
      .finally(() => {
        setIsSubmitting(false);
      });
  }

  return (
    <div className="employee-page">
      <div className="employee-card">
        <h1 className="employee-title">Staff sign in</h1>
        <p className="employee-subtitle">
          Sign in to access vehicle intake and staff records.
        </p>

        {!responseMessage && redirectedFrom && (
          <div className="notice error" role="status">
            <span className="status-badge auth">Auth required</span>
            <p className="notice-text">
              Please sign in to continue to {targetLabel}.
            </p>
          </div>
        )}

        {responseMessage && (
          <div
            className={`notice ${isError ? "error" : "success"}`}
            role="status"
          >
            <span
              className={`status-badge ${isError ? "error" : "completed"}`}
            >
              {isError ? "Error" : "Signed in"}
            </span>
            <p className="notice-text">{responseMessage}</p>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              name="email"
              placeholder="staff@abesgarage.com"
              value={emailAddress}
              onChange={(event) => setEmailAddress(event.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <div className="password-wrap">
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                name="password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="toggle-pass"
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <button type="submit" className="submit-btn" disabled={isSubmitting}>
            {isSubmitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Login;
