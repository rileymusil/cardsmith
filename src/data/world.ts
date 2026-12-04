import type { DungeonDef, LocationDef, QuestDef } from './types';

export const REGIONS: Record<string, { name: string; requiresFlag?: string; color: string }> = {
  greenvale: { name: 'Greenvale', color: '#6fae4c' },
  mistwood: { name: 'Mistwood Reach', requiresFlag: 'boss_monkey_king', color: '#4a6f8a' },
  ironmarch: { name: 'The Ironmarch', requiresFlag: 'boss_briar_witch', color: '#8a7a6a' },
  cinderreach: { name: 'Cinderreach', requiresFlag: 'boss_iron_warden', color: '#8a3a2a' },
};

export const DUNGEONS: Record<string, DungeonDef> = {
  whispering_woods: {
    id: 'whispering_woods', name: 'Whispering Woods', biome: 'woods', level: 1, repeatable: true, clearFlag: 'cleared_whispering_woods',
    waves: [
      { name: 'Forest Edge', enemies: ['forest_wolf', 'forest_wolf'] },
      { name: 'Webbed Hollow', enemies: ['canopy_spider', 'goblin_scavenger'] },
      { name: 'Mossy Gate', enemies: ['rusted_sentinel'] },
      { name: 'Sunlit Ruin', enemies: ['monkey_king'] },
    ],
    bossId: 'monkey_king',
  },
  grimtooth_hideout: {
    id: 'grimtooth_hideout', name: 'Grimtooth Hideout', biome: 'goblin', level: 3, repeatable: true, clearFlag: 'cleared_grimtooth',
    waves: [
      { name: 'Lookout Post', enemies: ['goblin_scavenger', 'goblin_archer'] },
      { name: 'Powder Store', enemies: ['goblin_bomber', 'goblin_shaman', 'goblin_scavenger'] },
      { name: 'Brute Pit', enemies: ['goblin_brute', 'goblin_archer'] },
      { name: "Warlord's Throne", enemies: ['grimtooth'] },
    ],
    bossId: 'grimtooth',
  },
  gloomroot: {
    id: 'gloomroot', name: 'Gloomroot Forest', biome: 'mystic', level: 4, repeatable: true, clearFlag: 'cleared_gloomroot',
    waves: [
      { name: 'Twisted Path', enemies: ['briar_sprite', 'dire_wolf'] },
      { name: 'Spider Nest', enemies: ['giant_spider', 'cursed_wisp'] },
      { name: 'Elder Grove', enemies: ['treant', 'briar_sprite'] },
      { name: 'Wisp Hollow', enemies: ['cursed_wisp', 'cursed_wisp', 'dire_wolf'] },
      { name: 'Corrupted Heart', enemies: ['briar_witch'] },
    ],
    bossId: 'briar_witch',
  },
  ashen_crypt: {
    id: 'ashen_crypt', name: 'Ashen Crypt', biome: 'crypt', level: 6, repeatable: true, clearFlag: 'cleared_ashen_crypt',
    waves: [
      { name: 'Ossuary', enemies: ['skeleton', 'skeleton'] },
      { name: 'Wailing Hall', enemies: ['wraith', 'skeleton'] },
      { name: 'Ritual Chamber', enemies: ['necromancer', 'skeleton', 'wraith'] },
      { name: 'Lich Sanctum', enemies: ['crypt_lich'] },
    ],
    bossId: 'crypt_lich',
  },
  iron_keep: {
    id: 'iron_keep', name: 'Iron Keep', biome: 'castle', level: 7, repeatable: true, clearFlag: 'cleared_iron_keep',
    waves: [
      { name: 'Gatehouse', enemies: ['corrupted_knight', 'living_armor'] },
      { name: 'Foundry', enemies: ['stone_golem'] },
      { name: 'Barracks', enemies: ['corrupted_knight', 'corrupted_knight'] },
      { name: 'Armory', enemies: ['living_armor', 'stone_golem'] },
      { name: "Warden's Engine", enemies: ['iron_warden'] },
    ],
    bossId: 'iron_warden',
  },
  emberfall: {
    id: 'emberfall', name: 'Emberfall Citadel', biome: 'citadel', level: 10, repeatable: true, clearFlag: 'cleared_emberfall',
    waves: [
      { name: 'Burning Bridge', enemies: ['imp', 'imp', 'cultist'] },
      { name: 'Hound Kennels', enemies: ['hellhound', 'imp'] },
      { name: 'Blood Altar', enemies: ['cultist', 'cultist', 'imp'] },
      { name: 'Fiend Gate', enemies: ['demon_brute'] },
      { name: 'Throne of Cinders', enemies: ['demon_king'] },
    ],
    bossId: 'demon_king',
  },
};

