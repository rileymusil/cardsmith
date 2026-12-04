import type { DamageType, EnemyDef, EnemyFamily } from './types';

/** Matchup chart (GDD §9.2). */
export const FAMILY_MATCHUPS: Record<EnemyFamily, { label: string; weakTo: DamageType[]; resists: DamageType[]; immune?: string[]; note: string }> = {
  beast: { label: 'Beasts & Monsters', weakTo: ['slashing', 'piercing', 'fire', 'poison'], resists: [], note: 'Fast and aggressive. Bleed & Poison.' },
  goblin: { label: 'Goblins & Humanoids', weakTo: ['piercing', 'fire'], resists: [], note: 'Swarms that steal gold and throw flasks.' },
  armored: { label: 'Armored & Constructs', weakTo: ['bludgeoning', 'lightning'], resists: ['slashing'], note: 'Heavy Block. Slashing wears your weapon.' },
  undead: { label: 'Undead', weakTo: ['bludgeoning', 'arcane', 'holy', 'fire'], resists: ['piercing'], immune: ['poison', 'bleed'], note: 'Drain Mana, add Curses, revive allies.' },
  fae: { label: 'Fae & Forest Spirits', weakTo: ['arcane', 'frost', 'fire'], resists: ['slashing', 'piercing'], note: 'Evasive. Shrink your timing window.' },
  demon: { label: 'Demons & Cultists', weakTo: ['holy', 'frost'], resists: ['fire'], note: 'High HP, elemental strikes, enrage.' },
};

const e = (d: EnemyDef) => d;

