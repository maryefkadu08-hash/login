import React from "react";
import { NavLink, Link } from "react-router-dom";
import "./Navbar.css";

function Navbar() {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link to="/" className="site-brand">
          <span className="site-brand-mark">AG</span>
          <span>Abe&apos;s Garage</span>
        </Link>

        <nav className="site-nav" aria-label="Primary navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              isActive ? "site-link active" : "site-link"
            }
          >
            Home
          </NavLink>
          <NavLink
            to="/intake"
            className={({ isActive }) =>
              isActive ? "site-link active" : "site-link"
            }
          >
            Intake
          </NavLink>
          <NavLink
            to="/add-employee"
            className={({ isActive }) =>
              isActive ? "site-link active" : "site-link"
            }
          >
            Add employee
          </NavLink>
          <NavLink
            to="/login"
            className={({ isActive }) =>
              isActive ? "site-cta active" : "site-cta"
            }
          >
            Staff login
          </NavLink>
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
