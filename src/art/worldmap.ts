import { LOCATIONS, REGIONS } from '../data/world';
import { Painter, bayer, fbm2, hash2, mix, shadeHex } from './pixel';

const W = 640, H = 360;

const REGION_LAND: Record<string, { base: string; hi: string; deco: 'tree' | 'pine' | 'mountain' | 'lava' }> = {
  greenvale: { base: '#6fae4c', hi: '#8cc860', deco: 'tree' },
  mistwood: { base: '#3e7a6a', hi: '#5a9a84', deco: 'pine' },
  ironmarch: { base: '#8a8a6a', hi: '#a8a882', deco: 'mountain' },
  cinderreach: { base: '#5a2a22', hi: '#7a3a2a', deco: 'lava' },
};

function nearestRegion(x: number, y: number): string {
  let best = '', bd = Infinity;
  for (const l of Object.values(LOCATIONS)) {
    const d = (l.x - x) ** 2 + (l.y - y) ** 2;
    if (d < bd) { bd = d; best = l.region; }
  }
  return best;
}

let baseMap: { canvas: HTMLCanvasElement; region: string[]; land: Uint8Array } | null = null;

function buildBase() {
  const p = new Painter(W, H);
  const region: string[] = new Array(W * H);
  const land = new Uint8Array(W * H);
  // pre-compute region per 4x4 cell for speed
  const cellRegion: string[][] = [];
  for (let cy = 0; cy < H / 4; cy++) { cellRegion[cy] = []; for (let cx = 0; cx < W / 4; cx++) cellRegion[cy][cx] = nearestRegion(cx * 4 + 2, cy * 4 + 2); }
  const img = p.ctx.createImageData(W, H);
  const put = (x: number, y: number, hex: string) => {
    const n = parseInt(hex.slice(1, 7), 16), i = (y * W + x) * 4;
    img.data[i] = (n >> 16) & 255; img.data[i + 1] = (n >> 8) & 255; img.data[i + 2] = n & 255; img.data[i + 3] = 255;
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const nx = (x - W / 2) / (W * 0.52), ny = (y - H / 2) / (H * 0.56);
    const mask = 1 - Math.sqrt(nx * nx + ny * ny);
    const n = fbm2(x * 0.012, y * 0.012, 3, 5);
    const v = mask * 0.9 + n * 0.55 - 0.25;
    const r = cellRegion[Math.min(H / 4 - 1, y >> 2)][Math.min(W / 4 - 1, x >> 2)];
    region[y * W + x] = r;
    if (v < 0.12) {
      const deep = v < 0.02;
      const c = deep ? '#2a4a7a' : '#3a6a9a';
      put(x, y, (v > 0.09 && bayer(x, y) > 0.5) ? '#5a8aba' : c);
    } else if (v < 0.15) {
      put(x, y, '#e6d6a0'); land[y * W + x] = 1;
    } else {
      land[y * W + x] = 1;
      const rl = REGION_LAND[r];
      const t = fbm2(x * 0.03, y * 0.03, 9, 3);
      put(x, y, t > 0.55 ? rl.hi : t < 0.35 ? shadeHex(rl.base, -0.12) : rl.base);
    }
  }
  p.ctx.putImageData(img, 0, 0);
  // decorations
  for (let i = 0; i < 1400; i++) {
    const x = Math.floor(hash2(i, 1, 77) * W), y = Math.floor(hash2(i, 2, 77) * H);
    if (!land[y * W + x] || !land[Math.min(H - 1, y + 6) * W + x]) continue;
    // keep away from locations
    if (Object.values(LOCATIONS).some((l) => Math.abs(l.x - x) < 14 && Math.abs(l.y - y) < 14)) continue;
    const r = region[y * W + x];
    const deco = REGION_LAND[r]?.deco;
    if (hash2(i, 3, 77) > 0.45) continue;
    if (deco === 'tree') { p.circle(x, y, 3, '#3f7a35'); p.circle(x - 1, y - 1, 1, '#5fae4a'); p.px(x, y + 3, '#5a3a1a'); }
    else if (deco === 'pine') { p.poly([[x - 3, y + 3], [x + 3, y + 3], [x, y - 5]], '#1f4a3a'); p.px(x, y + 4, '#3a2a1a'); }
    else if (deco === 'mountain') { p.poly([[x - 7, y + 4], [x + 7, y + 4], [x, y - 7]], '#6a6a5a'); p.poly([[x - 2, y - 4], [x + 2, y - 4], [x, y - 7]], '#f0f0f0'); p.poly([[x, y - 7], [x + 7, y + 4], [x + 2, y + 4]], '#5a5a4a'); }
    else if (deco === 'lava') { if (hash2(i, 4, 77) > 0.5) { p.poly([[x - 5, y + 3], [x + 5, y + 3], [x, y - 6]], '#2a1414'); p.px(x, y - 5, '#ff6a1a'); } else p.rect(x - 2, y, 5, 1, '#ff6a1a'); }
  }
  baseMap = { canvas: p.canvas, region, land };
  return baseMap;
}

