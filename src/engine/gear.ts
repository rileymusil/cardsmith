import { ARMOR, WEAPONS, WEAPON_MODS } from '../data/equipment';
import { ITEMS } from '../data/items';
import type { ArmorDef, ItemDef, WeaponDef, WeaponMod } from '../data/types';

/** Weapon instances are encoded as "baseId@mod@mod" so infusions persist in saves. */
export interface ResolvedWeapon extends WeaponDef {
  key: string;
  baseId: string;
  mods: WeaponMod[];
  damageBonusPct: number;
  bonusMaxEnergy: number;
  flatDamage: number;
  selfDamage: number;
}

export function parseWeaponKey(key: string): { baseId: string; modIds: string[] } {
  const [baseId, ...modIds] = key.split('@');
  return { baseId, modIds };
}

export function isWeaponKey(key: string): boolean {
  return !!WEAPONS[parseWeaponKey(key).baseId];
}
export function isArmorKey(key: string): boolean {
  return !!ARMOR[key];
}
export function isGearKey(key: string) {
  return isWeaponKey(key) || isArmorKey(key);
}

export function resolveWeapon(key: string): ResolvedWeapon {
  const { baseId, modIds } = parseWeaponKey(key);
  const base = WEAPONS[baseId];
  if (!base) throw new Error(`Unknown weapon ${key}`);
  const mods = modIds.map((m) => WEAPON_MODS[m]).filter(Boolean);
  let element = base.element;
  let damageBonusPct = 0, bonusMaxEnergy = 0, flatDamage = 0, bonusDurability = 0, selfDamage = 0;
  const bound = [...base.boundCardIds];
  let onHit = base.onHitStatus;
  const elementMod = mods.find((m) => m.slotKind === 'element');
  const trophyMod = mods.find((m) => m.slotKind === 'trophy');
  for (const m of mods) {
    if (m.addElement) element = m.addElement;
    damageBonusPct += m.damageBonusPct ?? 0;
    bonusMaxEnergy += m.bonusMaxEnergy ?? 0;
    flatDamage += m.flatDamage ?? 0;
    bonusDurability += m.bonusDurability ?? 0;
    if (m.injectCardId) bound.push(m.injectCardId);
    if (m.onHitStatus) onHit = m.onHitStatus;
    if (m.id === 'dark') selfDamage += 1;
  }
  const prefix = [elementMod?.label, trophyMod?.label].filter(Boolean).join(' ');
  return {
    ...base,
    key, baseId,
    name: prefix ? `${prefix} ${base.name}` : base.name,
    element,
    mods,
    damageBonusPct, bonusMaxEnergy, flatDamage, selfDamage,
    maxDurability: base.maxDurability + bonusDurability,
    boundCardIds: bound,
    onHitStatus: onHit,
  };
}

export function applyWeaponMod(key: string, modId: string): string | null {
  const mod = WEAPON_MODS[modId];
  if (!mod) return null;
  const { baseId, modIds } = parseWeaponKey(key);
  if (modIds.includes(modId)) return null;
  // replace any existing mod of same slot kind
  const kept = modIds.filter((m) => WEAPON_MODS[m]?.slotKind !== mod.slotKind);
  return [baseId, ...kept, modId].join('@');
}

export function getArmor(id: string): ArmorDef {
  const a = ARMOR[id];
  if (!a) throw new Error(`Unknown armor ${id}`);
  return a;
}

export interface ItemInfo {
  key: string;
  name: string;
  icon: string;
  kind: ItemDef['kind'];
  description: string;
  value: number;
  tags: string[];
  rarity: NonNullable<ItemDef['rarity']>;
  item?: ItemDef;
  weapon?: ResolvedWeapon;
  armor?: ArmorDef;
}

const TIER_RARITY: Array<ItemInfo['rarity']> = ['common', 'common', 'uncommon', 'rare', 'legendary'];

export function itemInfo(key: string): ItemInfo {
  if (isWeaponKey(key)) {
    const w = resolveWeapon(key);
    return {
      key, name: w.name, icon: w.icon, kind: 'weapon', value: (w.price ?? 50) + w.mods.length * 40,
      description: w.description + (w.mods.length ? ' ' + w.mods.map((m) => m.description).join(' ') : ''),
      tags: ['weapon', 'gear', `weapon_${w.physicalType}`], rarity: w.mods.some((m) => m.slotKind === 'trophy') ? 'legendary' : TIER_RARITY[w.tier] ?? 'common', weapon: w,
    };
  }
  if (isArmorKey(key)) {
    const a = ARMOR[key];
    return { key, name: a.name, icon: a.icon, kind: 'armor', value: a.price ?? 30, description: a.description, tags: ['armor', 'gear', a.slot], rarity: TIER_RARITY[a.tier] ?? 'common', armor: a };
  }
  const it = ITEMS[key];
  if (!it) return { key, name: key, icon: 'unknown', kind: 'material', value: 0, description: 'Unknown item', tags: [], rarity: 'common' };
  return { key, name: it.name, icon: it.icon, kind: it.kind, value: it.value, description: it.description, tags: it.tags, rarity: it.rarity ?? 'common', item: it };
}

export function matchesInput(input: string, key: string): boolean {
  if (input.startsWith('tag:')) {
    const tag = input.slice(4);
    return itemInfo(key).tags.includes(tag);
  }
  return input === key;
}
