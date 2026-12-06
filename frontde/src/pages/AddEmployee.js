import React, { useState } from "react";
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

    const apiUrl = "http://localhost:5000/add-employ";
    const requestOptions = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    };

    fetch(apiUrl, requestOptions)
      .then((res) => res.json().then((body) => ({ ok: res.ok, body })))
      .then(({ ok, body }) => {
        console.log(body);
        setIsError(!ok);
        setResponseMessage(
          body.message ||
            (ok ? "Employee added successfully!" : "Failed to add employ"),
        );

        if (ok) {
          setFirstName("");
          setLastName("");
          setEmailAddress("");
          setPassword("");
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
        <h1 className="employee-title">Add employee</h1>
        <p className="employee-subtitle">Abe's Garage staff registration</p>

        {responseMessage && (
          <div className={`notice ${isError ? "error" : "success"}`}>
            <h2>{responseMessage}</h2>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="fname">First name:</label>
            <input
              type="text"
              id="fname"
              name="fname"
              placeholder="e.g. Abebe"
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="lname">Last name:</label>
            <input
              type="text"
              id="lname"
              name="lname"
              placeholder="e.g. Kebede"
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="email">Email:</label>
            <input
              type="email"
              id="email"
              name="email"
              placeholder="name@example.com"
              value={emailAddress}
              onChange={(event) => setEmailAddress(event.target.value)}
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

export default AddEmployee;
