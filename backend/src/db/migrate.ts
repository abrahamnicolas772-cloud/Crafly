import { readFile } from "node:fs/promises";
import { pool } from "./pool.js";

const schemaPath = new URL("../../src/db/schema.sql", import.meta.url);

const sql = await readFile(schemaPath, "utf8");
await pool.exec(sql);
console.log("Migration complete.");
await pool.end();