export const ENEMIES: Record<string, EnemyDef> = Object.fromEntries([
  // ===== Whispering Woods (starter slice §12.4) =====
  e({ id: 'forest_wolf', name: 'Forest Wolf', family: 'beast', maxHp: 22, size: 48, sprite: 'wolf', gold: 8, xp: 20,
    phases: [{ hpPct: 1, pattern: 'cycle', moves: [
      { id: 'bite', name: 'Bite', kind: 'attack', damage: 6, status: { status: 'bleed', value: 1, target: 'player' } },
      { id: 'howl', name: 'Howl', kind: 'buff', status: { status: 'strength', value: 2, target: 'self' } },
    ] }],
    drops: [{ itemId: 'raw_meat', qty: 1, chance: 1 }, { itemId: 'wolf_pelt', qty: 1, chance: 1 }] }),
  e({ id: 'canopy_spider', name: 'Canopy Spider', family: 'beast', maxHp: 34, size: 48, sprite: 'spider', gold: 9, xp: 18,
    phases: [{ hpPct: 1, pattern: 'cycle', moves: [
      { id: 'spit', name: 'Venom Spit', kind: 'debuff', damage: 3, status: { status: 'poison', value: 3, target: 'player' } },
      { id: 'fang', name: 'Fang', kind: 'attack', damage: 7 },
    ] }],
    drops: [{ itemId: 'spider_eye', qty: 1, chance: 1 }, { itemId: 'ember_petal', qty: 1, chance: 1 }] }),
  e({ id: 'goblin_scavenger', name: 'Goblin Scavenger', family: 'goblin', maxHp: 24, size: 48, sprite: 'goblin', gold: 9, xp: 17,
    phases: [{ hpPct: 1, pattern: 'cycle', moves: [
      { id: 'grab', name: 'Grabby Stab', kind: 'steal', damage: 6, stealGold: 5 },
      { id: 'jab', name: 'Jab', kind: 'attack', damage: 5 },
    ] }],
    drops: [{ itemId: 'scrap_metal', qty: 1, chance: 1 }, { itemId: 'shiny_trinket', qty: 1, chance: 0.3 }] }),
  e({ id: 'rusted_sentinel', name: 'Rusted Sentinel', family: 'armored', maxHp: 40, startBlock: 12, size: 48, sprite: 'sentinel', gold: 25, xp: 45,
    phases: [{ hpPct: 1, pattern: 'cycle', moves: [
      { id: 'swing', name: 'Rusty Swing', kind: 'attack', damage: 11 },
      { id: 'fortify', name: 'Fortify', kind: 'defend', block: 10, damage: 5 },
    ] }],
    drops: [{ itemId: 'iron_ingot', qty: 1, chance: 1 }, { itemId: 'glass_shard', qty: 1, chance: 1 }, { itemId: 'scrap_metal', qty: 2, chance: 0.5 }] }),
  e({ id: 'monkey_king', name: 'The Big Monkey King', family: 'beast', maxHp: 110, size: 96, sprite: 'monkey_king', boss: true, gold: 80, xp: 120, bossCardId: 'primal_barrage',
    phases: [
      { hpPct: 1, name: 'Phase 1', pattern: 'cycle', moves: [
        { id: 'double', name: 'Double Strike', kind: 'attack', damage: 5, hits: 2 },
        { id: 'snatch', name: 'Snack Snatch', kind: 'steal', damage: 4, stealFoodTurns: 1 },
        { id: 'pound', name: 'Chest Pound', kind: 'buff', status: { status: 'strength', value: 2, target: 'self' }, block: 6 },
      ] },
      { hpPct: 0.5, name: 'Phase 2: Enraged', pattern: 'cycle', onEnter: { id: 'roar', name: 'Jungle Roar', kind: 'buff', block: 10 }, moves: [
        { id: 'slam', name: 'Colossal Slam', kind: 'attack', damage: 28, telegraph: true },
        { id: 'flurry', name: 'Banana Flurry', kind: 'attack', damage: 4, hits: 3 },
        { id: 'double2', name: 'Double Strike', kind: 'attack', damage: 6, hits: 2 },
      ] },
    ],
    drops: [{ itemId: 'golden_banana', qty: 1, chance: 1 }, { itemId: 'bp_steel', qty: 1, chance: 1 }, { itemId: 'banana', qty: 2, chance: 1 }] }),
  e({ id: 'jungle_ape', name: 'Jungle Ape', family: 'beast', maxHp: 30, size: 48, sprite: 'ape', gold: 10, xp: 22,
    phases: [{ hpPct: 1, pattern: 'random', moves: [
      { id: 'pummel', name: 'Pummel', kind: 'attack', damage: 8 },
      { id: 'throw', name: 'Fruit Toss', kind: 'attack', damage: 4, hits: 2 },
    ] }],
    drops: [{ itemId: 'banana', qty: 1, chance: 0.7 }, { itemId: 'raw_meat', qty: 1, chance: 0.5 }] }),

  // ===== Grimtooth Goblin Hideout =====
  e({ id: 'goblin_archer', name: 'Goblin Archer', family: 'goblin', maxHp: 22, size: 48, sprite: 'goblin_archer', gold: 10, xp: 22, flying: false,
    phases: [{ hpPct: 1, pattern: 'cycle', moves: [
      { id: 'arrow', name: 'Crude Arrow', kind: 'attack', damage: 7 },
      { id: 'volley', name: 'Pot Shots', kind: 'attack', damage: 3, hits: 3 },
    ] }],
    drops: [{ itemId: 'hardwood', qty: 1, chance: 0.6 }, { itemId: 'shiny_trinket', qty: 1, chance: 0.3 }] }),
  e({ id: 'goblin_bomber', name: 'Goblin Bomber', family: 'goblin', maxHp: 20, size: 48, sprite: 'goblin_bomber', gold: 11, xp: 24,
    phases: [{ hpPct: 1, pattern: 'cycle', moves: [
      { id: 'fuse', name: 'Light Fuse', kind: 'buff', status: { status: 'strength', value: 3, target: 'self' } },
      { id: 'boom', name: 'Volatile Flask', kind: 'attack', damage: 9, status: { status: 'burn', value: 2, target: 'player' } },
    ] }],
    drops: [{ itemId: 'goblin_bomb', qty: 1, chance: 0.4 }, { itemId: 'ember_petal', qty: 1, chance: 0.6 }] }),
  e({ id: 'goblin_shaman', name: 'Goblin Shaman', family: 'goblin', maxHp: 26, size: 48, sprite: 'goblin_shaman', gold: 12, xp: 26,
    phases: [{ hpPct: 1, pattern: 'cycle', moves: [
      { id: 'rally', name: 'War Chant', kind: 'buff', status: { status: 'strength', value: 2, target: 'allies' } },
      { id: 'hexbolt', name: 'Hex', kind: 'debuff', damage: 5, status: { status: 'weak', value: 1, target: 'player' } },
      { id: 'mend', name: 'Mend', kind: 'heal', heal: 8 },
    ] }],
    drops: [{ itemId: 'wild_herb', qty: 2, chance: 1 }, { itemId: 'mushroom', qty: 1, chance: 0.6 }] }),
  e({ id: 'goblin_brute', name: 'Hobgoblin Brute', family: 'goblin', maxHp: 44, size: 64, sprite: 'hobgoblin', gold: 18, xp: 40,
    phases: [{ hpPct: 1, pattern: 'cycle', moves: [
      { id: 'club', name: 'Big Club', kind: 'attack', damage: 12 },
      { id: 'guard', name: 'Hunker', kind: 'defend', block: 10 },
      { id: 'smash', name: 'Smash', kind: 'attack', damage: 8, hits: 2 },
    ] }],
    drops: [{ itemId: 'troll_tooth', qty: 1, chance: 0.6 }, { itemId: 'iron_ore', qty: 2, chance: 1 }] }),
  e({ id: 'grimtooth', name: 'Grimtooth the Warlord', family: 'goblin', maxHp: 150, size: 96, sprite: 'grimtooth', boss: true, gold: 120, xp: 200, bossCardId: 'grimtooth_bomb',
    phases: [
      { hpPct: 1, name: 'Phase 1', pattern: 'cycle', moves: [
        { id: 'cleaver', name: 'Cleaver', kind: 'attack', damage: 12 },
        { id: 'call', name: 'Call the Boys', kind: 'summon', summon: 'goblin_scavenger' },
        { id: 'shake', name: 'Shakedown', kind: 'steal', damage: 8, stealGold: 15 },
      ] },
      { hpPct: 0.5, name: 'Phase 2: Barrel Time', pattern: 'cycle', onEnter: { id: 'rage', name: 'Warlord\'s Fury', kind: 'buff', status: { status: 'strength', value: 3, target: 'self' } }, moves: [
        { id: 'barrel', name: 'Powder Keg', kind: 'attack', damage: 26, telegraph: true, status: { status: 'burn', value: 3, target: 'player' } },
        { id: 'cleaver2', name: 'Cleaver', kind: 'attack', damage: 10, hits: 2 },
        { id: 'call2', name: 'Call the Bombers', kind: 'summon', summon: 'goblin_bomber' },
      ] },
    ],
    drops: [{ itemId: 'grimtooth_tusk', qty: 1, chance: 1 }, { itemId: 'bp_heavy', qty: 1, chance: 1 }, { itemId: 'goblin_bomb', qty: 2, chance: 1 }] }),

  // ===== Gloomroot Forest (mystic) =====
  e({ id: 'briar_sprite', name: 'Briar Sprite', family: 'fae', maxHp: 20, size: 48, sprite: 'sprite_fae', gold: 10, xp: 24, flying: true,
    phases: [{ hpPct: 1, pattern: 'random', moves: [
      { id: 'thorn', name: 'Thorn Dart', kind: 'attack', damage: 6 },
      { id: 'flutter', name: 'Flutter', kind: 'defend', status: { status: 'dodge', value: 1, target: 'self' } },
      { id: 'dazzle', name: 'Dazzle', kind: 'debuff', status: { status: 'weak', value: 1, target: 'player' } },
    ] }],
    drops: [{ itemId: 'moonpetal', qty: 1, chance: 0.5 }, { itemId: 'fae_silk', qty: 1, chance: 0.4 }] }),
  e({ id: 'treant', name: 'Gnarled Treant', family: 'fae', maxHp: 58, startBlock: 8, size: 64, sprite: 'treant', gold: 18, xp: 45,
    phases: [{ hpPct: 1, pattern: 'cycle', moves: [
      { id: 'roots', name: 'Grasping Roots', kind: 'attack', damage: 10, status: { status: 'weak', value: 1, target: 'player' } },
      { id: 'bark', name: 'Barkskin', kind: 'defend', block: 12 },
      { id: 'slam', name: 'Branch Slam', kind: 'attack', damage: 15 },
    ] }],
    drops: [{ itemId: 'hardwood', qty: 3, chance: 1 }, { itemId: 'wild_herb', qty: 2, chance: 1 }] }),
  e({ id: 'cursed_wisp', name: 'Cursed Wisp', family: 'fae', maxHp: 18, size: 48, sprite: 'wisp', gold: 9, xp: 22, flying: true,
    phases: [{ hpPct: 1, pattern: 'cycle', moves: [
      { id: 'drain', name: 'Wisp Drain', kind: 'debuff', damage: 4, drainMana: 1 },
      { id: 'flare', name: 'Ghostflame', kind: 'attack', damage: 7, status: { status: 'burn', value: 1, target: 'player' } },
    ] }],
    drops: [{ itemId: 'ectoplasm', qty: 1, chance: 0.5 }, { itemId: 'moonpetal', qty: 1, chance: 0.3 }] }),
  e({ id: 'dire_wolf', name: 'Dire Wolf', family: 'beast', maxHp: 36, size: 48, sprite: 'direwolf', gold: 12, xp: 30,
    phases: [{ hpPct: 1, pattern: 'cycle', moves: [
      { id: 'maul', name: 'Maul', kind: 'attack', damage: 9, status: { status: 'bleed', value: 2, target: 'player' } },
      { id: 'howl', name: 'Pack Howl', kind: 'buff', status: { status: 'strength', value: 2, target: 'allies' } },
      { id: 'lunge', name: 'Lunge', kind: 'attack', damage: 12 },
    ] }],
    drops: [{ itemId: 'wolf_pelt', qty: 1, chance: 1 }, { itemId: 'raw_meat', qty: 2, chance: 1 }] }),
  e({ id: 'giant_spider', name: 'Giant Spider', family: 'beast', maxHp: 42, size: 64, sprite: 'spider_big', gold: 14, xp: 34,
    phases: [{ hpPct: 1, pattern: 'cycle', moves: [
      { id: 'web', name: 'Web Wrap', kind: 'debuff', status: { status: 'weak', value: 2, target: 'player' }, damage: 4 },
      { id: 'venom', name: 'Venom Bite', kind: 'attack', damage: 8, status: { status: 'poison', value: 4, target: 'player' } },
    ] }],
    drops: [{ itemId: 'spider_eye', qty: 2, chance: 1 }, { itemId: 'fae_silk', qty: 1, chance: 0.3 }] }),
  e({ id: 'briar_witch', name: 'The Briar Witch', family: 'fae', maxHp: 170, size: 96, sprite: 'briar_witch', boss: true, gold: 150, xp: 260, bossCardId: 'briar_lash',
    phases: [
      { hpPct: 1, name: 'Phase 1', pattern: 'cycle', moves: [
        { id: 'hex', name: 'Briar Hex', kind: 'debuff', damage: 6, insertCurse: 'curse_briar' },
        { id: 'thorns', name: 'Thornstorm', kind: 'attack', damage: 4, hits: 3 },
        { id: 'summon', name: 'Call the Glade', kind: 'summon', summon: 'briar_sprite' },
      ] },
      { hpPct: 0.6, name: 'Phase 2: Corrupted Bloom', pattern: 'cycle', onEnter: { id: 'bloom', name: 'Corrupted Bloom', kind: 'buff', block: 20, insertCurse: 'curse_briar' }, moves: [
        { id: 'strangle', name: 'Strangling Vines', kind: 'attack', damage: 24, telegraph: true },
        { id: 'hex2', name: 'Witch\'s Curse', kind: 'debuff', damage: 5, insertCurse: 'curse_briar', status: { status: 'poison', value: 3, target: 'player' } },
        { id: 'treant', name: 'Awaken Treant', kind: 'summon', summon: 'cursed_wisp' },
      ] },
      { hpPct: 0.25, name: 'Phase 3: Withering', pattern: 'cycle', weakTo: ['fire', 'arcane', 'slashing'], resists: [], onEnter: { id: 'wither', name: 'Withering', kind: 'debuff', status: { status: 'vulnerable', value: 2, target: 'self' } }, moves: [
        { id: 'final', name: 'Last Thorn', kind: 'attack', damage: 12, hits: 2 },
        { id: 'leech', name: 'Sap Leech', kind: 'heal', heal: 12, damage: 6 },
      ] },
    ],
    drops: [{ itemId: 'cursed_sap', qty: 1, chance: 1 }, { itemId: 'bp_fae', qty: 1, chance: 1 }, { itemId: 'fae_silk', qty: 2, chance: 1 }] }),

  // ===== Ashen Crypt (undead) =====
  e({ id: 'skeleton', name: 'Skeleton Warrior', family: 'undead', maxHp: 30, size: 48, sprite: 'skeleton', gold: 11, xp: 28, immune: ['poison', 'bleed'],
    phases: [{ hpPct: 1, pattern: 'cycle', moves: [
      { id: 'slash', name: 'Bone Blade', kind: 'attack', damage: 9 },
      { id: 'shield', name: 'Shield Up', kind: 'defend', block: 8 },
    ] }],
    drops: [{ itemId: 'bone_dust', qty: 2, chance: 1 }, { itemId: 'scrap_metal', qty: 1, chance: 0.5 }] }),
  e({ id: 'wraith', name: 'Wraith', family: 'undead', maxHp: 28, size: 48, sprite: 'wraith', gold: 13, xp: 32, flying: true, immune: ['poison', 'bleed'],
    phases: [{ hpPct: 1, pattern: 'cycle', moves: [
      { id: 'drain', name: 'Soul Drain', kind: 'debuff', damage: 6, drainMana: 1 },
      { id: 'wail', name: 'Wail', kind: 'debuff', status: { status: 'weak', value: 2, target: 'player' } },
      { id: 'touch', name: 'Chill Touch', kind: 'attack', damage: 11 },
    ] }],
    drops: [{ itemId: 'ectoplasm', qty: 1, chance: 1 }] }),
  e({ id: 'necromancer', name: 'Necromancer', family: 'undead', maxHp: 34, size: 48, sprite: 'necromancer', gold: 16, xp: 38, immune: ['poison', 'bleed'],
    phases: [{ hpPct: 1, pattern: 'cycle', moves: [
      { id: 'raise', name: 'Raise Dead', kind: 'special', revive: true, summon: 'skeleton' },
      { id: 'hex', name: 'Necrotic Hex', kind: 'debuff', damage: 5, insertCurse: 'curse_hex' },
      { id: 'bolt', name: 'Shadow Bolt', kind: 'attack', damage: 10 },
    ] }],
    drops: [{ itemId: 'bone_dust', qty: 2, chance: 1 }, { itemId: 'ectoplasm', qty: 1, chance: 0.5 }, { itemId: 'sapphire', qty: 1, chance: 0.2 }] }),
  e({ id: 'crypt_lich', name: 'The Crypt Lich', family: 'undead', maxHp: 200, size: 96, sprite: 'lich', boss: true, gold: 180, xp: 320, bossCardId: 'lich_drain', immune: ['poison', 'bleed'],
    phases: [
      { hpPct: 1, name: 'Phase 1', pattern: 'cycle', moves: [
        { id: 'frost', name: 'Grave Frost', kind: 'attack', damage: 10, status: { status: 'weak', value: 1, target: 'player' } },
        { id: 'raise', name: 'Raise Dead', kind: 'summon', summon: 'skeleton' },
        { id: 'drain', name: 'Mana Siphon', kind: 'debuff', damage: 6, drainMana: 2 },
      ] },
      { hpPct: 0.5, name: 'Phase 2: Phylactery Unbound', pattern: 'cycle', onEnter: { id: 'unbound', name: 'Unbound', kind: 'buff', block: 25 }, moves: [
        { id: 'deathray', name: 'Finger of Death', kind: 'attack', damage: 32, telegraph: true },
        { id: 'hex', name: 'Dread Hex', kind: 'debuff', insertCurse: 'curse_dread', damage: 6 },
        { id: 'storm', name: 'Bone Storm', kind: 'attack', damage: 5, hits: 4 },
      ] },
    ],
    drops: [{ itemId: 'lich_phylactery', qty: 1, chance: 1 }, { itemId: 'essence', qty: 1, chance: 1 }, { itemId: 'sapphire', qty: 2, chance: 1 }] }),

  // ===== Iron Keep (armored) =====
  e({ id: 'corrupted_knight', name: 'Corrupted Knight', family: 'armored', maxHp: 46, startBlock: 10, size: 48, sprite: 'knight_dark', gold: 18, xp: 42,
    phases: [{ hpPct: 1, pattern: 'cycle', moves: [
      { id: 'cleave', name: 'Dark Cleave', kind: 'attack', damage: 13 },
      { id: 'brace', name: 'Shield Wall', kind: 'defend', block: 14 },
      { id: 'bash', name: 'Shield Bash', kind: 'attack', damage: 8, status: { status: 'weak', value: 1, target: 'player' } },
    ] }],
    drops: [{ itemId: 'iron_ingot', qty: 2, chance: 1 }, { itemId: 'leather', qty: 1, chance: 0.5 }] }),
  e({ id: 'stone_golem', name: 'Stone Golem', family: 'armored', maxHp: 64, startBlock: 16, size: 64, sprite: 'golem', gold: 20, xp: 50,
    phases: [{ hpPct: 1, pattern: 'cycle', moves: [
      { id: 'harden', name: 'Harden', kind: 'defend', block: 16 },
      { id: 'crush', name: 'Boulder Fist', kind: 'attack', damage: 17 },
    ] }],
    drops: [{ itemId: 'golem_core', qty: 1, chance: 1 }, { itemId: 'iron_ore', qty: 3, chance: 1 }, { itemId: 'mithril_ore', qty: 1, chance: 0.35 }] }),
  e({ id: 'living_armor', name: 'Living Armor', family: 'armored', maxHp: 38, startBlock: 14, size: 48, sprite: 'living_armor', gold: 16, xp: 40,
    phases: [{ hpPct: 1, pattern: 'cycle', moves: [
      { id: 'flail', name: 'Hollow Flail', kind: 'attack', damage: 7, hits: 2 },
      { id: 'reform', name: 'Reform', kind: 'defend', block: 12 },
    ] }],
    drops: [{ itemId: 'scrap_metal', qty: 3, chance: 1 }, { itemId: 'iron_ingot', qty: 1, chance: 0.6 }] }),
  e({ id: 'iron_warden', name: 'The Iron Warden', family: 'armored', maxHp: 240, startBlock: 30, size: 96, sprite: 'iron_warden', boss: true, gold: 220, xp: 400, bossCardId: 'wardens_bulwark',
    phases: [
      { hpPct: 1, name: 'Phase 1: Bastion', pattern: 'cycle', moves: [
        { id: 'plate', name: 'Rotate Plates', kind: 'defend', block: 22 },
        { id: 'hammer', name: 'Piston Hammer', kind: 'attack', damage: 16 },
        { id: 'grind', name: 'Gear Grind', kind: 'attack', damage: 7, hits: 2 },
      ] },
      { hpPct: 0.66, name: 'Phase 2: Overclock', pattern: 'cycle', weakTo: ['lightning', 'bludgeoning', 'frost'], resists: ['slashing', 'fire'], onEnter: { id: 'vent', name: 'Steam Vent', kind: 'attack', damage: 8, status: { status: 'burn', value: 3, target: 'player' } }, moves: [
        { id: 'quake', name: 'Seismic Stomp', kind: 'attack', damage: 30, telegraph: true },
        { id: 'plate2', name: 'Rotate Plates', kind: 'defend', block: 26 },
        { id: 'grind2', name: 'Gear Grind', kind: 'attack', damage: 9, hits: 2 },
      ] },
      { hpPct: 0.33, name: 'Phase 3: Core Exposed', pattern: 'cycle', weakTo: ['slashing', 'piercing', 'lightning', 'bludgeoning'], resists: [], onEnter: { id: 'expose', name: 'Core Exposed', kind: 'debuff', status: { status: 'vulnerable', value: 2, target: 'self' } }, moves: [
        { id: 'overload', name: 'Core Overload', kind: 'attack', damage: 14, hits: 2 },
        { id: 'repair', name: 'Self-Repair', kind: 'heal', heal: 15, block: 10 },
      ] },
    ],
    drops: [{ itemId: 'wardens_core', qty: 1, chance: 1 }, { itemId: 'bp_mithril', qty: 1, chance: 1 }, { itemId: 'mithril_ore', qty: 3, chance: 1 }] }),

  // ===== Emberfall Citadel (demons) =====
  e({ id: 'imp', name: 'Cinder Imp', family: 'demon', maxHp: 30, size: 48, sprite: 'imp', gold: 15, xp: 40, flying: true,
    phases: [{ hpPct: 1, pattern: 'cycle', moves: [
      { id: 'fireball', name: 'Firebolt', kind: 'attack', damage: 9, status: { status: 'burn', value: 2, target: 'player' } },
      { id: 'cackle', name: 'Cackle', kind: 'buff', status: { status: 'strength', value: 3, target: 'allies' } },
    ] }],
    drops: [{ itemId: 'demon_ash', qty: 1, chance: 1 }, { itemId: 'ember_petal', qty: 2, chance: 1 }] }),
  e({ id: 'cultist', name: 'Crimson Cultist', family: 'demon', maxHp: 40, size: 48, sprite: 'cultist', gold: 18, xp: 46,
    phases: [{ hpPct: 1, pattern: 'cycle', moves: [
      { id: 'ritual', name: 'Blood Ritual', kind: 'buff', status: { status: 'strength', value: 4, target: 'self' } },
      { id: 'dagger', name: 'Sacrificial Dagger', kind: 'attack', damage: 10, status: { status: 'bleed', value: 3, target: 'player' } },
      { id: 'curse', name: 'Dark Litany', kind: 'debuff', insertCurse: 'curse_dread', status: { status: 'vulnerable', value: 1, target: 'player' } },
    ] }],
    drops: [{ itemId: 'demon_ash', qty: 1, chance: 1 }, { itemId: 'sapphire', qty: 1, chance: 0.25 }] }),
  e({ id: 'hellhound', name: 'Hellhound', family: 'demon', maxHp: 48, size: 64, sprite: 'hellhound', gold: 20, xp: 52,
    phases: [{ hpPct: 1, pattern: 'cycle', moves: [
      { id: 'breath', name: 'Hellfire Breath', kind: 'attack', damage: 8, hits: 2, status: { status: 'burn', value: 2, target: 'player' } },
      { id: 'rend', name: 'Rend', kind: 'attack', damage: 15 },
    ] }],
    drops: [{ itemId: 'demon_ash', qty: 2, chance: 1 }, { itemId: 'raw_meat', qty: 2, chance: 1 }] }),
  e({ id: 'demon_brute', name: 'Pit Fiend', family: 'demon', maxHp: 80, startBlock: 10, size: 64, sprite: 'pit_fiend', gold: 30, xp: 70,
    phases: [
      { hpPct: 1, pattern: 'cycle', moves: [
        { id: 'smash', name: 'Brimstone Smash', kind: 'attack', damage: 20 },
        { id: 'guard', name: 'Infernal Hide', kind: 'defend', block: 18 },
      ] },
      { hpPct: 0.4, name: 'Enraged', pattern: 'cycle', onEnter: { id: 'enrage', name: 'Enrage', kind: 'buff', status: { status: 'strength', value: 5, target: 'self' } }, moves: [
        { id: 'frenzy', name: 'Frenzy', kind: 'attack', damage: 9, hits: 3 },
      ] },
    ],
    drops: [{ itemId: 'demon_ash', qty: 3, chance: 1 }, { itemId: 'essence', qty: 1, chance: 0.25 }] }),
  e({ id: 'demon_king', name: 'The Demon King', family: 'demon', maxHp: 420, startBlock: 20, size: 96, sprite: 'demon_king', boss: true, gold: 600, xp: 1000, bossCardId: 'crown_of_cinders',
    phases: [
      { hpPct: 1, name: 'Phase 1: Infernal Throne', pattern: 'cycle', weakTo: ['holy', 'frost'], resists: ['fire', 'dark'], moves: [
        { id: 'hellfire', name: 'Hellfire', kind: 'attack', damage: 14, status: { status: 'burn', value: 3, target: 'player' } },
        { id: 'summon', name: 'Summon Imps', kind: 'summon', summon: 'imp' },
        { id: 'decree', name: 'Royal Decree', kind: 'debuff', insertCurse: 'curse_dread', status: { status: 'weak', value: 2, target: 'player' } },
        { id: 'cleave', name: 'Crown Cleave', kind: 'attack', damage: 10, hits: 2 },
      ] },
      { hpPct: 0.66, name: 'Phase 2: Frozen Wrath', pattern: 'cycle', weakTo: ['fire', 'holy', 'bludgeoning'], resists: ['frost', 'dark'], onEnter: { id: 'shift', name: 'Elemental Shift: Frost', kind: 'defend', block: 30 }, moves: [
        { id: 'blizzard', name: 'Abyssal Blizzard', kind: 'attack', damage: 36, telegraph: true },
        { id: 'icicle', name: 'Icicle Rain', kind: 'attack', damage: 6, hits: 4, status: { status: 'weak', value: 1, target: 'player' } },
        { id: 'drain', name: 'Soul Tithe', kind: 'debuff', damage: 10, drainMana: 2 },
      ] },
      { hpPct: 0.33, name: 'Phase 3: Storm Sovereign', pattern: 'cycle', weakTo: ['holy', 'piercing', 'arcane'], resists: ['lightning', 'fire', 'frost'], onEnter: { id: 'ascend', name: 'Ascension', kind: 'buff', status: { status: 'strength', value: 4, target: 'self' }, block: 20 }, moves: [
        { id: 'judgment', name: 'Cataclysm', kind: 'attack', damage: 44, telegraph: true },
        { id: 'chain', name: 'Chain Lightning', kind: 'attack', damage: 8, hits: 3, status: { status: 'shock', value: 2, target: 'player' } },
        { id: 'heal', name: 'Devour Souls', kind: 'heal', heal: 30 },
        { id: 'summon2', name: 'Summon Cultist', kind: 'summon', summon: 'cultist' },
      ] },
    ],
    drops: [{ itemId: 'demon_crown_shard', qty: 1, chance: 1 }, { itemId: 'essence', qty: 3, chance: 1 }] }),
].map((d) => [d.id, d]));

