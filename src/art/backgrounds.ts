import type { Biome } from '../data/types';
import { battleLayers, platform, type BgLayers } from './fe/bg';
import { bitmapCanvas } from './fe/render';
import { iconCanvas } from './icons';
import { Painter, ditherGradient, fbm2, hash2, mix, shadeHex, valueNoise1 } from './pixel';

export const STAGE_W = 640;
export const STAGE_H = 200;

interface BiomePalette {
  sky: string[];
  far: string; mid: string; near: string;
  ground: string; groundTop: string; accent: string;
  stars?: boolean; cave?: boolean; lava?: boolean;
  kind: 'forest' | 'mystic' | 'cave' | 'crypt' | 'castle' | 'citadel';
}

const PALETTES: Record<Biome, BiomePalette> = {
  town: { kind: 'forest', sky: ['#7cc6ee', '#a8dcf2', '#e8f2dc'], far: '#8ab878', mid: '#5a9a4a', near: '#3f7a35', ground: '#7a5634', groundTop: '#6fbf4f', accent: '#ffd36b' },
  woods: { kind: 'forest', sky: ['#7cc6ee', '#a8dcf2', '#f2eed0'], far: '#86b276', mid: '#4f8a3f', near: '#35672b', ground: '#6a4a2a', groundTop: '#5fae4a', accent: '#ffe08a' },
  mystic: { kind: 'mystic', sky: ['#120f2e', '#1f1d4a', '#2e2f66'], far: '#232c52', mid: '#1f4a50', near: '#163538', ground: '#22222e', groundTop: '#2f6a5a', accent: '#c07aff', stars: true },
  goblin: { kind: 'cave', sky: ['#120c0a', '#1e1410', '#2a1c14'], far: '#2e2018', mid: '#3e2c1e', near: '#4e3826', ground: '#3a2a1c', groundTop: '#5a4430', accent: '#b6ff3a', cave: true },
  dungeon: { kind: 'crypt', sky: ['#0e0c12', '#16141c', '#1e1c26'], far: '#25222e', mid: '#2f2c3a', near: '#3a3646', ground: '#2a2632', groundTop: '#4a4656', accent: '#ffb84a', cave: true },
  crypt: { kind: 'crypt', sky: ['#0c0e12', '#141a1c', '#1c2426'], far: '#20282a', mid: '#2a3436', near: '#344042', ground: '#222a2c', groundTop: '#3e4a4a', accent: '#7affc8', cave: true },
  castle: { kind: 'castle', sky: ['#5a6a8a', '#8a9ab0', '#c8c0b0'], far: '#6a7080', mid: '#5a5e6a', near: '#4a4e58', ground: '#4a4a50', groundTop: '#6a6a72', accent: '#ffb84a' },
  citadel: { kind: 'citadel', sky: ['#1a0606', '#4a0e08', '#a02a10'], far: '#2a1414', mid: '#1e0e0e', near: '#140808', ground: '#1a0e0e', groundTop: '#3a1a14', accent: '#ff6a1a', lava: true },
};

export function biomePalette(b: Biome) { return PALETTES[b]; }

export interface Layers { sky: HTMLCanvasElement; far: HTMLCanvasElement; mid: HTMLCanvasElement; near: HTMLCanvasElement; ground: HTMLCanvasElement }
const layerCache = new Map<string, Layers>();

