import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function ProtectedRoute({ children }) {
  const location = useLocation();
  const { employee, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="employee-page">
        <div className="employee-card">
          <div className="notice" role="status">
            <span className="status-badge pending">Pending</span>
            <p className="notice-text">Checking staff session...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!employee) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return children;
}

export default ProtectedRoute;
