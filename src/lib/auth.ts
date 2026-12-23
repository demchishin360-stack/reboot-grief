import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { Row } from "@libsql/client";
import { FAVORITE_MODES, type Account, type Badge } from "./account-types";
import { getDb } from "./db";
import { fortunes } from "./fortunes";

export const SESSION_DAYS = 30;

const NEW_YEAR = Date.UTC(2026, 11, 31, 21);
const NEW_YEAR_END = Date.UTC(2027, 0, 7, 21);

const RECOVERY_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

const scryptAsync = promisify(scrypt) as (password: string, salt: string, length: number) => Promise<Buffer>;

export class AccountError extends Error {
  constructor(
    message: string,
    readonly status = 400
  ) {
    super(message);
  }
}

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function createRecoveryCode(): string {
  const group = () => Array.from({ length: 4 }, () => RECOVERY_ALPHABET[randomInt(RECOVERY_ALPHABET.length)]).join("");
  return [group(), group(), group(), group()].join("-");
}

function hashRecoveryCode(code: string): string {
  return sha256(code.slice(0, 64).toUpperCase().replace(/[^A-Z0-9]/g, ""));
}

async function hashPassword(password: string, salt: string): Promise<string> {
  return (await scryptAsync(password, salt, 64)).toString("hex");
}

