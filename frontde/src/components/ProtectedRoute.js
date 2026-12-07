import React from "react";
import { Navigate, useLocation } from "react-router-dom";

function getStoredEmployee() {
  try {
    const raw = localStorage.getItem("employee");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function ProtectedRoute({ children }) {
  const location = useLocation();
  const employee = getStoredEmployee();

  if (!employee) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return children;
}

export default ProtectedRoute;
