import { SAVE_VERSION, STARTING_TOWN } from '../data/balance';
import { RECIPES } from '../data/recipes';
import { CLASSES } from '../data/skills';
import type { ClassDef, PlayerSaveState } from '../data/types';
import { computeDerived } from './progression';
import { rollBountyBoard } from './dungeonFlow';

export function newGame(classId: ClassDef['id'], name: string): PlayerSaveState {
  const cls = CLASSES[classId];
  const save: PlayerSaveState = {
    version: SAVE_VERSION,
    name: name.trim() || 'Hero',
    classId,
    currentNodeId: STARTING_TOWN,
    lastVisitedTownId: STARTING_TOWN,
    gold: 40, level: 1, xp: 0,
    unspentStatPoints: 0, unspentSkillPoints: 1,
    stats: { ...cls.stats },
    hp: 1,
    fullness: 0,
    activeFoodBuffs: [],
    equipped: { mainHand: cls.mainHand, chest: cls.chest },
    weaponDurability: {},
    deck: [...cls.deck],
    unlockedSkillIds: [],
    masteryRanks: { vanguard: 0, marksman: 0, mystic: 0, artisan: 0 },
    unlockedRecipeIds: Object.values(RECIPES).filter((r) => r.starter).map((r) => r.id),
    carriedInventory: { health_potion: 1, bread: 2, glass_vial: 1 },
    globalChest: {},
    bankedGold: 0,
    bossRespawnCounters: {},
    flags: {},
    activeQuests: ['q_messenger'],
    completedQuests: [],
    killCounts: {},
    questProgress: {},
    day: 1,
    gatheredToday: [],
    discoveredCombos: [],
    stats_meta: { battlesWon: 0, deaths: 0, perfects: 0, crafted: 0, playMs: 0 },
    wellRested: false,
    bountyBoard: [],
  };
  save.hp = computeDerived(save).maxHp;
  rollBountyBoard(save);
  return save;
}

/** Fill any fields missing from older saves. */
export function migrateSave(raw: unknown): PlayerSaveState | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<PlayerSaveState>;
  if (!s.classId || !CLASSES[s.classId]) return null;
  const base = newGame(s.classId, s.name ?? 'Hero');
  const merged = { ...base, ...s } as PlayerSaveState;
  merged.masteryRanks = { ...base.masteryRanks, ...(s.masteryRanks ?? {}) };
  merged.stats_meta = { ...base.stats_meta, ...(s.stats_meta ?? {}) };
  return merged;
}
