// Never send production traffic to a developer's localhost by accident.
export const API_URL = process.env.API_URL || (process.env.NODE_ENV === "production" ? "" : "http://localhost:4000");
export const TOKEN_COOKIE = "ch_token";
export const AUTH_HINT_COOKIE = "ch_auth";
export const SESSION_COOKIE = "craftly_session";
export const ROLE_COOKIE = "hub_role";