// Post-game Apex bounties: single-wave ascended bosses
for (const [boss, biome, lvl] of [['monkey_king', 'woods', 12], ['grimtooth', 'goblin', 12], ['briar_witch', 'mystic', 13], ['crypt_lich', 'crypt', 14], ['iron_warden', 'castle', 14], ['demon_king', 'citadel', 16]] as const) {
  DUNGEONS[`apex_${boss}`] = {
    id: `apex_${boss}`, name: `Apex Bounty: Ascended ${boss.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}`, biome, level: lvl, repeatable: true,
    clearFlag: `apex_cleared_${boss}`, waves: [{ name: 'Apex Arena', enemies: [`ascended_${boss}`] }], bossId: `ascended_${boss}`,
  };
}

const TOWN_FACILITIES = ['tavern', 'forge', 'apothecary', 'scribe', 'bank'];

export const LOCATIONS: Record<string, LocationDef> = Object.fromEntries(([
  // ===== Greenvale =====
  { id: 'oakhaven', name: 'Oakhaven Village', type: 'town', biome: 'town', region: 'greenvale', x: 92, y: 262, links: ['old_mill', 'whispering_woods'],
    description: 'Your humble home village. Warm hearths, a creaky tavern, and an old forge.', facilities: TOWN_FACILITIES,
    shop: [
      { kind: 'item', id: 'wild_herb', price: 6 }, { kind: 'item', id: 'glass_vial', price: 6 }, { kind: 'item', id: 'wheat', price: 4 },
      { kind: 'item', id: 'milk', price: 5 }, { kind: 'item', id: 'sugar', price: 5 }, { kind: 'item', id: 'strawberries', price: 9 },
      { kind: 'item', id: 'bread', price: 10 }, { kind: 'item', id: 'health_potion', price: 35 }, { kind: 'item', id: 'berries', price: 5 },
      { kind: 'blueprint', id: 'bp_kitchen', price: 60 }, { kind: 'blueprint', id: 'bp_alchemy', price: 80 },
    ],
    npcs: [
      { id: 'barkeep', name: 'Marta the Barkeep', sprite: 'npc_barkeep', lines: ['Welcome to the Rusty Tankard!', 'Rest at the inn and you\'ll head out Well-Rested.', 'Strange folk been passing through lately...'] },
      { id: 'elder', name: 'Elder Bram', sprite: 'npc_elder', lines: ['Bank your valuables before you head into the woods.', 'Whatever is in your Global Chest is safe, even if you fall.', 'Combine a potion with a weapon at any station to infuse it.'] },
    ] },
  { id: 'old_mill', name: 'Old Mill Fields', type: 'gather', biome: 'woods', region: 'greenvale', x: 62, y: 196, links: ['oakhaven'],
    description: 'Rolling wheat fields and a babbling brook. Good foraging.',
    gather: [{ itemId: 'wheat', min: 1, max: 3, chance: 1 }, { itemId: 'berries', min: 1, max: 3, chance: 0.9 }, { itemId: 'wild_herb', min: 1, max: 2, chance: 0.9 }, { itemId: 'strawberries', min: 1, max: 2, chance: 0.6 }, { itemId: 'fish', min: 1, max: 2, chance: 0.5 }, { itemId: 'honey', min: 1, max: 1, chance: 0.35 }, { itemId: 'copper_ore', min: 1, max: 2, chance: 0.5 }] },
  { id: 'whispering_woods', name: 'Whispering Woods', type: 'forest', biome: 'woods', region: 'greenvale', x: 178, y: 232, links: ['oakhaven', 'thistledown', 'grimtooth_hideout', 'mag_hut'],
    description: 'Sun-dappled woods leading to the Sunlit Ruin, lair of the Big Monkey King.', dungeonId: 'whispering_woods',
    gather: [{ itemId: 'hardwood', min: 1, max: 3, chance: 1 }, { itemId: 'ember_petal', min: 1, max: 2, chance: 0.6 }, { itemId: 'wild_herb', min: 1, max: 2, chance: 0.8 }, { itemId: 'mushroom', min: 1, max: 2, chance: 0.6 }, { itemId: 'iron_ore', min: 1, max: 2, chance: 0.6 }] },

  // ===== Mistwood Reach =====
  { id: 'thistledown', name: 'Thistledown', type: 'fairy_village', biome: 'mystic', region: 'mistwood', x: 248, y: 150, links: ['whispering_woods', 'gloomroot', 'cogsworth'], requiresFlag: 'boss_monkey_king', barter: true,
    description: 'A glowing fairy village hidden in giant mushrooms. They trade in shinies, not coin.', facilities: ['enchanter', 'fairy_shop', 'tavern', 'bank'],
    shop: [
      { kind: 'item', id: 'moonpetal', price: 1, currency: 'shiny_trinket' }, { kind: 'item', id: 'fae_silk', price: 2, currency: 'shiny_trinket' },
      { kind: 'item', id: 'frost_lily', price: 1, currency: 'shiny_trinket' }, { kind: 'item', id: 'honey', price: 1, currency: 'berries' },
      { kind: 'card', id: 'pixie_dust', price: 3, currency: 'shiny_trinket' }, { kind: 'card', id: 'frost_nova', price: 2, currency: 'moonpetal' },
      { kind: 'armor', id: 'pixie_pendant', price: 6, currency: 'shiny_trinket' }, { kind: 'blueprint', id: 'bp_fae', price: 4, currency: 'sapphire' },
    ],
    npcs: [{ id: 'fairy_queen', name: 'Queen Titania-Lin', sprite: 'npc_fairy', lines: ['The Briar Witch has poisoned Gloomroot\'s heart.', 'Bring her down and the road to the Ironmarch opens.', 'Our Enchanter can weave fae silk into wondrous things.'] }] },
  { id: 'cogsworth', name: 'Cogsworth Burrow', type: 'gnome_village', biome: 'mystic', region: 'mistwood', x: 392, y: 296, links: ['thistledown', 'mag_hut', 'ashen_crypt'], requiresFlag: 'boss_monkey_king', barter: true,
    description: 'Gnome tinkerers in a burrow full of gears. They barter in scrap and trinkets.', facilities: ['gnome_shop', 'forge', 'tavern', 'bank'],
    shop: [
      { kind: 'item', id: 'storm_crystal', price: 3, currency: 'scrap_metal' }, { kind: 'item', id: 'copper_ingot', price: 2, currency: 'scrap_metal' },
      { kind: 'item', id: 'glass_shard', price: 1, currency: 'scrap_metal' }, { kind: 'card', id: 'gnome_gadget', price: 3, currency: 'shiny_trinket' },
      { kind: 'weapon', id: 'crossbow', price: 4, currency: 'shiny_trinket' }, { kind: 'armor', id: 'gnome_gearwatch', price: 5, currency: 'shiny_trinket' },
      { kind: 'blueprint', id: 'bp_gnome', price: 3, currency: 'troll_tooth' }, { kind: 'item', id: 'repair_kit', price: 2, currency: 'scrap_metal' },
    ],
    gather: [{ itemId: 'copper_ore', min: 1, max: 3, chance: 1 }, { itemId: 'scrap_metal', min: 1, max: 2, chance: 0.8 }, { itemId: 'storm_crystal', min: 1, max: 1, chance: 0.3 }, { itemId: 'mushroom', min: 1, max: 2, chance: 0.6 }],
    npcs: [{ id: 'tinker', name: 'Fizzlebolt', sprite: 'npc_gnome', lines: ['Scrap! I need scrap! I trade fair, I do.', 'Storm Crystals make lightning in a bottle. Try it on a weapon!', 'The crypt to the east hums with undead. Bring blunt things.'] }] },
  { id: 'mag_hut', name: "Old Mag's Hut", type: 'witch_hut', biome: 'mystic', region: 'mistwood', x: 300, y: 262, links: ['whispering_woods', 'cogsworth', 'gloomroot'], requiresFlag: 'boss_monkey_king',
    description: 'A crooked hut on chicken-ish legs. Risky alchemy, curse removal, and Dark Forging.', facilities: ['witch'],
    shop: [
      { kind: 'item', id: 'bone_dust', price: 12 }, { kind: 'item', id: 'ectoplasm', price: 20 }, { kind: 'item', id: 'cursed_brew', price: 70 },
      { kind: 'armor', id: 'witch_eye', price: 220 }, { kind: 'item', id: 'spider_eye', price: 12 },
    ],
    npcs: [{ id: 'mag', name: 'Old Mag', sprite: 'npc_witch', lines: ['Heh heh. Want power? It costs, dearie.', 'Combine a Cursed Brew with your blade here. Dark Forging!', 'I can lift curses from your deck... for a price.'] }] },
  { id: 'gloomroot', name: 'Gloomroot Forest', type: 'forest', biome: 'mystic', region: 'mistwood', x: 346, y: 172, links: ['thistledown', 'mag_hut', 'valemont'], requiresFlag: 'boss_monkey_king',
    description: 'Indigo shadows and glowing fungus. The Briar Witch lurks at its corrupted heart.', dungeonId: 'gloomroot',
    gather: [{ itemId: 'moonpetal', min: 1, max: 2, chance: 0.7 }, { itemId: 'mushroom', min: 1, max: 3, chance: 1 }, { itemId: 'frost_lily', min: 1, max: 2, chance: 0.5 }, { itemId: 'hardwood', min: 1, max: 2, chance: 0.8 }] },
  { id: 'grimtooth_hideout', name: 'Grimtooth Hideout', type: 'goblin_hideout', biome: 'goblin', region: 'greenvale', x: 214, y: 312, links: ['whispering_woods'], requiresFlag: 'boss_monkey_king',
    description: 'A goblin warren of stolen loot. Liberate it and the black market opens.', dungeonId: 'grimtooth_hideout', facilities: ['black_market'],
    shop: [
      { kind: 'item', id: 'goblin_bomb', price: 1, currency: 'troll_tooth' }, { kind: 'item', id: 'adrenaline_tonic', price: 2, currency: 'shiny_trinket' },
      { kind: 'item', id: 'shiny_trinket', price: 18 }, { kind: 'item', id: 'troll_tooth', price: 30 },
    ] },

  // ===== Ironmarch =====
  { id: 'valemont', name: 'Castle Valemont', type: 'castle_town', biome: 'castle', region: 'ironmarch', x: 450, y: 128, links: ['gloomroot', 'iron_keep', 'ashen_crypt', 'iron_hills'], requiresFlag: 'boss_briar_witch',
    description: 'The grand castle town of the realm. Master smiths, huge card libraries, royal bounties.', facilities: ['tavern', 'master_forge', 'apothecary', 'scribe', 'bank', 'royal_court'],
    shop: [
      { kind: 'item', id: 'holy_water', price: 30 }, { kind: 'item', id: 'glass_vial', price: 6 }, { kind: 'item', id: 'health_potion', price: 35 },
      { kind: 'item', id: 'mana_draught', price: 35 }, { kind: 'item', id: 'steadfast_brew', price: 35 }, { kind: 'item', id: 'holy_potion', price: 70 },
      { kind: 'item', id: 'milk', price: 5 }, { kind: 'item', id: 'wheat', price: 4 }, { kind: 'item', id: 'sugar', price: 5 },
    ],
    npcs: [{ id: 'king', name: 'King Aldric', sprite: 'npc_king', lines: ['So you are the hero Oakhaven sent. Welcome.', 'The Iron Warden guards the pass to Cinderreach. Break it.', 'Holy-forged arms are the bane of demonkind.'] }] },
  { id: 'iron_hills', name: 'Iron Hills Quarry', type: 'gather', biome: 'castle', region: 'ironmarch', x: 560, y: 210, links: ['valemont', 'iron_keep'], requiresFlag: 'boss_briar_witch',
    description: 'Abandoned quarry rich in ore.',
    gather: [{ itemId: 'iron_ore', min: 2, max: 4, chance: 1 }, { itemId: 'mithril_ore', min: 1, max: 1, chance: 0.35 }, { itemId: 'sapphire', min: 1, max: 1, chance: 0.2 }, { itemId: 'glass_shard', min: 1, max: 2, chance: 0.6 }, { itemId: 'storm_crystal', min: 1, max: 1, chance: 0.3 }] },
  { id: 'iron_keep', name: 'Iron Keep', type: 'castle', biome: 'castle', region: 'ironmarch', x: 520, y: 176, links: ['valemont', 'iron_hills', 'emberfall'], requiresFlag: 'boss_briar_witch',
    description: 'A fortress of animated armor and golems, ruled by the Iron Warden.', dungeonId: 'iron_keep' },
  { id: 'ashen_crypt', name: 'Ashen Crypt', type: 'dungeon', biome: 'crypt', region: 'ironmarch', x: 478, y: 270, links: ['valemont', 'cogsworth'], requiresFlag: 'boss_briar_witch',
    description: 'Catacombs where the Crypt Lich raises the restless dead.', dungeonId: 'ashen_crypt',
    gather: [{ itemId: 'bone_dust', min: 1, max: 3, chance: 1 }, { itemId: 'ectoplasm', min: 1, max: 1, chance: 0.5 }, { itemId: 'mushroom', min: 1, max: 2, chance: 0.6 }] },

  // ===== Cinderreach =====
  { id: 'emberfall', name: 'Emberfall Citadel', type: 'citadel', biome: 'citadel', region: 'cinderreach', x: 594, y: 78, links: ['iron_keep'], requiresFlag: 'boss_iron_warden',
    description: "The Demon King's stolen citadel. Molten rivers and obsidian walls.", dungeonId: 'emberfall' },
] as LocationDef[]).map((d) => [d.id, d]));

