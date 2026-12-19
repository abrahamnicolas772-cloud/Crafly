import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { createHmac, randomBytes } from "node:crypto";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createServer } from "node:net";

const secret = randomBytes(32).toString("hex");
const port = await new Promise((resolve, reject) => {
  const server = createServer();
  server.on("error", reject);
  server.listen(0, "127.0.0.1", () => {
    const address = server.address();
    server.close(() => resolve(address.port));
  });
});
const base = `http://127.0.0.1:${port}`;
const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--port", String(port), "--hostname", "127.0.0.1"], {
  env: { ...process.env, SESSION_SECRET: secret, API_URL: "http://127.0.0.1:1" },
  stdio: ["ignore", "pipe", "pipe"],
});
let logs = "";
child.stdout.on("data", data => { logs += data; });
child.stderr.on("data", data => { logs += data; });
let browser;
try {
  let ready = false;
  for (let i = 0; i < 120; i++) {
    try { await fetch(base, { redirect: "manual", signal: AbortSignal.timeout(3000) }); ready = true; break; } catch {}
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  assert.ok(ready, logs);
  const candidates = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"];
  const executablePath = candidates.find(p => p && existsSync(p));
  browser = await chromium.launch({ executablePath, headless: true });
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(JSON.stringify({ email: "studio@example.test", name: "Studio test", role: "admin", iat: now, exp: now + 3600 })).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  await context.addCookies([{ name: "craftly_session", value: `${payload}.${signature}`, url: base }]);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(base + "/studio", { waitUntil: "domcontentloaded", timeout: 180000 });
  await page.getByRole("button", { name: "Layers", exact: true }).click({ timeout: 60000 });
  const add = page.getByRole("button", { name: "Add text", exact: true });
  await add.waitFor({ timeout: 60000 });
  await add.click();
  const edit = page.getByRole("textbox", { name: "Edit text" });
  await edit.waitFor();
  await edit.fill("Studio test");
  await edit.press("End");
  await edit.press("Backspace");
  assert.equal(await edit.inputValue(), "Studio tes");
  await edit.press("Backspace");
  assert.equal(await edit.inputValue(), "Studio te");
  await page.getByRole("button", { name: "Toggle bold" }).click();
  await page.getByRole("button", { name: "Delete text" }).click();
  await edit.waitFor({ state: "detached" });
  await add.click();
  await edit.waitFor();
  await edit.fill("");
  assert.equal(await edit.inputValue(), "");
  await edit.fill("Rewritten");
  assert.equal(await edit.inputValue(), "Rewritten");
  await page.getByRole("button", { name: /summary|récapitulatif/i }).first().click();
  const creation = page.locator("[data-studio-summary]");
  await creation.waitFor();
  await page.waitForTimeout(2500);
  assert.ok(await creation.isVisible(), "Summary must remain visible after access checks");
  assert.equal(await creation.count(), 1, "Only one summary may be mounted");
  assert.equal(await page.getByText("Export access could not be verified. Sign in or try again later.").count(), 1);
  assert.equal(await page.getByRole("button", { name: /pay \$2\.99 to export/i }).count(), 1);
  assert.deepEqual(errors, []);
  console.log("PASS Studio browser: add, type, Backspace, format, delete, rewrite without page errors");
} catch (error) {
  console.error(error, logs.slice(-6000));
  process.exitCode = 1;
} finally {
  await browser?.close();
  child.kill();
}
