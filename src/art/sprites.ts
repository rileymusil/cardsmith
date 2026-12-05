// Battle sprites: hand-authored GBA-tactics-style pixel grids (see ./fe).
// Canvases come back pre-scaled to the 2x world pixel and square, with the
// figure standing on the bottom edge, so callers can draw them as-is.
import { ARMOR } from '../data/equipment';
import { CLASSES } from '../data/skills';
import type { PlayerSaveState } from '../data/types';
import { resolveWeapon } from '../engine/gear';
import { bob, padTo } from './fe/core';
import { BEASTS } from './fe/beasts';
import { BOSSES } from './fe/bosses';
import { HUMANS } from './fe/humans';
import { playerPalette, playerRows, type PlayerLook } from './fe/heroes';
import { PX, gridCanvas } from './fe/render';
import type { Sprite } from './fe/types';
import { silhouette } from './pixel';

type Frame = 0 | 1 | 2; // 0 idle, 1/2 bob cycle

const REGISTRY: Record<string, () => Sprite> = { ...BEASTS, ...HUMANS, ...BOSSES };
const defCache = new Map<string, Sprite>();
function def(key: string): Sprite {
  let d = defCache.get(key);
  if (!d) {
    const raw = (REGISTRY[key] ?? REGISTRY.goblin)();
    const w = Math.max(...raw.rows.map((r) => r.length)), h = raw.rows.length;
    const side = Math.max(w, h);
    d = { rows: padTo(raw.rows, side, side), pal: raw.pal };
    defCache.set(key, d);
  }
  return d;
}

function frameRows(rows: string[], frame: Frame) {
  if (frame !== 2) return rows;
  return bob(rows, Math.round(rows.length * 0.62), 1);
}

const cache = new Map<string, HTMLCanvasElement>();

/** Facing-right (player side) or facing-left (enemy side) sprite canvas. */
export function getSprite(key: string, frame: Frame = 0, faceLeft = true): HTMLCanvasElement {
  const ck = `${key}|${frame}|${faceLeft}`;
  let c = cache.get(ck);
  if (!c) {
    const d = def(key);
    c = gridCanvas(frameRows(d.rows, frame), d.pal, PX, faceLeft);
    cache.set(ck, c);
  }
  return c;
}

export function getFlash(key: string, frame: Frame, faceLeft: boolean, color = '#ffffff') {
  const ck = `flash|${key}|${frame}|${faceLeft}|${color}`;
  let c = cache.get(ck);
  if (!c) { c = silhouette(getSprite(key, frame, faceLeft), color); cache.set(ck, c); }
  return c;
}

/** Size in stage pixels (square). */
export function spriteSize(key: string) {
  return def(key).rows.length * PX;
}

// ---------------- Player ----------------
const ELEMENT_TINT: Record<string, string> = { fire: '#f87830', frost: '#80d8f8', poison: '#78e058', lightning: '#f8e040', holy: '#f8f0b0', dark: '#9060f0' };
const HELM: Record<string, string> = { leather_cap: 'cap', iron_helm: 'helm', hunters_hood: 'hood', circlet: 'circlet' };
const OFFHAND: Record<string, NonNullable<PlayerLook['offhand']>['type']> = { wooden_buckler: 'shield', kite_shield: 'kite', spell_focus: 'orb' };

export function playerLook(save: Pick<PlayerSaveState, 'classId' | 'equipped'>): PlayerLook {
  const cls = CLASSES[save.classId];
  const w = resolveWeapon(save.equipped.mainHand);
  const chest = save.equipped.chest ? ARMOR[save.equipped.chest] : undefined;
  const head = save.equipped.head ? ARMOR[save.equipped.head] : undefined;
  const legs = save.equipped.legs ? ARMOR[save.equipped.legs] : undefined;
  const off = save.equipped.offHand ? ARMOR[save.equipped.offHand] : undefined;
  const hair = save.classId === 'swordsman' ? '#c07838' : save.classId === 'ranger' ? '#e0b048' : '#e0dce8';
  return {
    classId: save.classId,
    hair,
    skin: cls.sprite.skin,
    tunic: chest?.tint ?? cls.sprite.tunic,
    legs: legs?.tint ?? '#4a5080',
    heavy: chest?.weight === 'heavy',
    weapon: w.sprite,
    element: w.element ? ELEMENT_TINT[w.element] : undefined,
    helm: head ? { type: HELM[head.id] ?? 'cap', color: head.tint ?? '#8a5a2b' } : undefined,
    offhand: off && OFFHAND[off.id] ? { type: OFFHAND[off.id], color: off.tint ?? '#8a5a2b' } : undefined,
  };
}

export function playerGrid(save: Pick<PlayerSaveState, 'classId' | 'equipped'>): Sprite {
  const look = playerLook(save);
  const { rows, extraPal } = playerRows(look);
  return { rows, pal: { ...playerPalette(look), ...extraPal } };
}

export function getPlayerSprite(save: Pick<PlayerSaveState, 'classId' | 'equipped'>, frame: Frame = 0): HTMLCanvasElement {
  const key = `player|${save.classId}|${JSON.stringify(save.equipped)}|${frame}`;
  let c = cache.get(key);
  if (!c) {
    const g = playerGrid(save);
    c = gridCanvas(frameRows(g.rows, frame), g.pal, PX, false);
    cache.set(key, c);
  }
  return c;
}

export function getPlayerFlash(save: Pick<PlayerSaveState, 'classId' | 'equipped'>, frame: Frame, color: string) {
  const key = `playerflash|${save.classId}|${JSON.stringify(save.equipped)}|${frame}|${color}`;
  let c = cache.get(key);
  if (!c) { c = silhouette(getPlayerSprite(save, frame), color); cache.set(key, c); }
  return c;
}

/** Upper-body crop of a sprite for dialogue/inventory portraits, at `scale`. */
export function hasBust(key: string): boolean { return key in HUMANS && !['wisp', 'golem', 'treant', 'skeleton', 'imp', 'pit_fiend'].includes(key); }

export function getBust(key: string, scale = 3): HTMLCanvasElement {
  const ck = `bust|${key}|${scale}`;
  let c = cache.get(ck);
  if (!c) {
    const d = def(key);
    const top = d.rows.findIndex((r) => /[^.]/.test(r));
    const crop = d.rows.slice(Math.max(0, top - 1), Math.max(0, top - 1) + 24).map((r) => r.slice(Math.floor((r.length - 24) / 2), Math.floor((r.length - 24) / 2) + 24));
    c = gridCanvas(crop, d.pal, scale, false);
    cache.set(ck, c);
  }
  return c;
}
