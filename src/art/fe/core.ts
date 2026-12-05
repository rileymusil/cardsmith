// Pure (DOM-free) helpers for hand-authored pixel grids.
// A grid is a list of strings; each char is a palette key, '.' is transparent.

export type Pal = Record<string, string>;
export interface Grid { rows: string[]; pal: Pal; w: number; h: number }

export const K = '#282838'; // shared outline, never pure black

export function grid(rows: string[], pal: Pal, w?: number, h?: number): Grid {
  return { rows, pal, w: w ?? Math.max(...rows.map((r) => r.length)), h: h ?? rows.length };
}

/** Overlay char layers. Later layers win; '.' and ' ' are transparent. */
export function compose(w: number, h: number, layers: Array<[string[], number, number]>): string[] {
  const g = Array.from({ length: h }, () => Array<string>(w).fill('.'));
  for (const [rows, dx, dy] of layers) {
    rows.forEach((r, y) => {
      for (let x = 0; x < r.length; x++) {
        const c = r[x];
        if (c === '.' || c === ' ') continue;
        const X = x + dx, Y = y + dy;
        if (X >= 0 && Y >= 0 && X < w && Y < h) g[Y][X] = c;
      }
    });
  }
  return g.map((r) => r.join(''));
}

export function mirror(rows: string[]): string[] {
  const w = Math.max(...rows.map((r) => r.length));
  return rows.map((r) => r.padEnd(w, '.').split('').reverse().join(''));
}

/** Replace chars (palette-slot swap on the grid itself). */
export function remap(rows: string[], map: Record<string, string>): string[] {
  return rows.map((r) => r.replace(/./g, (c) => map[c] ?? c));
}

/** Shift rows [from, to) down by n (breathing / bob frames). */
export function bob(rows: string[], cutY: number, n = 1): string[] {
  const out = rows.slice();
  const w = Math.max(...rows.map((r) => r.length));
  const blank = '.'.repeat(w);
  for (let y = cutY - 1; y >= 0; y--) out[y + n] = mergeRow(out[y + n] ?? blank, rows[y]);
  for (let y = 0; y < n; y++) out[y] = blank;
  return out;
}
function mergeRow(under: string, over: string) {
  let s = '';
  const w = Math.max(under.length, over.length);
  for (let i = 0; i < w; i++) { const o = over[i] ?? '.'; s += o !== '.' ? o : (under[i] ?? '.'); }
  return s;
}

/** Pad a grid to a square canvas, bottom-centred (feet on the baseline). */
export function padTo(rows: string[], w: number, h: number, align: 'center' | 'left' = 'center'): string[] {
  const gw = Math.max(...rows.map((r) => r.length));
  const dx = align === 'center' ? Math.floor((w - gw) / 2) : 0;
  return compose(w, h, [[rows, dx, h - rows.length]]);
}

// ---------- colour ----------
export function hexToRgb(h: string): [number, number, number] {
  const n = parseInt(h.replace('#', '').slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgbToHex(r: number, g: number, b: number) {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  return [h * 360, s, l];
}
function hslToHex(h: number, s: number, l: number) {
  h = ((h % 360) + 360) % 360 / 360;
  const f = (n: number) => {
    const k = (n + h * 12) % 12;
    const a = s * Math.min(l, 1 - l);
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return rgbToHex(f(0) * 255, f(8) * 255, f(4) * 255);
}
function toward(h: number, t: number, d: number) {
  const diff = ((t - h + 540) % 360) - 180;
  return h + Math.sign(diff) * Math.min(Math.abs(diff), d);
}
/** GBA-style hue-shifted ramp: [highlight, light, mid, dark] around a base tint. */
export function ramp(hex: string): [string, string, string, string] {
  const [h, s, l] = rgbToHsl(...hexToRgb(hex));
  return [
    hslToHex(toward(h, 50, 14), Math.min(1, s * 0.85), Math.min(0.9, l + 0.24)),
    hslToHex(toward(h, 50, 6), s, Math.min(0.82, l + 0.11)),
    hslToHex(h, s, l),
    hslToHex(toward(h, 250, 16), Math.min(1, s * 1.05), Math.max(0.08, l - 0.16)),
  ];
}
