/**
 * In dev, leave VITE_API_URL unset/empty → requests go to the Vite dev
 * server, which proxies /api to the local Express backend (fast).
 * In production, set VITE_API_URL to the deployed API host.
 */
export const API_BASE = import.meta.env.VITE_API_URL || "";
