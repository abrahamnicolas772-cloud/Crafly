import { createHmac } from "node:crypto";
import { env } from "../../env.js";
import { AppError } from "../../errors.js";

const API_ORIGIN = "https://open-api.tiktokglobalshop.com";

export function signTikTokRequest(path: string, params: Record<string, string>, body = "") {
  if (!path.startsWith("/") || path.includes("?")) {
    throw new AppError(500, "Chemen API TikTok la pa valab", "TIKTOK_INVALID_API_PATH");
  }
  const canonicalQuery = Object.entries(params)
    .filter(([key]) => key !== "sign" && key !== "access_token")
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
    .map(([key, value]) => `${key}${value}`)
    .join("");
  const payload = `${env.TIKTOK_SHOP_APP_SECRET}${path}${canonicalQuery}${body}${env.TIKTOK_SHOP_APP_SECRET}`;
  return createHmac("sha256", env.TIKTOK_SHOP_APP_SECRET).update(payload).digest("hex");
}

export async function callTikTokShopApi<T>(input: {
  path: string;
  accessToken: string;
  query?: Record<string, string>;
  body?: unknown;
  method?: "GET" | "POST" | "PUT" | "DELETE";
}): Promise<T> {
  if (!env.TIKTOK_SHOP_APP_KEY || !env.TIKTOK_SHOP_APP_SECRET) {
    throw new AppError(503, "Les identifiants TikTok Shop ne sont pas configurés sur le serveur", "TIKTOK_NOT_CONFIGURED");
  }
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const params = {
    ...(input.query ?? {}),
    app_key: env.TIKTOK_SHOP_APP_KEY,
    timestamp,
  };
  const body = input.body === undefined ? "" : JSON.stringify(input.body);
  const signature = signTikTokRequest(input.path, params, body);
  const url = new URL(input.path, API_ORIGIN);
  for (const [key, value] of Object.entries({ ...params, sign: signature })) url.searchParams.set(key, value);

  const method = input.method ?? (input.body === undefined ? "GET" : "POST");
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        "x-tts-access-token": input.accessToken,
      },
      ...(input.body === undefined ? {} : { body }),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new AppError(502, "TikTok Shop pa reponn nan delè a; eseye ankò", "TIKTOK_API_UNAVAILABLE");
  }
  if (!response.ok) {
    throw new AppError(502, "TikTok Shop n’a pas pu traiter la requête API", "TIKTOK_API_REQUEST_FAILED");
  }
  let result: { code?: number; message?: string; request_id?: string } & T;
  try {
    result = (await response.json()) as { code?: number; message?: string; request_id?: string } & T;
  } catch {
    throw new AppError(502, "TikTok Shop a renvoyé une réponse illisible", "TIKTOK_API_INVALID_RESPONSE");
  }
  if (result.code !== 0) {
    throw new AppError(502, result.message || "TikTok Shop a renvoyé une erreur API", "TIKTOK_API_REQUEST_FAILED");
  }
  return result;
}
