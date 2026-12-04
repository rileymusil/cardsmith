// Tiny pixel-art painter. Everything in CardSmith is drawn in code at native
// resolution and then integer-scaled with nearest-neighbor filtering.

export type Ctx = CanvasRenderingContext2D;

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

export class Painter {
  readonly ctx: Ctx;
  readonly canvas: HTMLCanvasElement;
  readonly w: number;
  readonly h: number;
  constructor(w: number, h: number) {
    this.w = w; this.h = h;
    [this.canvas, this.ctx] = makeCanvas(w, h);
  }
  px(x: number, y: number, c: string) {
    this.ctx.fillStyle = c;
    this.ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
  rect(x: number, y: number, w: number, h: number, c: string) {
    this.ctx.fillStyle = c;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  /** Filled ellipse with crisp pixel edges. */
  ellipse(cx: number, cy: number, rx: number, ry: number, c: string) {
    this.ctx.fillStyle = c;
    for (let y = -ry; y <= ry; y++) {
      const span = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.0001))));
      this.ctx.fillRect(Math.round(cx - span), Math.round(cy + y), span * 2 + 1, 1);
    }
  }
  circle(cx: number, cy: number, r: number, c: string) {
    this.ellipse(cx, cy, r, r, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: string, w = 1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    this.ctx.fillStyle = c;
    for (;;) {
      this.ctx.fillRect(x0 - Math.floor((w - 1) / 2), y0 - Math.floor((w - 1) / 2), w, w);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  poly(points: Array<[number, number]>, c: string) {
    // scanline fill for crisp pixels
    const ys = points.map((p) => p[1]);
    const minY = Math.floor(Math.min(...ys)), maxY = Math.ceil(Math.max(...ys));
    this.ctx.fillStyle = c;
    for (let y = minY; y <= maxY; y++) {
      const xs: number[] = [];
      for (let i = 0; i < points.length; i++) {
        const [x1, y1] = points[i];
        const [x2, y2] = points[(i + 1) % points.length];
        if ((y1 <= y + 0.5 && y2 > y + 0.5) || (y2 <= y + 0.5 && y1 > y + 0.5)) {
          xs.push(x1 + ((y + 0.5 - y1) / (y2 - y1)) * (x2 - x1));
        }
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const a = Math.round(xs[i]), b = Math.round(xs[i + 1]);
        if (b > a) this.ctx.fillRect(a, y, b - a, 1);
      }
    }
  }
  /** Adds a 1px dark outline around all opaque pixels. */
  outline(color = '#1a1220') {
    const { w, h } = this;
    const img = this.ctx.getImageData(0, 0, w, h);
    const d = img.data;
    const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
    const out: Array<[number, number]> = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (solid(x, y)) continue;
      if (solid(x + 1, y) || solid(x - 1, y) || solid(x, y + 1) || solid(x, y - 1)) out.push([x, y]);
    }
    this.ctx.fillStyle = color;
    for (const [x, y] of out) this.ctx.fillRect(x, y, 1, 1);
  }
  /** Darken pixels on the bottom/right side of shapes for cheap volume. */
  shade(amount = 0.22, dir: 'down' | 'right' = 'down') {
    const { w, h } = this;
    const img = this.ctx.getImageData(0, 0, w, h);
    const d = img.data;
    const src = new Uint8ClampedArray(d);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (src[i + 3] === 0) continue;
      const nx = dir === 'right' ? x + 2 : x, ny = dir === 'down' ? y + 2 : y;
      const j = (ny * w + nx) * 4;
      const edge = nx >= w || ny >= h || src[j + 3] === 0 || Math.abs(src[j] - src[i]) + Math.abs(src[j + 1] - src[i + 1]) + Math.abs(src[j + 2] - src[i + 2]) > 60;
      if (edge) { d[i] *= 1 - amount; d[i + 1] *= 1 - amount; d[i + 2] *= 1 - amount; }
    }
    this.ctx.putImageData(img, 0, 0);
  }
  /** Highlight top/left edges. */
  highlight(amount = 0.18) {
    const { w, h } = this;
    const img = this.ctx.getImageData(0, 0, w, h);
    const d = img.data;
    const src = new Uint8ClampedArray(d);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (src[i + 3] === 0) continue;
      const j = ((y - 1) * w + x) * 4;
      const edge = y === 0 || src[j + 3] === 0 || Math.abs(src[j] - src[i]) + Math.abs(src[j + 1] - src[i + 1]) + Math.abs(src[j + 2] - src[i + 2]) > 60;
      if (edge) { d[i] += (255 - d[i]) * amount; d[i + 1] += (255 - d[i + 1]) * amount; d[i + 2] += (255 - d[i + 2]) * amount; }
    }
    this.ctx.putImageData(img, 0, 0);
  }
  /** Draw an ASCII pixel map. '.' and ' ' are transparent. */
  map(rows: string[], palette: Record<string, string>, ox = 0, oy = 0, flipX = false) {
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const col = palette[ch];
        if (!col) continue;
        this.px(ox + (flipX ? row.length - 1 - x : x), oy + y, col);
      }
    }
  }
  flipped(): HTMLCanvasElement {
    const [c, ctx] = makeCanvas(this.w, this.h);
    ctx.translate(this.w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(this.canvas, 0, 0);
    return c;
  }
}

export function silhouette(src: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(src.width, src.height);
  ctx.drawImage(src, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, src.width, src.height);
  return c;
}

// ---------- Color helpers ----------
export function hexToRgb(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgbToHex(r: number, g: number, b: number) {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}
export function shadeHex(h: string, f: number) {
  const [r, g, b] = hexToRgb(h);
  return f < 0 ? rgbToHex(r * (1 + f), g * (1 + f), b * (1 + f)) : rgbToHex(r + (255 - r) * f, g + (255 - g) * f, b + (255 - b) * f);
}
export function mix(a: string, b: string, t: number) {
  const [r1, g1, b1] = hexToRgb(a), [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

// ---------- Deterministic noise ----------
export function hash2(x: number, y: number, seed = 0) {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function valueNoise1(x: number, seed = 0) {
  const i = Math.floor(x), f = x - i;
  const a = hash2(i, 0, seed), b = hash2(i + 1, 0, seed);
  const t = f * f * (3 - 2 * f);
  return a + (b - a) * t;
}
export function valueNoise2(x: number, y: number, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const s = (t: number) => t * t * (3 - 2 * t);
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed), c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  const u = s(xf), v = s(yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm2(x: number, y: number, seed = 0, oct = 4) {
  let v = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { v += amp * valueNoise2(x * f, y * f, seed + i * 17); amp *= 0.5; f *= 2; }
  return v;
}

// 4x4 Bayer matrix for dithered gradients
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export function bayer(x: number, y: number) {
  return (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
}

/** Banded, dithered vertical gradient through a list of colors. */
export function ditherGradient(p: Painter, x: number, y: number, w: number, h: number, colors: string[]) {
  const n = colors.length - 1;
  for (let yy = 0; yy < h; yy++) {
    const t = (yy / Math.max(1, h - 1)) * n;
    const i = Math.min(n - 1, Math.floor(t));
    const f = t - i;
    for (let xx = 0; xx < w; xx++) {
      p.px(x + xx, y + yy, f > bayer(xx, yy) ? colors[i + 1] : colors[i]);
    }
  }
}

export const toDataUrl = (c: HTMLCanvasElement) => c.toDataURL('image/png');
