import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "./pool.js";

const schemaPath = path.join(path.dirname(fileURLToPath(import.meta.url)), "schema.sql");

const sql = await readFile(schemaPath, "utf8");
await pool.exec(sql);
console.log("Migration complete.");
await pool.end();
