import type { ArmorDef, WeaponDef, WeaponMod } from './types';

const w = (d: WeaponDef) => d;
const a = (d: ArmorDef) => d;

export const WEAPONS: Record<string, WeaponDef> = Object.fromEntries([
  // Tier 1 starters
  w({ id: 'iron_shortsword', name: 'Iron Shortsword', tier: 1, weaponClass: 'heavy', physicalType: 'slashing', energyCost: 4, baseDamage: 10, maxDurability: 25, qteSpeed: 1, qteHits: 1, boundCardIds: ['quick_slash', 'quick_slash'], icon: 'sword', sprite: 'sword', description: 'A dependable starter blade.' , price: 40}),
  w({ id: 'hunters_shortbow', name: "Hunter's Shortbow", tier: 1, weaponClass: 'ranged', physicalType: 'piercing', energyCost: 3, baseDamage: 8, maxDurability: 25, qteSpeed: 1.25, qteHits: 1, boundCardIds: ['feather_shot', 'feather_shot'], icon: 'bow', sprite: 'bow', description: 'Light, quick, precise.', price: 40 }),
  w({ id: 'oak_staff', name: 'Oak Acolyte Staff', tier: 1, weaponClass: 'arcane', physicalType: 'arcane', energyCost: 3, baseDamage: 7, maxDurability: 25, qteSpeed: 0.9, qteHits: 1, boundCardIds: ['spark_bolt', 'spark_bolt'], icon: 'staff', sprite: 'staff', description: 'Hums with novice magic.', price: 40 }),
  w({ id: 'rusty_dagger', name: 'Rusty Dagger', tier: 1, weaponClass: 'light', physicalType: 'piercing', energyCost: 3, baseDamage: 4, maxDurability: 20, qteSpeed: 1.4, qteHits: 2, boundCardIds: ['twin_cut', 'twin_cut'], icon: 'dagger', sprite: 'dagger', description: 'Two quick stabs per action.', price: 30 }),
  // Tier 2
  w({ id: 'steel_sword', name: 'Steel Sword', tier: 2, weaponClass: 'heavy', physicalType: 'slashing', energyCost: 4, baseDamage: 14, maxDurability: 35, qteSpeed: 1, qteHits: 1, boundCardIds: ['steel_cleave', 'steel_cleave'], icon: 'sword', sprite: 'sword_steel', description: 'Forged steel. Takes infusions well.', price: 110 }),
  w({ id: 'iron_mace', name: 'Iron Mace', tier: 2, weaponClass: 'heavy', physicalType: 'bludgeoning', energyCost: 4, baseDamage: 12, maxDurability: 40, qteSpeed: 0.85, qteHits: 1, boundCardIds: ['crushing_blow', 'crushing_blow'], icon: 'mace', sprite: 'mace', description: 'Deals 2× damage against Block.', price: 110 }),
  w({ id: 'steel_dagger', name: 'Steel Stiletto', tier: 2, weaponClass: 'light', physicalType: 'piercing', energyCost: 3, baseDamage: 6, maxDurability: 30, qteSpeed: 1.45, qteHits: 2, boundCardIds: ['twin_cut', 'riposte'], icon: 'dagger', sprite: 'dagger', description: 'Rapid multi-hit strikes.', price: 100 }),
  w({ id: 'longbow', name: 'Yew Longbow', tier: 2, weaponClass: 'ranged', physicalType: 'piercing', energyCost: 3, baseDamage: 11, maxDurability: 32, qteSpeed: 1.3, qteHits: 1, boundCardIds: ['volley', 'feather_shot'], icon: 'bow', sprite: 'bow', description: 'Long reach, piercing volleys.', price: 105 }),
  w({ id: 'willow_wand', name: 'Willow Wand', tier: 2, weaponClass: 'arcane', physicalType: 'arcane', energyCost: 2, baseDamage: 7, maxDurability: 30, qteSpeed: 1.1, qteHits: 1, boundCardIds: ['hex_bolt', 'spark_bolt'], icon: 'wand', sprite: 'wand', description: 'Cheap to swing, potent with hexes.', price: 100 }),
  // Tier 3
  w({ id: 'battle_axe', name: 'Bearded Battleaxe', tier: 3, weaponClass: 'heavy', physicalType: 'slashing', energyCost: 5, baseDamage: 20, maxDurability: 40, qteSpeed: 0.8, qteHits: 1, boundCardIds: ['heavy_swing', 'cleave'], icon: 'axe', sprite: 'axe', description: 'Huge cleaving swings.', price: 220 }),
  w({ id: 'warhammer', name: 'Dwarven Warhammer', tier: 3, weaponClass: 'heavy', physicalType: 'bludgeoning', energyCost: 5, baseDamage: 18, maxDurability: 50, qteSpeed: 0.75, qteHits: 1, boundCardIds: ['crushing_blow', 'quake'], icon: 'mace', sprite: 'hammer', description: 'Shatters armor and bone.', price: 230 }),
  w({ id: 'crossbow', name: 'Gnomish Crossbow', tier: 3, weaponClass: 'ranged', physicalType: 'piercing', energyCost: 4, baseDamage: 16, maxDurability: 40, qteSpeed: 1.5, qteHits: 1, boundCardIds: ['bolt_shot', 'bolt_shot'], icon: 'crossbow', sprite: 'crossbow', description: 'Gnome-engineered precision.', price: 220 }),
  w({ id: 'grimoire', name: 'Fae Grimoire', tier: 3, weaponClass: 'arcane', physicalType: 'arcane', energyCost: 3, baseDamage: 12, maxDurability: 40, qteSpeed: 1.0, qteHits: 1, boundCardIds: ['tome_insight', 'hex_bolt'], icon: 'book', sprite: 'tome', description: 'Pages whisper spells.', price: 220 }),
  w({ id: 'cold_iron_blade', name: 'Cold Iron Blade', tier: 3, weaponClass: 'heavy', physicalType: 'slashing', element: 'frost', energyCost: 4, baseDamage: 15, maxDurability: 40, qteSpeed: 1, qteHits: 1, boundCardIds: ['frost_bite', 'steel_cleave'], icon: 'sword', sprite: 'sword_steel', description: 'Bane of the Fae.', price: 240 }),
  // Tier 4
  w({ id: 'mithril_rapier', name: 'Mithril Rapier', tier: 4, weaponClass: 'light', physicalType: 'piercing', energyCost: 3, baseDamage: 10, maxDurability: 50, qteSpeed: 1.6, qteHits: 3, boundCardIds: ['twin_cut', 'riposte'], icon: 'dagger', sprite: 'rapier', description: 'Three lightning-fast thrusts.', price: 400 }),
  w({ id: 'runed_greatsword', name: 'Runed Greatsword', tier: 4, weaponClass: 'heavy', physicalType: 'slashing', energyCost: 5, baseDamage: 26, maxDurability: 55, qteSpeed: 0.85, qteHits: 1, boundCardIds: ['heavy_swing', 'cleave'], icon: 'sword', sprite: 'greatsword', description: 'Ancient runes flare on impact.', price: 420 }),
  w({ id: 'holy_mace', name: 'Sunforged Mace', tier: 4, weaponClass: 'heavy', physicalType: 'bludgeoning', element: 'holy', energyCost: 4, baseDamage: 20, maxDurability: 55, qteSpeed: 0.9, qteHits: 1, boundCardIds: ['radiant_smite', 'crushing_blow'], icon: 'mace', sprite: 'mace_gold', description: 'Blessed by the Valemont clergy. Bane of demons and undead.', price: 450 }),
  w({ id: 'archmage_staff', name: 'Archmage Staff', tier: 4, weaponClass: 'arcane', physicalType: 'arcane', energyCost: 3, baseDamage: 16, maxDurability: 50, qteSpeed: 1.05, qteHits: 1, boundCardIds: ['hex_bolt', 'tome_insight'], icon: 'staff', sprite: 'staff_gem', description: 'A crystal-capped staff of great power.', price: 430 }),
].map((d) => [d.id, d]));

