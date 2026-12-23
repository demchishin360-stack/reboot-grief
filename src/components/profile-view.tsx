"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { FAVORITE_MODES, type Account } from "@/lib/account-types";
import { fortunes } from "@/lib/fortunes";
import { accountAction, hideRecoveryCode, loadAccount, useAccount } from "./use-account";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
}

function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function run(action: string, body?: object): Promise<boolean> {
    if (busy) return false;
    setBusy(true);
    setError(null);
    setDone(false);
    const failure = await accountAction(action, body);
    setBusy(false);
    setError(failure);
    setDone(!failure);
    return !failure;
  }

  function reset() {
    setError(null);
    setDone(false);
  }

  return { busy, error, done, run, reset };
}

function values(event: FormEvent<HTMLFormElement>): Record<string, string> {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
}

type AuthMode = "login" | "register" | "recover";

const submitLabels: Record<AuthMode, string> = {
  login: "Войти",
  register: "Создать аккаунт",
  recover: "Сменить пароль и войти",
};

function AuthForm() {
  const [mode, setMode] = useState<AuthMode>("login");
  const { busy, error, run, reset } = useAction();
  const isLogin = mode === "login";

  function choose(next: AuthMode) {
    setMode(next);
    reset();
  }

  return (
    <div className="account-auth">
      <h1 className="display section-title account-title">
        ТВОЙ <span className="text-accent">ПРОФИЛЬ</span>
      </h1>
      <div className="card account-card">
        <div className="account-tabs">
          <button
            className={`account-tab${isLogin ? " active" : ""}`}
            type="button"
            aria-pressed={isLogin}
            onClick={() => choose("login")}
          >
            Вход
          </button>
          <button
            className={`account-tab${mode === "register" ? " active" : ""}`}
            type="button"
            aria-pressed={mode === "register"}
            onClick={() => choose("register")}
          >
            Регистрация
          </button>
        </div>
        {error && <p className="account-error" role="alert">{error}</p>}
        <form className="account-form" onSubmit={(event) => void run(mode, values(event))}>
          <label className="field">
            <span className="field-label">Ник в Minecraft</span>
            <input
              className="field-input"
              name="nickname"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              minLength={3}
              maxLength={16}
              pattern="[A-Za-z0-9_]+"
              title="Латинские буквы, цифры и _"
            />
          </label>
          {mode === "recover" && (
            <label className="field">
              <span className="field-label">Код восстановления</span>
              <input
                className="field-input"
                name="code"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="XXXX-XXXX-XXXX-XXXX"
                required
                maxLength={64}
              />
            </label>
          )}
          <label className="field">
            <span className="field-label">
              {isLogin ? "Пароль" : mode === "recover" ? "Новый пароль, от 8 символов" : "Пароль, от 8 символов"}
            </span>
            <input
              key={mode}
              className="field-input"
              name="password"
              type="password"
              autoComplete={isLogin ? "current-password" : "new-password"}
              required
              minLength={isLogin ? undefined : 8}
              maxLength={64}
            />
          </label>
          <button className="btn btn-primary" type="submit" aria-disabled={busy}>
            {busy ? "Секунду..." : submitLabels[mode]}
          </button>
          {isLogin && (
            <button className="account-link" type="button" onClick={() => choose("recover")}>
              Забыл пароль?
            </button>
          )}
          <p className="account-muted">
            {mode === "recover"
              ? "Код показывался при регистрации или в профиле. После смены пароля ты получишь новый, а старый перестанет работать."
              : "Аккаунт сайта не связан с командой /register на сервере. Придумай для него отдельный пароль."}
          </p>
        </form>
      </div>
    </div>
  );
}

function Avatar({ nickname }: { nickname: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className="profile-avatar profile-avatar-letter" aria-hidden="true">
        {nickname[0].toUpperCase()}
      </span>
    );
  }
  return (
    <img
      className="profile-avatar"
      src={`https://mc-heads.net/avatar/${encodeURIComponent(nickname)}/72`}
      alt=""
      width={72}
      height={72}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}

