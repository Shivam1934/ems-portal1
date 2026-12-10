/**
 * Thin fetch wrapper that injects the JWT.
 * API_BASE is "" in dev (Vite proxy handles /api)
 * and "https://your-render-app.onrender.com" in production.
 */
import { useCallback, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { API_BASE } from "../lib/api";

export function useApi() {
  const { token, logout } = useAuth();

  const request = useCallback(
    async (url, options = {}) => {
      const fullUrl = `${API_BASE}${url}`;
      const res = await fetch(fullUrl, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(options.headers || {}),
        },
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 401) logout();
      if (!res.ok) throw new Error(json.message || `HTTP ${res.status}`);
      return json;
    },
    [token, logout]
  );

  return request;
}

export function useFetch(url, deps = []) {
  const request = useApi();
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  const fetch_ = useCallback(async () => {
    if (!url) return;
    setLoading(true); setError(null);
    try { setData(await request(url)); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, ...deps]);

  return { data, loading, error, refresh: fetch_ };
}
