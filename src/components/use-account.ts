"use client";

import { useEffect, useState } from "react";
import type { Account, AccountResponse } from "@/lib/account-types";

export const ACCOUNTS_ORIGIN = process.env.NEXT_PUBLIC_ACCOUNTS_ORIGIN ?? "";

type AccountState = { status: "loading" | "ready" | "failed"; account: Account | null; error: string | null };

let state: AccountState = { status: "loading", account: null, error: null };
let started = false;
const listeners = new Set<(next: AccountState) => void>();

function publish(next: AccountState) {
  state = next;
  for (const listener of listeners) listener(next);
}

export async function loadAccount() {
  publish({ status: "loading", account: null, error: null });
  try {
    const response = await fetch("/api/account", { cache: "no-store" });
    const data = (await response.json()) as AccountResponse;
    if (!response.ok) throw new Error(data.error);
    publish({ status: "ready", account: data.account, error: null });
  } catch (error) {
    const known = error instanceof Error && !(error instanceof SyntaxError) && !(error instanceof TypeError);
    publish({
      status: "failed",
      account: null,
      error: (known && error.message) || "Не удалось загрузить профиль. Проверь интернет.",
    });
  }
}

export async function accountAction(action: string, body: object = {}): Promise<string | null> {
  try {
    const response = await fetch(`/api/account/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await response.json()) as AccountResponse;
    if (response.ok || response.status === 401) {
      if (response.ok || action !== "login") publish({ status: "ready", account: data.account, error: null });
    }
    return response.ok ? null : (data.error ?? "Что-то сломалось. Попробуй ещё раз.");
  } catch {
    return "Нет связи с сайтом. Попробуй ещё раз.";
  }
}

export function useAccount(): AccountState {
  const [value, setValue] = useState(state);
  useEffect(() => {
    listeners.add(setValue);
    setValue(state);
    if (!started && !ACCOUNTS_ORIGIN) {
      started = true;
      void loadAccount();
    }
    return () => {
      listeners.delete(setValue);
    };
  }, []);
  return value;
}
