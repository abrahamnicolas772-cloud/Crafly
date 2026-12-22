import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { AddressInfo } from "node:net";
import test from "node:test";

test("isolated Studio flow saves drafts, stores PNGs and creates an idempotent unpaid order", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "customify-studio-test-"));
  Object.assign(process.env, {
    NODE_ENV: "test", DATABASE_URL: `pglite:${path.join(root, "db")}`,
    JWT_SECRET: randomUUID(), STORAGE_DRIVER: "local", UPLOAD_DIR: path.join(root, "uploads"),
    STRIPE_SECRET_KEY: "", STRIPE_WEBHOOK_SECRET: "",
    RESEND_API_KEY: "test-only", EMAIL_FROM: "test@example.test",
  });
  const originalFetch = globalThis.fetch;
  let verificationToken = "";
  globalThis.fetch = async (input, init) => {
    if (String(input) === "https://api.resend.com/emails") {
      const body = JSON.parse(String(init?.body)) as { text: string };
      verificationToken = body.text.match(/token=([\w-]+)/)?.[1] ?? "";
      return new Response("{}", { status: 200 });
    }
    return originalFetch(input, init);
  };
  const { pool } = await import("./db/pool.js");
  const { createApp } = await import("./app.js");
  const schema = await readFile(new URL("./db/schema.sql", import.meta.url), "utf8");
  let server: ReturnType<ReturnType<typeof createApp>["listen"]> | undefined;
  try {
    await pool.exec(schema);
    server = createApp().listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server!.once("listening", resolve));
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const json = (method: string, data: unknown, token?: string) => ({
      method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(data),
    });
    const register = await fetch(`${base}/v1/auth/register`, json("POST", {
      tenantName: "Isolated Studio Test", email: "studio@example.test", password: "TestStudio123!",
    }));
    assert.equal(register.status, 201, await register.clone().text());
    assert.ok(verificationToken);
    assert.equal((await fetch(`${base}/v1/auth/verify-email`, json("POST", { token: verificationToken }))).status, 200);
    const login = await fetch(`${base}/v1/auth/login`, json("POST", { email: "studio@example.test", password: "TestStudio123!" }));
    assert.equal(login.status, 200, await login.clone().text());
    const { token } = await login.json() as { token: string };
    const headers = { Authorization: `Bearer ${token}` };
    const trialAccess = await (await fetch(`${base}/v1/billing/access`, { headers })).json() as { trial: boolean; allowed: boolean };
    assert.equal(trialAccess.trial, true);
    assert.equal(trialAccess.allowed, false);
    const exportRequest = { side: "front", width: 80, height: 80, dpi: 300, layers: [{ kind: "text", visible: true, side: "front", x: .5, y: .5, w: .8, h: .8, rotation: 0, text: "Trial" }] };
    assert.equal((await fetch(`${base}/v1/uploads/render-export`, json("POST", exportRequest, token))).status, 200);
    assert.equal((await fetch(`${base}/v1/uploads/render-export`, json("POST", exportRequest, token))).status, 402);
    const draft = { optionSetId: "shirt", value: { printSide: "back", layers: [{ side: "front", text: "Front" }, { side: "back", text: "Back" }] } };
    assert.equal((await fetch(`${base}/v1/studio/drafts`, json("PUT", draft, token))).status, 200);
    const restored = await (await fetch(`${base}/v1/studio/drafts`, { headers })).json() as { data: typeof draft.value };
    assert.deepEqual(restored.data.layers, draft.value.layers);
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aV8AAAAASUVORK5CYII=", "base64");
    const form = new FormData();
    form.set("file", new Blob([png], { type: "image/png" }), "front.png");
    form.set("uploadId", randomUUID()); form.set("index", "0"); form.set("total", "1");
    const empty = new FormData();
    empty.set("file", new Blob([]), "empty.png");
    empty.set("uploadId", randomUUID()); empty.set("index", "0"); empty.set("total", "1");
    assert.equal((await fetch(`${base}/v1/uploads/production/chunk`, { method: "POST", headers, body: empty })).status, 402);
    const account = await pool.query("SELECT tenant_id FROM users WHERE email=$1", ["studio@example.test"]);
    await pool.query("INSERT INTO tenant_subscriptions (tenant_id,stripe_customer_id,stripe_subscription_id,plan,status) VALUES ($1,'test-customer','test-sub','starter','active')", [account.rows[0].tenant_id]);
    assert.equal((await fetch(`${base}/v1/uploads/production/chunk`, { method: "POST", headers, body: empty })).status, 400);
    const upload = await fetch(`${base}/v1/uploads/production/chunk`, { method: "POST", headers, body: form });
    assert.equal(upload.status, 201, await upload.clone().text());
    const { id } = await upload.json() as { id: string };
    const download = await fetch(`${base}/v1/uploads/production/${id}`, { headers });
    assert.equal(download.status, 200);
    assert.deepEqual(Buffer.from(await download.arrayBuffer()), png);
    const line = { id: randomUUID(), productId: "shirt", title: "Test shirt", photo: "/products/tee-photo.png", overlay: null,
      text: "Front", font: "Montserrat", finish: "Front", giftWrap: false, total: 10, qty: 1, currency: "USD",
      design: draft.value, productionFiles: [{ id, side: "front", name: "front.png", width: 1, height: 1, dpi: 300, warnings: [] }] };
    assert.equal((await fetch(`${base}/v1/studio/cart`, json("PUT", { lines: [line] }, token))).status, 200);
    const key = { idempotencyKey: randomUUID() };
    const order = await fetch(`${base}/v1/studio/cart/order`, json("POST", key, token));
    assert.equal(order.status, 201, await order.clone().text());
    const created = await order.json() as { data: { id: string; marketplace_status: string } };
    assert.equal(created.data.marketplace_status, "PAYMENT_PENDING");
    const retry = await fetch(`${base}/v1/studio/cart/order`, json("POST", key, token));
    assert.equal(retry.status, 200);
    assert.equal((await retry.json() as { data: { id: string } }).data.id, created.data.id);
  } finally {
    globalThis.fetch = originalFetch;
    if (server) await new Promise<void>((resolve, reject) => server!.close((error) => error ? reject(error) : resolve()));
    await pool.end();
    if (path.dirname(path.resolve(root)) !== path.resolve(tmpdir()) || !path.basename(root).startsWith("customify-studio-test-")) throw new Error("Unexpected test directory");
    await rm(root, { recursive: true, force: true });
  }
});
