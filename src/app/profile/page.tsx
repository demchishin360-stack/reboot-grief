import type { Metadata } from "next";
import { ProfileView } from "@/components/profile-view";

export const metadata: Metadata = {
  title: "Профиль — RebootGrief",
  description: "Вход, регистрация и настройки аккаунта RebootGrief.",
};

export default function ProfilePage() {
  return (
    <div className="page">
      <header className="header">
        <div className="container header-inner">
          <a className="logo" href="/">
            <span className="logo-mark">RG</span>
            <span className="logo-text">
              REBOOT<span className="logo-accent">GRIEF</span>
            </span>
          </a>
          <a className="btn btn-secondary btn-small" href="/">
            На главную
          </a>
        </div>
      </header>
      <main className="account-main">
        <div className="container">
          <ProfileView />
        </div>
      </main>
    </div>
  );
}
