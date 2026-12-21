"use client";

import { useEffect, useState } from "react";
import { SERVER_ADDRESS, type ServerStatus } from "@/lib/server-config";

type Listener = (s: ServerStatus) => void;
let current: ServerStatus | null = null;
const listeners = new Set<Listener>();
let started = false;

function notify(s: ServerStatus) {
  current = s;
  for (const l of listeners) l(s);
}

async function load() {
  try {
    const res = await fetch("/api/status", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as ServerStatus;
    notify(data);
  } catch {
    /* keep previous */
  }
}

function ensurePolling(initial: ServerStatus) {
  if (!current) current = initial;
  if (started || typeof window === "undefined") return;
  started = true;
  void load();
  setInterval(load, 5000);
  window.addEventListener("focus", () => void load());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void load();
  });
}

function useStatus(initial: ServerStatus): ServerStatus {
  const [status, setStatus] = useState<ServerStatus>(current ?? initial);
  useEffect(() => {
    ensurePolling(initial);
    const l: Listener = (s) => setStatus(s);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, [initial]);
  return status;
}

function formatCount(n: number): string {
  return n.toLocaleString("ru-RU");
}

export function HeroStatus({ initial }: { initial: ServerStatus }) {
  const s = useStatus(initial);
  return (
    <div className="server-pill">
      <span className={`server-dot${s.online ? "" : " offline"}`} />
      <span className={`server-label${s.online ? "" : " offline"}`}>
        {s.online ? "РћРЅР»Р°Р№РЅ" : "РћС„Р»Р°Р№РЅ"}
      </span>
      <span className="server-ip">{SERVER_ADDRESS}</span>
      <span className="server-count">
        {s.online ? `${formatCount(s.players)} РёРіСЂРѕРєРѕРІ` : "РЅРµС‚ РґР°РЅРЅС‹С…"}
      </span>
    </div>
  );
}

export function StatOnlineValue({ initial }: { initial: ServerStatus }) {
  const s = useStatus(initial);
  if (!s.online) return <>{current ? "вЂ”" : "..."}</>;
  return <>{formatCount(s.players)}</>;
}

export function ModeOnline({
  initial,
  modeId,
  fallback,
}: {
  initial: ServerStatus;
  modeId: string;
  fallback: string;
}) {
  const s = useStatus(initial);
  const mode = s.modes.find((m) => m.id === modeId);
  const perMode = mode && typeof mode.online === "number";
  return (
    <span className="mode-online">
      <span className={`server-dot small${s.online ? "" : " offline"}`} />
      {perMode ? formatCount(mode.online as number) : s.online ? "РѕРЅР»Р°Р№РЅ" : fallback}
    </span>
  );
}

export function CopyIpButton({
  className,
  label,
}: {
  className: string;
  label: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className={className}
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(SERVER_ADDRESS);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        } catch {
          const ta = document.createElement("textarea");
          ta.value = SERVER_ADDRESS;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          document.body.removeChild(ta);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        }
      }}
    >
      <span className="btn-icon">{copied ? "вњ“" : "в§‰"}</span> {copied ? "РЎРєРѕРїРёСЂРѕРІР°РЅРѕ" : label}
    </button>
  );
}

