import { getServerStatus } from "@/lib/status";
import { SERVER_ADDRESS } from "@/lib/server-config";
import { CopyIpButton, HeroStatus, ModeOnline, StatOnlineValue } from "@/components/live-status";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const modes = [
  {
    id: "grief",
    tag: "PVP / Выживание",
    title: "ГРИФ",
    desc: "Классическое выживание с рейдами, захватом территорий и экономикой. Строй, развивайся и доминируй.",
    href: "https://t.me/BalaganReizeka",
    fallback: "—",
    color: "#f0c44c",
  },
  {
    id: "anarchy",
    tag: "Хардкор",
    title: "АНАРХИЯ",
    desc: "Никаких правил. Полная свобода, хардкорные бои и настоящий хаос для тех, кто не боится риска.",
    href: "https://t.me/BalaganReizeka",
    fallback: "—",
    color: "#ff7a5c",
  },
  {
    id: "duels",
    tag: "Мини-игры",
    title: "DUELS",
    desc: "Честные дуэли, рейтинги и турниры. Докажи, что ты лучший боец на сервере.",
    href: "https://t.me/BalaganReizeka",
    fallback: "Скоро будет!",
    color: "#7aa7ff",
  },
] as const;

const steps = [
  {
    num: "01",
    title: "Скачай лаунчер",
    desc: "Загрузи любой лаунчер для Minecraft Java Edition, например TLauncher. Лицензия для игры не нужна.",
  },
  {
    num: "02",
    title: "Добавь сервер",
    desc: "Запусти Minecraft версии 1.16.5–1.21.11 и добавь наш IP в список серверов.",
  },
  {
    num: "03",
    title: "Заходи и играй",
    desc: "Подключайся к серверу, зарегистрируйся командой /register и начни приключение.",
  },
];

const features = [
  { icon: "⚔️", title: "Честный PvP", desc: "Сбалансированная боевая система без донатного имбаланса." },
  { icon: "🛡️", title: "Защита от читеров", desc: "Современный античит и активная модерация 24/7." },
  { icon: "💎", title: "Честный донат", desc: "Привилегии дают комфорт, но не ломают баланс игры." },
  { icon: "🎉", title: "Ивенты", desc: "Регулярные турниры, конкурсы и сезонные события с призами." },
];

const news = [
  {
    date: "21 дек 2026",
    title: "Запущен сервер",
    desc: "Сегодня сервер впервые открыт. Следите за новостями, чтобы не пропустить изменения.",
  },
];

