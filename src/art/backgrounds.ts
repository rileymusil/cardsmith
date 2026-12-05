// Backdrops and settlement scenes. The art itself lives in ./fe (GBA
// tactics-style pixel art authored at 320-wide logical res, drawn at 2x).
import type { Biome } from '../data/types';
import { battleLayers, platform, type BgLayers } from './fe/bg';
import { buildScene, type SceneKind } from './fe/scene';
import { bitmapCanvas } from './fe/render';
import { iconCanvas } from './icons';

export const STAGE_W = 640;
export const STAGE_H = 200;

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

const sceneCache = new Map<string, { canvas: HTMLCanvasElement; spots: Hotspot[] }>();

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

export function getScene(kind: SceneKind, facilities: string[], _biome: Biome): { canvas: HTMLCanvasElement; spots: Hotspot[] } {
  const key = `${kind}|${facilities.join(',')}`;
  const hit = sceneCache.get(key);
  if (hit) return hit;
  const { bmp, spots } = buildScene(kind, facilities);
  const canvas = bitmapCanvas(bmp);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  for (const sp of spots) {
    const icon = FAC_ICON[sp.id];
    if (icon && sp.sign) ctx.drawImage(iconCanvas(icon), sp.sign.x * 2, sp.sign.y * 2, 32, 32);
  }
  const out = { canvas, spots: spots.map(({ id, x, y, w, h }) => ({ id, x, y, w, h })) };
  sceneCache.set(key, out);
  return out;
}
