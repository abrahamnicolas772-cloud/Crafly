import { PGlite } from "@electric-sql/pglite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import pg from "pg";
import { env } from "../env.js";

export type QueryResult = { rows: any[]; rowCount: number };

export type DbClient = {
  query: (text: string, params?: unknown[]) => Promise<QueryResult>;
};

export type DbPool = DbClient & {
  exec: (sql: string) => Promise<void>;
  connect: () => Promise<DbClient & { release: () => void }>;
  end: () => Promise<void>;
};

function wrapPg(result: { rows: unknown[]; rowCount?: number | null }): QueryResult {
  return { rows: result.rows, rowCount: result.rowCount ?? 0 };
}

function createPgPool(): DbPool {
  const inner = new pg.Pool({ connectionString: env.DATABASE_URL });
  return {
    query: async (text, params) => wrapPg(await inner.query(text, params)),
    exec: async (sql) => {
      await inner.query(sql);
    },
    connect: async () => {
      const client = await inner.connect();
      return {
        query: async (text, params) => wrapPg(await client.query(text, params)),
        release: () => client.release(),
      };
    },
    end: () => inner.end(),
  };
}

function createPglitePool(): DbPool {
  const location = env.DATABASE_URL.replace(/^pglite:/, "") || "./data/hub";
  mkdirSync(path.dirname(path.resolve(location)), { recursive: true });
  const db = new PGlite(location);
  const ready = db.waitReady;
  const query: DbClient["query"] = async (text, params) => {
    await ready;
    const result = await db.query(text, params ?? []);
    return { rows: result.rows, rowCount: result.rows.length || result.affectedRows || 0 };
  };
  return {
    query,
    exec: async (sql) => {
      await ready;
      await db.exec(sql);
    },
    connect: async () => ({ query, release() {} }),
    async end() {
      await db.close();
    },
  };
}

export const pool: DbPool = env.DATABASE_URL.startsWith("pglite:") ? createPglitePool() : createPgPool();
