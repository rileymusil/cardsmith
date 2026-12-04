import { BALANCE } from '../data/balance';
import { CARDS } from '../data/cards';
import { getEnemy } from '../data/enemies';
import { ITEMS } from '../data/items';
import { DUNGEONS, LOCATIONS, QUESTS, REGIONS } from '../data/world';
import type { EnemyFamily, PlayerSaveState } from '../data/types';
import type { CombatState } from './combatEngine';
import { addItem } from './craftingEngine';
import { isGearKey, resolveWeapon } from './gear';
import { computeDerived, grantXp } from './progression';

export interface DungeonRun {
  dungeonId: string;
  waveIndex: number;
  cleared: boolean[];
  lootSoFar: Record<string, number>;
  goldSoFar: number;
  xpSoFar: number;
}

export function weaponDurability(save: PlayerSaveState, key = save.equipped.mainHand) {
  return save.weaponDurability[key] ?? resolveWeapon(key).maxDurability;
}

export function locationUnlocked(save: PlayerSaveState, locId: string) {
  const l = LOCATIONS[locId];
  if (!l) return false;
  if (l.requiresFlag && !save.flags[l.requiresFlag]) return false;
  const reg = REGIONS[l.region];
  if (reg?.requiresFlag && !save.flags[reg.requiresFlag]) return false;
  return true;
}

export interface CombatOutcome {
  won: boolean;
  levelsGained: number;
  loot: Record<string, number>;
  gold: number;
  xp: number;
  bossCards: string[];
  goldLost?: number;
  itemsLost?: Record<string, number>;
  questsReady: string[];
}

/** Writes combat results back into the save (HP, durability, bag, rewards). */
export function applyCombatResult(save: PlayerSaveState, c: CombatState): CombatOutcome {
  const won = c.phase === 'won';
  save.hp = Math.max(0, c.player.hp);
  save.weaponDurability[save.equipped.mainHand] = c.durability;
  // sync potions back
  for (const [id, n] of Object.entries(save.carriedInventory)) {
    if (ITEMS[id]?.potion) {
      const left = c.bag[id] ?? 0;
      if (left !== n) addItem(save.carriedInventory, id, left - n);
    }
  }
  save.gold = Math.max(0, save.gold - c.goldStolen);
  if (c.foodTurnsStolen) {
    for (const b of save.activeFoodBuffs) b.encountersLeft -= c.foodTurnsStolen;
    save.activeFoodBuffs = save.activeFoodBuffs.filter((b) => b.encountersLeft > 0);
  }
  // kills count even on defeat
  for (const [fam, n] of Object.entries(c.kills) as Array<[EnemyFamily, number]>) {
    save.killCounts[fam] = (save.killCounts[fam] ?? 0) + n;
    for (const qid of save.activeQuests) {
      const q = QUESTS[qid];
      if (q?.objective.type === 'kill' && (q.objective.family === fam || q.objective.family === 'any')) {
        save.questProgress[qid] = (save.questProgress[qid] ?? 0) + n;
      }
    }
  }
  const out: CombatOutcome = { won, levelsGained: 0, loot: {}, gold: 0, xp: 0, bossCards: [], questsReady: [] };
  save.stats_meta.perfects += c.perfects;
  if (won) {
    save.stats_meta.battlesWon += 1;
    save.gold += c.gold;
    for (const [id, n] of Object.entries(c.loot)) addItem(save.carriedInventory, id, n);
    out.loot = c.loot; out.gold = c.gold; out.xp = c.xp;
    for (const bossId of c.bossesKilled) {
      const def = getEnemy(bossId);
      const base = bossId.replace(/^ascended_/, '');
      save.flags[`boss_${base}`] = true;
      if (bossId.startsWith('ascended_')) save.flags[`apex_${base}`] = true;
      save.bossRespawnCounters[bossId] = (save.bossRespawnCounters[bossId] ?? 0) + 1;
      if (def.bossCardId && CARDS[def.bossCardId] && !save.deck.includes(def.bossCardId)) {
        save.deck.push(def.bossCardId);
        out.bossCards.push(def.bossCardId);
      }
    }
    out.levelsGained = grantXp(save, c.xp);
  }
  out.questsReady = readyQuests(save);
  return out;
}

/** Walking between waves (GDD §8.3). */
export function intermissionWalk(save: PlayerSaveState): { healed: number } {
  save.fullness = Math.max(0, save.fullness - BALANCE.digestPerWalk);
  for (const b of save.activeFoodBuffs) b.encountersLeft -= 1;
  save.activeFoodBuffs = save.activeFoodBuffs.filter((b) => b.encountersLeft > 0);
  let healed = 0;
  const d = computeDerived(save);
  if (d.flags.has('trail_mending')) {
    healed = Math.min(Math.floor(d.maxHp * 0.1), d.maxHp - save.hp);
    save.hp += healed;
  }
  return { healed };
}

/** Defeat: respawn at last town at 50% HP, lose 25% carried gold and raw resources. */
export function applyDefeat(save: PlayerSaveState): { goldLost: number; itemsLost: Record<string, number> } {
  const d = computeDerived(save);
  const mult = d.flags.has('safe_satchel') ? 0.5 : 1;
  const goldLost = Math.floor(save.gold * BALANCE.defeatGoldLossPct * mult);
  save.gold -= goldLost;
  const itemsLost: Record<string, number> = {};
  for (const [id, n] of Object.entries(save.carriedInventory)) {
    if (isGearKey(id)) continue;
    const it = ITEMS[id];
    if (!it || it.kind === 'trophy' || it.kind === 'blueprint') continue;
    const lose = Math.floor(n * BALANCE.defeatResourceLossPct * mult);
    if (lose > 0) { itemsLost[id] = lose; addItem(save.carriedInventory, id, -lose); }
  }
  save.currentNodeId = save.lastVisitedTownId;
  save.hp = Math.max(1, Math.floor(d.maxHp * BALANCE.respawnHpPct));
  save.activeFoodBuffs = [];
  save.fullness = 0;
  save.wellRested = false;
  save.stats_meta.deaths += 1;
  return { goldLost, itemsLost };
}

