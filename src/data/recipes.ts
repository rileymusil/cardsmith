import type { CombinationRule, RecipeDef } from './types';

const r = (id: string, outputId: string, station: RecipeDef['station'], inputs: Record<string, number>, starter = false, outputQty = 1): RecipeDef =>
  ({ id, outputId, station, inputs, starter, outputQty });

export const RECIPES: Record<string, RecipeDef> = Object.fromEntries([
  // Starter (GDD §12.3)
  r('steel_sword', 'steel_sword', 'forge', { iron_ingot: 3, hardwood: 1 }, true),
  r('iron_mace', 'iron_mace', 'forge', { iron_ingot: 3, hardwood: 2 }, true),
  r('trackers_spyglass', 'trackers_spyglass', 'forge', { glass_shard: 2, copper_ingot: 2 }, true),
  r('hearty_venison_stew', 'hearty_venison_stew', 'kitchen', { raw_meat: 2, wild_herb: 1 }, true),
  r('plain_cake', 'plain_cake', 'kitchen', { wheat: 2, milk: 1, sugar: 1 }, true),
  r('fire_potion', 'fire_potion', 'apothecary', { ember_petal: 2, glass_vial: 1 }, true),
  r('venom_flask', 'venom_flask', 'apothecary', { spider_eye: 1, glass_vial: 1 }, true),
  // Starter utility
  r('smelt_iron', 'iron_ingot', 'forge', { iron_ore: 2 }, true),
  r('smelt_scrap', 'iron_ingot', 'forge', { scrap_metal: 3 }, true),
  r('smelt_copper', 'copper_ingot', 'forge', { copper_ore: 2 }, true),
  r('tan_leather', 'leather', 'forge', { wolf_pelt: 2 }, true),
  r('leather_cap', 'leather_cap', 'forge', { leather: 2 }, true),
  r('leather_greaves', 'leather_greaves', 'forge', { leather: 3 }, true),
  r('wooden_buckler', 'wooden_buckler', 'forge', { hardwood: 3, iron_ingot: 1 }, true),
  r('repair_kit', 'repair_kit', 'forge', { iron_ingot: 1, leather: 1 }, true),
  r('health_potion', 'health_potion', 'apothecary', { wild_herb: 2, glass_vial: 1 }, true),
  r('bread', 'bread', 'kitchen', { wheat: 2 }, true),
  r('jerky', 'jerky', 'kitchen', { raw_meat: 1 }, true),
  // Steel set
  r('steel_dagger', 'steel_dagger', 'forge', { iron_ingot: 2, leather: 1 }),
  r('longbow', 'longbow', 'forge', { hardwood: 3, leather: 1 }),
  r('chainmail', 'chainmail', 'forge', { iron_ingot: 4, leather: 1 }),
  r('iron_helm', 'iron_helm', 'forge', { iron_ingot: 2 }),
  r('willow_wand', 'willow_wand', 'forge', { hardwood: 2, glass_shard: 2 }),
  // Heavy set
  r('battle_axe', 'battle_axe', 'forge', { iron_ingot: 5, hardwood: 2, troll_tooth: 1 }),
  r('warhammer', 'warhammer', 'forge', { iron_ingot: 6, hardwood: 2, golem_core: 1 }),
  r('iron_cuirass', 'iron_cuirass', 'forge', { iron_ingot: 6, leather: 2 }),
  r('iron_greaves', 'iron_greaves', 'forge', { iron_ingot: 3, leather: 1 }),
  r('kite_shield', 'kite_shield', 'forge', { iron_ingot: 4, hardwood: 2 }),
  // Fae set (enchanter)
  r('silk_robe', 'silk_robe', 'enchanter', { fae_silk: 3, moonpetal: 1 }),
  r('grimoire', 'grimoire', 'enchanter', { fae_silk: 2, moonpetal: 2, sapphire: 1 }),
  r('pixie_pendant', 'pixie_pendant', 'enchanter', { sapphire: 1, moonpetal: 2 }),
  r('hunters_hood', 'hunters_hood', 'enchanter', { leather: 2, fae_silk: 1 }),
  r('spell_focus', 'spell_focus', 'enchanter', { sapphire: 1, glass_shard: 3 }),
  // Gnome set
  r('crossbow', 'crossbow', 'forge', { iron_ingot: 3, hardwood: 2, copper_ingot: 3 }),
  r('gnome_gearwatch', 'gnome_gearwatch', 'forge', { copper_ingot: 4, glass_shard: 2, storm_crystal: 1 }),
  r('storm_potion', 'storm_potion', 'apothecary', { storm_crystal: 1, glass_vial: 1 }),
  r('energy_ring', 'energy_ring', 'forge', { copper_ingot: 2, storm_crystal: 2, sapphire: 1 }),
  // Mithril set (master forge in Castle Valemont)
  r('smelt_mithril', 'mithril_ingot', 'master_forge', { mithril_ore: 2 }),
  r('mithril_rapier', 'mithril_rapier', 'master_forge', { mithril_ingot: 2, leather: 1, sapphire: 1 }),
  r('runed_greatsword', 'runed_greatsword', 'master_forge', { mithril_ingot: 3, iron_ingot: 4, golem_core: 2 }),
  r('archmage_staff', 'archmage_staff', 'master_forge', { mithril_ingot: 2, hardwood: 2, sapphire: 2, ectoplasm: 2 }),
  r('royal_plate', 'royal_plate', 'master_forge', { mithril_ingot: 4, iron_ingot: 4, leather: 2 }),
  r('holy_mace', 'holy_mace', 'master_forge', { mithril_ingot: 2, iron_ingot: 3, holy_water: 3 }),
  r('circlet', 'circlet', 'enchanter', { mithril_ingot: 1, sapphire: 2 }),
  // Kitchen set
  r('fish_stew', 'fish_stew', 'kitchen', { fish: 2, milk: 1, wild_herb: 1 }),
  r('mushroom_skewer', 'mushroom_skewer', 'kitchen', { mushroom: 3 }),
  r('honey_bread', 'honey_bread', 'kitchen', { wheat: 2, honey: 1 }),
  // Alchemy set
  r('antidote', 'antidote', 'apothecary', { wild_herb: 1, mushroom: 1, glass_vial: 1 }),
  r('steadfast_brew', 'steadfast_brew', 'apothecary', { iron_ore: 1, wild_herb: 1, glass_vial: 1 }),
  r('focus_tonic', 'focus_tonic', 'apothecary', { moonpetal: 1, glass_vial: 1 }),
  r('mana_draught', 'mana_draught', 'apothecary', { mushroom: 2, glass_vial: 1 }),
  r('frost_potion', 'frost_potion', 'apothecary', { frost_lily: 2, glass_vial: 1 }),
  r('adrenaline_tonic', 'adrenaline_tonic', 'apothecary', { ember_petal: 1, honey: 1, glass_vial: 1 }),
  // Witch-only
  r('cursed_brew', 'cursed_brew', 'witch', { bone_dust: 2, ectoplasm: 1, glass_vial: 1 }, true),
  r('witch_eye', 'witch_eye', 'witch', { spider_eye: 3, sapphire: 1, ectoplasm: 1 }, true),
  r('holy_potion', 'holy_potion', 'apothecary', { holy_water: 2, glass_vial: 1 }),
].map((d) => [d.id, d]));

