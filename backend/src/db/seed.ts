import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { pool } from "./pool.js";

const email = "demo@hub.local";
const password = "demo12345";
const passwordHash = await bcrypt.hash(password, 12);
const rawKey = `pk_live_${randomBytes(24).toString("hex")}`;
const keyHash = createHash("sha256").update(rawKey).digest("hex");
const prefix = rawKey.slice(0, 16);

const client = await pool.connect();
try {
  await client.query("BEGIN");
  const tenant = await client.query(
    `INSERT INTO tenants (name, slug, plan, monthly_order_quota)
     VALUES ($1, $2, 'pro', 1500)
     ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
     RETURNING id`,
    ["Demo Merchant", "demo-merchant"],
  );
  const tenantId = tenant.rows[0].id as string;

  await client.query(
    `INSERT INTO users (tenant_id, email, password_hash, role)
     VALUES ($1, $2, $3, 'owner')
     ON CONFLICT (tenant_id, email) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
    [tenantId, email, passwordHash],
  );

  await client.query(
    `INSERT INTO channel_connections (tenant_id, channel, status, credentials, connected_at)
     VALUES ($1, 'shopify', 'connected', '{"shop":"crafly-demo.myshopify.com"}'::jsonb, now())
     ON CONFLICT (tenant_id, channel)
     DO UPDATE SET status = 'connected', credentials = EXCLUDED.credentials, connected_at = now()`,
    [tenantId],
  );

  await client.query(`DELETE FROM api_keys WHERE tenant_id = $1 AND name = 'Widget'`, [tenantId]);
  await client.query(
    `INSERT INTO api_keys (tenant_id, name, prefix, key_hash) VALUES ($1, 'Widget', $2, $3)`,
    [tenantId, prefix, keyHash],
  );

  await client.query("COMMIT");
  console.log("Seeded demo merchant");
  console.log(`  email:    ${email}`);
  console.log(`  password: ${password}`);
  console.log(`  api key:  ${rawKey}`);
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  client.release();
  await pool.end();
}
