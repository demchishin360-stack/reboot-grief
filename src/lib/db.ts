import type { Client } from "@libsql/client";

export class DatabaseNotConfigured extends Error {}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nickname TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    is_first INTEGER NOT NULL DEFAULT 0,
    discord TEXT,
    telegram TEXT,
    favorite_mode TEXT,
    fortune INTEGER,
    fortune_at TEXT,
    recovery_hash TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS attempts (
    key TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  "CREATE INDEX IF NOT EXISTS attempts_key ON attempts (key, created_at)",
];

const ADDED_COLUMNS = [
  ["discord", "TEXT"],
  ["telegram", "TEXT"],
  ["favorite_mode", "TEXT"],
  ["fortune", "INTEGER"],
  ["fortune_at", "TEXT"],
  ["recovery_hash", "TEXT"],
];

async function connect(): Promise<Client> {
  const url = process.env.TURSO_DATABASE_URL;
  if (!url && process.env.VERCEL) throw new DatabaseNotConfigured("TURSO_DATABASE_URL is not set");

  let db: Client;
  if (url && !url.startsWith("file:")) {
    const { createClient } = await import("@libsql/client/web");
    db = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  } else {
    if (!url) {
      const { mkdir } = await import("node:fs/promises");
      await mkdir("data", { recursive: true });
    }
    const { createClient } = await import("@libsql/client");
    db = createClient({ url: url ?? "file:data/app.db" });
  }

  await db.batch(SCHEMA, "write");
  const columns = new Set((await db.execute("PRAGMA table_info(users)")).rows.map((row) => row.name));
  for (const [name, type] of ADDED_COLUMNS) {
    if (columns.has(name)) continue;
    try {
      await db.execute(`ALTER TABLE users ADD COLUMN ${name} ${type}`);
    } catch (error) {
      if (!String(error).includes("duplicate column")) throw error;
    }
  }
  return db;
}

const store = globalThis as unknown as { __rg_client?: Promise<Client> };

export function getDb(): Promise<Client> {
  if (!store.__rg_client) {
    store.__rg_client = connect().catch((error) => {
      store.__rg_client = undefined;
      throw error;
    });
  }
  return store.__rg_client;
}