export function eatFood(save: PlayerSaveState, itemId: string): { ok: boolean; reason?: string; healed?: number } {
  const it = ITEMS[itemId];
  if (!it?.food) return { ok: false, reason: 'Not edible' };
  if ((save.carriedInventory[itemId] ?? 0) < 1) return { ok: false, reason: 'You have none' };
  if (save.fullness + it.food.fullness > 100) return { ok: false, reason: 'Too full!' };
  const d = computeDerived(save);
  const gourmet = d.flags.has('gourmet');
  const raw = it.food.heal + Math.floor(d.maxHp * (it.food.healPct ?? 0)) + Math.floor(Math.max(0, d.stats.vit - 10) * 0.5);
  const heal = Math.round(raw * (gourmet ? 1.25 : 1));
  const healed = Math.min(heal, d.maxHp - save.hp);
  save.hp += healed;
  save.fullness = Math.min(100, save.fullness + it.food.fullness);
  addItem(save.carriedInventory, itemId, -1);
  if (it.food.buff) {
    const b = it.food.buff;
    save.activeFoodBuffs = save.activeFoodBuffs.filter((x) => x.id !== itemId);
    save.activeFoodBuffs.push({ id: itemId, name: b.name, encountersLeft: b.encounters + (gourmet ? 1 : 0), effects: b.effects });
  }
  return { ok: true, healed };
}

export function repairCost(save: PlayerSaveState) {
  const max = resolveWeapon(save.equipped.mainHand).maxDurability;
  const cur = weaponDurability(save);
  return Math.ceil((max - cur) * BALANCE.repairCostPerPoint);
}

export function repairWeapon(save: PlayerSaveState, amount?: number) {
  const max = resolveWeapon(save.equipped.mainHand).maxDurability;
  const cur = weaponDurability(save);
  save.weaponDurability[save.equipped.mainHand] = Math.min(max, cur + (amount ?? max));
}

// ---------------- Quests ----------------
export function questComplete(save: PlayerSaveState, qid: string): boolean {
  const q = QUESTS[qid];
  if (!q) return false;
  const o = q.objective;
  if (o.type === 'flag') return !!save.flags[o.flag];
  if (o.type === 'kill') return (save.questProgress[qid] ?? 0) >= o.count;
  return (save.carriedInventory[o.itemId] ?? 0) >= o.qty;
}

export function readyQuests(save: PlayerSaveState) {
  return save.activeQuests.filter((q) => questComplete(save, q));
}

export function availableQuests(save: PlayerSaveState, giver: 'tavern' | 'board') {
  return Object.values(QUESTS).filter((q) => {
    if (giver === 'board' ? q.giver !== 'board' : q.giver === 'board') return false;
    if (save.activeQuests.includes(q.id)) return false;
    if (!q.repeatable && save.completedQuests.includes(q.id)) return false;
    if (q.requiresFlag && !save.flags[q.requiresFlag]) return false;
    if (giver === 'board' && !save.bountyBoard.includes(q.id)) return false;
    return true;
  });
}

export function turnInQuest(save: PlayerSaveState, qid: string): { ok: boolean; levels: number } {
  const q = QUESTS[qid];
  if (!q || !questComplete(save, qid)) return { ok: false, levels: 0 };
  if (q.objective.type === 'deliver') addItem(save.carriedInventory, q.objective.itemId, -q.objective.qty);
  save.activeQuests = save.activeQuests.filter((x) => x !== qid);
  if (!save.completedQuests.includes(qid)) save.completedQuests.push(qid);
  save.flags[q.completeFlag] = true;
  delete save.questProgress[qid];
  save.gold += q.rewardGold;
  for (const [id, n] of Object.entries(q.rewardItems ?? {})) addItem(save.carriedInventory, id, n);
  if (q.repeatable) save.bountyBoard = save.bountyBoard.filter((b) => b !== qid);
  return { ok: true, levels: grantXp(save, q.rewardXp) };
}

export function rollBountyBoard(save: PlayerSaveState, rand: () => number = Math.random) {
  const pool = Object.values(QUESTS).filter((q) => q.giver === 'board' && (!q.requiresFlag || save.flags[q.requiresFlag]));
  const picks: string[] = [];
  const copy = [...pool];
  while (picks.length < 3 && copy.length) {
    const i = Math.floor(rand() * copy.length);
    picks.push(copy.splice(i, 1)[0].id);
  }
  save.bountyBoard = picks;
}

export function newDay(save: PlayerSaveState) {
  save.day += 1;
  save.gatheredToday = [];
  rollBountyBoard(save);
}

export function gather(save: PlayerSaveState, locId: string, rand: () => number = Math.random): Record<string, number> | null {
  const loc = LOCATIONS[locId];
  if (!loc?.gather || save.gatheredToday.includes(locId)) return null;
  const d = computeDerived(save);
  const got: Record<string, number> = {};
  for (const g of loc.gather) {
    if (rand() < Math.min(1, g.chance * (1 + d.mods.lootBonusPct / 100))) {
      const n = g.min + Math.floor(rand() * (g.max - g.min + 1));
      got[g.itemId] = n;
      addItem(save.carriedInventory, g.itemId, n);
    }
  }
  save.gatheredToday.push(locId);
  return got;
}

export function dungeonFor(locId: string) {
  const l = LOCATIONS[locId];
  return l?.dungeonId ? DUNGEONS[l.dungeonId] : undefined;
}
