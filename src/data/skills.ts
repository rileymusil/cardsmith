import type { BranchId, ClassDef, SkillNode } from './types';

export const BRANCHES: Record<BranchId, { name: string; subtitle: string; color: string; masteryDesc: string }> = {
  vanguard: { name: 'Vanguard', subtitle: 'Steel & Endurance', color: '#c0503c', masteryDesc: '+1 Might, +1 Resolve, +3 Max HP' },
  marksman: { name: 'Marksman', subtitle: 'Timing & Precision', color: '#4f9a4a', masteryDesc: '+1 Precision, +3% Perfect zone' },
  mystic: { name: 'Mystic', subtitle: 'Mana, Healing & Elements', color: '#5a6fd6', masteryDesc: '+1 Arcana, +4 Max HP' },
  artisan: { name: 'Artisan', subtitle: 'Crafting, Survival & Loot', color: '#d6a53a', masteryDesc: '+1 Vitality, +5% loot & gold' },
};

const s = (d: SkillNode) => d;

export const SKILLS: Record<string, SkillNode> = Object.fromEntries([
  // Vanguard
  s({ id: 'v_cleave', branch: 'vanguard', tier: 1, name: 'Cleave', kind: 'card', cardId: 'cleave', description: 'Unlock Cleave: 9 Slashing to all enemies.' }),
  s({ id: 'v_tempered', branch: 'vanguard', tier: 1, name: 'Tempered Edge', kind: 'passive', passive: { durabilityLossMult: -0.25 }, description: 'Weapons lose durability 25% slower.' }),
  s({ id: 'v_shield_slam', branch: 'vanguard', tier: 2, name: 'Shield Slam', kind: 'card', cardId: 'shield_slam', requires: 'v_cleave', description: 'Unlock Shield Slam: damage equal to your Block.' }),
  s({ id: 'v_momentum', branch: 'vanguard', tier: 2, name: 'Momentum', kind: 'passive', flag: 'momentum', requires: 'v_tempered', description: 'A Perfect weapon strike refunds 1 Energy (once per turn).' }),
  s({ id: 'v_war_cry', branch: 'vanguard', tier: 3, name: 'War Cry', kind: 'card', cardId: 'war_cry', requires: 'v_shield_slam', description: 'Unlock War Cry: next weapon action +50%.' }),
  s({ id: 'v_bulwark', branch: 'vanguard', tier: 3, name: 'Bulwark', kind: 'passive', flag: 'bulwark', requires: 'v_momentum', description: 'Retain 50% of unused Block between turns.' }),
  s({ id: 'v_iron_hide', branch: 'vanguard', tier: 4, name: 'Iron Hide', kind: 'passive', passive: { maxHp: 12, res: 2 }, requires: 'v_bulwark', description: '+12 Max HP, +2 Resolve. Unlocks Mastery Ranks.' }),
  // Marksman
  s({ id: 'm_piercing', branch: 'marksman', tier: 1, name: 'Piercing Shot', kind: 'card', cardId: 'piercing_shot', description: 'Unlock Piercing Shot: ignores Block.' }),
  s({ id: 'm_steady', branch: 'marksman', tier: 1, name: 'Steady Hand', kind: 'passive', flag: 'steady_hand', description: 'The timing bar moves 20% slower.' }),
  s({ id: 'm_mark', branch: 'marksman', tier: 2, name: 'Mark Target', kind: 'card', cardId: 'mark_target', requires: 'm_piercing', description: 'Unlock Mark Target: +50% weapon damage taken.' }),
  s({ id: 'm_weakpoint', branch: 'marksman', tier: 2, name: 'Weakpoint Hunter', kind: 'passive', flag: 'weakpoint', requires: 'm_steady', description: '+25% bonus damage when using an effective type.' }),
  s({ id: 'm_scout', branch: 'marksman', tier: 2, name: "Scout's Instinct", kind: 'passive', passive: { scouting: 1 }, requires: 'm_steady', description: 'Preview the next wave during Intermission.' }),
  s({ id: 'm_quickdraw', branch: 'marksman', tier: 3, name: 'Quickdraw', kind: 'card', cardId: 'quickdraw', requires: 'm_mark', description: 'Unlock Quickdraw: draw 2 after a Perfect.' }),
  s({ id: 'm_volley', branch: 'marksman', tier: 3, name: 'Opening Volley', kind: 'passive', flag: 'opening_volley', requires: 'm_weakpoint', description: '+1 Energy on Turn 1 of each encounter.' }),
  s({ id: 'm_eagle', branch: 'marksman', tier: 4, name: 'Eagle Eye', kind: 'passive', passive: { prc: 3, perfectZonePct: 15 }, requires: 'm_volley', description: '+3 Precision, +15% Perfect zone. Unlocks Mastery Ranks.' }),
  // Mystic
  s({ id: 'y_mending', branch: 'mystic', tier: 1, name: 'Mending Light', kind: 'card', cardId: 'mending_light', description: 'Unlock Mending Light: heal and cleanse.' }),
  s({ id: 'y_font', branch: 'mystic', tier: 1, name: 'Mana Font', kind: 'passive', passive: { maxMana: 1 }, description: '+1 Max Mana.' }),
  s({ id: 'y_conduit', branch: 'mystic', tier: 2, name: 'Arcane Conduit', kind: 'card', cardId: 'arcane_conduit', requires: 'y_mending', description: 'Unlock Arcane Conduit: Energy into Mana.' }),
  s({ id: 'y_trail', branch: 'mystic', tier: 2, name: 'Trail Mending', kind: 'passive', flag: 'trail_mending', requires: 'y_font', description: 'Recover 10% Max HP walking between dungeon fights.' }),
  s({ id: 'y_surge', branch: 'mystic', tier: 3, name: 'Elemental Surge', kind: 'card', cardId: 'elemental_surge', requires: 'y_conduit', description: "Unlock Elemental Surge: big hit of your weapon's element." }),
  s({ id: 'y_resonance', branch: 'mystic', tier: 3, name: 'Elemental Resonance', kind: 'passive', flag: 'resonance', requires: 'y_trail', description: 'Infused weapons apply double status stacks.' }),
  s({ id: 'y_font2', branch: 'mystic', tier: 4, name: 'Greater Font', kind: 'passive', passive: { maxMana: 1, arc: 2 }, requires: 'y_resonance', description: '+1 Max Mana, +2 Arcana. Unlocks Mastery Ranks.' }),
  // Artisan
  s({ id: 'a_scavenge', branch: 'artisan', tier: 1, name: 'Scavenge', kind: 'card', cardId: 'scavenge', description: 'Unlock Scavenge: bonus rare drop on kill.' }),
  s({ id: 'a_chef', branch: 'artisan', tier: 1, name: 'Gourmet Chef', kind: 'passive', flag: 'gourmet', description: 'Food buffs last 1 extra encounter and heal 25% more.' }),
  s({ id: 'a_flask', branch: 'artisan', tier: 2, name: "Alchemist's Flask", kind: 'card', cardId: 'alchemists_flask', requires: 'a_scavenge', description: "Unlock Alchemist's Flask: random potion effect." }),
  s({ id: 'a_maint', branch: 'artisan', tier: 2, name: 'Field Maintenance', kind: 'passive', flag: 'field_maintenance', requires: 'a_chef', description: 'Repair weapons in the field using 1 Scrap Metal or Iron Ore.' }),
  s({ id: 'a_strike', branch: 'artisan', tier: 3, name: 'Resourceful Strike', kind: 'card', cardId: 'resourceful_strike', requires: 'a_flask', description: 'Unlock Resourceful Strike: scales with food buffs.' }),
  s({ id: 'a_alchemist', branch: 'artisan', tier: 3, name: 'Master Alchemist', kind: 'passive', flag: 'master_alchemist', requires: 'a_maint', description: 'Potions are 50% stronger and cost 1 less Energy.' }),
  s({ id: 'a_satchel', branch: 'artisan', tier: 3, name: 'Safe Satchel', kind: 'passive', flag: 'safe_satchel', requires: 'a_maint', description: 'Lose only half as much on defeat.' }),
  s({ id: 'a_fortune', branch: 'artisan', tier: 4, name: "Fortune's Favor", kind: 'passive', passive: { lootBonusPct: 30, goldFindPct: 25 }, requires: 'a_alchemist', description: '+30% loot, +25% gold. Unlocks Mastery Ranks.' }),
].map((d) => [d.id, d]));