export const QUESTS: Record<string, QuestDef> = Object.fromEntries(([
  { id: 'q_messenger', name: 'A Plea from Afar', giver: 'tavern', main: true, completeFlag: 'q_messenger_done', rewardGold: 20, rewardXp: 10,
    description: 'A mysterious messenger at the Rusty Tankard brings word from a distant kingdom.', objective: { type: 'flag', flag: 'met_messenger' } },
  { id: 'q_woods', name: 'The Sunlit Ruin', giver: 'tavern', main: true, requiresFlag: 'q_messenger_done', completeFlag: 'q_woods_done', rewardGold: 60, rewardXp: 40, rewardItems: { health_potion: 2 },
    description: 'The road east is blocked by the Big Monkey King in Whispering Woods. Clear the path.', objective: { type: 'flag', flag: 'boss_monkey_king' } },
  { id: 'q_fairy', name: 'The Fairy Court', giver: 'tavern', main: true, requiresFlag: 'q_woods_done', completeFlag: 'q_fairy_done', rewardGold: 40, rewardXp: 40, rewardItems: { moonpetal: 2 },
    description: 'Seek the Fairy Queen in Thistledown for passage through Mistwood.', objective: { type: 'flag', flag: 'met_fairy_queen' } },
  { id: 'q_witch', name: 'Heart of Gloomroot', giver: 'fairy_queen', main: true, requiresFlag: 'q_fairy_done', completeFlag: 'q_witch_done', rewardGold: 120, rewardXp: 80, rewardItems: { fae_silk: 2 },
    description: 'Defeat the Briar Witch at the corrupted heart of Gloomroot Forest.', objective: { type: 'flag', flag: 'boss_briar_witch' } },
  { id: 'q_king', name: 'Audience with the King', giver: 'tavern', main: true, requiresFlag: 'q_witch_done', completeFlag: 'q_king_done', rewardGold: 100, rewardXp: 50,
    description: 'Travel to Castle Valemont and speak with King Aldric.', objective: { type: 'flag', flag: 'met_king' } },
  { id: 'q_warden', name: 'Break the Iron Warden', giver: 'king', main: true, requiresFlag: 'q_king_done', completeFlag: 'q_warden_done', rewardGold: 200, rewardXp: 150, rewardItems: { holy_water: 3 },
    description: 'The Iron Warden holds the pass to Cinderreach. Destroy it.', objective: { type: 'flag', flag: 'boss_iron_warden' } },
  { id: 'q_demon', name: 'The Demon King', giver: 'king', main: true, requiresFlag: 'q_warden_done', completeFlag: 'q_demon_done', rewardGold: 1000, rewardXp: 500,
    description: 'Storm Emberfall Citadel and defeat the Demon King.', objective: { type: 'flag', flag: 'boss_demon_king' } },
  // Side quests
  { id: 'q_goblins', name: 'Goblin Trouble', giver: 'tavern', main: false, requiresFlag: 'boss_monkey_king', completeFlag: 'q_goblins_done', rewardGold: 100, rewardXp: 60,
    description: 'Grimtooth\'s gang raids the roads. Liberate the hideout.', objective: { type: 'flag', flag: 'boss_grimtooth' } },
  { id: 'q_crypt', name: 'Rest for the Dead', giver: 'tavern', main: false, requiresFlag: 'boss_briar_witch', completeFlag: 'q_crypt_done', rewardGold: 160, rewardXp: 100,
    description: 'Put the Crypt Lich to rest in the Ashen Crypt.', objective: { type: 'flag', flag: 'boss_crypt_lich' } },
  { id: 'q_gnome_scrap', name: "Fizzlebolt's Scrap Drive", giver: 'tavern', main: false, requiresFlag: 'boss_monkey_king', completeFlag: 'q_gnome_scrap_done', rewardGold: 50, rewardXp: 40, rewardItems: { storm_crystal: 2, bp_gnome: 1 },
    description: 'Deliver 6 Scrap Metal to Fizzlebolt in Cogsworth Burrow.', objective: { type: 'deliver', itemId: 'scrap_metal', qty: 6 } },
  { id: 'q_stew', name: 'A Taste of Home', giver: 'tavern', main: false, requiresFlag: 'q_messenger_done', completeFlag: 'q_stew_done', rewardGold: 40, rewardXp: 25, rewardItems: { bp_kitchen: 1 },
    description: 'Marta wants a Hearty Venison Stew for the messenger. Cook one at the Kitchen and deliver it.', objective: { type: 'deliver', itemId: 'hearty_venison_stew', qty: 1 } },
  // Repeatable bounties
  { id: 'b_beasts', name: 'Bounty: Beasts', giver: 'board', main: false, completeFlag: 'b_beasts', rewardGold: 45, rewardXp: 30, repeatable: true,
    description: 'Defeat 5 beasts anywhere.', objective: { type: 'kill', family: 'beast', count: 5 } },
  { id: 'b_goblins', name: 'Bounty: Goblins', giver: 'board', main: false, requiresFlag: 'boss_monkey_king', completeFlag: 'b_goblins', rewardGold: 55, rewardXp: 35, rewardItems: { shiny_trinket: 2 }, repeatable: true,
    description: 'Defeat 5 goblins.', objective: { type: 'kill', family: 'goblin', count: 5 } },
  { id: 'b_fae', name: 'Bounty: Corrupted Fae', giver: 'board', main: false, requiresFlag: 'boss_monkey_king', completeFlag: 'b_fae', rewardGold: 60, rewardXp: 40, rewardItems: { moonpetal: 2 }, repeatable: true,
    description: 'Defeat 5 fae creatures.', objective: { type: 'kill', family: 'fae', count: 5 } },
  { id: 'b_undead', name: 'Bounty: Undead', giver: 'board', main: false, requiresFlag: 'boss_briar_witch', completeFlag: 'b_undead', rewardGold: 80, rewardXp: 50, rewardItems: { holy_water: 1 }, repeatable: true,
    description: 'Defeat 6 undead.', objective: { type: 'kill', family: 'undead', count: 6 } },
  { id: 'b_armored', name: 'Bounty: Constructs', giver: 'board', main: false, requiresFlag: 'boss_briar_witch', completeFlag: 'b_armored', rewardGold: 85, rewardXp: 55, rewardItems: { iron_ingot: 3 }, repeatable: true,
    description: 'Defeat 6 armored foes.', objective: { type: 'kill', family: 'armored', count: 6 } },
  { id: 'b_demons', name: 'Bounty: Demons', giver: 'board', main: false, requiresFlag: 'boss_iron_warden', completeFlag: 'b_demons', rewardGold: 120, rewardXp: 80, rewardItems: { essence: 1 }, repeatable: true,
    description: 'Defeat 6 demons.', objective: { type: 'kill', family: 'demon', count: 6 } },
] as QuestDef[]).map((d) => [d.id, d]));