export const ARMOR: Record<string, ArmorDef> = Object.fromEntries([
  // Chest
  a({ id: 'tattered_brigandine', name: 'Tattered Brigandine', tier: 1, slot: 'chest', weight: 'medium', boundCardIds: ['brace', 'brace'], icon: 'chest', tint: '#7a5a3a', description: 'Patched but sturdy.', price: 30 }),
  a({ id: 'leather_vest', name: 'Leather Vest', tier: 1, slot: 'chest', weight: 'medium', boundCardIds: ['sidestep', 'sidestep'], icon: 'chest', tint: '#8a5a2b', description: 'Light and flexible.', price: 30 }),
  a({ id: 'apprentice_robe', name: 'Apprentice Robe', tier: 1, slot: 'chest', weight: 'light', boundCardIds: ['ward', 'ward'], icon: 'robe', tint: '#3e5ba9', description: 'Embroidered with minor wards.', price: 30 }),
  a({ id: 'chainmail', name: 'Chainmail Hauberk', tier: 2, slot: 'chest', weight: 'medium', boundCardIds: ['counter_stance', 'brace'], icon: 'chest', tint: '#9aa3ad', passive: { res: 1 }, description: 'Balanced defense and counters.', price: 90 }),
  a({ id: 'iron_cuirass', name: 'Iron Cuirass', tier: 2, slot: 'chest', weight: 'heavy', boundCardIds: ['plate_guard', 'plate_guard'], icon: 'plate', tint: '#7d8691', passive: { res: 2 }, description: 'Heavy plate. Big Block.', price: 110 }),
  a({ id: 'silk_robe', name: 'Fae Silk Robe', tier: 2, slot: 'chest', weight: 'light', boundCardIds: ['silk_focus', 'ward'], icon: 'robe', tint: '#b06bd6', passive: { arc: 2 }, description: 'Woven by fairies; amplifies magic.', price: 120 }),
  a({ id: 'royal_plate', name: 'Royal Plate', tier: 4, slot: 'chest', weight: 'heavy', boundCardIds: ['royal_aegis', 'plate_guard'], icon: 'plate', tint: '#c9b26b', passive: { res: 3, vit: 2 }, description: 'Valemont knight-captain plate.', price: 380 }),
  // Head
  a({ id: 'leather_cap', name: 'Leather Cap', tier: 1, slot: 'head', weight: 'medium', boundCardIds: ['nimble_step'], icon: 'helm', tint: '#8a5a2b', description: 'Better than nothing.', price: 25 }),
  a({ id: 'iron_helm', name: 'Iron Helm', tier: 2, slot: 'head', weight: 'heavy', boundCardIds: ['iron_wall'], icon: 'helm', tint: '#7d8691', passive: { res: 1 }, description: 'Solid iron.', price: 70 }),
  a({ id: 'hunters_hood', name: "Hunter's Hood", tier: 2, slot: 'head', weight: 'light', boundCardIds: ['helm_focus'], icon: 'hood', tint: '#3f6b3a', passive: { prc: 2 }, description: 'Sharpens the eye.', price: 70 }),
  a({ id: 'circlet', name: 'Sage Circlet', tier: 3, slot: 'head', weight: 'light', boundCardIds: ['silk_focus'], icon: 'crown', tint: '#e0c060', passive: { arc: 2, maxMana: 1 }, description: '+1 Max Mana.', price: 180 }),
  // Legs
  a({ id: 'cloth_trousers', name: 'Cloth Trousers', tier: 1, slot: 'legs', weight: 'light', boundCardIds: ['nimble_step'], icon: 'legs', tint: '#6b5b4b', description: 'Simple and light.', price: 20 }),
  a({ id: 'leather_greaves', name: 'Leather Greaves', tier: 2, slot: 'legs', weight: 'medium', boundCardIds: ['sidestep'], icon: 'legs', tint: '#8a5a2b', passive: { prc: 1 }, description: 'Lets you dodge.', price: 60 }),
  a({ id: 'iron_greaves', name: 'Iron Greaves', tier: 2, slot: 'legs', weight: 'heavy', boundCardIds: ['iron_wall'], icon: 'legs', tint: '#7d8691', passive: { res: 1 }, description: 'Plated legs.', price: 70 }),
  // Off-hand
  a({ id: 'wooden_buckler', name: 'Wooden Buckler', tier: 1, slot: 'offHand', weight: 'medium', boundCardIds: ['shield_bash'], icon: 'shield', tint: '#8a5a2b', description: 'A small round shield.', price: 35 }),
  a({ id: 'kite_shield', name: 'Kite Shield', tier: 2, slot: 'offHand', weight: 'heavy', boundCardIds: ['shield_bash', 'iron_wall'], icon: 'shield', tint: '#7d8691', passive: { startBlock: 4 }, description: 'Start each fight with 4 Block.', price: 100 }),
  a({ id: 'parrying_dagger', name: 'Parrying Dagger', tier: 2, slot: 'offHand', weight: 'light', boundCardIds: ['riposte'], icon: 'dagger', tint: '#9aa3ad', passive: { prc: 1 }, description: 'For deft counters.', price: 80 }),
  a({ id: 'spell_focus', name: 'Crystal Focus', tier: 2, slot: 'offHand', weight: 'light', boundCardIds: ['silk_focus'], icon: 'orb', tint: '#6bc4d6', passive: { arc: 2 }, description: 'Focuses arcane energy.', price: 100 }),
  // Accessories
  a({ id: 'trackers_spyglass', name: "Tracker's Spyglass", tier: 1, slot: 'accessory', boundCardIds: [], icon: 'spyglass', passive: { scouting: 1 }, description: 'Reveals the next wave during Intermission.', price: 90 }),
  a({ id: 'lucky_charm', name: 'Lucky Rabbit Foot', tier: 1, slot: 'accessory', boundCardIds: [], icon: 'charm', passive: { lootBonusPct: 25, goldFindPct: 15 }, description: '+25% loot, +15% gold.', price: 80 }),
  a({ id: 'energy_ring', name: 'Ring of Vigor', tier: 2, slot: 'accessory', boundCardIds: [], icon: 'ring', passive: { maxEnergy: 1, energyRegen: 1 }, description: '+1 Max Energy, +1 Energy regen.', price: 160 }),
  a({ id: 'pixie_pendant', name: 'Pixie Pendant', tier: 2, slot: 'accessory', boundCardIds: [], icon: 'amulet', passive: { perfectZonePct: 25, maxMana: 1 }, description: '+25% Perfect zone, +1 Max Mana.', price: 150 }),
  a({ id: 'gnome_gearwatch', name: 'Gnome Gearwatch', tier: 2, slot: 'accessory', boundCardIds: [], icon: 'gear', passive: { drawBonus: 1 }, description: 'Draw 1 extra card each turn.', price: 170 }),
  a({ id: 'witch_eye', name: "Witch's Eye", tier: 3, slot: 'accessory', boundCardIds: [], icon: 'eye', passive: { scouting: 1, arc: 2 }, description: 'Scouting plus +2 Arcana.', price: 190 }),
].map((d) => [d.id, d]));