const fogCache = new Map<string, HTMLCanvasElement>();

export function getWorldMap(unlockedRegions: string[]): HTMLCanvasElement {
  const key = unlockedRegions.slice().sort().join(',');
  const hit = fogCache.get(key);
  if (hit) return hit;
  const base = baseMap ?? buildBase();
  const p = new Painter(W, H);
  p.ctx.drawImage(base.canvas, 0, 0);
  // paths
  const drawn = new Set<string>();
  for (const l of Object.values(LOCATIONS)) for (const lk of l.links) {
    const o = LOCATIONS[lk];
    const k = [l.id, lk].sort().join('|');
    if (!o || drawn.has(k)) continue;
    drawn.add(k);
    const steps = Math.ceil(Math.hypot(o.x - l.x, o.y - l.y) / 4);
    for (let i = 0; i <= steps; i++) {
      if (i % 2) continue;
      const t = i / steps;
      const x = l.x + (o.x - l.x) * t, y = l.y + (o.y - l.y) * t + Math.sin(t * Math.PI) * 6;
      p.rect(Math.round(x) - 1, Math.round(y) - 1, 2, 2, '#f2e2b0');
      p.px(Math.round(x), Math.round(y) + 1, '#7a5a3a');
    }
  }
  // fog of war over locked regions
  const img = p.ctx.getImageData(0, 0, W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const r = base.region[y * W + x];
    if (unlockedRegions.includes(r)) continue;
    const i = (y * W + x) * 4;
    const f = 0.25 + fbm2(x * 0.05, y * 0.05, 31, 2) * 0.2;
    const g = (img.data[i] + img.data[i + 1] + img.data[i + 2]) / 3;
    img.data[i] = g * f + 30; img.data[i + 1] = g * f + 28; img.data[i + 2] = g * f + 44;
  }
  p.ctx.putImageData(img, 0, 0);
  // region labels
  p.ctx.font = '8px Silkscreen, monospace';
  p.ctx.textAlign = 'center';
  const labels: Record<string, [number, number]> = { greenvale: [110, 330], mistwood: [320, 120], ironmarch: [520, 300], cinderreach: [590, 40] };
  for (const [r, [x, y]] of Object.entries(labels)) {
    const name = REGIONS[r].name.toUpperCase();
    p.ctx.fillStyle = '#1a1220'; p.ctx.fillText(name, x + 1, y + 1);
    p.ctx.fillStyle = unlockedRegions.includes(r) ? '#fff6dc' : '#8a8aa0'; p.ctx.fillText(name, x, y);
  }
  // parchment frame
  for (let x = 0; x < W; x++) for (let k = 0; k < 4; k++) { p.px(x, k, mix('#5a3a1a', '#c8a878', k / 4)); p.px(x, H - 1 - k, mix('#5a3a1a', '#c8a878', k / 4)); }
  for (let y = 0; y < H; y++) for (let k = 0; k < 4; k++) { p.px(k, y, mix('#5a3a1a', '#c8a878', k / 4)); p.px(W - 1 - k, y, mix('#5a3a1a', '#c8a878', k / 4)); }
  fogCache.set(key, p.canvas);
  return p.canvas;
}
