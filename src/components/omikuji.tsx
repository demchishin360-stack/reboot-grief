"use client";

import { useEffect, useRef, useState } from "react";
import { fortunes } from "@/lib/fortunes";
import { accountAction, useAccount } from "./use-account";

export function Omikuji() {
  const { account } = useAccount();
  const [index, setIndex] = useState<number | null>(null);
  const [shaking, setShaking] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  useEffect(() => {
    if (window.location.hash !== "#omikuji") return;
    const show = () => {
      document.getElementById("omikuji")?.scrollIntoView({ behavior: "instant", block: "start" });
    };
    show();
    const observer = new ResizeObserver(show);
    const events = ["wheel", "touchstart", "pointerdown", "keydown"];
    const stop = () => {
      observer.disconnect();
      clearTimeout(timeout);
      for (const name of events) window.removeEventListener(name, stop);
    };
    const timeout = setTimeout(stop, 2000);
    for (const name of events) window.addEventListener(name, stop, { passive: true });
    observer.observe(document.body);
    return stop;
  }, []);

  function draw() {
    if (shaking) return;
    setShaking(true);
    timer.current = setTimeout(() => {
      const next =
        index === null
          ? Math.floor(Math.random() * fortunes.length)
          : (index + 1 + Math.floor(Math.random() * (fortunes.length - 1))) % fortunes.length;
      setIndex(next);
      if (account) void accountAction("fortune", { index: next });
      setShaking(false);
    }, 800);
  }

  const fortune = index === null ? null : fortunes[index];

  return (
    <div className="omikuji">
      <div className="omikuji-copy">
        <h2 className="display omikuji-title">
          УЗНАЙ СВОЮ <span className="text-accent">УДАЧУ</span>
        </h2>
        <p className="section-desc">
          В Японии на Новый год идут в храм и тянут омикудзи — бумажку с
          предсказанием. Вытяни свою перед первым заходом.
        </p>
        <button className="btn btn-primary omikuji-button" type="button" onClick={draw} aria-disabled={shaking}>
          {fortune ? "Тянуть ещё раз" : "Вытянуть омикудзи"}
        </button>
      </div>
      <div className={`omikuji-slip${shaking ? " shaking" : ""}`} aria-live="polite">
        <span className="omikuji-kanji jp" lang="ja">
          {fortune ? fortune.kanji : "御籤"}
        </span>
        <div className="omikuji-result">
          <p className="omikuji-name">{fortune ? fortune.name : "Омикудзи"}</p>
          <p className="omikuji-text">
            {fortune ? fortune.text : "Твоё предсказание на 2027 год ещё свёрнуто."}
          </p>
        </div>
      </div>
    </div>
  );
}
