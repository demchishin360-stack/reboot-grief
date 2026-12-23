"use client";

import { ACCOUNTS_ORIGIN, useAccount } from "./use-account";

export function AccountButton() {
  const { status, account } = useAccount();
  const label = account ? account.nickname : status === "ready" ? "Войти" : "Профиль";
  return (
    <a className="btn btn-primary btn-small account-button" href={`${ACCOUNTS_ORIGIN}/profile`}>
      <span className="account-button-label">{label}</span>
    </a>
  );
}