/** Ascended (post-game Apex) variants are generated from base bosses. */
export function makeAscended(baseId: string): EnemyDef {
  const b = ENEMIES[baseId];
  return {
    ...b,
    id: `ascended_${b.id}`,
    name: `Ascended ${b.name.replace(/^The /, '')}`,
    maxHp: Math.round(b.maxHp * 2.2),
    gold: b.gold * 2, xp: b.xp * 2,
    phases: b.phases.map((p) => ({ ...p, moves: p.moves.map((m) => ({ ...m, damage: m.damage ? Math.round(m.damage * 1.6) : m.damage, block: m.block ? Math.round(m.block * 1.5) : m.block })) })),
    drops: [{ itemId: 'ascended_sigil', qty: 1, chance: 1 }, { itemId: 'essence', qty: 2, chance: 1 }, ...b.drops.filter((d) => ITEMS_TROPHY.has(d.itemId))],
  };
}
const ITEMS_TROPHY = new Set(['golden_banana', 'cursed_sap', 'wardens_core', 'lich_phylactery', 'grimtooth_tusk', 'demon_crown_shard']);
for (const id of ['monkey_king', 'grimtooth', 'briar_witch', 'crypt_lich', 'iron_warden', 'demon_king']) {
  const asc = makeAscended(id);
  ENEMIES[asc.id] = asc;
}

export function getEnemy(id: string): EnemyDef {
  const d = ENEMIES[id];
  if (!d) throw new Error(`Unknown enemy ${id}`);
  return d;
}