function Settings({ account }: { account: Account }) {
  const { busy, error, done, run, reset } = useAction();
  const [form, setForm] = useState({
    discord: account.discord ?? "",
    telegram: account.telegram ?? "",
    favoriteMode: account.favoriteMode ?? "",
  });

  function change(name: keyof typeof form, value: string) {
    setForm((previous) => ({ ...previous, [name]: value }));
    reset();
  }

  return (
    <section className="card account-card">
      <h2 className="profile-block-title">Настройки</h2>
      <form
        className="account-form"
        onSubmit={(event) => {
          event.preventDefault();
          void run("profile", form);
        }}
      >
        <label className="field">
          <span className="field-label">Discord</span>
          <input
            className="field-input"
            maxLength={64}
            value={form.discord}
            onChange={(event) => change("discord", event.target.value)}
          />
        </label>
        <label className="field">
          <span className="field-label">Telegram</span>
          <input
            className="field-input"
            maxLength={64}
            placeholder="@username"
            value={form.telegram}
            onChange={(event) => change("telegram", event.target.value)}
          />
        </label>
        <label className="field">
          <span className="field-label">Любимый режим</span>
          <select
            className="field-input"
            value={form.favoriteMode}
            onChange={(event) => change("favoriteMode", event.target.value)}
          >
            <option value="">Не выбран</option>
            {FAVORITE_MODES.map((mode) => (
              <option key={mode}>{mode}</option>
            ))}
          </select>
        </label>
        {error && <p className="account-error" role="alert">{error}</p>}
        {done && <p className="account-success" role="status">Настройки сохранены.</p>}
        <button className="btn btn-primary" type="submit" aria-disabled={busy}>
          {busy ? "Сохраняем..." : "Сохранить"}
        </button>
      </form>
    </section>
  );
}

function PasswordForm({ nickname }: { nickname: string }) {
  const { busy, error, done, run } = useAction();

  async function submit(event: FormEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    if (await run("password", values(event))) form.reset();
  }

  return (
    <section className="card account-card">
      <h2 className="profile-block-title">Смена пароля</h2>
      <form className="account-form" onSubmit={(event) => void submit(event)}>
        <input type="hidden" autoComplete="username" value={nickname} readOnly />
        <label className="field">
          <span className="field-label">Текущий пароль</span>
          <input
            className="field-input"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            required
            maxLength={64}
          />
        </label>
        <label className="field">
          <span className="field-label">Новый пароль, от 8 символов</span>
          <input
            className="field-input"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={64}
          />
        </label>
        {error && <p className="account-error" role="alert">{error}</p>}
        {done && (
          <p className="account-success" role="status">Пароль изменён. На других устройствах нужно войти заново.</p>
        )}
        <button className="btn btn-secondary" type="submit" aria-disabled={busy}>
          {busy ? "Меняем..." : "Сменить пароль"}
        </button>
      </form>
    </section>
  );
}

function RecoveryNotice({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="card account-card recovery-notice" role="status">
      <h2 className="profile-block-title">Сохрани код восстановления</h2>
      <p className="promo-code">{code}</p>
      <p className="account-muted">
        Он вернёт доступ, если забудешь пароль. Мы показываем его один раз. Запиши его и никому не отправляй.
      </p>
      <div className="recovery-actions">
        <button className="btn btn-primary btn-small" type="button" onClick={() => void copy()}>
          {copied ? "Скопировано" : "Скопировать"}
        </button>
        <button className="btn btn-secondary btn-small" type="button" onClick={hideRecoveryCode}>
          Я сохранил код
        </button>
      </div>
    </section>
  );
}