export const RECIPE_SETS: Record<string, string[]> = {
  steel_set: ['steel_dagger', 'longbow', 'chainmail', 'iron_helm', 'willow_wand'],
  heavy_set: ['battle_axe', 'warhammer', 'iron_cuirass', 'iron_greaves', 'kite_shield'],
  fae_set: ['silk_robe', 'grimoire', 'pixie_pendant', 'hunters_hood', 'spell_focus'],
  gnome_set: ['crossbow', 'gnome_gearwatch', 'storm_potion', 'energy_ring'],
  mithril_set: ['smelt_mithril', 'mithril_rapier', 'runed_greatsword', 'archmage_staff', 'royal_plate', 'holy_mace', 'circlet'],
  kitchen_set: ['fish_stew', 'mushroom_skewer', 'honey_bread'],
  alchemy_set: ['antidote', 'steadfast_brew', 'focus_tonic', 'mana_draught', 'frost_potion', 'adrenaline_tonic', 'holy_potion'],
};

export const STATION_NAMES: Record<string, string> = {
  forge: 'Forge', kitchen: 'Kitchen', apothecary: 'Apothecary', enchanter: 'Fae Enchanter',
  witch: "Witch's Cauldron", master_forge: 'Master Forge', field: 'Anywhere',
};

// Open-ended combining (GDD §6.2). Inputs can be exact ids or tags.
export const COMBINATIONS: CombinationRule[] = [
  // Weapon infusions
  { inputA: 'tag:weapon', inputB: 'fire_potion', weaponModId: 'fire' },
  { inputA: 'tag:weapon', inputB: 'venom_flask', weaponModId: 'poison' },
  { inputA: 'tag:weapon', inputB: 'frost_potion', weaponModId: 'frost' },
  { inputA: 'tag:weapon', inputB: 'storm_potion', weaponModId: 'lightning' },
  { inputA: 'tag:weapon', inputB: 'holy_potion', weaponModId: 'holy' },
  { inputA: 'tag:weapon', inputB: 'cursed_brew', weaponModId: 'dark', station: 'witch', note: 'Dark Forging requires a Witch\'s Hut.' },
  // Boss trophy infusions
  { inputA: 'tag:weapon', inputB: 'golden_banana', weaponModId: 'simian' },
  { inputA: 'tag:weapon', inputB: 'cursed_sap', weaponModId: 'briar' },
  { inputA: 'tag:weapon', inputB: 'wardens_core', weaponModId: 'warden' },
  { inputA: 'tag:weapon', inputB: 'lich_phylactery', weaponModId: 'lich' },
  { inputA: 'tag:weapon', inputB: 'grimtooth_tusk', weaponModId: 'grimtooth' },
  { inputA: 'tag:weapon', inputB: 'demon_crown_shard', weaponModId: 'crown' },
  // Culinary
  { inputA: 'plain_cake', inputB: 'strawberries', outputId: 'strawberry_cake' },
  { inputA: 'plain_cake', inputB: 'honey', outputId: 'honey_cake' },
  { inputA: 'hearty_venison_stew', inputB: 'golden_banana', outputId: 'royal_jungle_feast' },
  { inputA: 'plain_cake', inputB: 'golden_banana', outputId: 'banana_split' },
  { inputA: 'plain_cake', inputB: 'moonpetal', outputId: 'fae_nectar_tart' },
  // Brewing from raw
  { inputA: 'spider_eye', inputB: 'glass_vial', outputId: 'venom_flask' },
  { inputA: 'golden_banana', inputB: 'cursed_brew', outputId: 'banana_elixir', station: 'witch' },
  { inputA: 'berries', inputB: 'wheat', outputId: 'bread' },
];