export const FACILITY_INFO: Record<string, { name: string; icon: string; blurb: string }> = {
  tavern: { name: 'Tavern & Inn', icon: 'mug', blurb: 'Quests, rumors, and a warm bed.' },
  forge: { name: 'Forge & Smithy', icon: 'anvil', blurb: 'Forge gear, repair weapons, buy materials.' },
  master_forge: { name: 'Master Forge', icon: 'anvil', blurb: 'Master smiths. Mithril work and durability reinforcement.' },
  apothecary: { name: 'Apothecary & Kitchen', icon: 'cauldron', blurb: 'Brew potions, cook meals, buy ingredients.' },
  scribe: { name: 'Card Scribe & Guild Hall', icon: 'quill', blurb: 'Buy cards, remove cards, respec skills.' },
  bank: { name: 'Global Linked Chest', icon: 'chestbox', blurb: 'Bank items and gold. Safe even if you fall.' },
  enchanter: { name: 'Fae Enchanter', icon: 'sparkle', blurb: 'Weave silk, gems and moonpetal into fae gear.' },
  fairy_shop: { name: 'Fairy Market', icon: 'mushroom', blurb: 'Barter shinies for exotic goods.' },
  gnome_shop: { name: 'Gnome Workshop', icon: 'gear', blurb: 'Barter scrap for gadgets.' },
  witch: { name: "Witch's Cauldron", icon: 'cauldron', blurb: 'Dark alchemy, Dark Forging, curse removal.' },
  black_market: { name: 'Black Market', icon: 'coin', blurb: 'Fences who pay well for junk. Mystery cards.' },
  royal_court: { name: 'Royal Court', icon: 'crown', blurb: 'Royal bounties and Apex hunts.' },
};

