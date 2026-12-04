import { BALANCE } from '../data/balance';
import { CARDS } from '../data/cards';
import { BRANCHES, CAPSTONES, CLASSES, SKILLS } from '../data/skills';
import type { BranchId, PassiveMods, PlayerSaveState, Stats } from '../data/types';
import { getArmor, resolveWeapon, type ResolvedWeapon } from './gear';

export function emptyMods(): PassiveMods {
  return { maxEnergy: 0, energyRegen: 0, maxMana: 0, maxHp: 0, vit: 0, mgt: 0, prc: 0, arc: 0, res: 0, perfectZonePct: 0, weaponDamagePct: 0, blockFlat: 0, drawBonus: 0, lootBonusPct: 0, scouting: 0, goldFindPct: 0, startBlock: 0, durabilityLossMult: 0 };
}

export function addMods(into: PassiveMods, m: Partial<PassiveMods> | undefined) {
  if (!m) return into;
  for (const k of Object.keys(m) as Array<keyof PassiveMods>) into[k] += m[k] ?? 0;
  return into;
}

export interface Derived {
  stats: Stats;
  mods: PassiveMods;
  flags: Set<string>;
  maxHp: number;
  maxEnergy: number;
  energyRegen: number;
  maxMana: number;
  weapon: ResolvedWeapon;
  gearCards: string[];
}

export function skillFlags(save: PlayerSaveState): Set<string> {
  const f = new Set<string>();
  for (const id of save.unlockedSkillIds) {
    const n = SKILLS[id];
    if (n?.flag) f.add(n.flag);
  }
  return f;
}

export function computeDerived(save: PlayerSaveState, opts: { includeFood?: boolean } = { includeFood: true }): Derived {
  const mods = emptyMods();
  const gearCards: string[] = [];
  const weapon = resolveWeapon(save.equipped.mainHand);
  gearCards.push(...weapon.boundCardIds);
  for (const slot of ['offHand', 'head', 'chest', 'legs', 'accessory'] as const) {
    const id = save.equipped[slot];
    if (!id) continue;
    const a = getArmor(id);
    addMods(mods, a.passive);
    gearCards.push(...a.boundCardIds);
  }
  for (const id of save.unlockedSkillIds) addMods(mods, SKILLS[id]?.passive);
  if (opts.includeFood !== false) for (const b of save.activeFoodBuffs) addMods(mods, b.effects);
  if (save.wellRested) addMods(mods, { maxHp: 0, energyRegen: 0, perfectZonePct: 5, res: 1 });
  // Mastery ranks
  const mr = save.masteryRanks;
  addMods(mods, { mgt: mr.vanguard, res: mr.vanguard, maxHp: mr.vanguard * 3 + mr.mystic * 4, prc: mr.marksman, perfectZonePct: mr.marksman * 3, arc: mr.mystic, vit: mr.artisan, lootBonusPct: mr.artisan * 5, goldFindPct: mr.artisan * 5 });

  const stats: Stats = {
    vit: save.stats.vit + mods.vit, mgt: save.stats.mgt + mods.mgt, prc: save.stats.prc + mods.prc,
    arc: save.stats.arc + mods.arc, res: save.stats.res + mods.res,
  };
  const cls = CLASSES[save.classId];
  const maxHp = 30 + Math.floor(stats.vit * BALANCE.hpFromVit) + (save.level - 1) * BALANCE.hpPerLevel + mods.maxHp;
  const maxMana = Math.min(8, BALANCE.baseMana + Math.floor(Math.max(0, stats.arc - 10) / 4) + mods.maxMana);
  const maxEnergy = Math.min(BALANCE.energyCap, cls.baseEnergy + Math.floor((save.level - 1) / 3) + mods.maxEnergy + weapon.bonusMaxEnergy);
  const energyRegen = Math.max(1, cls.energyRegen + mods.energyRegen);
  return { stats, mods, flags: skillFlags(save), maxHp, maxEnergy, energyRegen, maxMana, weapon, gearCards };
}

export function xpToNext(level: number) {
  return BALANCE.xpForLevel(level);
}

/** Adds XP, returns number of levels gained. Mutates save. */
export function grantXp(save: PlayerSaveState, xp: number): number {
  save.xp += xp;
  let gained = 0;
  while (save.xp >= xpToNext(save.level)) {
    save.xp -= xpToNext(save.level);
    save.level += 1;
    save.unspentStatPoints += BALANCE.statPointsPerLevel;
    save.unspentSkillPoints += BALANCE.skillPointsPerLevel;
    gained++;
  }
  if (gained) {
    // heal the HP gained
    save.hp = Math.min(computeDerived(save).maxHp, save.hp + gained * 8);
  }
  return gained;
}

export function canUnlockSkill(save: PlayerSaveState, id: string): { ok: boolean; reason?: string } {
  const n = SKILLS[id];
  if (!n) return { ok: false, reason: 'Unknown skill' };
  if (save.unlockedSkillIds.includes(id)) return { ok: false, reason: 'Already learned' };
  if (save.unspentSkillPoints < 1) return { ok: false, reason: 'Need a Skill Point' };
  if (n.requires && !save.unlockedSkillIds.includes(n.requires)) return { ok: false, reason: `Requires ${SKILLS[n.requires].name}` };
  return { ok: true };
}

export function unlockSkill(save: PlayerSaveState, id: string): boolean {
  if (!canUnlockSkill(save, id).ok) return false;
  const n = SKILLS[id];
  save.unspentSkillPoints -= 1;
  save.unlockedSkillIds.push(id);
  if (n.kind === 'card' && n.cardId && CARDS[n.cardId]) save.deck.push(n.cardId);
  return true;
}

export function masteryCost(rank: number) {
  return { essence: 1 + Math.floor(rank / 3) };
}

export function canBuyMastery(save: PlayerSaveState, branch: BranchId): { ok: boolean; reason?: string } {
  if (!save.unlockedSkillIds.includes(CAPSTONES[branch])) return { ok: false, reason: `Reach the top of ${BRANCHES[branch].name} first` };
  const cost = masteryCost(save.masteryRanks[branch]);
  if ((save.carriedInventory.essence ?? 0) < cost.essence) return { ok: false, reason: `Need ${cost.essence} Dungeon Essence (carried)` };
  return { ok: true };
}

export function buyMastery(save: PlayerSaveState, branch: BranchId): boolean {
  if (!canBuyMastery(save, branch).ok) return false;
  const cost = masteryCost(save.masteryRanks[branch]);
  save.carriedInventory.essence -= cost.essence;
  if (save.carriedInventory.essence <= 0) delete save.carriedInventory.essence;
  save.masteryRanks[branch] += 1;
  return true;
}

export function respec(save: PlayerSaveState) {
  // refund skill points; remove unlocked skill cards from the deck
  const cardIds = save.unlockedSkillIds.map((id) => SKILLS[id]?.cardId).filter(Boolean) as string[];
  for (const c of cardIds) {
    const i = save.deck.indexOf(c);
    if (i >= 0) save.deck.splice(i, 1);
  }
  save.unspentSkillPoints += save.unlockedSkillIds.length;
  save.unlockedSkillIds = [];
}
