import { createRequire } from "node:module";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";

type DatabaseSync = {
  exec(sql: string): void;
  prepare(sql: string): {
    run(...params: unknown[]): { changes: number | bigint; lastInsertRowid: number | bigint };
    get(...params: unknown[]): unknown;
  };
};

const require = createRequire(import.meta.url);
const { DatabaseSync: DatabaseSyncCtor } = require("node:sqlite") as {
  DatabaseSync: new (path: string) => DatabaseSync;
};

export const FIRST_PROMO_CODE = "REZKODER-001-442-333";

type UserRow = {
  id: number;
  nickname: string;
  password_hash: string;
  password_salt: string;
  is_first: number;
  promo_code: string | null;
  discord: string | null;
  telegram: string | null;
  favorite_mode: string | null;
  notify_news: number;
  created_at: string;
};

export type PublicUser = {
  id: number;
  nickname: string;
  isFirst: boolean;
  promoCode: string | null;
  discord: string | null;
  telegram: string | null;
  favoriteMode: string | null;
  notifyNews: boolean;
  createdAt: string;
};

function getDb(): DatabaseSync {
  const g = globalThis as unknown as { __rg_db?: DatabaseSync };
  if (g.__rg_db) return g.__rg_db;
  const dir = path.join(process.cwd(), "data");
  mkdirSync(dir, { recursive: true });
  const db = new DatabaseSyncCtor(path.join(dir, "app.db"));
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nickname TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      is_first INTEGER NOT NULL DEFAULT 0,
      promo_code TEXT,
      discord TEXT,
      telegram TEXT,
      favorite_mode TEXT,
      notify_news INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);
  const migrations = [
    "ALTER TABLE users ADD COLUMN discord TEXT",
    "ALTER TABLE users ADD COLUMN telegram TEXT",
    "ALTER TABLE users ADD COLUMN favorite_mode TEXT",
    "ALTER TABLE users ADD COLUMN notify_news INTEGER NOT NULL DEFAULT 0",
  ];
  for (const sql of migrations) {
    try {
      db.exec(sql);
    } catch {
      /* column exists */
    }
  }
  g.__rg_db = db;
  return db;
}

function hashPassword(password: string, salt: string): string {
  return scryptSync(password, salt, 64).toString("hex");
}

function toPublic(row: UserRow): PublicUser {
  return {
    id: row.id,
    nickname: row.nickname,
    isFirst: row.is_first === 1,
    promoCode: row.promo_code,
    discord: row.discord ?? null,
    telegram: row.telegram ?? null,
    favoriteMode: row.favorite_mode ?? null,
    notifyNews: row.notify_news === 1,
    createdAt: row.created_at,
  };
}

function normalizeNickname(nickname: string): string {
  return nickname.trim();
}

export function validateNickname(nickname: string): string | null {
  const n = normalizeNickname(nickname);
  if (n.length < 3 || n.length > 16) return "Ник должен быть от 3 до 16 символов.";
  if (!/^[A-Za-z0-9_]+$/.test(n)) return "Ник может содержать только латинские буквы, цифры и _.";
  return null;
}

export function validatePassword(password: string): string | null {
  if (password.length < 6 || password.length > 64) return "Пароль должен быть от 6 до 64 символов.";
  return null;
}

function cleanOptional(value: string, max: number): string | null {
  const v = value.trim();
  if (!v) return null;
  return v.slice(0, max);
}

