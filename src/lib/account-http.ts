import { NextResponse } from "next/server";
import type { Account, AccountResponse } from "./account-types";
import { AccountError } from "./auth";
import { DatabaseNotConfigured } from "./db";

export const SESSION_COOKIE = "rg_session";

export function accountJson(account: Account | null, recoveryCode?: string) {
  return NextResponse.json<AccountResponse>({ account, recoveryCode }, { headers: { "Cache-Control": "no-store" } });
}

export function accountFailure(error: unknown) {
  let message = "Что-то сломалось. Попробуй ещё раз.";
  let status = 500;
  if (error instanceof AccountError) {
    message = error.message;
    status = error.status;
  } else if (error instanceof DatabaseNotConfigured) {
    message = "Аккаунты пока не подключены. Загляни позже.";
    status = 503;
  } else {
    console.error(error);
  }
  return NextResponse.json<AccountResponse>(
    { account: null, error: message },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}
