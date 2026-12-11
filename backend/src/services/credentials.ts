import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { pool } from "../db/pool.js";
import { env } from "../env.js";

type EncryptedCredentials = { __encrypted: "aes-256-gcm:v1"; iv: string; tag: string; data: string };

function encryptionKeys() {
  const secrets = [env.CREDENTIALS_ENCRYPTION_KEY, env.JWT_SECRET].filter((secret, index, values) => secret && values.indexOf(secret) === index);
  return secrets.map((secret) => createHash("sha256").update(secret).digest());
}

export function isEncryptedCredentials(value: unknown): value is EncryptedCredentials {
  return typeof value === "object" && value !== null && "__encrypted" in value && value.__encrypted === "aes-256-gcm:v1";
}

export function encryptCredentials(value: unknown): EncryptedCredentials {
  if (isEncryptedCredentials(value)) return value;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKeys()[0], iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return {
    __encrypted: "aes-256-gcm:v1",
    iv: iv.toString("base64url"),
    tag: cipher.getAuthTag().toString("base64url"),
    data: data.toString("base64url"),
  };
}

export function decryptCredentials<T>(value: unknown): T {
  if (!isEncryptedCredentials(value)) return value as T; // plaintext from older database rows is upgraded at API startup
  for (const key of encryptionKeys()) {
    try {
      const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(value.iv, "base64url"));
      decipher.setAuthTag(Buffer.from(value.tag, "base64url"));
      const clear = Buffer.concat([decipher.update(Buffer.from(value.data, "base64url")), decipher.final()]).toString("utf8");
      return JSON.parse(clear) as T;
    } catch {
      // Allow credentials written with the former JWT_SECRET fallback to remain readable
      // after a dedicated encryption key is configured during deployment.
    }
  }
  throw new Error("Les identifiants chiffrés ne peuvent pas être déchiffrés avec les clés configurées.");
}

export async function encryptLegacyChannelCredentials() {
  const rows = await pool.query(`SELECT id, credentials FROM channel_connections`);
  for (const row of rows.rows) {
    if (isEncryptedCredentials(row.credentials)) continue;
    await pool.query(`UPDATE channel_connections SET credentials = $1::jsonb WHERE id = $2`, [
      JSON.stringify(encryptCredentials(row.credentials ?? {})),
      row.id,
    ]);
  }
}
