import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { AddressInfo } from "node:net";
import test from "node:test";

test("marketplace webhooks reject unsigned requests and resolve encrypted Walmart connections", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "customify-webhook-security-"));
  const secret = randomUUID();
  Object.assign(process.env, { NODE_ENV: "test", DATABASE_URL: `pglite:${path.join(root, "db")}`,
    JWT_SECRET: randomUUID(), CREDENTIALS_ENCRYPTION_KEY: randomUUID(), WALMART_CLIENT_SECRET: secret,
    TIKTOK_SHOP_APP_KEY: "test-key", TIKTOK_SHOP_APP_SECRET: secret });
  const { pool } = await import("../db/pool.js");
  const { createApp } = await import("../app.js");
  const { encryptCredentials } = await import("../services/credentials.js");
  await pool.exec(await readFile(new URL("../db/schema.sql", import.meta.url), "utf8"));
  const server = createApp().listen(0, "127.0.0.1");
  await new Promise<void>(resolve => server.once("listening", resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    const tenant = await pool.query("INSERT INTO tenants (name, slug, plan) VALUES ('Test', 'webhook-security', 'pro') RETURNING id");
    await pool.query("INSERT INTO channel_connections (tenant_id, channel, status, credentials) VALUES ($1,'walmart','connected',$2::jsonb)",
      [tenant.rows[0].id, JSON.stringify(encryptCredentials({ sellerId: "seller-test" }))]);
    const post = (channel: string, body: string, signature?: string) => fetch(`${base}/v1/webhooks/${channel}`, {
      method: "POST", headers: { "Content-Type": "application/json", ...(signature ? { "x-walmart-signature": signature } : {}) }, body,
    });
    for (const channel of ["shopify", "tiktok", "walmart"]) assert.equal((await post(channel, "{}")).status, 401);
    const body = JSON.stringify({ source: { eventType: "ORDER_UPDATES", eventId: randomUUID() },
      payload: { partnerId: "seller-test", purchaseOrderId: "test-order", meta: { subEventType: "INTENT_TO_CANCEL" } } });
    const signature = createHmac("sha256", secret).update(body).digest("hex");
    const response = await post("walmart", body, signature);
    assert.equal(response.status, 200, await response.clone().text());
    assert.equal((await post("walmart", body, signature)).status, 200);
    assert.equal((await post("walmart", body + " ", signature)).status, 401);
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await pool.end();
    if (path.dirname(root) !== path.resolve(tmpdir()) || !path.basename(root).startsWith("customify-webhook-security-")) throw new Error("Unexpected test directory");
    await rm(root, { recursive: true, force: true });
  }
});
