import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { createApp } from "../../app.js";
import { pool } from "../../db/pool.js";
import { env } from "../../env.js";

const fixturePath = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures/order.create.json");
const raw = readFileSync(fixturePath);
const shop = "crafly-demo.myshopify.com";

describe("POST /v1/webhooks/shopify", () => {
  let baseUrl = "";
  let close: () => Promise<void> = async () => {};

  before(async () => {
    const schema = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../../db/schema.sql"), "utf8");
    await pool.exec(schema);
    const tenant = await pool.query(
      `INSERT INTO tenants (name, slug, plan, monthly_order_quota)
       VALUES ('Webhook Test', 'webhook-test', 'pro', 1500)
       ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
    );
    const tenantId = tenant.rows[0].id as string;
    await pool.query(
      `INSERT INTO channel_connections (tenant_id, channel, status, credentials, connected_at)
       VALUES ($1, 'shopify', 'connected', $2::jsonb, now())
       ON CONFLICT (tenant_id, channel)
       DO UPDATE SET status = 'connected', credentials = EXCLUDED.credentials`,
      [tenantId, JSON.stringify({ shop })],
    );
    await pool.query(`DELETE FROM events WHERE external_id = $1`, [`${shop}:820982911946154508`]);
    await pool.query(`DELETE FROM orders WHERE external_order_id = $1`, ["820982911946154508"]);

    const app = createApp();
    const server = app.listen(0);
    await new Promise<void>((resolve) => server.once("listening", () => resolve()));
    const address = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}`;
    close = () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
  });

  after(async () => {
    await close();
    await pool.end();
  });

  it("crée une Order après HMAC valide", async () => {
    const hmac = createHmac("sha256", env.SHOPIFY_API_SECRET).update(raw).digest("base64");
    const res = await fetch(`${baseUrl}/v1/webhooks/shopify`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Hmac-Sha256": hmac,
        "X-Shopify-Shop-Domain": shop,
        "X-Shopify-Topic": "orders/create",
      },
      body: raw,
    });
    assert.equal(res.status, 201);
    const body = (await res.json()) as { orderId?: string };
    assert.ok(body.orderId);
    const stored = await pool.query(`SELECT id FROM orders WHERE external_order_id = $1`, ["820982911946154508"]);
    assert.ok(stored.rows.length > 0);
  });
});
