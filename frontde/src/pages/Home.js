import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Home.css";

function ServiceIcon({ type }) {
  if (type === "engine") {
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 12h3l2.2-5.5L12 17.5l2.8-7.5 1.7 2H21" />
      </svg>
    );
  }

  if (type === "brakes") {
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="3" />
        <path d="M12 4v2M20 12h-2M12 20v-2M4 12h2" />
      </svg>
    );
  }

  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />
    </svg>
  );
}

const SERVICES = [
  {
    code: "01",
    icon: "engine",
    title: "Engine & Diagnostics",
    detail:
      "OBD fault scan, timing checks, oil service, and cooling system diagnostics.",
  },
  {
    code: "02",
    icon: "brakes",
    title: "Brakes & Suspension",
    detail:
      "Pad replacement, rotor inspection, shock absorbers, and wheel alignment.",
  },
  {
    code: "03",
    icon: "electrical",
    title: "Electrical & Battery",
    detail:
      "Alternator testing, starter repair, harness tracing, and battery service.",
  },
];

const BAY_STAGES = [
  {
    bay: "Intake queue",
    detail: "Customer check-in, plate verification, and initial estimate",
    badgeClass: "pending",
    label: "Pending",
  },
  {
    bay: "Active service bays",
    detail: "Assigned mechanical, brake, or electrical repair work",
    badgeClass: "in-progress",
    label: "In progress",
  },
  {
    bay: "Ready for handover",
    detail: "Final inspection complete and cleared for customer pickup",
    badgeClass: "completed",
    label: "Completed",
  },
];

function Home() {
  const { employee } = useAuth();

  return (
    <div className="home-shell">
      <main className="home-main">
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">Abe&apos;s Garage · Workshop Operations</p>
            <h1>Clear intake, honest estimates, organized bays.</h1>
            <p className="lead">
              Log customer vehicles at check-in, track repair stages across the
              shop floor, and manage staff operations from one calm workspace.
            </p>

            <div className="hero-actions">
              {employee ? (
                <>
                  <Link to="/dashboard" className="btn-primary">
                    Open dashboard
                  </Link>
                  <Link to="/intake" className="btn-secondary">
                    New vehicle intake
                  </Link>
                </>
              ) : (
                <Link to="/intake" className="btn-primary">
                  Start vehicle intake
                </Link>
              )}
            </div>

            <dl className="hero-metrics">
              <div>
                <dt>Workshop hours</dt>
                <dd>Mon–Sat, 8:00–18:00</dd>
              </div>
              <div>
                <dt>Active capacity</dt>
                <dd>6 service bays</dd>
              </div>
              <div>
                <dt>Intake flow</dt>
                <dd>Customer, vehicle &amp; order</dd>
              </div>
            </dl>
          </div>

          <aside className="floor-card" id="floor">
            <div className="floor-head">
              <h2>Repair order workflow</h2>
              <span className="floor-note">Check-in to handover</span>
            </div>

            <ul className="bay-list">
              {BAY_STAGES.map((item) => (
                <li key={item.bay} className="bay-row">
                  <div>
                    <strong>{item.bay}</strong>
                    <p>{item.detail}</p>
                  </div>
                  <span className={`status-badge ${item.badgeClass}`}>
                    {item.label}
                  </span>
                </li>
              ))}
            </ul>
          </aside>
        </section>

        <section className="services-section" id="services">
          <div className="section-head">
            <h2>Core repair work</h2>
            <p>Standard service categories logged during vehicle intake.</p>
          </div>

          <div className="services-grid">
            {SERVICES.map((service) => (
              <article key={service.code} className="service-card">
                <div className="service-card-top">
                  <span className="service-icon">
                    <ServiceIcon type={service.icon} />
                  </span>
                  <span className="service-code">{service.code}</span>
                </div>
                <h3>{service.title}</h3>
                <p>{service.detail}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <span>Abe&apos;s Garage Management System</span>
        <span>Vehicle intake &amp; staff operations</span>
      </footer>
    </div>
  );
}

export default Home;
