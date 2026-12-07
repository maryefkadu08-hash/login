import React, { useState } from "react";
import "./AddEmployee.css";

function Intake() {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [plateNo, setPlateNo] = useState("");
  const [makeModel, setMakeModel] = useState("");
  const [year, setYear] = useState("");
  const [serviceTitle, setServiceTitle] = useState("");
  const [bayNo, setBayNo] = useState("1");
  const [estimatedCost, setEstimatedCost] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setIsError(false);

    try {
      const res = await fetch("http://localhost:5000/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          phone,
          plate_no: plateNo,
          make_model: makeModel,
          year,
          service_title: serviceTitle,
          bay_no: bayNo,
          estimated_cost: estimatedCost,
        }),
      });

      const data = await res.json();
      setIsError(!res.ok);
      setMessage(data.message || "ተከናውኗል።");

      if (res.ok) {
        setFullName("");
        setPhone("");
        setPlateNo("");
        setMakeModel("");
        setYear("");
        setServiceTitle("");
        setEstimatedCost("");
      }
    } catch {
      setIsError(true);
      setMessage("ሰርቨሩ ጋር መገናኘት አልተቻለም (Port 5000)።");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="employee-page">
      <div className="employee-card">
        <h1 className="employee-title">New vehicle intake</h1>
        <p className="employee-subtitle">ደንበኛ፣ መኪና እና የጥገና ስራ መመዝገቢያ</p>

        {message && (
          <div
            className={`notice ${isError ? "error" : "success"}`}
            role="status"
          >
            <h2>{message}</h2>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="fullName">Customer name</label>
            <input
              id="fullName"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Dawit Tadesse"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="phone">Phone</label>
            <input
              id="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+251911223344"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="plateNo">Plate number</label>
            <input
              id="plateNo"
              value={plateNo}
              onChange={(e) => setPlateNo(e.target.value)}
              placeholder="AA-2-B4821"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="makeModel">Car model</label>
            <input
              id="makeModel"
              value={makeModel}
              onChange={(e) => setMakeModel(e.target.value)}
              placeholder="Toyota Corolla"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="year">Year</label>
            <input
              id="year"
              type="number"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              placeholder="2016"
            />
          </div>

          <div className="field">
            <label htmlFor="serviceTitle">Repair work</label>
            <input
              id="serviceTitle"
              value={serviceTitle}
              onChange={(e) => setServiceTitle(e.target.value)}
              placeholder="Front brake pad replacement"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="bayNo">Bay number</label>
            <input
              id="bayNo"
              type="number"
              min="1"
              max="6"
              value={bayNo}
              onChange={(e) => setBayNo(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="estimatedCost">Estimated cost (ETB)</label>
            <input
              id="estimatedCost"
              type="number"
              step="0.01"
              value={estimatedCost}
              onChange={(e) => setEstimatedCost(e.target.value)}
              placeholder="4500"
            />
          </div>

          <button type="submit" className="submit-btn" disabled={saving}>
            {saving ? "Saving..." : "Save intake"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Intake;