function tree(p: Painter, x: number, base: number, h: number, c: string, kind: 'round' | 'pine' | 'mush' | 'dead') {
  const trunk = shadeHex(c, -0.45);
  if (kind === 'pine') {
    p.rect(x - 1, base - h * 0.25, 3, h * 0.25, trunk);
    for (let i = 0; i < 3; i++) {
      const w = h * (0.45 - i * 0.1), y = base - h * 0.25 - i * h * 0.22;
      p.poly([[x - w, y], [x + w, y], [x, y - h * 0.4]], i === 0 ? c : shadeHex(c, 0.06 * i));
    }
  } else if (kind === 'mush') {
    p.rect(x - 2, base - h * 0.6, 5, h * 0.6, '#d8d0e0');
    p.ellipse(x, base - h * 0.6, h * 0.35, h * 0.2, c);
    for (let i = 0; i < 3; i++) p.px(x - h * 0.2 + i * h * 0.15, base - h * 0.65, '#ffffffaa');
  } else if (kind === 'dead') {
    p.line(x, base, x, base - h, trunk, 2);
    p.line(x, base - h * 0.6, x - h * 0.3, base - h * 0.85, trunk, 1);
    p.line(x, base - h * 0.5, x + h * 0.25, base - h * 0.8, trunk, 1);
  } else {
    p.rect(x - 2, base - h * 0.4, 4, h * 0.4, trunk);
    p.ellipse(x, base - h * 0.62, h * 0.32, h * 0.3, c);
    p.ellipse(x - h * 0.18, base - h * 0.5, h * 0.2, h * 0.18, shadeHex(c, -0.1));
    p.ellipse(x + h * 0.12, base - h * 0.75, h * 0.16, h * 0.13, shadeHex(c, 0.12));
  }
}

function ridge(p: Painter, color: string, baseY: number, amp: number, freq: number, seed: number, jag = false) {
  for (let x = 0; x < STAGE_W; x++) {
    // tileable: blend noise at x and x - W
    const t = x / STAGE_W;
    const n = valueNoise1(x * freq, seed) * (1 - t) + valueNoise1((x - STAGE_W) * freq + 0, seed) * t;
    let h = baseY - n * amp;
    if (jag) h -= (hash2(x >> 2, 0, seed) - 0.5) * amp * 0.25;
    p.rect(x, Math.round(h), 1, STAGE_H - Math.round(h), color);
  }
}