export default async function Home() {
  const initial = await getServerStatus();

  const stats = [
    { key: "online", value: <StatOnlineValue initial={initial} />, label: "Игроков онлайн" },
    { key: "uptime", value: "24/7", label: "Стабильная работа" },
    { key: "years", value: "1 месяц", label: "Серверу доверяют" },
    { key: "lags", value: "0%", label: "Лагов" },
  ] as const;

  return (
    <div className="page">
      <header className="header">
        <div className="container header-inner">
          <a className="logo" href="#">
            <span className="logo-mark">RG</span>
            <span className="logo-text">
              REBOOT<span className="logo-accent">GRIEF</span>
            </span>
          </a>
          <nav className="nav">
            <a href="#modes">Режимы</a>
            <a href="#start">Как начать</a>
            <a href="#features">Почему мы</a>
            <a href="#news">Новости</a>
            <a href="#contacts">Контакты</a>
          </nav>
          <a className="btn btn-primary btn-small" href="/profile">
            Профиль
          </a>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-glow hero-glow-left" />
          <div className="hero-glow hero-glow-right" />
          <div className="container hero-inner">
            <p className="season-badge">
              <span className="season-badge-icon" aria-hidden="true">❄</span>
              Зимний сезон
            </p>
            <h1 className="display hero-title">
              ТВОЙ МИР.
              <br />
              <span className="hero-title-accent">ТВОИ ПРАВИЛА.</span>
            </h1>
            <p className="hero-lead">
              RebootGrief — сервер, где каждый день — новое приключение. Выживай,
              строй империи, сражайся с игроками и стань легендой.
            </p>
            <div className="hero-actions">
              <a className="btn btn-primary" href="#start">
                <span className="btn-icon">▶</span> Начать играть
              </a>
              <CopyIpButton className="btn btn-secondary" label="Скопировать IP" />
            </div>
            <div className="hero-server">
              <HeroStatus initial={initial} />
            </div>
          </div>
          <div className="hero-garland" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>
        </section>

        <section className="stats">
          <div className="container stats-grid">
            {stats.map((s) => (
              <div className="stat" key={s.key}>
                <div className="stat-value">{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="section" id="modes">
          <div className="container">
            <div className="section-head">
              <div>
                <p className="section-label">Режимы игры</p>
                <h2 className="display section-title">
                  ВЫБЕРИ СВОЙ <span className="text-accent">ПУТЬ</span>
                </h2>
                <p className="section-desc">
                  Три уникальных режима на одном сервере. Переключайся в любой
                  момент и играй так, как нравится тебе.
                </p>
              </div>
            </div>
            <div className="modes-grid">
              {modes.map((m) => (
                <article className="card mode-card" key={m.title}>
                  <div className="mode-top">
                    <span className="mode-tag" style={{ color: m.color }}>
                      <span className="mode-tag-dot" style={{ background: m.color }} />
                      {m.tag}
                    </span>
                    {m.id === "duels" ? (
                      <span className="mode-online">{m.fallback}</span>
                    ) : (
                      <ModeOnline initial={initial} modeId={m.id} fallback={m.fallback} />
                    )}
                  </div>
                  <h3 className="display mode-title">{m.title}</h3>
                  <p className="mode-desc">{m.desc}</p>
                  <div className="mode-footer">
                    <a className="mode-link" href={m.href} target="_blank" rel="noreferrer">
                      Подробнее →
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section section-alt" id="start">
          <div className="container start-layout">
            <div className="start-left">
              <p className="section-label">Как начать</p>
              <h2 className="display section-title">
                ЗАЙТИ ПРОЩЕ,
                <br />
                <span className="text-accent">ЧЕМ КАЖЕТСЯ</span>
              </h2>
              <p className="section-desc">
                Три простых шага отделяют тебя от игры. Никаких сложных
                настроек и модов — просто зайди и играй.
              </p>
              <div className="ip-box">
                <div>
                  <div className="ip-label">IP адрес сервера</div>
                  <div className="ip-value">{SERVER_ADDRESS}</div>
                </div>
                <CopyIpButton className="btn btn-primary btn-small" label="Скопировать" />
              </div>
            </div>
            <div className="steps">
              {steps.map((s) => (
                <div className="step" key={s.num}>
                  <div className="step-num">{s.num}</div>
                  <div>
                    <h3 className="step-title">{s.title}</h3>
                    <p className="step-desc">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="features">
          <div className="container">
            <div className="section-head center">
              <p className="section-label">Почему мы</p>
              <h2 className="display section-title">
                СДЕЛАНО ДЛЯ <span className="text-accent">ИГРОКОВ</span>
              </h2>
              <p className="section-desc">
                Мы строим сервер, на котором самим хотелось бы играть каждый
                день.
              </p>
            </div>
            <div className="features-grid">
              {features.map((f) => (
                <article className="card feature-card" key={f.title}>
                  <div className="feature-icon">{f.icon}</div>
                  <h3 className="feature-title">{f.title}</h3>
                  <p className="feature-desc">{f.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section section-alt" id="news">
          <div className="container">
            <div className="section-head row">
              <div>
                <p className="section-label">Новости</p>
                <h2 className="display section-title">
                  ПОСЛЕДНИЕ <span className="text-accent">СОБЫТИЯ</span>
                </h2>
              </div>
              <a className="all-link" href="#">
                Все новости →
              </a>
            </div>
            <div className="news-grid">
              {news.map((n) => (
                <article className="card news-card" key={n.title}>
                  <div className="news-date">{n.date}</div>
                  <h3 className="news-title">{n.title}</h3>
                  <p className="news-desc">{n.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="contacts">
          <div className="container">
            <div className="section-head center">
              <p className="section-label">Контакты</p>
              <h2 className="display section-title">
                ОСТАВАЙСЯ <span className="text-accent">С НАМИ</span>
              </h2>
              <p className="section-desc">
                Новости сервера и ответы на твои вопросы — в нашем Telegram.
              </p>
            </div>
            <div className="contacts-grid">
              <a
                className="card contact-card"
                href="https://t.me/BalaganReizeka"
                target="_blank"
                rel="noreferrer"
              >
                <div className="contact-icon">TG</div>
                <div className="contact-body">
                  <h3 className="contact-title">Telegram-канал</h3>
                  <p className="contact-value">@BalaganReizeka</p>
                  <p className="contact-desc">Новости, ивенты и розыгрыши.</p>
                </div>
              </a>
              <a
                className="card contact-card"
                href="https://t.me/hdythdke"
                target="_blank"
                rel="noreferrer"
              >
                <div className="contact-icon">✉</div>
                <div className="contact-body">
                  <h3 className="contact-title">Прямая связь</h3>
                  <p className="contact-value">@hdythdke</p>
                  <p className="contact-desc">Вопросы по серверу и сотрудничеству.</p>
                </div>
              </a>
            </div>
          </div>
        </section>

        <section className="cta">
          <div className="container cta-inner">
            <div>
              <p className="cta-kicker">Встречай Новый год на RebootGrief</p>
              <h2 className="display cta-title">ГОТОВ НАЧАТЬ?</h2>
              <p className="cta-desc">
                Присоединяйся к тысячам игроков прямо сейчас. Первый вход займёт
                меньше минуты.
              </p>
            </div>
            <a className="btn btn-primary btn-large" href="#start">
              Играть бесплатно
            </a>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <div className="logo">
              <span className="logo-mark">RG</span>
              <span className="logo-text">
                REBOOT<span className="logo-accent">GRIEF</span>
              </span>
            </div>
            <p className="footer-copy">© 2026 RebootGrief. Не связан с Mojang AB.</p>
            <p className="footer-note">С Новым годом!</p>
          </div>
          <div className="footer-links">
            <a href="https://t.me/BalaganReizeka" target="_blank" rel="noreferrer">Telegram</a>
            <a href="https://t.me/hdythdke" target="_blank" rel="noreferrer">Прямая связь</a>
            <a href="#contacts">Контакты</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

