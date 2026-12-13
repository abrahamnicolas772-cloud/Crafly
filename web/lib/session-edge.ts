import type { Role, SessionUser } from "./session-model";

export async function getEdgeSession(raw?: string | null): Promise<SessionUser | null> {
  const secret = process.env.SESSION_SECRET;
  if (!raw || !secret) return null;
  try {
    const [payload, signature, extra] = raw.split(".");
    if (!payload || !signature || extra) return null;
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );
    const normalized = signature.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(normalized + "=".repeat((4 - (normalized.length % 4)) % 4));
    const signatureBytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const valid = await crypto.subtle.verify("HMAC", key, signatureBytes, new TextEncoder().encode(payload));
    if (!valid) return null;

    const normalizedPayload = payload.replace(/-/g, "+").replace(/_/g, "/");
    const payloadBinary = atob(normalizedPayload + "=".repeat((4 - (normalizedPayload.length % 4)) % 4));
    const bytes = Uint8Array.from(payloadBinary, (character) => character.charCodeAt(0));
    const user = JSON.parse(new TextDecoder().decode(bytes)) as SessionUser;
    const roles: Role[] = ["admin", "merchant", "client"];
    const issuedAt = (user as SessionUser & { iat?: number }).iat;
    const expiresAt = (user as SessionUser & { exp?: number }).exp;
    const now = Math.floor(Date.now() / 1000);
    if (!roles.includes(user.role) || !user.email || !user.name || !issuedAt || !expiresAt || issuedAt > now + 60 || expiresAt <= now) return null;
    const session = { ...user } as SessionUser & { iat?: number; exp?: number };
    delete session.iat;
    delete session.exp;
    return session;
  } catch {
    return null;
  }
}
