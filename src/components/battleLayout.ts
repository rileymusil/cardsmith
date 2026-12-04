import { spriteSize } from '../art/sprites';
import { getEnemy } from '../data/enemies';
import type { EnemyState } from '../engine/combatEngine';

export const GROUND_Y = 164;
export const PLAYER_X = 92;

export interface Slot { uid: number; x: number; y: number; size: number }

export function layoutEnemies(enemies: EnemyState[]): Slot[] {
  const out: Slot[] = [];
  let right = 612;
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    const size = spriteSize(getEnemy(e.defId).sprite);
    const x = right - size;
    out.unshift({ uid: e.uid, x, y: GROUND_Y - size + 4, size });
    right = x - (size >= 96 ? 2 : 8);
  }
  // keep the formation clear of the player
  const minX = Math.min(...out.map((s) => s.x), 999);
  if (minX < 230) {
    const shift = 230 - minX;
    const total = 612 - minX;
    for (const s of out) s.x = Math.round(230 + ((s.x - minX) / total) * (total - shift));
  }
  return out;
}
