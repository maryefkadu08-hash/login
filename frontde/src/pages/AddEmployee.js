import React, { useState } from "react";
import { API_BASE_URL, parseJsonSafe, useAuth } from "../context/AuthContext";
import "./AddEmployee.css";

function AddEmployee() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [responseMessage, setResponseMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { setEmployee } = useAuth();

  function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setResponseMessage("");
    setIsError(false);

    const data = {
      first_name: firstName,
      last_name: lastName,
      email: emailAddress,
      password: password,
    };

    const apiUrl = `${API_BASE_URL}/add-employ`;
    const requestOptions = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(data),
    };

    fetch(apiUrl, requestOptions)
      .then((res) =>
        parseJsonSafe(res).then((body) => ({
          ok: res.ok,
          status: res.status,
          body,
        })),
      )
      .then(({ ok, status, body }) => {
        if (status === 401) {
          setEmployee(null);
          return;
        }
        setIsError(!ok);
        setResponseMessage(
          body.message ||
            (ok ? "Staff member added successfully." : "Failed to add staff member."),
        );

        if (ok) {
          setFirstName("");
          setLastName("");
          setEmailAddress("");
          setPassword("");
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
        <h1 className="employee-title">Add staff member</h1>
        <p className="employee-subtitle">
          Create portal credentials for a garage employee.
        </p>

        {responseMessage && (
          <div
            className={`notice ${isError ? "error" : "success"}`}
            role="status"
          >
            <span
              className={`status-badge ${isError ? "error" : "completed"}`}
            >
              {isError ? "Error" : "Completed"}
            </span>
            <p className="notice-text">{responseMessage}</p>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="field-row">
            <div className="field">
              <label htmlFor="fname">First name</label>
              <input
                type="text"
                id="fname"
                name="fname"
                placeholder="Abebe"
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="lname">Last name</label>
              <input
                type="text"
                id="lname"
                name="lname"
                placeholder="Kebede"
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
                required
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="email">Work email</label>
            <input
              type="email"
              id="email"
              name="email"
              placeholder="name@abesgarage.com"
              value={emailAddress}
              onChange={(event) => setEmailAddress(event.target.value)}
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
                placeholder="Create a password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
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
            {isSubmitting ? "Saving..." : "Add staff member"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default AddEmployee;
