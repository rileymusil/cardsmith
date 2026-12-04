import type { ItemDef } from './types';

const m = (id: string, name: string, value: number, icon: string, tags: string[], description: string, rarity: ItemDef['rarity'] = 'common'): ItemDef =>
  ({ id, name, kind: 'material', value, icon, tags: ['material', ...tags], description, rarity });

export const ITEMS: Record<string, ItemDef> = Object.fromEntries(([
  // ---------- Raw materials ----------
  m('hardwood', 'Hardwood', 6, 'log', ['wood'], 'Sturdy timber for hafts and bows.'),
  m('iron_ore', 'Iron Ore', 5, 'ore_iron', ['ore'], 'Smelt 2 into an Iron Ingot at a Forge.'),
  m('iron_ingot', 'Iron Ingot', 14, 'ingot_iron', ['ingot', 'metal'], 'Refined iron for weapons and armor.'),
  m('copper_ore', 'Copper Ore', 4, 'ore_copper', ['ore'], 'Smelt 2 into a Copper Ingot.'),
  m('copper_ingot', 'Copper Ingot', 10, 'ingot_copper', ['ingot', 'metal'], 'Soft metal for instruments.'),
  m('scrap_metal', 'Scrap Metal', 4, 'scrap', ['metal'], 'Salvage. 3 can be smelted into an Iron Ingot.'),
  m('glass_shard', 'Glass Shard', 5, 'shard', ['glass'], 'Sharp glass, good for lenses.'),
  m('glass_vial', 'Glass Vial', 4, 'vial', ['glass'], 'An empty potion vial.'),
  m('wolf_pelt', 'Wolf Pelt', 8, 'pelt', ['hide'], 'Thick fur. Tanned into leather goods.'),
  m('leather', 'Leather', 10, 'leather', ['hide'], 'Tanned hide.'),
  m('raw_meat', 'Raw Meat', 5, 'meat', ['food_ingredient', 'meat'], 'Cook it before eating.'),
  m('wild_herb', 'Wild Herb', 4, 'herb', ['herb', 'food_ingredient'], 'Fragrant and medicinal.'),
  m('wheat', 'Wheat', 3, 'wheat', ['food_ingredient'], 'Golden grain.'),
  m('milk', 'Milk', 4, 'milk', ['food_ingredient'], 'Fresh from Oakhaven.'),
  m('sugar', 'Sugar', 4, 'sugar', ['food_ingredient'], 'Sweet crystals.'),
  m('ember_petal', 'Ember Petal', 8, 'petal_fire', ['reagent', 'herb'], 'Warm to the touch. Brews Fire Potions.'),
  m('spider_eye', 'Spider Eye', 7, 'eye_spider', ['reagent', 'monster_part'], 'Brews venom.'),
  m('frost_lily', 'Frost Lily', 10, 'petal_frost', ['reagent', 'herb'], 'Never melts. Brews Frost Potions.'),
  m('storm_crystal', 'Storm Crystal', 14, 'crystal', ['reagent', 'gem'], 'Crackles faintly. Brews Storm Potions.'),
  m('bone_dust', 'Bone Dust', 6, 'dust', ['reagent', 'monster_part'], 'Ground from the restless dead.'),
  m('ectoplasm', 'Ectoplasm', 12, 'ecto', ['reagent', 'monster_part'], 'Ghostly residue.'),
  m('fae_silk', 'Fae Silk', 16, 'silk', ['textile'], 'Shimmering thread.', 'uncommon'),
  m('moonpetal', 'Moonpetal', 12, 'petal_moon', ['herb', 'reagent', 'barter_good'], 'Exotic herb prized by fairies.', 'uncommon'),
  m('mushroom', 'Glowcap', 4, 'mushroom', ['food_ingredient', 'reagent'], 'Edible. Mostly.'),
  m('mithril_ore', 'Mithril Ore', 30, 'ore_mithril', ['ore'], 'Rare silvery ore.', 'rare'),
  m('mithril_ingot', 'Mithril Ingot', 70, 'ingot_mithril', ['ingot', 'metal'], 'Light as cloth, hard as dragon scale.', 'rare'),
  m('sapphire', 'Sapphire', 40, 'gem', ['gem', 'barter_good'], 'A brilliant blue gem.', 'uncommon'),
  m('troll_tooth', 'Troll Tooth', 18, 'tooth', ['monster_part', 'barter_good'], 'Goblins love these.', 'uncommon'),
  m('shiny_trinket', 'Shiny Trinket', 15, 'trinket', ['barter_good'], 'Gnomes and goblins trade for these.'),
  m('golem_core', 'Golem Shard', 20, 'crystal', ['reagent', 'monster_part'], 'Animating stone.', 'uncommon'),
  m('demon_ash', 'Demon Ash', 25, 'dust', ['reagent', 'monster_part'], 'Smells of brimstone.', 'uncommon'),
  m('holy_water', 'Holy Water', 18, 'vial_holy', ['reagent'], 'Blessed in Valemont.'),
  m('fish', 'River Trout', 6, 'fish', ['food_ingredient', 'meat'], 'Fresh catch.'),
  m('honey', 'Wild Honey', 8, 'honey', ['food_ingredient'], 'Sticky gold.'),
  m('banana', 'Jungle Banana', 5, 'banana_small', ['food_ingredient', 'fruit'], 'Ordinary banana.'),
  { id: 'essence', name: 'Dungeon Essence', kind: 'essence', value: 50, icon: 'essence', tags: ['essence'], description: 'Condensed power from deep dungeons. Buys Mastery Ranks.', rarity: 'rare' },

  // ---------- Food ----------
  { id: 'berries', name: 'Berries', kind: 'food', value: 3, icon: 'berries', tags: ['food', 'raw_food', 'fruit'], description: 'A handful of berries.', food: { heal: 6, fullness: 15 } },
  { id: 'strawberries', name: 'Strawberries', kind: 'food', value: 6, icon: 'strawberry', tags: ['food', 'raw_food', 'fruit'], description: 'Sweet. Combine with cake!', food: { heal: 6, fullness: 12 } },
  { id: 'bread', name: 'Bread', kind: 'food', value: 6, icon: 'bread', tags: ['food', 'raw_food'], description: 'Simple bread.', food: { heal: 10, fullness: 25 } },
  { id: 'jerky', name: 'Jerky', kind: 'food', value: 7, icon: 'jerky', tags: ['food', 'raw_food'], description: 'Dried meat.', food: { heal: 9, fullness: 18 } },
  { id: 'apple', name: 'Apple', kind: 'food', value: 3, icon: 'apple', tags: ['food', 'raw_food', 'fruit'], description: 'Crisp.', food: { heal: 7, fullness: 14 } },
  { id: 'hearty_venison_stew', name: 'Hearty Venison Stew', kind: 'food', value: 30, icon: 'stew', tags: ['food', 'cooked'], description: 'Restores 25 HP. +2 Might for 3 encounters.', food: { heal: 25, fullness: 35, buff: { name: 'Hearty', encounters: 3, effects: { mgt: 2 } } } },
  { id: 'plain_cake', name: 'Plain Cake', kind: 'food', value: 25, icon: 'cake', tags: ['food', 'cooked', 'cake'], description: 'Restores 20 HP. A base for culinary combining.', food: { heal: 20, fullness: 30, buff: { name: 'Sugar Rush', encounters: 2, effects: { energyRegen: 0, drawBonus: 0, prc: 1 } } } },
  { id: 'fish_stew', name: 'Riverside Chowder', kind: 'food', value: 26, icon: 'stew', tags: ['food', 'cooked'], description: 'Restores 22 HP. +2 Resolve for 3 encounters.', food: { heal: 22, fullness: 30, buff: { name: 'Steady', encounters: 3, effects: { res: 2 } } } },
  { id: 'mushroom_skewer', name: 'Glowcap Skewer', kind: 'food', value: 18, icon: 'skewer', tags: ['food', 'cooked'], description: 'Restores 15 HP. +2 Arcana for 3 encounters.', food: { heal: 15, fullness: 22, buff: { name: 'Glowing', encounters: 3, effects: { arc: 2 } } } },
  { id: 'honey_bread', name: 'Honey Bread', kind: 'food', value: 22, icon: 'bread', tags: ['food', 'cooked'], description: 'Restores 18 HP. +2 Precision for 3 encounters.', food: { heal: 18, fullness: 25, buff: { name: 'Sweet Focus', encounters: 3, effects: { prc: 2 } } } },
  { id: 'strawberry_cake', name: 'Strawberry Cake', kind: 'food', value: 60, icon: 'cake_straw', tags: ['food', 'gourmet', 'cake'], description: 'Restores 40 HP. +15% Perfect window for 3 fights.', rarity: 'uncommon', food: { heal: 40, fullness: 35, buff: { name: 'Strawberry Bliss', encounters: 3, effects: { perfectZonePct: 15 } } } },
  { id: 'honey_cake', name: 'Honeyed Cake', kind: 'food', value: 55, icon: 'cake', tags: ['food', 'gourmet', 'cake'], description: 'Restores 35 HP. +1 Max Mana for 3 fights.', rarity: 'uncommon', food: { heal: 35, fullness: 35, buff: { name: 'Honeyed', encounters: 3, effects: { maxMana: 1 } } } },
  { id: 'royal_jungle_feast', name: 'Royal Jungle Feast', kind: 'food', value: 200, icon: 'feast', tags: ['food', 'gourmet', 'legendary_food'], description: 'Restores 100% HP. +5 Might & +1 Energy regen for 4 fights.', rarity: 'legendary', food: { heal: 0, healPct: 1, fullness: 50, buff: { name: 'Royal Feast', encounters: 4, effects: { mgt: 5, energyRegen: 1 } } } },
  { id: 'fae_nectar_tart', name: 'Fae Nectar Tart', kind: 'food', value: 70, icon: 'tart', tags: ['food', 'gourmet'], description: 'Restores 30 HP. +20% Perfect window and +2 Arcana for 3 fights.', rarity: 'uncommon', food: { heal: 30, fullness: 30, buff: { name: 'Fae Blessing', encounters: 3, effects: { perfectZonePct: 20, arc: 2 } } } },
  { id: 'banana_split', name: 'Golden Banana Split', kind: 'food', value: 150, icon: 'feast', tags: ['food', 'gourmet', 'legendary_food'], description: 'Restores 60 HP. +1 Max Energy & +3 Precision for 4 fights.', rarity: 'legendary', food: { heal: 60, fullness: 40, buff: { name: 'Banana Rush', encounters: 4, effects: { maxEnergy: 1, prc: 3 } } } },

  // ---------- Potions ----------
  { id: 'health_potion', name: 'Health Potion', kind: 'potion', value: 25, icon: 'potion_red', tags: ['potion', 'restorative'], description: 'Restore 15 HP.', potion: { energyCost: 2, target: 'self', effects: [{ type: 'heal', value: 15 }] } },
  { id: 'mana_draught', name: 'Mana Draught', kind: 'potion', value: 25, icon: 'potion_blue', tags: ['potion', 'restorative'], description: 'Gain 2 Mana.', potion: { energyCost: 2, target: 'self', effects: [{ type: 'gainMana', value: 2 }] } },
  { id: 'adrenaline_tonic', name: 'Adrenaline Tonic', kind: 'potion', value: 30, icon: 'potion_yellow', tags: ['potion', 'restorative'], description: 'Costs 1 Energy. Gain 4 Energy.', potion: { energyCost: 1, target: 'self', effects: [{ type: 'gainEnergy', value: 4 }] } },
  { id: 'antidote', name: 'Antidote', kind: 'potion', value: 15, icon: 'potion_green', tags: ['potion', 'tactical'], description: 'Cleanse all Poison and Bleed. Gain 3 Block.', potion: { energyCost: 2, target: 'self', effects: [{ type: 'cleanse', value: 99 }, { type: 'block', value: 3 }] } },
  { id: 'steadfast_brew', name: 'Steadfast Brew', kind: 'potion', value: 25, icon: 'potion_grey', tags: ['potion', 'tactical'], description: 'Gain 12 Block.', potion: { energyCost: 2, target: 'self', effects: [{ type: 'block', value: 12 }] } },
  { id: 'focus_tonic', name: 'Focus Tonic', kind: 'potion', value: 25, icon: 'potion_cyan', tags: ['potion', 'tactical'], description: 'Next Weapon Action: +30% Perfect zone, +25% damage.', potion: { energyCost: 2, target: 'self', effects: [{ type: 'weaponBuff', perfectZonePct: 30, damageBonusPct: 25 }] } },
  { id: 'fire_potion', name: 'Fire Potion', kind: 'potion', value: 30, icon: 'potion_orange', tags: ['potion', 'throwable', 'infusion_agent'], description: 'Throw: 10 Fire damage + 3 Burn. Combine with a weapon to infuse Fire.', potion: { energyCost: 2, target: 'single_enemy', effects: [{ type: 'damage', value: 10, dmgType: 'fire' }, { type: 'status', status: 'burn', value: 3 }], infuse: 'fire' } },
  { id: 'venom_flask', name: 'Venom Flask', kind: 'potion', value: 25, icon: 'potion_green', tags: ['potion', 'throwable', 'infusion_agent'], description: 'Throw: apply 5 Poison. Combine with a weapon to make it Venomous.', potion: { energyCost: 2, target: 'single_enemy', effects: [{ type: 'status', status: 'poison', value: 5 }], infuse: 'poison' } },
  { id: 'frost_potion', name: 'Frost Potion', kind: 'potion', value: 35, icon: 'potion_cyan', tags: ['potion', 'throwable', 'infusion_agent'], description: 'Throw: 8 Frost damage + 2 Weak. Infuses Frost.', potion: { energyCost: 2, target: 'single_enemy', effects: [{ type: 'damage', value: 8, dmgType: 'frost' }, { type: 'status', status: 'weak', value: 2 }], infuse: 'frost' } },
  { id: 'storm_potion', name: 'Storm Potion', kind: 'potion', value: 40, icon: 'potion_yellow', tags: ['potion', 'throwable', 'infusion_agent'], description: 'Throw: 9 Lightning (2× vs Block) + 2 Shock. Infuses Lightning.', potion: { energyCost: 2, target: 'single_enemy', effects: [{ type: 'damage', value: 9, dmgType: 'lightning', blockMult: 2 }, { type: 'status', status: 'shock', value: 2 }], infuse: 'lightning' } },
  { id: 'holy_potion', name: 'Radiant Elixir', kind: 'potion', value: 45, icon: 'potion_white', tags: ['potion', 'throwable', 'infusion_agent'], description: 'Throw: 12 Holy damage. Infuses Holy.', potion: { energyCost: 2, target: 'single_enemy', effects: [{ type: 'damage', value: 12, dmgType: 'holy' }], infuse: 'holy' } },
  { id: 'goblin_bomb', name: 'Goblin Bomb', kind: 'potion', value: 30, icon: 'bomb', tags: ['potion', 'throwable'], description: 'Throw: 9 Fire damage to ALL enemies. Unstable.', potion: { energyCost: 2, target: 'all_enemies', effects: [{ type: 'damage', value: 9, dmgType: 'fire' }] } },
  { id: 'cursed_brew', name: 'Cursed Witch Brew', kind: 'potion', value: 50, icon: 'potion_purple', tags: ['potion', 'throwable', 'infusion_agent', 'witch'], description: 'Throw: 22 Dark damage, lose 5 HP. Infuses Dark.', potion: { energyCost: 2, target: 'single_enemy', effects: [{ type: 'damage', value: 22, dmgType: 'dark' }, { type: 'loseHp', value: 5 }], infuse: 'dark' } },
  { id: 'banana_elixir', name: 'Golden Banana Elixir', kind: 'potion', value: 120, icon: 'potion_gold', tags: ['potion', 'witch'], description: 'Costs 0 Energy. Gain 4 Energy, 2 Mana, and 4 Strength.', rarity: 'legendary', potion: { energyCost: 0, target: 'self', effects: [{ type: 'gainEnergy', value: 4 }, { type: 'gainMana', value: 2 }, { type: 'status', status: 'strength', value: 4, target: 'self' }] } },
  { id: 'repair_kit', name: 'Repair Kit', kind: 'material', value: 20, icon: 'kit', tags: ['repair'], description: 'Restore 15 durability to your weapon (use in Intermission).' },

  // ---------- Boss trophies ----------
  { id: 'golden_banana', name: 'Golden Banana', kind: 'trophy', value: 150, icon: 'banana', tags: ['trophy'], rarity: 'legendary', description: 'Trophy of the Big Monkey King. Combine with a weapon or a dish.' },
  { id: 'cursed_sap', name: 'Cursed Sap', kind: 'trophy', value: 180, icon: 'sap', tags: ['trophy'], rarity: 'legendary', description: 'Trophy of the Briar Witch. Dark alchemy & weapon infusion.' },
  { id: 'grimtooth_tusk', name: "Grimtooth's Tusk", kind: 'trophy', value: 160, icon: 'tooth', tags: ['trophy'], rarity: 'legendary', description: 'Trophy of the Goblin Warlord. Combine with a weapon.' },
  { id: 'wardens_core', name: "Warden's Core", kind: 'trophy', value: 220, icon: 'core', tags: ['trophy'], rarity: 'legendary', description: 'Trophy of the Iron Warden. Reinforce weapons.' },
  { id: 'lich_phylactery', name: "Lich's Phylactery", kind: 'trophy', value: 220, icon: 'phylactery', tags: ['trophy'], rarity: 'legendary', description: 'Trophy of the Crypt Lich. Soulbind a weapon.' },
  { id: 'demon_crown_shard', name: 'Demon Crown Shard', kind: 'trophy', value: 400, icon: 'crown_shard', tags: ['trophy'], rarity: 'legendary', description: 'Trophy of the Demon King. The ultimate infusion catalyst.' },
  { id: 'ascended_sigil', name: 'Ascended Sigil', kind: 'trophy', value: 300, icon: 'sigil', tags: ['trophy', 'ascended'], rarity: 'legendary', description: 'From an Apex bounty. Trade at the Guild for 3 Dungeon Essence.' },

  // ---------- Blueprints ----------
  { id: 'bp_steel', name: 'Steel Blueprints', kind: 'blueprint', value: 60, icon: 'scroll', tags: ['blueprint'], description: 'Unlocks Steel Stiletto, Yew Longbow, Chainmail and Iron Helm recipes.', blueprintRecipeId: 'steel_set' },
  { id: 'bp_heavy', name: 'Heavy Arms Blueprints', kind: 'blueprint', value: 90, icon: 'scroll', tags: ['blueprint'], description: 'Unlocks Battleaxe, Warhammer, Iron Cuirass and Iron Greaves recipes.', blueprintRecipeId: 'heavy_set' },
  { id: 'bp_fae', name: 'Fae Patterns', kind: 'blueprint', value: 90, icon: 'scroll', tags: ['blueprint'], description: 'Unlocks Fae Silk Robe, Fae Grimoire, Pixie Pendant recipes.', blueprintRecipeId: 'fae_set' },
  { id: 'bp_gnome', name: 'Gnomish Schematics', kind: 'blueprint', value: 90, icon: 'scroll', tags: ['blueprint'], description: 'Unlocks Gnomish Crossbow, Gearwatch, Storm Potion recipes.', blueprintRecipeId: 'gnome_set' },
  { id: 'bp_mithril', name: 'Mithril Blueprints', kind: 'blueprint', value: 200, icon: 'scroll', tags: ['blueprint'], description: 'Unlocks Mithril Rapier, Runed Greatsword, Archmage Staff, Royal Plate.', blueprintRecipeId: 'mithril_set' },
  { id: 'bp_kitchen', name: "Chef's Recipe Book", kind: 'blueprint', value: 40, icon: 'scroll', tags: ['blueprint'], description: 'Unlocks Chowder, Glowcap Skewer, Honey Bread.', blueprintRecipeId: 'kitchen_set' },
  { id: 'bp_alchemy', name: 'Alchemy Primer', kind: 'blueprint', value: 50, icon: 'scroll', tags: ['blueprint'], description: 'Unlocks Antidote, Steadfast Brew, Focus Tonic, Mana Draught, Frost Potion.', blueprintRecipeId: 'alchemy_set' },
] as ItemDef[]).map((d) => [d.id, d]));

/** Raw materials (lost partially on defeat). Equipped gear and trophies are safe only if banked. */
export const RAW_KINDS = new Set(['material', 'food', 'potion', 'barter', 'essence']);
