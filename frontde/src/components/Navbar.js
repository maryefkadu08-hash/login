import React from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Navbar.css";

function Navbar() {
  const { employee, isLoading, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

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

          {!isLoading && employee && (
            <>
              <NavLink
                to="/dashboard"
                className={({ isActive }) =>
                  isActive ? "site-link active" : "site-link"
                }
              >
                Dashboard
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
              <span className="site-user">
                <span className="status-badge completed">Active</span>
                <span>{employee.first_name || employee.email}</span>
              </span>
              <button type="button" className="site-cta" onClick={handleLogout}>
                Sign out
              </button>
            </>
          )}

          {!isLoading && !employee && (
            <NavLink
              to="/login"
              className={({ isActive }) =>
                isActive ? "site-cta active" : "site-cta"
              }
            >
              Staff sign in
            </NavLink>
          )}
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
