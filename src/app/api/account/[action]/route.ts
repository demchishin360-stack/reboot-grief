import type { NextRequest } from "next/server";
import { accountFailure, accountJson, SESSION_COOKIE } from "@/lib/account-http";
import {
  AccountError,
  changePassword,
  login,
  logout,
  recover,
  register,
  renewRecoveryCode,
  saveFortune,
  SESSION_DAYS,
  updateProfile,
} from "@/lib/auth";

function sameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

async function readBody(request: NextRequest): Promise<Record<string, unknown>> {
  const body: unknown = await request.json().catch(() => null);
  return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
}

function field(body: Record<string, unknown>, name: string): string {
  const value = body[name];
  return typeof value === "string" ? value : "";
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ action: string }> }) {
  try {
    if (!sameOrigin(request)) throw new AccountError("Запрос отклонён.", 403);
    const { action } = await params;
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    const body = await readBody(request);

    switch (action) {
      case "register":
      case "login":
      case "recover": {
        const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
        const nickname = field(body, "nickname");
        const password = field(body, "password");
        const result =
          action === "recover"
            ? await recover(nickname, field(body, "code"), password, ip)
            : await (action === "register" ? register : login)(nickname, password, ip);
        const response = accountJson(result.account, result.recoveryCode);
        response.cookies.set(SESSION_COOKIE, result.token, {
          httpOnly: true,
          sameSite: "lax",
          secure: Boolean(process.env.VERCEL),
          path: "/",
          maxAge: SESSION_DAYS * 24 * 60 * 60,
        });
        return response;
      }
      case "logout": {
        await logout(token);
        const response = accountJson(null);
        response.cookies.delete(SESSION_COOKIE);
        return response;
      }
      case "profile":
        return accountJson(
          await updateProfile(token, {
            discord: field(body, "discord"),
            telegram: field(body, "telegram"),
            favoriteMode: field(body, "favoriteMode"),
          })
        );
      case "password":
        return accountJson(await changePassword(token, field(body, "currentPassword"), field(body, "newPassword")));
      case "recovery-code": {
        const result = await renewRecoveryCode(token, field(body, "currentPassword"));
        return accountJson(result.account, result.recoveryCode);
      }
      case "fortune":
        return accountJson(await saveFortune(token, body.index));
      default:
        throw new AccountError("Не найдено.", 404);
    }
  } catch (error) {
    return accountFailure(error);
  }
}
