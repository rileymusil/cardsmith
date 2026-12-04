import { COMBINATIONS, RECIPES, RECIPE_SETS } from '../data/recipes';
import type { CombinationRule, PlayerSaveState, StationId } from '../data/types';
import { applyWeaponMod, isWeaponKey, itemInfo, matchesInput, resolveWeapon } from './gear';

export function countItem(save: PlayerSaveState, id: string, includeChest: boolean) {
  return (save.carriedInventory[id] ?? 0) + (includeChest ? save.globalChest[id] ?? 0 : 0);
}

export function addItem(inv: Record<string, number>, id: string, qty = 1) {
  inv[id] = (inv[id] ?? 0) + qty;
  if (inv[id] <= 0) delete inv[id];
}

/** Consume from carried first, then from the chest (when allowed). */
export function consume(save: PlayerSaveState, id: string, qty: number, includeChest: boolean): boolean {
  if (countItem(save, id, includeChest) < qty) return false;
  const fromCarried = Math.min(qty, save.carriedInventory[id] ?? 0);
  addItem(save.carriedInventory, id, -fromCarried);
  const rest = qty - fromCarried;
  if (rest > 0) addItem(save.globalChest, id, -rest);
  return true;
}

export function recipeStatus(save: PlayerSaveState, recipeId: string, stations: StationId[], includeChest: boolean) {
  const r = RECIPES[recipeId];
  const unlocked = save.unlockedRecipeIds.includes(recipeId);
  const stationOk = stations.includes(r.station);
  const missing: Array<{ id: string; need: number; have: number }> = [];
  for (const [id, need] of Object.entries(r.inputs)) {
    const have = countItem(save, id, includeChest);
    if (have < need) missing.push({ id, need, have });
  }
  return { recipe: r, unlocked, stationOk, missing, canCraft: unlocked && stationOk && missing.length === 0 };
}

export function craft(save: PlayerSaveState, recipeId: string, stations: StationId[], includeChest: boolean): boolean {
  const st = recipeStatus(save, recipeId, stations, includeChest);
  if (!st.canCraft) return false;
  for (const [id, need] of Object.entries(st.recipe.inputs)) consume(save, id, need, includeChest);
  addItem(save.carriedInventory, st.recipe.outputId, st.recipe.outputQty);
  save.stats_meta.crafted += 1;
  return true;
}

export function learnBlueprint(save: PlayerSaveState, setId: string): string[] {
  const ids = RECIPE_SETS[setId] ?? [];
  const added = ids.filter((id) => !save.unlockedRecipeIds.includes(id));
  save.unlockedRecipeIds.push(...added);
  return added;
}

export function findCombination(a: string, b: string): { rule: CombinationRule; weaponKey?: string; otherKey: string } | null {
  for (const rule of COMBINATIONS) {
    if (matchesInput(rule.inputA, a) && matchesInput(rule.inputB, b)) return { rule, weaponKey: isWeaponKey(a) ? a : undefined, otherKey: b };
    if (matchesInput(rule.inputA, b) && matchesInput(rule.inputB, a)) return { rule, weaponKey: isWeaponKey(b) ? b : undefined, otherKey: a };
  }
  return null;
}

export function combinationPreview(a: string, b: string): { ok: boolean; name?: string; description?: string; reason?: string; station?: StationId } {
  const f = findCombination(a, b);
  if (!f) return { ok: false, reason: 'These items do not combine.' };
  if (f.rule.outputId) {
    const info = itemInfo(f.rule.outputId);
    return { ok: true, name: info.name, description: info.description, station: f.rule.station };
  }
  if (f.rule.weaponModId && f.weaponKey) {
    const nk = applyWeaponMod(f.weaponKey, f.rule.weaponModId);
    if (!nk) return { ok: false, reason: 'This weapon already carries that infusion.' };
    const w = resolveWeapon(nk);
    return { ok: true, name: w.name, description: w.mods.map((m) => m.description).join(' '), station: f.rule.station };
  }
  return { ok: false, reason: 'Nothing happens.' };
}

/**
 * Combine two item keys. Keys may be in carried inventory, chest (if allowed) or the equipped main-hand.
 * Returns the resulting item key on success.
 */
export function combine(save: PlayerSaveState, a: string, b: string, stations: StationId[], includeChest: boolean): { ok: boolean; result?: string; reason?: string } {
  const f = findCombination(a, b);
  if (!f) return { ok: false, reason: 'These items do not combine.' };
  if (f.rule.station && !stations.includes(f.rule.station)) return { ok: false, reason: f.rule.note ?? 'Needs a special station.' };
  const has = (k: string) => countItem(save, k, includeChest) > 0 || save.equipped.mainHand === k;
  if (a === b ? countItem(save, a, includeChest) < 2 : !has(a) || !has(b)) return { ok: false, reason: 'Missing items.' };

  const takeOne = (k: string) => {
    if (countItem(save, k, includeChest) > 0) consume(save, k, 1, includeChest);
  };

  if (f.rule.outputId) {
    takeOne(a); takeOne(b);
    addItem(save.carriedInventory, f.rule.outputId, 1);
    markDiscovered(save, a, b);
    save.stats_meta.crafted += 1;
    return { ok: true, result: f.rule.outputId };
  }
  if (f.rule.weaponModId && f.weaponKey) {
    const nk = applyWeaponMod(f.weaponKey, f.rule.weaponModId);
    if (!nk) return { ok: false, reason: 'Already infused with that.' };
    const oldDur = save.weaponDurability[f.weaponKey] ?? resolveWeapon(f.weaponKey).maxDurability;
    const newMax = resolveWeapon(nk).maxDurability;
    const oldMax = resolveWeapon(f.weaponKey).maxDurability;
    takeOne(f.otherKey);
    if (save.equipped.mainHand === f.weaponKey && countItem(save, f.weaponKey, includeChest) === 0) {
      save.equipped.mainHand = nk;
    } else {
      consume(save, f.weaponKey, 1, includeChest);
      addItem(save.carriedInventory, nk, 1);
    }
    save.weaponDurability[nk] = Math.min(newMax, oldDur + (newMax - oldMax));
    markDiscovered(save, a, b);
    save.stats_meta.crafted += 1;
    return { ok: true, result: nk };
  }
  return { ok: false, reason: 'Nothing happens.' };
}

function markDiscovered(save: PlayerSaveState, a: string, b: string) {
  const key = [a.split('@')[0], b.split('@')[0]].sort().join('+');
  if (!save.discoveredCombos.includes(key)) save.discoveredCombos.push(key);
}
