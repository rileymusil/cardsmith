// World map in the GBA tactics style: 320x180 logical terrain with tile
// stamps (trees, pines, peaks, lava), drawn at 2x onto the 640x360 stage.
import { LOCATIONS, REGIONS } from '../data/world';
import { K } from './fe/core';
import { Bitmap } from './fe/bitmap';
import { bitmapCanvas, gridCanvas } from './fe/render';
import { fbm2, hash2 } from './pixel';

const W = 320, H = 180;

const REGION_LAND: Record<string, { a: string; b: string; c: string; deco: 'tree' | 'pine' | 'mountain' | 'lava' }> = {
  greenvale: { a: '#88c858', b: '#6cb048', c: '#509038', deco: 'tree' },
  mistwood: { a: '#58a088', b: '#408470', c: '#2c6858', deco: 'pine' },
  ironmarch: { a: '#b0a878', b: '#948c60', c: '#78704c', deco: 'mountain' },
  cinderreach: { a: '#7a4034', b: '#5c2c26', c: '#401c1c', deco: 'lava' },
};
const TREE = ['.kkk.', 'kgGgk', 'kGgGGk', 'kGGGdk', '.kdkk', '..k'];
const PINE = ['..k', '.kgk', '.kGk', 'kgGGk', 'kGGdk', '.kkk', '..k'];
const PEAK = ['....k', '...kwk', '..kwaAk', '.kwaaAAk', '.kaaAAAk', 'kaaAAAzzk', 'kkkkkkkkk'];
const VOLCANO = ['...kok', '..kaOAk', '.kaaAAk', 'kaaAAzzk', 'kkkkkkkk'];

function nearestRegion(x: number, y: number): string {
  let best = '', bd = Infinity;
  for (const l of Object.values(LOCATIONS)) {
    const d = (l.x / 2 - x) ** 2 + (l.y / 2 - y) ** 2;
    if (d < bd) { bd = d; best = l.region; }
  }
  return best;
}

let base: { bmp: Bitmap; region: string[] } | null = null;
function buildBase() {
  const b = new Bitmap(W, H);
  const region: string[] = new Array(W * H);
  const land = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x * 2, Y = y * 2;
    const nx = (X - 320) / (640 * 0.52), ny = (Y - 180) / (360 * 0.56);
    const mask = 1 - Math.sqrt(nx * nx + ny * ny);
    const v = mask * 0.9 + fbm2(X * 0.012, Y * 0.012, 3, 5) * 0.55 - 0.25;
    const r = nearestRegion(x, y);
    region[y * W + x] = r;
    if (v < 0.12) {
      const deep = v < 0.03;
      const wave = (x + y * 3) % 11 === 0 && hash2(x, y, 4) > 0.5;
      b.set(x, y, wave ? '#88b8e8' : deep ? '#3058a0' : '#4878c0');
    } else if (v < 0.145) { b.set(x, y, '#f0e0a8'); land[y * W + x] = 1; }
    else {
      land[y * W + x] = 1;
      const rl = REGION_LAND[r];
      const t = fbm2(X * 0.03, Y * 0.03, 9, 3);
      b.set(x, y, t > 0.56 ? rl.a : t < 0.36 ? rl.c : rl.b);
    }
  }
  // coastline outline
  const copy = new Uint8Array(land);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (copy[y * W + x]) continue;
    if (copy[y * W + x - 1] || copy[y * W + x + 1] || copy[(y - 1) * W + x] || copy[(y + 1) * W + x]) b.set(x, y, '#2c4880');
  }
  // stamps
  for (let i = 0; i < 900; i++) {
    const x = Math.floor(hash2(i, 1, 77) * W), y = Math.floor(hash2(i, 2, 77) * H);
    if (!land[y * W + x] || !land[Math.min(H - 1, y + 7) * W + x] || !land[y * W + Math.min(W - 1, x + 8)]) continue;
    if (Object.values(LOCATIONS).some((l) => Math.abs(l.x / 2 - x) < 10 && Math.abs(l.y / 2 - y) < 10)) continue;
    if (hash2(i, 3, 77) > 0.5) continue;
    const r = REGION_LAND[region[y * W + x]];
    if (r.deco === 'tree') b.grid(TREE, { k: K, g: '#90d058', G: '#4c9038', d: '#2c6028' }, x, y);
    else if (r.deco === 'pine') b.grid(PINE, { k: K, g: '#5aa878', G: '#2c6c58', d: '#1c4840' }, x, y);
    else if (r.deco === 'mountain') b.grid(PEAK, { k: K, w: '#f8f8f8', a: '#b0a890', A: '#807860', z: '#5c5444' }, x, y);
    else b.grid(VOLCANO, { k: K, o: '#f86818', O: '#f8b030', a: '#5a3434', A: '#3a2024', z: '#24141a' }, x, y);
  }
  base = { bmp: b, region };
  return base;
}