export function getLayers(biome: Biome): Layers {
  const hit = layerCache.get(biome);
  if (hit) return hit;
  const pal = PALETTES[biome];
  const sky = new Painter(STAGE_W, STAGE_H);
  ditherGradient(sky, 0, 0, STAGE_W, STAGE_H, pal.sky);
  if (pal.stars) for (let i = 0; i < 90; i++) sky.px(hash2(i, 1) * STAGE_W, hash2(i, 2) * STAGE_H * 0.6, i % 7 === 0 ? '#ffffff' : '#9aa0d0');
  if (pal.kind === 'forest' || pal.kind === 'castle') {
    // sun + clouds
    sky.circle(520, 40, 14, mix(pal.sky[2], '#fff6c0', 0.8));
    for (let i = 0; i < 5; i++) {
      const cx = hash2(i, 9) * STAGE_W, cy = 20 + hash2(i, 10) * 50;
      sky.ellipse(cx, cy, 24, 6, '#ffffffcc'); sky.ellipse(cx + 10, cy - 4, 14, 6, '#ffffffdd');
    }
  }
  if (pal.lava) for (let i = 0; i < 40; i++) sky.px(hash2(i, 5) * STAGE_W, hash2(i, 6) * STAGE_H, '#ff9a3a');
  if (pal.kind === 'mystic') sky.circle(120, 36, 12, '#e8e0ff');

  const far = new Painter(STAGE_W, STAGE_H);
  const mid = new Painter(STAGE_W, STAGE_H);
  const near = new Painter(STAGE_W, STAGE_H);
  const ground = new Painter(STAGE_W, STAGE_H);

  switch (pal.kind) {
    case 'forest':
      ridge(far, pal.far, 120, 40, 0.012, 3);
      for (let x = 0; x < STAGE_W; x += 14) tree(mid, x + hash2(x, 3) * 8, 150, 38 + hash2(x, 4) * 22, pal.mid, hash2(x, 5) > 0.7 ? 'pine' : 'round');
      for (let x = 0; x < STAGE_W; x += 46) tree(near, x + hash2(x, 6) * 20, 160, 70 + hash2(x, 7) * 30, pal.near, 'round');
      break;
    case 'mystic':
      ridge(far, pal.far, 110, 45, 0.015, 7);
      for (let x = 0; x < STAGE_W; x += 16) tree(mid, x + hash2(x, 3) * 8, 150, 40 + hash2(x, 4) * 30, pal.mid, hash2(x, 8) > 0.6 ? 'dead' : 'pine');
      for (let x = 10; x < STAGE_W; x += 60) tree(near, x + hash2(x, 6) * 20, 162, 34 + hash2(x, 7) * 20, hash2(x, 9) > 0.5 ? '#9a5ad0' : '#3ad0b0', 'mush');
      for (let i = 0; i < 40; i++) mid.px(hash2(i, 11) * STAGE_W, 60 + hash2(i, 12) * 90, i % 2 ? '#c8ff8a' : '#9affff');
      break;
    case 'cave':
      far.rect(0, 0, STAGE_W, 30, pal.far);
      ridge(far, pal.far, 140, 50, 0.02, 11, true);
      for (let x = 0; x < STAGE_W; x += 8) { const h = 10 + hash2(x, 2) * 30; mid.poly([[x, 0], [x + 8, 0], [x + 4, h]], pal.mid); }
      for (let x = 30; x < STAGE_W; x += 110) {
        mid.rect(x, 80, 3, 20, '#5a3a1a');
        mid.circle(x + 1, 76, 4, '#ffb03a'); mid.circle(x + 1, 74, 2, '#fff0a0');
      }
      for (let x = 60; x < STAGE_W; x += 140) { near.ellipse(x, 168, 26, 14, pal.near); near.rect(x - 8, 150, 16, 10, '#7a5a3a'); }
      break;
    case 'crypt':
      for (let y = 0; y < 150; y += 8) for (let x = (y / 8) % 2 ? 0 : 8; x < STAGE_W; x += 16) {
        far.rect(x, y, 15, 7, shadeHex(pal.far, (hash2(x, y) - 0.5) * 0.15));
      }
      for (let x = 20; x < STAGE_W; x += 120) {
        mid.rect(x, 30, 18, 130, pal.mid); mid.rect(x - 3, 26, 24, 6, shadeHex(pal.mid, 0.1));
        mid.ellipse(x + 69, 70, 42, 40, '#0a080e'); mid.rect(x + 27, 70, 84, 90, '#0a080e');
      }
      for (let x = 50; x < STAGE_W; x += 120) { near.rect(x, 150, 3, 8, '#e8e0d0'); near.circle(x + 1, 147, 2, pal.accent); }
      break;
    case 'castle':
      ridge(far, pal.far, 110, 30, 0.01, 13);
      for (let x = 0; x < STAGE_W; x += 80) {
        mid.rect(x, 70, 70, 90, pal.mid);
        for (let i = 0; i < 70; i += 10) mid.rect(x + i, 64, 6, 6, pal.mid);
        mid.rect(x + 30, 100, 8, 14, '#1a1a22');
        mid.rect(x + 10, 80, 6, 30, '#8a2a2a'); mid.poly([[x + 10, 110], [x + 16, 110], [x + 13, 116]], '#8a2a2a');
      }
      for (let x = 40; x < STAGE_W; x += 160) { near.rect(x, 120, 4, 40, '#3a3a42'); near.circle(x + 2, 116, 3, pal.accent); }
      break;
    case 'citadel':
      ridge(far, pal.far, 120, 60, 0.02, 17, true);
      for (let x = 0; x < STAGE_W; x += 50) {
        const h = 60 + hash2(x, 1) * 60;
        mid.poly([[x, 160], [x + 12, 160 - h], [x + 16, 160 - h - 10], [x + 20, 160 - h], [x + 32, 160]], pal.mid);
        mid.px(x + 16, 160 - h + 12, '#ff6a1a');
      }
      for (let x = 0; x < STAGE_W; x += 3) near.px(x, 150 + Math.sin(x * 0.1) * 2, '#ff6a1a55');
      break;
  }

  // ground band 160..200
  ground.rect(0, 160, STAGE_W, 40, pal.ground);
  ground.rect(0, 158, STAGE_W, 4, pal.groundTop);
  for (let x = 0; x < STAGE_W; x += 2) {
    if (hash2(x, 50) > 0.5) ground.px(x, 157, pal.groundTop);
    if (hash2(x, 51) > 0.85) ground.px(x, 170 + hash2(x, 52) * 26, shadeHex(pal.ground, 0.12));
    if (hash2(x, 53) > 0.9) ground.px(x, 165 + hash2(x, 54) * 30, shadeHex(pal.ground, -0.2));
  }
  if (pal.lava) for (let x = 0; x < STAGE_W; x++) if (Math.sin(x * 0.05) > 0.7) ground.rect(x, 178, 1, 4, '#ff6a1a');
  if (pal.kind === 'cave') for (let x = 0; x < STAGE_W; x += 90) ground.ellipse(x + 30, 186, 12, 3, '#8aff3a');

  const out = { sky: sky.canvas, far: far.canvas, mid: mid.canvas, near: near.canvas, ground: ground.canvas };
  layerCache.set(biome, out);
  return out;
}

