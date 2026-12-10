/**
 * In development, Vite proxies /api → localhost:5000.
 * In production, VITE_API_URL is set to the Render backend URL.
 */
export const API_BASE = import.meta.env.VITE_API_URL || "";
