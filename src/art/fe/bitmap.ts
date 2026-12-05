// DOM-free RGBA bitmap so backgrounds can be authored and tested in Node.
import { hexToRgb, type Pal } from './core.ts';

const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const memo = new Map<string, [number, number, number, number]>();
function rgba(c: string): [number, number, number, number] {
  let v = memo.get(c);
  if (!v) {
    const [r, g, b] = hexToRgb(c);
    const a = c.length > 7 ? parseInt(c.slice(7, 9), 16) : 255;
    v = [r, g, b, a];
    memo.set(c, v);
  }
  return v;
}

export class Bitmap {
  readonly data: Uint8ClampedArray;
  readonly w: number;
  readonly h: number;
  constructor(w: number, h: number) { this.w = w; this.h = h; this.data = new Uint8ClampedArray(w * h * 4); }
  set(x: number, y: number, c: string) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const [r, g, b, a] = rgba(c);
    const i = (y * this.w + x) * 4, d = this.data;
    if (a >= 255) { d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; return; }
    const t = a / 255;
    d[i] = d[i] * (1 - t) + r * t; d[i + 1] = d[i + 1] * (1 - t) + g * t; d[i + 2] = d[i + 2] * (1 - t) + b * t; d[i + 3] = Math.max(d[i + 3], a);
  }
  fill(x: number, y: number, w: number, h: number, c: string) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c); }
  /** Ordered-dither vertical gradient through a list of colours. */
  ramp(x: number, y: number, w: number, h: number, cols: string[]) {
    for (let j = 0; j < h; j++) {
      const t = (j / Math.max(1, h - 1)) * (cols.length - 1);
      const a = Math.floor(t), f = t - a;
      for (let i = 0; i < w; i++) {
        const c = f * 16 > BAYER[(y + j) & 3][(x + i) & 3] && a + 1 < cols.length ? cols[a + 1] : cols[a];
        this.set(x + i, y + j, c);
      }
    }
  }
  grid(rows: string[], pal: Pal, x: number, y: number, flip = false) {
    const w = Math.max(0, ...rows.map((r) => r.length));
    rows.forEach((r, j) => {
      for (let i = 0; i < r.length; i++) {
        const ch = r[i];
        if (ch === '.' || ch === ' ') continue;
        const c = pal[ch];
        if (c) this.set(x + (flip ? w - 1 - i : i), y + j, c);
      }
    });
  }
  /** Repeat a texture tile over a rect. Odd tile-rows are offset by half (brick bond) if `bond`. */
  tile(x: number, y: number, w: number, h: number, t: string[], pal: Pal, bond = false) {
    const th = t.length, tw = t[0].length;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const off = bond && Math.floor(j / th) % 2 ? tw >> 1 : 0;
      const ch = t[j % th][(i + off) % tw];
      if (ch !== '.' && pal[ch]) this.set(x + i, y + j, pal[ch]);
    }
  }
  blit(src: Bitmap, x: number, y: number) {
    for (let j = 0; j < src.h; j++) for (let i = 0; i < src.w; i++) {
      const k = (j * src.w + i) * 4;
      const a = src.data[k + 3];
      if (!a) continue;
      const X = x + i, Y = y + j;
      if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue;
      const o = (Y * this.w + X) * 4;
      if (a === 255) { this.data[o] = src.data[k]; this.data[o + 1] = src.data[k + 1]; this.data[o + 2] = src.data[k + 2]; this.data[o + 3] = 255; }
      else { const t = a / 255; for (let q = 0; q < 3; q++) this.data[o + q] = this.data[o + q] * (1 - t) + src.data[k + q] * t; this.data[o + 3] = Math.max(this.data[o + 3], a); }
    }
  }
  /** Multiply-tint and haze (for distant layers). */
  tone(mul: [number, number, number], haze: [number, number, number], amt: number) {
    const d = this.data;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      for (let q = 0; q < 3; q++) d[i + q] = d[i + q] * mul[q] * (1 - amt) + haze[q] * amt;
    }
  }
}