async function passwordMatches(password: string, salt: string, expected: string): Promise<boolean> {
  const a = Buffer.from(await hashPassword(password, salt), "hex");
  const b = Buffer.from(expected, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

function text(value: unknown): string | null {
  return typeof value === "string" && value ? value : null;
}

function toIso(value: unknown): string {
  return `${String(value).replace(" ", "T")}Z`;
}

function getBadges(row: Row): Badge[] {
  const now = Date.now();
  const filled = Boolean((row.discord || row.telegram) && row.favorite_mode);
  return [
    {
      id: "newcomer",
      icon: "始",
      name: "Новичок",
      desc: "Создай аккаунт на сайте.",
      earned: true,
    },
    {
      id: "new-year",
      icon: "正",
      name: "Встретил 2027",
      desc: "Зарегистрируйся до 8 января 2027. Откроется 1 января.",
      earned: now >= NEW_YEAR && Date.parse(toIso(row.created_at)) < NEW_YEAR_END,
    },
    {
      id: "filled",
      icon: "全",
      name: "Заполнил профиль",
      desc: "Укажи Discord или Telegram и любимый режим.",
      earned: filled,
    },
    {
      id: "first",
      icon: "一",
      name: "Первый игрок",
      desc: "Достаётся только первому аккаунту на сайте.",
      earned: row.is_first === 1,
    },
  ];
}

function toAccount(row: Row): Account {
  return {
    nickname: String(row.nickname),
    createdAt: toIso(row.created_at),
    discord: text(row.discord),
    telegram: text(row.telegram),
    favoriteMode: text(row.favorite_mode),
    promoCode: row.is_first === 1 ? process.env.FIRST_PLAYER_PROMO || null : null,
    hasRecoveryCode: Boolean(row.recovery_hash),
    fortune:
      typeof row.fortune === "number" && row.fortune_at
        ? { index: row.fortune, drawnAt: toIso(row.fortune_at) }
        : null,
    badges: getBadges(row),
  };
}

function checkPassword(password: string): void {
  if (password.length < 8 || password.length > 64) {
    throw new AccountError("Пароль должен быть от 8 до 64 символов.");
  }
}

async function limitAttempts(key: string, max: number, minutes: number): Promise<void> {
  const db = await getDb();
  const hashed = sha256(key);
  const [, , counted] = await db.batch(
    [
      "DELETE FROM attempts WHERE created_at < datetime('now', '-1 day')",
      { sql: "INSERT INTO attempts (key) VALUES (?)", args: [hashed] },
      {
        sql: "SELECT COUNT(*) AS n FROM attempts WHERE key = ? AND created_at > datetime('now', ?)",
        args: [hashed, `-${minutes} minutes`],
      },
    ],
    "write"
  );
  if (Number(counted.rows[0].n) > max) {
    throw new AccountError("Слишком много попыток. Попробуй позже.", 429);
  }
}

async function createSession(userId: Row[string]): Promise<string> {
  const db = await getDb();
  const token = randomBytes(32).toString("hex");
  await db.batch(
    [
      { sql: "DELETE FROM sessions WHERE created_at < datetime('now', ?)", args: [`-${SESSION_DAYS} days`] },
      { sql: "INSERT INTO sessions (token, user_id) VALUES (?, ?)", args: [sha256(token), userId] },
    ],
    "write"
  );
  return token;
}

async function findUser(token: string | undefined): Promise<Row | null> {
  if (!token) return null;
  const db = await getDb();
  const { rows } = await db.execute({
    sql: `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token = ? AND s.created_at > datetime('now', ?)`,
    args: [sha256(token), `-${SESSION_DAYS} days`],
  });
  return rows[0] ?? null;
}

async function requireUser(token: string | undefined): Promise<Row> {
  const user = await findUser(token);
  if (!user) throw new AccountError("Нужно войти в профиль.", 401);
  return user;
}

async function checkCurrentPassword(user: Row, password: string): Promise<void> {
  await limitAttempts(`password:${user.id}`, 10, 15);
  if (!(await passwordMatches(password.slice(0, 64), String(user.password_salt), String(user.password_hash)))) {
    throw new AccountError("Текущий пароль неверный.");
  }
}

export async function getAccount(token: string | undefined): Promise<Account | null> {
  const user = await findUser(token);
  return user ? toAccount(user) : null;
}

export async function register(nickname: string, password: string, ip: string) {
  const nick = nickname.trim();
  if (!/^[A-Za-z0-9_]{3,16}$/.test(nick)) {
    throw new AccountError("Ник: от 3 до 16 символов, только латинские буквы, цифры и _.");
  }
  checkPassword(password);
  await limitAttempts(`register:${ip}`, 10, 60);

  const db = await getDb();
  const salt = randomBytes(16).toString("hex");
  const hash = await hashPassword(password, salt);
  const recoveryCode = createRecoveryCode();
  const { rows } = await db.execute({
    sql: `INSERT INTO users (nickname, password_hash, password_salt, recovery_hash, is_first)
      VALUES (?, ?, ?, ?, NOT EXISTS (SELECT 1 FROM users WHERE is_first = 1))
      ON CONFLICT (nickname) DO NOTHING RETURNING *`,
    args: [nick, hash, salt, hashRecoveryCode(recoveryCode)],
  });
  if (!rows[0]) throw new AccountError("Этот ник уже зарегистрирован.", 409);
  return { account: toAccount(rows[0]), token: await createSession(rows[0].id), recoveryCode };
}

export async function recover(nickname: string, code: string, newPassword: string, ip: string) {
  const nick = nickname.trim().slice(0, 16);
  checkPassword(newPassword);
  await limitAttempts(`recover:${ip}`, 10, 15);
  const db = await getDb();
  const salt = randomBytes(16).toString("hex");
  const hash = await hashPassword(newPassword, salt);
  const recoveryCode = createRecoveryCode();
  const { rows } = await db.execute({
    sql: `UPDATE users SET password_hash = ?, password_salt = ?, recovery_hash = ?
      WHERE nickname = ? AND recovery_hash = ? RETURNING *`,
    args: [hash, salt, hashRecoveryCode(recoveryCode), nick, hashRecoveryCode(code)],
  });
  if (!rows[0]) throw new AccountError("Неверный ник или код восстановления.");
  await db.execute({ sql: "DELETE FROM sessions WHERE user_id = ?", args: [rows[0].id] });
  return { account: toAccount(rows[0]), token: await createSession(rows[0].id), recoveryCode };
}

export async function renewRecoveryCode(token: string | undefined, currentPassword: string) {
  const user = await requireUser(token);
  await checkCurrentPassword(user, currentPassword);
  const recoveryCode = createRecoveryCode();
  const db = await getDb();
  const { rows } = await db.execute({
    sql: "UPDATE users SET recovery_hash = ? WHERE id = ? RETURNING *",
    args: [hashRecoveryCode(recoveryCode), user.id],
  });
  return { account: toAccount(rows[0]), recoveryCode };
}

export async function login(nickname: string, password: string, ip: string) {
  const nick = nickname.trim().slice(0, 16);
  await limitAttempts(`login:${ip}:${nick.toLowerCase()}`, 10, 15);
  const db = await getDb();
  const { rows } = await db.execute({ sql: "SELECT * FROM users WHERE nickname = ?", args: [nick] });
  const user = rows[0];
  const matches = await passwordMatches(
    password.slice(0, 64),
    user ? String(user.password_salt) : "none",
    user ? String(user.password_hash) : ""
  );
  if (!user || !matches) throw new AccountError("Неверный ник или пароль.", 401);
  return { account: toAccount(user), token: await createSession(user.id), recoveryCode: undefined };
}

export async function logout(token: string | undefined): Promise<void> {
  if (!token) return;
  const db = await getDb();
  await db.execute({ sql: "DELETE FROM sessions WHERE token = ?", args: [sha256(token)] });
}

export async function updateProfile(
  token: string | undefined,
  data: { discord: string; telegram: string; favoriteMode: string }
): Promise<Account> {
  const user = await requireUser(token);
  const mode = data.favoriteMode;
  if (mode && !(FAVORITE_MODES as readonly string[]).includes(mode)) throw new AccountError("Некорректный режим.");
  const db = await getDb();
  const { rows } = await db.execute({
    sql: "UPDATE users SET discord = ?, telegram = ?, favorite_mode = ? WHERE id = ? RETURNING *",
    args: [data.discord.trim().slice(0, 64) || null, data.telegram.trim().slice(0, 64) || null, mode || null, user.id],
  });
  return toAccount(rows[0]);
}

export async function saveFortune(token: string | undefined, index: unknown): Promise<Account> {
  const user = await requireUser(token);
  if (typeof index !== "number" || !fortunes[index]) throw new AccountError("Некорректное предсказание.");
  const db = await getDb();
  const { rows } = await db.execute({
    sql: "UPDATE users SET fortune = ?, fortune_at = datetime('now') WHERE id = ? RETURNING *",
    args: [index, user.id],
  });
  return toAccount(rows[0]);
}

export async function changePassword(
  token: string | undefined,
  currentPassword: string,
  newPassword: string
): Promise<Account> {
  const user = await requireUser(token);
  checkPassword(newPassword);
  await checkCurrentPassword(user, currentPassword);
  const db = await getDb();
  const salt = randomBytes(16).toString("hex");
  const hash = await hashPassword(newPassword, salt);
  await db.batch(
    [
      { sql: "UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?", args: [hash, salt, user.id] },
      { sql: "DELETE FROM sessions WHERE user_id = ? AND token <> ?", args: [user.id, sha256(token ?? "")] },
    ],
    "write"
  );
  return toAccount(user);
}
