import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:5000";

const AuthContext = createContext(null);

export async function parseJsonSafe(res) {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

export function AuthProvider({ children }) {
  const [employee, setEmployee] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshSession = useCallback(async (signal) => {
    try {
      const res = await fetch(`${API_BASE_URL}/me`, {
        method: "GET",
        credentials: "include",
        signal,
      });

      if (!res.ok) {
        setEmployee(null);
        return null;
      }

      const data = await parseJsonSafe(res);
      const nextEmployee = data.status === "success" ? data.employee : null;
      setEmployee(nextEmployee || null);
      return nextEmployee || null;
    } catch (err) {
      if (err && err.name === "AbortError") {
        return null;
      }
      setEmployee(null);
      return null;
    } finally {
      if (!signal || !signal.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    refreshSession(controller.signal);
    return () => controller.abort();
  }, [refreshSession]);

  const logout = useCallback(async () => {
    try {
      await fetch(`${API_BASE_URL}/logout`, {
        method: "POST",
        credentials: "include",
      });
    } finally {
      setEmployee(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        employee,
        isLoading,
        isAuthenticated: Boolean(employee),
        setEmployee,
        refreshSession,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
