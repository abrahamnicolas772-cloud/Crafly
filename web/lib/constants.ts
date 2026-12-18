// Preview deployments promoted by a domain alias may lack production variables.
export const API_URL = (process.env.API_URL || (process.env.NODE_ENV === "production"
  ? "https://crafly-api-production.up.railway.app"
  : "http://localhost:4000")).replace(/\/$/, "");
export const TOKEN_COOKIE = "ch_token";
export const AUTH_HINT_COOKIE = "ch_auth";
export const SESSION_COOKIE = "craftly_session";
export const ROLE_COOKIE = "hub_role";