export function createUser(nickname: string, password: string): { user: PublicUser; token: string } | { error: string } {
  const n = normalizeNickname(nickname);
  const nickErr = validateNickname(n);
  if (nickErr) return { error: nickErr };
  const passErr = validatePassword(password);
  if (passErr) return { error: passErr };

  const db = getDb();
  const salt = randomBytes(16).toString("hex");
  const hash = hashPassword(password, salt);
  const token = randomBytes(32).toString("hex");

  db.exec("BEGIN IMMEDIATE");
  try {
    const existing = db.prepare("SELECT id FROM users WHERE nickname = ? COLLATE NOCASE").get(n) as { id: number } | undefined;
    if (existing) {
      db.exec("ROLLBACK");
      return { error: "Этот ник уже зарегистрирован." };
    }
    const first = db.prepare("SELECT id FROM users WHERE is_first = 1 LIMIT 1").get() as { id: number } | undefined;
    const isFirst = first ? 0 : 1;
    const promo = isFirst ? FIRST_PROMO_CODE : null;
    const info = db
      .prepare(
        "INSERT INTO users (nickname, password_hash, password_salt, is_first, promo_code) VALUES (?, ?, ?, ?, ?)"
      )
      .run(n, hash, salt, isFirst, promo);
    const userId = Number(info.lastInsertRowid);
    db.prepare("INSERT INTO sessions (token, user_id) VALUES (?, ?)").run(token, userId);
    db.exec("COMMIT");
    const row = db.prepare("SELECT * FROM users WHERE id = ?").get(userId) as UserRow;
    return { user: toPublic(row), token };
  } catch {
    try {
      db.exec("ROLLBACK");
    } catch {
      /* ignore */
    }
    return { error: "Не удалось создать аккаунт. Попробуйте другой ник." };
  }
}

export function loginUser(nickname: string, password: string): { user: PublicUser; token: string } | { error: string } {
  const n = normalizeNickname(nickname);
  const db = getDb();
  const row = db.prepare("SELECT * FROM users WHERE nickname = ? COLLATE NOCASE").get(n) as UserRow | undefined;
  if (!row) return { error: "Неверный ник или пароль." };
  const hash = hashPassword(password, row.password_salt);
  const a = Buffer.from(hash, "hex");
  const b = Buffer.from(row.password_hash, "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b)) return { error: "Неверный ник или пароль." };
  const token = randomBytes(32).toString("hex");
  db.prepare("INSERT INTO sessions (token, user_id) VALUES (?, ?)").run(token, row.id);
  return { user: toPublic(row), token };
}

export function getUserBySession(token: string | undefined): PublicUser | null {
  if (!token) return null;
  const db = getDb();
  const row = db
    .prepare("SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?")
    .get(token) as UserRow | undefined;
  return row ? toPublic(row) : null;
}

export function deleteSession(token: string | undefined): void {
  if (!token) return;
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

export function updateProfile(
  token: string | undefined,
  data: { discord: string; telegram: string; favoriteMode: string; notifyNews: boolean }
): { ok: true } | { error: string } {
  const user = getUserBySession(token);
  if (!user) return { error: "Нужно войти в профиль." };
  const allowedModes = new Set(["", "Гриф", "Анархия", "Duels"]);
  const favoriteMode = data.favoriteMode.trim();
  if (!allowedModes.has(favoriteMode)) return { error: "Некорректный режим." };
  const discord = cleanOptional(data.discord, 64);
  const telegram = cleanOptional(data.telegram, 64);
  const db = getDb();
  db.prepare("UPDATE users SET discord = ?, telegram = ?, favorite_mode = ?, notify_news = ? WHERE id = ?").run(
    discord,
    telegram,
    favoriteMode || null,
    data.notifyNews ? 1 : 0,
    user.id
  );
  return { ok: true };
}

export function changePassword(
  token: string | undefined,
  currentPassword: string,
  newPassword: string
): { ok: true } | { error: string } {
  if (!token) return { error: "Нужно войти в профиль." };
  const db = getDb();
  const row = db
    .prepare("SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?")
    .get(token) as UserRow | undefined;
  if (!row) return { error: "Нужно войти в профиль." };
  const currentHash = hashPassword(currentPassword, row.password_salt);
  const a = Buffer.from(currentHash, "hex");
  const b = Buffer.from(row.password_hash, "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b)) return { error: "Текущий пароль неверный." };
  const passErr = validatePassword(newPassword);
  if (passErr) return { error: passErr };
  const salt = randomBytes(16).toString("hex");
  const hash = hashPassword(newPassword, salt);
  db.prepare("UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?").run(hash, salt, row.id);
  return { ok: true };
}