/** Forge stock for gear (gold). Castle forge sells more. */
export const FORGE_STOCK: Record<string, Array<{ kind: 'item' | 'weapon' | 'armor' | 'blueprint'; id: string; price: number }>> = {
  basic: [
    { kind: 'item', id: 'iron_ingot', price: 22 }, { kind: 'item', id: 'hardwood', price: 9 }, { kind: 'item', id: 'copper_ingot', price: 16 },
    { kind: 'item', id: 'leather', price: 14 }, { kind: 'item', id: 'glass_shard', price: 8 }, { kind: 'item', id: 'repair_kit', price: 30 },
    { kind: 'weapon', id: 'iron_shortsword', price: 45 }, { kind: 'weapon', id: 'hunters_shortbow', price: 45 }, { kind: 'weapon', id: 'oak_staff', price: 45 },
    { kind: 'weapon', id: 'rusty_dagger', price: 35 }, { kind: 'armor', id: 'leather_cap', price: 30 }, { kind: 'armor', id: 'cloth_trousers', price: 22 },
    { kind: 'armor', id: 'wooden_buckler', price: 40 }, { kind: 'armor', id: 'tattered_brigandine', price: 30 }, { kind: 'armor', id: 'leather_vest', price: 30 },
    { kind: 'armor', id: 'apprentice_robe', price: 30 }, { kind: 'armor', id: 'lucky_charm', price: 90 },
  ],
  master: [
    { kind: 'item', id: 'iron_ingot', price: 20 }, { kind: 'item', id: 'mithril_ingot', price: 120 }, { kind: 'item', id: 'leather', price: 12 },
    { kind: 'item', id: 'hardwood', price: 8 }, { kind: 'item', id: 'repair_kit', price: 25 },
    { kind: 'weapon', id: 'steel_sword', price: 130 }, { kind: 'weapon', id: 'iron_mace', price: 130 }, { kind: 'weapon', id: 'longbow', price: 125 },
    { kind: 'weapon', id: 'willow_wand', price: 120 }, { kind: 'weapon', id: 'cold_iron_blade', price: 260 },
    { kind: 'armor', id: 'iron_cuirass', price: 130 }, { kind: 'armor', id: 'chainmail', price: 110 }, { kind: 'armor', id: 'kite_shield', price: 120 },
    { kind: 'armor', id: 'iron_helm', price: 85 }, { kind: 'armor', id: 'iron_greaves', price: 85 }, { kind: 'armor', id: 'energy_ring', price: 220 },
    { kind: 'blueprint', id: 'bp_heavy', price: 150 },
  ],
};