const fogCache = new Map<string, HTMLCanvasElement>();

export function getWorldMap(unlockedRegions: string[]): HTMLCanvasElement {
  const key = unlockedRegions.slice().sort().join(',');
  const hit = fogCache.get(key);
  if (hit) return hit;
  const B = base ?? buildBase();
  const b = new Bitmap(W, H);
  b.blit(B.bmp, 0, 0);
  // roads
  const drawn = new Set<string>();
  for (const l of Object.values(LOCATIONS)) for (const lk of l.links) {
    const o = LOCATIONS[lk];
    const k = [l.id, lk].sort().join('|');
    if (!o || drawn.has(k)) continue;
    drawn.add(k);
    const steps = Math.ceil(Math.hypot(o.x - l.x, o.y - l.y) / 4);
    for (let i = 0; i <= steps; i++) {
      if (i % 3 === 2) continue;
      const t = i / steps;
      const x = Math.round((l.x + (o.x - l.x) * t) / 2), y = Math.round((l.y + (o.y - l.y) * t + Math.sin(t * Math.PI) * 6) / 2);
      b.set(x, y, '#f8e8b8'); b.set(x, y + 1, '#806040');
    }
  }
  // fog of war
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (unlockedRegions.includes(B.region[y * W + x])) continue;
    const i = (y * W + x) * 4, d = b.data;
    const g = (d[i] + d[i + 1] + d[i + 2]) / 3;
    const f = 0.3 + ((x + y) % 2) * 0.04;
    d[i] = g * f + 28; d[i + 1] = g * f + 26; d[i + 2] = g * f + 44;
  }
  // gold frame
  b.fill(0, 0, W, 1, K); b.fill(0, H - 1, W, 1, K); b.fill(0, 0, 1, H, K); b.fill(W - 1, 0, 1, H, K);
  b.fill(1, 1, W - 2, 1, '#f8e078'); b.fill(1, H - 2, W - 2, 1, '#a06c20'); b.fill(1, 1, 1, H - 2, '#f8e078'); b.fill(W - 2, 1, 1, H - 2, '#a06c20');
  const c = bitmapCanvas(b);
  const ctx = c.getContext('2d')!;
  ctx.font = '8px Silkscreen, monospace';
  ctx.textAlign = 'center';
  const labels: Record<string, [number, number]> = { greenvale: [110, 330], mistwood: [320, 120], ironmarch: [520, 300], cinderreach: [590, 40] };
  for (const [r, [x, y]] of Object.entries(labels)) {
    const name = REGIONS[r].name.toUpperCase();
    ctx.fillStyle = K; ctx.fillText(name, x + 1, y + 1);
    ctx.fillStyle = unlockedRegions.includes(r) ? '#fff6dc' : '#8a8aa0'; ctx.fillText(name, x, y);
  }
  fogCache.set(key, c);
  return c;
}

// FE-style map token (16x16) for the player, palette-swapped per class.
const TOKEN = [
  '.....kkkk',
  '....khhhhk',
  '...khhHhhhk',
  '...kHsskssk',
  '...kHsssssk',
  '....kksSkk',
  '...kwkrrkwk',
  '..kwakrRkawk',
  '..kSkrrRRkSk',
  '..kkkyyyykkk',
  '....kRRRRk',
  '....kpkkpk',
  '....kbk.kbk',
  '....kkk.kkk',
];
const tokenCache = new Map<string, HTMLCanvasElement>();
export function mapToken(classId: string, tunic: string, frame: number): HTMLCanvasElement {
  const key = `${classId}|${tunic}|${frame}`;
  let c = tokenCache.get(key);
  if (!c) {
    const hair = classId === 'swordsman' ? ['#d08848', '#a05830'] : classId === 'ranger' ? ['#f0c860', '#c09030'] : ['#f0eef8', '#b8b4c8'];
    const rows = frame ? ['', ...TOKEN] : [...TOKEN, ''];
    c = gridCanvas(rows, { k: K, h: hair[0], H: hair[1], s: '#f8d8b0', S: '#e09870', w: '#f8f8f8', a: '#b8c0d8', r: tunic, R: tunic, y: '#f8d860', p: '#4a5080', b: '#885038' });
    tokenCache.set(key, c);
  }
  return c;
}
