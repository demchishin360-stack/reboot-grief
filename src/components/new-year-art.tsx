import type { CSSProperties } from "react";
import { PixelGrid, noise } from "@/lib/pixel-grid";

const RED = "#c9432e";
const RED_DARK = "#93301f";
const CREAM = "#f6ecd0";
const CREAM_SHADE = "#d9c99c";
const GOLD = "#f0c44c";
const GOLD_DARK = "#c89a1e";
const INK = "#1b1710";

function drawShide(g: PixelGrid, x: number, y: number) {
  g.rect(x, y, 3, 2, CREAM);
  g.rect(x + 1, y + 2, 3, 2, CREAM_SHADE);
  g.rect(x, y + 4, 3, 2, CREAM);
}

function drawKadomatsu(g: PixelGrid, x: number, ground: number) {
  const stalks = [
    { dx: 1, h: 17 },
    { dx: 4, h: 22 },
    { dx: 7, h: 14 },
  ];
  for (const { dx, h } of stalks) {
    g.rect(x + dx, ground - h, 2, h, "#8fa04a");
    g.rect(x + dx + 1, ground - h + 1, 1, h, "#66753a");
    g.set(x + dx, ground - h, CREAM);
    g.set(x + dx + 1, ground - h, null);
    g.rect(x + dx, ground - h + 6, 2, 1, "#4d5a2c");
  }
  for (let i = 0; i < 10; i++) {
    const h = 9 + Math.floor(noise(i, 3) * 4);
    g.rect(x + i, ground - h, 1, h, i % 2 ? "#3e4b2a" : "#526136");
  }
  g.rect(x, ground - 7, 10, 7, "#b98f3f");
  for (let i = 0; i < 10; i += 2) g.rect(x + i, ground - 7, 1, 7, "#96712e");
  g.rect(x, ground - 5, 10, 1, RED);
  g.rect(x + 4, ground - 6, 2, 3, CREAM);
}

function drawTorii(g: PixelGrid, cx: number, ground: number) {
  const top = ground - 50;
  for (let x = -26; x <= 26; x++) {
    const lift = Math.floor((x * x) / 210);
    g.rect(cx + x, top + 2 - lift, 1, 1, CREAM);
    g.rect(cx + x, top + 3 - lift, 1, 2, INK);
    if (Math.abs(x) <= 24) g.rect(cx + x, top + 5 - lift, 1, 3, RED);
  }
  g.rect(cx - 2, top + 8, 4, 6, INK);
  g.rect(cx - 1, top + 9, 2, 4, GOLD);
  g.rect(cx - 21, top + 14, 43, 4, RED);
  g.rect(cx - 21, top + 17, 43, 1, RED_DARK);
  for (const px of [cx - 17, cx + 13]) {
    g.rect(px, top + 8, 5, 42, RED);
    g.rect(px + 4, top + 8, 1, 42, RED_DARK);
    g.rect(px - 1, ground - 5, 7, 5, INK);
  }
  for (let x = -12; x <= 12; x++) {
    const sag = 3 - Math.floor((x * x) / 50);
    for (let t = 0; t < 2; t++) {
      g.set(cx + x, top + 19 + sag + t, (x + t + 40) % 4 < 2 ? GOLD : GOLD_DARK);
    }
  }
  drawShide(g, cx - 9, top + 23);
  drawShide(g, cx - 2, top + 24);
  drawShide(g, cx + 6, top + 23);
}

const SHEEP = [
  "......wwwwwwwwwwww....",
  "wwww.wwwwwwwwwwwwwww..",
  "wwwwwwwwwwswwwwwswwww.",
  "wffwwwwswwwwwswwwwwww.",
  "ffffwwwwwwwwwwwwwswww.",
  "kfkfrwwwwswwwwwwwwwww.",
  "ffffrwwwwwwwswwwwwwws.",
  "fppfrwwswwwwwwwswwwws.",
  "ffffrwwwwwwwwwwwwwwss.",
  "..rrrwwwwwwwwwwwwwsss.",
  "..ggswwwwsswwwwwsssss.",
  "..ggsssssssssssssss...",
  "......fff......fff....",
  "......fff......fff....",
  "......fff......fff....",
  "......kkk......kkk....",
];

function buildScene() {
  const g = new PixelGrid(240, 120);
  const ground = 110;

  g.disc(194, 40, 27, "#33290f");
  g.disc(194, 40, 24, GOLD);
  g.disc(194, 40, 19, "#f5d06a");

  const peakX = 168;
  const peakY = 50;
  for (let h = 0; h < ground - peakY; h++) {
    const half = Math.round(5 + h * 0.95 + h * h * 0.014);
    for (let x = -half; x <= half; x++) {
      const px = peakX + x;
      const snowLine = 13 + Math.floor(noise(Math.floor(px / 3), 7) * 11);
      const lit = x > half * 0.1;
      let color = lit ? "#3a301b" : "#2a2315";
      if (h < snowLine) color = lit ? CREAM : CREAM_SHADE;
      if (h === 0 && Math.abs(x) % 4 === 1) continue;
      g.set(px, peakY + h, color);
    }
  }

  const clouds = [
    [140, 74, 26],
    [146, 77, 34],
    [214, 58, 22],
    [208, 61, 24],
    [100, 92, 40],
    [92, 95, 34],
  ];
  for (const [x, y, w] of clouds) {
    g.rect(x + 1, y, w - 2, 1, "#8a743a");
    g.rect(x, y + 1, w, 1, "#6b5a2e");
  }

  for (let x = 0; x < g.width; x++) {
    const block = Math.floor(x / 8);
    const drop = noise(block, 21) > 0.7 ? 1 : 0;
    const snow = 3 + Math.floor(noise(x, 5) * 2);
    for (let y = ground - 1 + drop; y < g.height; y++) {
      const depth = y - ground;
      let color = noise(x, y) > 0.78 ? "#3a2f1c" : "#2a2215";
      if (depth < snow) color = depth > 1 ? CREAM_SHADE : CREAM;
      g.set(x, y, color);
    }
  }

  drawTorii(g, 206, ground);
  drawKadomatsu(g, 171, ground);
  drawKadomatsu(g, 230, ground);
  g.sprite(195, ground - SHEEP.length, SHEEP, {
    w: CREAM,
    s: CREAM_SHADE,
    f: "#c39a72",
    k: "#2b2118",
    p: "#e7b9a3",
    r: RED,
    g: GOLD,
  });
  return g;
}

