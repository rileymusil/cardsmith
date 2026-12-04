import { BALANCE } from '../data/balance';
import { FAMILY_MATCHUPS } from '../data/enemies';
import type { DamageType, EnemyDef, EnemyPhase, StatKey, Stats } from '../data/types';

export type Matchup = 'effective' | 'resisted' | 'neutral';

export function scaledValue(base: number, stats: Stats, stat?: StatKey) {
  if (!stat) return base;
  return base + Math.floor(Math.max(0, stats[stat] - 10) * BALANCE.statusScale);
}

export function matchupFor(def: EnemyDef, phase: EnemyPhase | undefined, type: DamageType | undefined): Matchup {
  if (!type || type === 'neutral') return 'neutral';
  const fam = FAMILY_MATCHUPS[def.family];
  const weak = phase?.weakTo ?? fam.weakTo;
  const res = phase?.resists ?? fam.resists;
  if (weak.includes(type)) return 'effective';
  if (res.includes(type)) return 'resisted';
  return 'neutral';
}

export function matchupMult(m: Matchup, weakpoint: boolean) {
  if (m === 'effective') return BALANCE.effectiveMult + (weakpoint ? BALANCE.weakpointHunterBonus : 0);
  if (m === 'resisted') return BALANCE.resistedMult;
  return 1;
}

/** Physical perks resolve before HP subtraction (GDD §11.4). */
export function perksFor(type: DamageType | undefined, blockMultOverride?: number) {
  let blockMult = 1, ignoreBlockPct = 0, hpBonusPct = 0;
  if (type === 'bludgeoning') blockMult = BALANCE.bludgeonVsBlock;
  if (type === 'piercing') ignoreBlockPct = BALANCE.piercingIgnoreBlock;
  if (type === 'slashing') hpBonusPct = BALANCE.slashingVsHp;
  if (blockMultOverride !== undefined) blockMult = blockMultOverride;
  return { blockMult, ignoreBlockPct, hpBonusPct };
}

export interface HitTarget { hp: number; block: number }
export interface HitResult { blocked: number; hpDamage: number; brokeBlock: boolean }

export function applyHit(t: HitTarget, dmg: number, perks: { blockMult: number; ignoreBlockPct: number; hpBonusPct: number }): HitResult {
  dmg = Math.max(0, Math.round(dmg));
  const hadBlock = t.block > 0;
  let absorbed = 0, blockLost = 0;
  if (perks.blockMult > 0 && t.block > 0) {
    const usable = Math.floor(t.block * (1 - perks.ignoreBlockPct));
    const capacity = usable / perks.blockMult;
    absorbed = Math.min(dmg, capacity);
    blockLost = Math.min(t.block, Math.round(absorbed * perks.blockMult));
    t.block -= blockLost;
  }
  const toHp = Math.round((dmg - absorbed) * (1 + perks.hpBonusPct));
  t.hp -= toHp;
  return { blocked: blockLost, hpDamage: toHp, brokeBlock: hadBlock && t.block <= 0 };
}

export function weaponStat(physType: string, weaponClass: string): StatKey {
  if (physType === 'arcane' || weaponClass === 'arcane') return 'arc';
  if (weaponClass === 'ranged' || weaponClass === 'light') return 'prc';
  return 'mgt';
}
