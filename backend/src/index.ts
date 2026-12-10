import { createApp } from "./app.js";
import { env } from "./env.js";
import { readFile } from "node:fs/promises";
import { pool } from "./db/pool.js";
import { encryptLegacyChannelCredentials } from "./services/credentials.js";

await pool.exec(await readFile(new URL("./db/schema.sql", import.meta.url), "utf8"));
await encryptLegacyChannelCredentials();
const app = createApp();
app.listen(env.PORT, () => {
  console.log(`CustomifyPro API listening on http://localhost:${env.PORT}`);
});