export const WEAPON_MODS: Record<string, WeaponMod> = {
  fire: { id: 'fire', label: 'Fire-Infused', slotKind: 'element', addElement: 'fire', flatDamage: 4, injectCardId: 'flame_arc', onHitStatus: { status: 'burn', value: 2 }, description: '+4 Fire dmg, 2 Burn on hit, injects Flame Arc.' },
  frost: { id: 'frost', label: 'Frost-Infused', slotKind: 'element', addElement: 'frost', flatDamage: 3, injectCardId: 'frost_bite', onHitStatus: { status: 'weak', value: 1 }, description: '+3 Frost dmg, 1 Weak on hit, injects Frost Bite.' },
  poison: { id: 'poison', label: 'Venomous', slotKind: 'element', addElement: 'poison', flatDamage: 2, injectCardId: 'venom_edge', onHitStatus: { status: 'poison', value: 3 }, description: '+2 dmg, 3 Poison on hit, injects Venom Edge.' },
  lightning: { id: 'lightning', label: 'Storm-Charged', slotKind: 'element', addElement: 'lightning', flatDamage: 3, injectCardId: 'static_lash', onHitStatus: { status: 'shock', value: 2 }, description: '+3 Lightning dmg, 2 Shock on hit, injects Static Lash.' },
  holy: { id: 'holy', label: 'Blessed', slotKind: 'element', addElement: 'holy', flatDamage: 5, injectCardId: 'radiant_smite', description: '+5 Holy dmg, injects Radiant Smite.' },
  dark: { id: 'dark', label: 'Dark-Forged', slotKind: 'element', addElement: 'dark', flatDamage: 7, injectCardId: 'shadow_rend', onHitStatus: { status: 'vulnerable', value: 1 }, description: '+7 Dark dmg, 1 Vulnerable on hit, injects Shadow Rend. Wielding it costs 1 HP per swing.' },
  simian: { id: 'simian', label: 'Simian-Blessed', slotKind: 'trophy', damageBonusPct: 25, bonusMaxEnergy: 1, description: '+25% Weapon Damage, +1 Max Energy while equipped.' },
  briar: { id: 'briar', label: 'Briar-Cursed', slotKind: 'trophy', damageBonusPct: 10, onHitStatus: { status: 'poison', value: 2 }, injectCardId: 'briar_lash', description: '+10% dmg, 2 Poison on hit, injects Briar Lash.' },
  warden: { id: 'warden', label: 'Warden-Forged', slotKind: 'trophy', damageBonusPct: 15, bonusDurability: 30, description: '+15% dmg, +30 Max Durability.' },
  lich: { id: 'lich', label: 'Soulbound', slotKind: 'trophy', damageBonusPct: 20, injectCardId: 'lich_drain', description: '+20% dmg, injects Lich\'s Grasp.' },
  crown: { id: 'crown', label: 'Crowned', slotKind: 'trophy', damageBonusPct: 40, bonusMaxEnergy: 2, addElement: 'holy', description: '+40% dmg, +2 Max Energy, Holy element.' },
  grimtooth: { id: 'grimtooth', label: 'Grimtooth', slotKind: 'trophy', damageBonusPct: 15, onHitStatus: { status: 'burn', value: 3 }, description: '+15% dmg, 3 Burn on hit.' },
};