function buildRope() {
  const g = new PixelGrid(44, 17);
  for (let x = 0; x < g.width; x++) {
    const t = (x - 21.5) / 21.5;
    const y = Math.round(6 * (1 - t * t));
    for (let i = 0; i < 4; i++) {
      const twist = (x + i) % 4;
      g.set(x, y + i, twist === 0 ? "#8b6a1c" : twist === 1 ? GOLD_DARK : GOLD);
    }
  }
  drawShide(g, 10, 9);
  drawShide(g, 20, 10);
  drawShide(g, 30, 9);
  return g;
}

function buildLantern() {
  const g = new PixelGrid(14, 25);
  g.rect(6, 0, 2, 3, GOLD_DARK);
  g.rect(3, 3, 8, 2, INK);
  for (let y = 5; y < 19; y++) {
    const inset = y === 5 || y === 18 ? 1 : 0;
    g.rect(inset, y, 14 - inset * 2, 1, y % 3 === 1 ? "#e3c068" : "#f8e3a2");
  }
  g.rect(3, 19, 8, 2, INK);
  g.rect(6, 21, 2, 4, RED);
  return g;
}

function buildMochi() {
  const g = new PixelGrid(32, 32);
  g.rect(14, 0, 3, 2, "#66753a");
  g.rect(17, 1, 4, 2, "#8fa04a");
  g.rect(12, 2, 8, 6, "#ee9b34");
  g.rect(11, 3, 10, 4, "#ee9b34");
  g.rect(13, 3, 2, 2, "#ffc46b");
  g.rect(8, 8, 16, 6, CREAM);
  g.rect(7, 9, 18, 4, CREAM);
  g.rect(8, 13, 16, 1, CREAM_SHADE);
  g.rect(4, 14, 24, 7, CREAM);
  g.rect(3, 15, 26, 5, CREAM);
  g.rect(4, 20, 24, 1, CREAM_SHADE);
  g.rect(1, 21, 30, 2, "#d9a95a");
  g.rect(1, 23, 30, 1, "#96712e");
  g.rect(5, 24, 22, 8, "#b98f3f");
  g.rect(13, 26, 6, 4, "#4a3716");
  g.rect(3, 21, 3, 6, RED);
  g.rect(26, 21, 3, 6, RED);
  return g;
}

const scene = buildScene().layers();
const rope = buildRope().layers();
const lantern = buildLantern().layers();
const mochi = buildMochi().layers();

function Layers({ items }: { items: typeof scene }) {
  return items.map((l) => <path key={l.color} fill={l.color} d={l.d} />);
}

function Lantern({ className, kanji }: { className: string; kanji: string }) {
  return (
    <svg className={`lantern ${className}`} viewBox="0 0 14 25" shapeRendering="crispEdges">
      <Layers items={lantern} />
      <text className="jp" lang="ja" x="7" y="15.2" textAnchor="middle" fontSize="9" fontWeight="700" fill="#93301f">
        {kanji}
      </text>
    </svg>
  );
}

const petalColors = [CREAM, "#e58f7c", GOLD, CREAM];

export function HeroScene() {
  return (
    <div className="hero-scene" aria-hidden="true">
      <svg className="scene-landscape" viewBox="0 0 240 120" shapeRendering="crispEdges">
        <Layers items={scene} />
      </svg>
      <svg className="scene-rope" shapeRendering="crispEdges">
        <defs>
          <pattern id="shimenawa" width="44" height="17" patternUnits="userSpaceOnUse" patternTransform="scale(5)">
            <Layers items={rope} />
          </pattern>
        </defs>
        <rect width="100%" height="85" fill="url(#shimenawa)" />
      </svg>
      <Lantern className="lantern-one" kanji="迎" />
      <Lantern className="lantern-two" kanji="春" />
      <div className="petals">
        {Array.from({ length: 26 }, (_, i) => (
          <span
            key={i}
            style={
              {
                left: `${Math.round(45 + noise(i, 1) * 60)}%`,
                background: petalColors[i % petalColors.length],
                "--size": `${4 + Math.floor(noise(i, 2) * 3) * 2}px`,
                "--drift": `${Math.round(noise(i, 3) * 160 - 120)}px`,
                animationDuration: `${(11 + noise(i, 4) * 10).toFixed(1)}s`,
                animationDelay: `-${(noise(i, 5) * 20).toFixed(1)}s`,
              } as CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}

export function KagamiMochi() {
  return (
    <svg className="cta-mochi" viewBox="0 0 32 32" shapeRendering="crispEdges" aria-hidden="true">
      <Layers items={mochi} />
    </svg>
  );
}
