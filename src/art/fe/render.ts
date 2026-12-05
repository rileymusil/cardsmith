// DOM side: turns pixel grids into canvases. The world is drawn at 2x so
// sprite pixels match the 320x180-logical backgrounds on the 640x360 stage.
import type { Pal } from './core.ts';

export const PX = 2;

export function gridCanvas(rows: string[], pal: Pal, scale = PX, flip = false): HTMLCanvasElement {
  const w = Math.max(1, ...rows.map((r) => r.length));
  const h = rows.length;
  const c = document.createElement('canvas');
  c.width = w * scale; c.height = h * scale;
  const ctx = c.getContext('2d')!;
  for (let y = 0; y < h; y++) {
    const r = rows[y];
    for (let x = 0; x < r.length; x++) {
      const ch = r[x];
      if (ch === '.' || ch === ' ') continue;
      const col = pal[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect((flip ? w - 1 - x : x) * scale, y * scale, scale, scale);
    }
  }
  return c;
}

import type { Bitmap } from './bitmap.ts';
export function bitmapCanvas(b: Bitmap, scale = PX): HTMLCanvasElement {
  const src = document.createElement('canvas');
  src.width = b.w; src.height = b.h;
  const sctx = src.getContext('2d')!;
  const img = sctx.createImageData(b.w, b.h);
  img.data.set(b.data);
  sctx.putImageData(img, 0, 0);
  if (scale === 1) return src;
  const c = document.createElement('canvas');
  c.width = b.w * scale; c.height = b.h * scale;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0, c.width, c.height);
  return c;
}
