import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AddEmployee.css";

function Login() {
  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [responseMessage, setResponseMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setResponseMessage("");
    setIsError(false);

    const loginData = {
      email: emailAddress,
      password: password,
    };

    const apiUrl = "http://localhost:5000/login";
    const requestOptions = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(loginData),
    };

    fetch(apiUrl, requestOptions)
      .then((res) =>
        res.json().then((data) => ({ statusCode: res.status, data })),
      )
      .then(({ statusCode, data }) => {
        const succeeded = data.status === "success" && statusCode < 400;
        setIsError(!succeeded);
        setResponseMessage(data.message || "Login completed");

        if (succeeded) {
          setTimeout(() => {
            navigate("/");
          }, 1500);
        }
      })
      .catch((error) => {
        console.log(error);
        setIsError(true);
        setResponseMessage(
          "ሰርቨሩ ጋር መገናኘት አልተቻለም። Backend (Port 5000) መነሳቱን አረጋግጥ።",
        );
      })
      .finally(() => {
        setIsSubmitting(false);
      });
  }

  return (
    <div className="employee-page">
      <div className="employee-card">
        <h1 className="employee-title">Login</h1>
        <p className="employee-subtitle">Abe's Garage staff sign in</p>

        {responseMessage && (
          <div
            className={`notice ${isError ? "error" : "success"}`}
            role="status"
          >
            <h2>{responseMessage}</h2>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="email">Email:</label>
            <input
              type="email"
              id="email"
              name="email"
              placeholder="name@example.com"
              value={emailAddress}
              onChange={(event) => setEmailAddress(event.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">Password:</label>
            <div className="password-wrap">
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                name="password"
                placeholder="Enter password"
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
            {isSubmitting ? "Submitting..." : "Submit"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Login;
