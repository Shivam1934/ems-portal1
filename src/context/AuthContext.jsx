import { createContext, useContext, useState, useCallback } from "react";
import { API_BASE } from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]   = useState(null);
  const [token, setToken] = useState(() => sessionStorage.getItem("ems_token") || null);

  const login = useCallback(async (email, password) => {
    const res  = await fetch(`${API_BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Login failed");
    sessionStorage.setItem("ems_token", json.token);
    setToken(json.token);
    setUser(json.user);
    return json.user;
  }, []);

  const logout = useCallback(() => {
    sessionStorage.removeItem("ems_token");
    setToken(null);
    setUser(null);
  }, []);

  const restoreUser = useCallback(async () => {
    if (!token) return;
    try {
      const res  = await fetch(`${API_BASE}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (res.ok) setUser(json.user);
      else logout();
    } catch {
      logout();
    }
  }, [token, logout]);

  return (
    <AuthContext.Provider value={{ user, token, login, logout, restoreUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
