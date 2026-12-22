export type PixelLayer = { color: string; d: string };

export function noise(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

export class PixelGrid {
  private readonly cells: (string | null)[];

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.cells = new Array(width * height).fill(null);
  }

  set(x: number, y: number, color: string | null) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    this.cells[y * this.width + x] = color;
  }

  rect(x: number, y: number, w: number, h: number, color: string | null) {
    for (let row = y; row < y + h; row++) {
      for (let col = x; col < x + w; col++) this.set(col, row, color);
    }
  }

  disc(cx: number, cy: number, r: number, color: string) {
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        if (x * x + y * y <= r * r + r * 0.6) this.set(cx + x, cy + y, color);
      }
    }
  }

  sprite(x: number, y: number, rows: readonly string[], palette: Record<string, string>) {
    rows.forEach((row, dy) => {
      [...row].forEach((key, dx) => {
        if (palette[key]) this.set(x + dx, y + dy, palette[key]);
      });
    });
  }

  layers(): PixelLayer[] {
    const paths = new Map<string, string>();
    for (let y = 0; y < this.height; y++) {
      let x = 0;
      while (x < this.width) {
        const color = this.cells[y * this.width + x];
        const start = x;
        while (x < this.width && this.cells[y * this.width + x] === color) x++;
        if (color) {
          paths.set(color, `${paths.get(color) ?? ""}M${start} ${y}h${x - start}v1h-${x - start}z`);
        }
      }
    }
    return [...paths].map(([color, d]) => ({ color, d }));
  }
}
