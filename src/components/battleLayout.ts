import { spriteSize } from '../art/sprites';
import { getEnemy } from '../data/enemies';
import type { EnemyState } from '../engine/combatEngine';

export const GROUND_Y = 164;
export const PLAYER_X = 92;

export interface Slot { uid: number; x: number; y: number; size: number }

// Fallen summons leave the formation so long fights with summoners don't squash the field.
const defaultKeep = (e: EnemyState) => !e.dead || !e.summoned;

export function layoutEnemies(all: EnemyState[], keep: (e: EnemyState) => boolean = defaultKeep): Slot[] {
  const enemies = all.filter(keep);
  const out: Slot[] = [];
  let right = 612;
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    const size = spriteSize(getEnemy(e.defId).sprite);
    const x = right - size;
    out.unshift({ uid: e.uid, x, y: GROUND_Y - size + 2, size });
    right = x - 4;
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
