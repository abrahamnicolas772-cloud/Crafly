import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { AddressInfo } from "node:net";
import test from "node:test";

test("contact validates, delivers through provider and reports failure", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "customify-contact-test-"));
  Object.assign(process.env, { NODE_ENV: "test", DATABASE_URL: `pglite:${path.join(root, "db")}`, JWT_SECRET: randomUUID(), RESEND_API_KEY: "test-only", EMAIL_FROM: "test@example.test" });
  const { pool } = await import("./db/pool.js");
  const { createApp } = await import("./app.js");
  await pool.exec(await readFile(new URL("./db/schema.sql", import.meta.url), "utf8"));
  const server = createApp().listen(0, "127.0.0.1");
  await new Promise<void>(resolve => server.once("listening", resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const original = globalThis.fetch;
  let fail = false;
  let delivered: Record<string, unknown> | null = null;
  globalThis.fetch = async (input, init) => {
    if (String(input) === "https://api.resend.com/emails") {
      delivered = JSON.parse(String(init?.body));
      return new Response("{}", { status: fail ? 503 : 200 });
    }
    return original(input, init);
  };
  const post = (data: unknown) => fetch(base + "/v1/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
  try {
    assert.equal((await post({})).status, 400);
    const data = { shop: "Test shop", email: "customer@example.test", channel: "shopify", message: "Please help with my store." };
    assert.equal((await post(data)).status, 202);
    assert.equal((delivered as Record<string, unknown> | null)?.reply_to, data.email);
    fail = true;
    assert.equal((await post(data)).status, 503);
  } finally {
    globalThis.fetch = original;
    await new Promise<void>(resolve => server.close(() => resolve()));
    await pool.end();
    if (path.dirname(root) !== path.resolve(tmpdir()) || !path.basename(root).startsWith("customify-contact-test-")) throw new Error("Unexpected test directory");
    await rm(root, { recursive: true, force: true });
  }
});