const feCache = new Map<string, Record<keyof BgLayers, HTMLCanvasElement>>();
function feLayers(biome: Biome) {
  let L = feCache.get(biome);
  if (!L) {
    const b = battleLayers(biome);
    L = { sky: bitmapCanvas(b.sky), far: bitmapCanvas(b.far), mid: bitmapCanvas(b.mid), near: bitmapCanvas(b.near), ground: bitmapCanvas(b.ground) };
    feCache.set(biome, L);
  }
  return L;
}

/** Draw parallax layers at a scroll offset (GBA-style backdrops at 2x). */
export function drawParallax(ctx: CanvasRenderingContext2D, biome: Biome, scroll: number) {
  const L = feLayers(biome);
  const draw = (c: HTMLCanvasElement, f: number) => {
    const off = -Math.round(((scroll * f) % STAGE_W) / 2) * 2;
    ctx.drawImage(c, off, 0);
    ctx.drawImage(c, off + STAGE_W, 0);
  };
  ctx.drawImage(L.sky, 0, 0);
  draw(L.far, 0.15);
  draw(L.mid, 0.4);
  draw(L.near, 0.7);
  draw(L.ground, 1);
}

const platCache = new Map<string, HTMLCanvasElement>();
/** FE-style battle platform centred at stage x, top at stage y. */
export function drawPlatform(ctx: CanvasRenderingContext2D, biome: Biome, cx: number, y: number, w: number) {
  const lw = Math.max(24, Math.round(w / 4) * 2);
  const k = `${biome}|${lw}`;
  let c = platCache.get(k);
  if (!c) { c = bitmapCanvas(platform(biome, lw)); platCache.set(k, c); }
  ctx.drawImage(c, Math.round((cx - c.width / 2) / 2) * 2, y);
}

// ---------------- Settlement scenes ----------------
export interface Hotspot { id: string; x: number; y: number; w: number; h: number }

type SceneKind = 'village' | 'castle_town' | 'fairy' | 'gnome' | 'witch' | 'goblin' | 'wild';

const sceneCache = new Map<string, { canvas: HTMLCanvasElement; spots: Hotspot[] }>();

