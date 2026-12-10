import "server-only";
import path from "node:path";
import fs from "node:fs";

/**
 * Tiny SQL layer: MySQL in production (DATABASE_URL=mysql://...),
 * SQLite file for local dev (DATABASE_URL=file:./data/dev.db).
 * Queries use `?` placeholders and a SQL subset both engines accept.
 */
type Row = Record<string, unknown>;
interface Driver {
  all<T = Row>(sql: string, params?: unknown[]): Promise<T[]>;
  run(sql: string, params?: unknown[]): Promise<{ changes: number }>;
}

const SCHEMA_MYSQL = [
  `CREATE TABLE IF NOT EXISTS guidelines (
    id VARCHAR(36) PRIMARY KEY,
    token VARCHAR(64) NOT NULL UNIQUE,
    email VARCHAR(200) NOT NULL,
    email_hash VARCHAR(64) NOT NULL,
    ip_hash VARCHAR(64) NOT NULL,
    status VARCHAR(16) NOT NULL,
    tier VARCHAR(16) NULL,
    inputs MEDIUMTEXT NOT NULL,
    has_logo TINYINT NOT NULL DEFAULT 0,
    result LONGTEXT NULL,
    error TEXT NULL,
    regen_used INT NOT NULL DEFAULT 0,
    stripe_session_id VARCHAR(255) NULL,
    created_at BIGINT NOT NULL,
    paid_at BIGINT NULL,
    INDEX idx_email_hash (email_hash),
    INDEX idx_ip_hash (ip_hash)
  ) DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS stripe_events (
    id VARCHAR(255) PRIMARY KEY,
    created_at BIGINT NOT NULL
  )`,
];
const SCHEMA_SQLITE = [
  `CREATE TABLE IF NOT EXISTS guidelines (
    id TEXT PRIMARY KEY, token TEXT NOT NULL UNIQUE, email TEXT NOT NULL, email_hash TEXT NOT NULL,
    ip_hash TEXT NOT NULL, status TEXT NOT NULL, tier TEXT, inputs TEXT NOT NULL, has_logo INTEGER NOT NULL DEFAULT 0,
    result TEXT, error TEXT, regen_used INTEGER NOT NULL DEFAULT 0, stripe_session_id TEXT,
    created_at INTEGER NOT NULL, paid_at INTEGER)`,
  `CREATE INDEX IF NOT EXISTS idx_email_hash ON guidelines(email_hash)`,
  `CREATE INDEX IF NOT EXISTS idx_ip_hash ON guidelines(ip_hash)`,
  `CREATE TABLE IF NOT EXISTS stripe_events (id TEXT PRIMARY KEY, created_at INTEGER NOT NULL)`,
];

async function createDriver(): Promise<Driver> {
  const url = process.env.DATABASE_URL || "file:./data/dev.db";
  if (url.startsWith("mysql://")) {
    const mysql = await import("mysql2/promise");
    const pool = mysql.createPool({ uri: url, connectionLimit: 5, charset: "utf8mb4" });
    const d: Driver = {
      async all<T>(sql: string, params: unknown[] = []) { const [rows] = await pool.query(sql, params); return rows as T[]; },
      async run(sql, params = []) { const [res] = await pool.query(sql, params); return { changes: (res as { affectedRows?: number }).affectedRows ?? 0 }; },
    };
    for (const s of SCHEMA_MYSQL) await d.run(s);
    return d;
  }
  const file = path.resolve(/*turbopackIgnore: true*/ url.replace(/^file:/, ""));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const { default: Database } = await import("better-sqlite3");
  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  for (const s of SCHEMA_SQLITE) db.exec(s);
  return {
    async all<T>(sql: string, params: unknown[] = []) { return db.prepare(sql).all(...params) as T[]; },
    async run(sql, params = []) { return { changes: db.prepare(sql).run(...params).changes }; },
  };
}

const g = globalThis as unknown as { __bmdb?: Promise<Driver> };
export function db(): Promise<Driver> {
  if (!g.__bmdb) g.__bmdb = createDriver();
  return g.__bmdb;
}