function RecoveryForm({ hasCode }: { hasCode: boolean }) {
  const { busy, error, done, run } = useAction();

  async function submit(event: FormEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    if (await run("recovery-code", values(event))) {
      form.reset();
      window.scrollTo({ top: 0 });
    }
  }

  return (
    <section className="card account-card">
      <h2 className="profile-block-title">Код восстановления</h2>
      <form className="account-form" onSubmit={(event) => void submit(event)}>
        <p className="account-muted">
          {hasCode
            ? "Код уже создан. Если потерял его, создай новый: старый перестанет работать."
            : "Кода ещё нет. Создай его, чтобы вернуть доступ, если забудешь пароль."}
        </p>
        <label className="field">
          <span className="field-label">Текущий пароль</span>
          <input
            className="field-input"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            required
            maxLength={64}
          />
        </label>
        {error && <p className="account-error" role="alert">{error}</p>}
        {done && <p className="account-success" role="status">Новый код создан, он показан вверху страницы.</p>}
        <button className="btn btn-secondary" type="submit" aria-disabled={busy}>
          {busy ? "Создаём..." : hasCode ? "Создать новый код" : "Создать код"}
        </button>
      </form>
    </section>
  );
}

function Profile({ account }: { account: Account }) {
  const { busy, error, run } = useAction();
  const fortune = account.fortune && fortunes[account.fortune.index];

  return (
    <div className="account-layout">
      <div className="profile-stack">
        <section className="card account-card">
          <div className="account-profile-head">
            <div className="profile-identity">
              <Avatar key={account.nickname} nickname={account.nickname} />
              <div>
                <h1 className="account-nick">{account.nickname}</h1>
                <p className="profile-sub">На сайте с {formatDate(account.createdAt)}</p>
              </div>
            </div>
            <button
              className="btn btn-secondary btn-small"
              type="button"
              aria-disabled={busy}
              onClick={() => void run("logout")}
            >
              Выйти
            </button>
          </div>
          {error && <p className="account-error" role="alert">{error}</p>}
          {account.promoCode && (
            <div className="promo-box">
              <p className="account-label">Промокод первого игрока</p>
              <p className="promo-code">{account.promoCode}</p>
              <p className="promo-note">Он достался только тебе. Не показывай его другим.</p>
            </div>
          )}
          <h2 className="profile-block-title">Значки</h2>
          <div className="badges-grid">
            {account.badges.map((badge) => (
              <div className={`badge-item ${badge.earned ? "earned" : "locked"}`} key={badge.id}>
                <span className="badge-icon jp" lang="ja" aria-hidden="true">{badge.icon}</span>
                <div>
                  <div className="badge-name">{badge.name}</div>
                  <div className="badge-desc">{badge.earned ? "Получен" : badge.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card account-card">
          <h2 className="profile-block-title">Последнее омикудзи</h2>
          {fortune && account.fortune ? (
            <div className="profile-fortune">
              <span className="profile-fortune-kanji jp" lang="ja">{fortune.kanji}</span>
              <div>
                <div className="badge-name">{fortune.name}</div>
                <p className="account-muted">{fortune.text}</p>
                <p className="profile-sub">{formatDate(account.fortune.drawnAt)}</p>
              </div>
            </div>
          ) : (
            <p className="account-muted">Ты ещё не тянул предсказание.</p>
          )}
          <Link className="btn btn-secondary btn-small profile-fortune-link" href="/#omikuji">
            {fortune ? "Тянуть ещё раз" : "Вытянуть омикудзи"}
          </Link>
        </section>
      </div>
      <div className="profile-stack">
        <Settings account={account} />
        <PasswordForm nickname={account.nickname} />
        <RecoveryForm hasCode={account.hasRecoveryCode} />
      </div>
    </div>
  );
}

export function ProfileView() {
  const { status, account, error, recoveryCode } = useAccount();
  if (account) {
    return (
      <>
        {recoveryCode && <RecoveryNotice key={recoveryCode} code={recoveryCode} />}
        <Profile key={account.nickname} account={account} />
      </>
    );
  }
  if (status === "ready") return <AuthForm />;
  return (
    <div className="account-auth">
      <div className="card account-card" aria-live="polite">
        <p className="account-muted">{status === "failed" ? error : "Загружаем профиль..."}</p>
        {status === "failed" && (
          <button className="btn btn-secondary btn-small account-retry" type="button" onClick={() => void loadAccount()}>
            Повторить
          </button>
        )}
      </div>
    </div>
  );
}
