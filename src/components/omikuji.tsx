"use client";

import { useEffect, useRef, useState } from "react";

const fortunes = [
  { kanji: "大吉", name: "Великая удача", text: "Алмазы сами идут в руки. Лучший день, чтобы начать большую стройку или рейд." },
  { kanji: "中吉", name: "Хорошая удача", text: "Клан рядом, броня цела. Рискуй, но держи при себе тотем." },
  { kanji: "小吉", name: "Малая удача", text: "Копай терпеливо: до хорошей жилы осталось несколько блоков." },
  { kanji: "吉", name: "Удача", text: "Новый союзник окажется полезнее нового меча. Загляни в чат." },
  { kanji: "末吉", name: "Удача впереди", text: "Сегодня лучше укрепить базу. Всё, что построишь, пригодится завтра." },
];

export function Omikuji() {
  const [index, setIndex] = useState<number | null>(null);
  const [shaking, setShaking] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  function draw() {
    if (shaking) return;
    setShaking(true);
    timer.current = setTimeout(() => {
      setIndex((prev) => {
        if (prev === null) return Math.floor(Math.random() * fortunes.length);
        const step = 1 + Math.floor(Math.random() * (fortunes.length - 1));
        return (prev + step) % fortunes.length;
      });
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