function house(p: Painter, x: number, base: number, w: number, h: number, wall: string, roof: string, icon?: string, opts: { chimney?: boolean; sign?: boolean; timber?: boolean } = {}) {
  const roofH = Math.round(h * 0.45);
  const top = base - h;
  if (opts.chimney) { p.rect(x + w * 0.7, top - 6, 8, roofH, '#7a6a5a'); p.rect(x + w * 0.7 - 1, top - 8, 10, 3, '#5a4a3a'); }
  p.rect(x, top + roofH - 2, w, h - roofH + 2, wall);
  if (opts.timber) {
    const tim = shadeHex(wall, -0.45);
    p.rect(x, top + roofH - 2, w, 3, tim); p.rect(x, base - 3, w, 3, tim);
    for (let i = 0; i <= w; i += Math.max(12, Math.floor(w / 5))) p.rect(x + Math.min(i, w - 3), top + roofH, 3, h - roofH, tim);
  }
  p.poly([[x - 6, top + roofH], [x + w + 6, top + roofH], [x + w / 2, top - 2]], roof);
  for (let i = 0; i < 5; i++) p.line(x - 6 + i * 3, top + roofH - i * 2, x + w / 2, top - 2, shadeHex(roof, -0.15));
  p.rect(x - 6, top + roofH, w + 12, 2, shadeHex(roof, -0.3));
  // door
  const dw = Math.max(10, Math.round(w * 0.16)), dx = x + w / 2 - dw / 2;
  p.rect(dx, base - 20, dw, 20, '#4a2c16'); p.rect(dx + 2, base - 18, dw - 4, 18, '#6a4224'); p.px(dx + dw - 4, base - 10, '#e8c34a');
  // windows (lit)
  for (const wx of [x + 8, x + w - 20]) {
    if (wx + 12 > dx && wx < dx + dw) continue;
    p.rect(wx, base - h * 0.42, 12, 10, '#2a1a10'); p.rect(wx + 1, base - h * 0.42 + 1, 10, 8, '#ffd36b');
    p.rect(wx + 5, base - h * 0.42 + 1, 1, 8, '#2a1a10'); p.rect(wx + 1, base - h * 0.42 + 4, 10, 1, '#2a1a10');
  }
  if (icon && opts.sign !== false) {
    const sx = x + w / 2 - 12, sy = top + roofH + 2;
    p.rect(sx, sy, 24, 20, '#5a3a1a'); p.rect(sx + 1, sy + 1, 22, 18, '#c9a46b');
    p.ctx.drawImage(iconCanvas(icon), sx + 4, sy + 2);
  }
}

function mushroomHouse(p: Painter, x: number, base: number, w: number, h: number, cap: string, icon?: string) {
  p.rect(x + w * 0.2, base - h * 0.6, w * 0.6, h * 0.6, '#efe4cf');
  p.rect(x + w * 0.2, base - h * 0.6, 3, h * 0.6, '#d8cbb0');
  p.ellipse(x + w / 2, base - h * 0.6, w * 0.6, h * 0.32, cap);
  for (let i = 0; i < 5; i++) p.ellipse(x + w * (0.2 + i * 0.15), base - h * (0.7 + (i % 2) * 0.1), 3, 2, '#ffffff');
  p.ellipse(x + w / 2, base - 9, 6, 9, '#6a4224'); p.rect(x + w / 2 - 6, base - 9, 13, 9, '#6a4224');
  p.circle(x + w * 0.3, base - h * 0.35, 4, '#ffe08a');
  if (icon) p.ctx.drawImage(iconCanvas(icon), x + w / 2 - 8, base - h * 0.95);
}

function burrowDoor(p: Painter, x: number, base: number, w: number, h: number, door: string, icon?: string) {
  p.ellipse(x + w / 2, base, w * 0.7, h, '#5a8a3a');
  p.ellipse(x + w / 2, base - 2, w * 0.3, h * 0.45, '#3a2a1a');
  p.ellipse(x + w / 2, base - 2, w * 0.26, h * 0.4, door);
  p.circle(x + w / 2, base - h * 0.2, 2, '#e8c34a');
  for (let i = 0; i < 6; i++) p.line(x + w / 2, base - 2, x + w / 2 + Math.cos(Math.PI + (i * Math.PI) / 5) * w * 0.26, base - 2 + Math.sin(Math.PI + (i * Math.PI) / 5) * h * 0.4, shadeHex(door, -0.3));
  if (icon) { p.rect(x + w / 2 - 12, base - h - 18, 24, 20, '#5a3a1a'); p.rect(x + w / 2 - 11, base - h - 17, 22, 18, '#c9a46b'); p.ctx.drawImage(iconCanvas(icon), x + w / 2 - 8, base - h - 16); }
}

function tent(p: Painter, x: number, base: number, w: number, h: number, c: string, icon?: string) {
  p.poly([[x, base], [x + w, base], [x + w / 2, base - h]], c);
  p.poly([[x + w / 2 - 8, base], [x + w / 2 + 8, base], [x + w / 2, base - h * 0.5]], '#1a1210');
  p.line(x + w / 2, base - h, x + w / 2, base - h - 8, '#5a3a1a');
  p.poly([[x + w / 2, base - h - 8], [x + w / 2 + 8, base - h - 5], [x + w / 2, base - h - 3]], '#b6ff3a');
  if (icon) p.ctx.drawImage(iconCanvas(icon), x + w / 2 - 8, base - h * 0.85);
}