export const CAPSTONES: Record<BranchId, string> = { vanguard: 'v_iron_hide', marksman: 'm_eagle', mystic: 'y_font2', artisan: 'a_fortune' };

export const CLASSES: Record<ClassDef['id'], ClassDef> = {
  swordsman: {
    id: 'swordsman', name: 'Swordsman',
    description: 'Melee fighter with a trusty shortsword. Hits hard, takes hits.',
    stats: { vit: 12, mgt: 12, prc: 10, arc: 8, res: 10 }, baseEnergy: 4, energyRegen: 2,
    mainHand: 'iron_shortsword', chest: 'tattered_brigandine',
    deck: ['strike', 'strike', 'strike', 'guard', 'guard', 'second_wind'],
    sprite: { hair: '#6b3b1f', skin: '#e8b48a', tunic: '#a23b3b' },
  },
  ranger: {
    id: 'ranger', name: 'Ranger',
    description: 'Bow-wielding scout. Precise timing, quick cards.',
    stats: { vit: 10, mgt: 9, prc: 14, arc: 9, res: 10 }, baseEnergy: 4, energyRegen: 2,
    mainHand: 'hunters_shortbow', chest: 'leather_vest',
    deck: ['strike', 'strike', 'guard', 'guard', 'focus_aim', 'focus_aim'],
    sprite: { hair: '#c9a24a', skin: '#d9a07a', tunic: '#3f7a3a' },
  },
  mage: {
    id: 'mage', name: 'Healer / Mage',
    description: 'Arcane caster with healing magic and extra Mana.',
    stats: { vit: 10, mgt: 8, prc: 10, arc: 14, res: 10 }, baseEnergy: 4, energyRegen: 2,
    mainHand: 'oak_staff', chest: 'apprentice_robe',
    deck: ['minor_heal', 'minor_heal', 'guard', 'guard', 'arcane_dart', 'mana_pulse'],
    sprite: { hair: '#e6e1d8', skin: '#f0c9a4', tunic: '#3e5ba9' },
  },
};
