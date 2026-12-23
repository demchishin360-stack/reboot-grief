import type { NextRequest } from "next/server";
import { accountFailure, accountJson, SESSION_COOKIE } from "@/lib/account-http";
import { getAccount } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    return accountJson(await getAccount(request.cookies.get(SESSION_COOKIE)?.value));
  } catch (error) {
    return accountFailure(error);
  }
}