export function sceneKindFor(type: string): SceneKind {
  switch (type) {
    case 'town': return 'village';
    case 'castle_town': return 'castle_town';
    case 'fairy_village': return 'fairy';
    case 'gnome_village': return 'gnome';
    case 'witch_hut': return 'witch';
    case 'goblin_hideout': return 'goblin';
    default: return 'wild';
  }
}

const FAC_ICON: Record<string, string> = { tavern: 'mug', forge: 'anvil', master_forge: 'anvil', apothecary: 'cauldron', scribe: 'quill', bank: 'chestbox', enchanter: 'sparkle', fairy_shop: 'mushroom', gnome_shop: 'gear', witch: 'cauldron', black_market: 'coin', royal_court: 'crown' };

export function getScene(kind: SceneKind, facilities: string[], biome: Biome): { canvas: HTMLCanvasElement; spots: Hotspot[] } {
  const key = `${kind}|${facilities.join(',')}|${biome}`;
  const hit = sceneCache.get(key);
  if (hit) return hit;
  const W = 640, Hh = 360;
  const p = new Painter(W, Hh);
  const pal = PALETTES[biome];
  const night = kind === 'fairy' || kind === 'witch' || kind === 'goblin';
  ditherGradient(p, 0, 0, W, 240, night ? ['#141236', '#26245a', '#3a3a72'] : kind === 'castle_town' ? ['#6a8ad0', '#9ab8e6', '#f0dcc0'] : ['#6cc0ee', '#a8dcf2', '#f2eed0']);
  if (night) for (let i = 0; i < 120; i++) p.px(hash2(i, 3) * W, hash2(i, 4) * 180, i % 5 ? '#9aa0d0' : '#ffffff');
  else { p.circle(540, 60, 20, '#fff6c0'); for (let i = 0; i < 6; i++) { const cx = hash2(i, 7) * W, cy = 30 + hash2(i, 8) * 70; p.ellipse(cx, cy, 34, 8, '#ffffffd0'); p.ellipse(cx + 14, cy - 6, 18, 8, '#ffffffe0'); } }
  // hills
  for (let x = 0; x < W; x++) {
    const h1 = 200 - fbm2(x * 0.006, 0, 21, 3) * 70;
    p.rect(x, h1, 1, 260 - h1, night ? '#1f3048' : mix(pal.far, '#8ab0c8', 0.3));
    const h2 = 225 - fbm2(x * 0.01, 1, 22, 3) * 40;
    p.rect(x, h2, 1, 260 - h2, night ? '#1a3a3a' : pal.mid);
  }
  if (kind === 'castle_town') {
    const cx = 320;
    p.rect(cx - 80, 110, 160, 110, '#8a8a92'); for (let i = 0; i < 160; i += 12) p.rect(cx - 80 + i, 102, 8, 8, '#8a8a92');
    for (const tx of [cx - 96, cx + 70]) { p.rect(tx, 80, 26, 140, '#7a7a82'); p.poly([[tx - 4, 80], [tx + 30, 80], [tx + 13, 50]], '#3a4a8a'); p.rect(tx + 10, 100, 6, 10, '#ffd36b'); }
    p.rect(cx - 20, 60, 40, 160, '#9a9aa2'); p.poly([[cx - 26, 60], [cx + 26, 60], [cx, 20]], '#3a4a8a');
    p.line(cx, 20, cx, 8, '#5a3a1a'); p.poly([[cx, 8], [cx + 14, 12], [cx, 16]], '#c03a3a');
    p.rect(cx - 12, 180, 24, 40, '#3a2a1a');
  }
  // ground
  const groundY = 262;
  p.rect(0, groundY - 20, W, Hh - groundY + 20, night ? '#2a3a2a' : pal.groundTop);
  for (let x = 0; x < W; x += 2) for (let y = groundY - 20; y < Hh; y += 2) if (hash2(x, y, 5) > 0.93) p.px(x, y, shadeHex(night ? '#2a3a2a' : pal.groundTop, hash2(x, y, 6) > 0.5 ? 0.15 : -0.15));
  // path
  const pathC = kind === 'goblin' ? '#4a3a2a' : kind === 'castle_town' ? '#9a9088' : '#c8a878';
  p.poly([[0, 300], [W, 296], [W, 330], [0, 334]], pathC);
  for (let x = 0; x < W; x += 6) p.px(x + hash2(x, 9) * 4, 300 + hash2(x, 10) * 30, shadeHex(pathC, -0.15));

  const spots: Hotspot[] = [];
  const n = facilities.length;
  const slotW = Math.floor((W - 40) / Math.max(n, 1));
  facilities.forEach((f, i) => {
    const w = Math.min(130, slotW - 14);
    const x = 20 + i * slotW + (slotW - w) / 2;
    const h = 90 + (i % 2) * 18 + (f === 'tavern' ? 16 : 0);
    const base = groundY + 22;
    const icon = FAC_ICON[f];
    if (kind === 'fairy') mushroomHouse(p, x, base, w, h + 20, ['#d04a8a', '#8a4ad0', '#4a8ad0', '#d08a4a'][i % 4], icon);
    else if (kind === 'gnome' && f !== 'bank' && f !== 'tavern') burrowDoor(p, x, base, w, 50, ['#3a6aa0', '#a03a3a', '#3aa06a'][i % 3], icon);
    else if (kind === 'goblin') tent(p, x, base, w, h, ['#6a4a2a', '#5a5a2a', '#4a3a2a'][i % 3], icon);
    else if (kind === 'witch') {
      // crooked hut
      p.poly([[x + 10, base], [x + w - 6, base], [x + w - 12, base - h * 0.6], [x + 14, base - h * 0.62]], '#4a3a2a');
      p.poly([[x - 4, base - h * 0.58], [x + w + 4, base - h * 0.62], [x + w * 0.6, base - h * 1.25]], '#2a3a2a');
      p.rect(x + w / 2 - 6, base - 22, 12, 22, '#1a1210'); p.rect(x + 18, base - h * 0.45, 10, 9, '#9affc0');
      p.ellipse(x + w + 20, base - 6, 16, 10, '#2a2a3a'); p.ellipse(x + w + 20, base - 13, 14, 4, '#6aff6a');
      for (let k = 0; k < 4; k++) p.circle(x + w + 14 + k * 4, base - 22 - k * 6, 2, '#9affc0aa');
      if (icon) p.ctx.drawImage(iconCanvas(icon), x + w / 2 - 8, base - h * 0.85);
    } else {
      const wall = f === 'forge' || f === 'master_forge' ? '#8a7a6a' : f === 'bank' ? '#c8b89a' : f === 'royal_court' ? '#d8d0c0' : '#e8d8b8';
      const roof = f === 'tavern' ? '#a0402a' : f === 'forge' || f === 'master_forge' ? '#4a4a5a' : f === 'apothecary' ? '#3a7a4a' : f === 'scribe' ? '#4a4a9a' : f === 'royal_court' ? '#3a4a8a' : '#8a6a3a';
      house(p, x, base, w, h, wall, roof, icon, { chimney: f === 'forge' || f === 'master_forge' || f === 'tavern', timber: kind === 'village' && f !== 'forge' });
      if (f === 'forge' || f === 'master_forge') { p.rect(x + w + 2, base - 12, 14, 6, '#4a4a5a'); p.rect(x + w + 6, base - 6, 6, 6, '#3a3a4a'); }
      if (f === 'bank') { p.rect(x + w / 2 - 10, base - 34, 20, 12, '#8a5a2b'); p.rect(x + w / 2 - 10, base - 30, 20, 2, '#e8c34a'); }
    }
    spots.push({ id: f, x: Math.round(x - 6), y: Math.round(base - h - 10), w: Math.round(w + 12), h: Math.round(h + 12) });
  });
  // lanterns & props
  for (let x = 30; x < W; x += 150) { p.rect(x, 300, 2, 22, '#3a2a1a'); p.circle(x + 1, 298, 3, '#ffd36b'); }
  const out = { canvas: p.canvas, spots };
  sceneCache.set(key, out);
  return out;
}
