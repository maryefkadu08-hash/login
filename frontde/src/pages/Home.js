import React from "react";
import { Link } from "react-router-dom";
import "./Home.css";

const SERVICES = [
  {
    code: "01",
    title: "Engine & Diagnostics",
    detail: "OBD fault scan, timing checks, oil and cooling service.",
  },
  {
    code: "02",
    title: "Brakes & Suspension",
    detail: "Pad replacement, rotor check, shocks, and wheel alignment.",
  },
  {
    code: "03",
    title: "Electrical & Battery",
    detail: "Alternator test, starter repair, wiring, and battery swap.",
  },
];

const BAY_STATUS = [
  { bay: "Bay 1", job: "Corolla — Brake service", state: "In progress" },
  { bay: "Bay 2", job: "Hilux — Full inspection", state: "Ready" },
  { bay: "Bay 3", job: "Vitz — Battery & wiring", state: "Waiting parts" },
];

function Home() {
  return (
    <div className="home-shell">
      <header className="home-nav">
        <Link to="/" className="brand">
          <span className="brand-mark">AG</span>
          <span>Abe&apos;s Garage</span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          <a href="#services">Services</a>
          <a href="#floor">Shop floor</a>
          <Link to="/add-employee">Add employee</Link>
          <Link to="/login" className="nav-cta">
            Staff login
          </Link>
        </nav>
      </header>

      <main className="home-main">
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">Workshop operations</p>
            <h1>Clear intake, honest estimates, zero lost job cards.</h1>
            <p className="lead">
              Track vehicles from check-in to key handover, keep mechanics on
              the right bay, and manage staff access from one screen.
            </p>

            <div className="hero-actions">
              <Link to="/login" className="btn-primary">
                Sign in to workspace
              </Link>
              <Link to="/add-employee" className="btn-secondary">
                Register staff
              </Link>
            </div>

            <dl className="hero-metrics">
              <div>
                <dt>Hours</dt>
                <dd>Mon–Sat, 8:00–18:00</dd>
              </div>
              <div>
                <dt>Service bays</dt>
                <dd>6 active lifts</dd>
              </div>
              <div>
                <dt>Check-in</dt>
                <dd>Under 5 min</dd>
              </div>
            </dl>
          </div>

          <aside className="floor-card" id="floor">
            <div className="floor-head">
              <h2>Today on the floor</h2>
              <span className="floor-note">Sample view</span>
            </div>

            <ul className="bay-list">
              {BAY_STATUS.map((item) => (
                <li key={item.bay} className="bay-row">
                  <div>
                    <strong>{item.bay}</strong>
                    <p>{item.job}</p>
                  </div>
                  <span className="bay-pill">{item.state}</span>
                </li>
              ))}
            </ul>
          </aside>
        </section>

        <section className="services-section" id="services">
          <div className="section-head">
            <h2>Core repair work</h2>
            <p>Standard jobs your team logs every day.</p>
          </div>

          <div className="services-grid">
            {SERVICES.map((service) => (
              <article key={service.code} className="service-card">
                <span className="service-code">{service.code}</span>
                <h3>{service.title}</h3>
                <p>{service.detail}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <span>Abe&apos;s Garage Management System</span>
        <span>Staff portal · Port 5000 API</span>
      </footer>
    </div>
  );
}

export default Home;
