import { create } from 'zustand';
import { BALANCE } from '../data/balance';
import { CARDS, MYSTERY_CARDS } from '../data/cards';
import { ITEMS } from '../data/items';
import { DUNGEONS, LOCATIONS, QUESTS } from '../data/world';
import type { BranchId, ClassDef, PlayerSaveState, ShopEntry, StatKey, StationId } from '../data/types';
import { endTurn as engineEndTurn, playCard as enginePlay, resolveWeaponAction, startCombat, usePotion as engineUsePotion, type CombatState, type QteGrade } from '../engine/combatEngine';
import { addItem, combine as engineCombine, craft as engineCraft, learnBlueprint } from '../engine/craftingEngine';
import {
  applyCombatResult, applyDefeat, eatFood, gather as engineGather, intermissionWalk, locationUnlocked, newDay, questComplete,
  repairCost, repairWeapon, turnInQuest, weaponDurability, type CombatOutcome, type DungeonRun,
} from '../engine/dungeonFlow';
import { isArmorKey, isWeaponKey, itemInfo, resolveWeapon } from '../engine/gear';
import { migrateSave, newGame } from '../engine/newGame';
import { buyMastery, computeDerived, respec, unlockSkill } from '../engine/progression';
import { sfx } from '../audio/sound';

export type Screen = 'title' | 'create' | 'world' | 'settlement' | 'dungeon';
export type Panel = null | 'deck' | 'inventory' | 'recipes' | 'skills' | 'quests' | 'settings' | 'character';
export type DungeonPhase = 'combat' | 'intermission' | 'cleared' | 'defeat';

export interface Toast { id: number; text: string; color?: string }

interface GameState {
  screen: Screen;
  save: PlayerSaveState | null;
  run: DungeonRun | null;
  combat: CombatState | null;
  dungeonPhase: DungeonPhase;
  lastOutcome: CombatOutcome | null;
  defeatInfo: { goldLost: number; itemsLost: Record<string, number> } | null;
  panel: Panel;
  facility: string | null;
  dialog: { title: string; speaker?: string; sprite?: string; lines: string[] } | null;
  toasts: Toast[];
  settings: { music: number; sfx: number; qteAssist: boolean; screenShake: boolean };

  // meta
  toast: (text: string, color?: string) => void;
  setScreen: (s: Screen) => void;
  setPanel: (p: Panel) => void;
  openFacility: (f: string | null) => void;
  setDialog: (d: GameState['dialog']) => void;
  setSettings: (s: Partial<GameState['settings']>) => void;

  // save management
  startNewGame: (classId: ClassDef['id'], name: string) => void;
  continueGame: () => boolean;
  exportSave: () => string;
  importSave: (json: string) => boolean;
  deleteSave: () => void;

  // world
  travel: (locId: string) => void;
  gatherHere: () => void;
  talkTo: (npcId: string) => void;

  // town
  restAtInn: () => void;
  buy: (entry: ShopEntry) => void;
  sell: (key: string, qty?: number, blackMarket?: boolean) => void;
  deposit: (key: string, qty: number) => void;
  withdraw: (key: string, qty: number) => void;
  depositGold: (n: number) => void;
  withdrawGold: (n: number) => void;
  repair: () => void;
  reinforce: () => void;
  removeCard: (index: number) => void;
  respecSkills: () => void;
  acceptQuest: (qid: string) => void;
  turnIn: (qid: string) => void;
  craft: (recipeId: string, stations: StationId[]) => void;
  combine: (a: string, b: string, stations: StationId[]) => void;
  learn: (itemId: string) => void;
  tradeSigil: () => void;

  // character
  equip: (key: string) => void;
  unequip: (slot: keyof PlayerSaveState['equipped']) => void;
  eat: (itemId: string) => void;
  allocateStat: (k: StatKey) => void;
  learnSkill: (id: string) => void;
  mastery: (b: BranchId) => void;
  fieldRepair: () => void;

  // dungeon
  enterDungeon: (dungeonId: string) => void;
  playCard: (uid: number, target: number | null) => void;
  weaponStrike: (target: number, grades: QteGrade[]) => void;
  usePotion: (itemId: string, target: number | null) => void;
  endTurn: () => void;
  advance: () => void;
  retreat: () => void;
  leaveDungeon: () => void;
  acknowledgeDefeat: () => void;
}

const SAVE_KEY = 'cardsmith.save.v1';
const SETTINGS_KEY = 'cardsmith.settings.v1';
let toastId = 0;

function persist(save: PlayerSaveState | null, run: DungeonRun | null = null) {
  if (!save) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ save, run }));
  } catch { /* storage full or blocked */ }
}

export function hasSave() {
  try { return !!localStorage.getItem(SAVE_KEY); } catch { return false; }
}

function loadSettings(): GameState['settings'] {
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? 'null');
    if (s) return { music: 0.5, sfx: 0.7, qteAssist: false, screenShake: true, ...s };
  } catch { /* ignore */ }
  return { music: 0.5, sfx: 0.7, qteAssist: false, screenShake: true };
}

function autoProgressQuests(save: PlayerSaveState, toast: (t: string, c?: string) => void) {
  // auto-accept main quests whose requirement is met
  for (const q of Object.values(QUESTS)) {
    if (!q.main) continue;
    if (save.activeQuests.includes(q.id) || save.completedQuests.includes(q.id)) continue;
    if (q.requiresFlag && !save.flags[q.requiresFlag]) continue;
    save.activeQuests.push(q.id);
    toast(`New main quest: ${q.name}`, '#ffe08a');
  }
  // auto-complete main quests
  for (const qid of [...save.activeQuests]) {
    const q = QUESTS[qid];
    if (q?.main && questComplete(save, qid)) {
      const r = turnInQuest(save, qid);
      toast(`Quest complete: ${q.name} (+${q.rewardGold}g, +${q.rewardXp} XP)`, '#8aff8a');
      if (r.levels) toast(`Level up! You are now level ${save.level}.`, '#ffd54a');
      autoProgressQuests(save, toast);
      return;
    }
  }
}

export const useGame = create<GameState>((set, get) => {
  /** Clone the save, mutate it, persist it. */
  const mutate = (fn: (s: PlayerSaveState) => void, opts: { quests?: boolean } = {}) => {
    const cur = get().save;
    if (!cur) return;
    const s = structuredClone(cur);
    fn(s);
    if (opts.quests !== false) autoProgressQuests(s, get().toast);
    set({ save: s });
    persist(s, get().run);
  };


  const beginWave = (save: PlayerSaveState, run: DungeonRun) => {
    const dg = DUNGEONS[run.dungeonId];
    const wave = dg.waves[run.waveIndex];
    const d = computeDerived(save);
    const bag: Record<string, number> = {};
    for (const [id, n] of Object.entries(save.carriedInventory)) if (ITEMS[id]?.potion) bag[id] = n;
    const c = startCombat({
      enemyIds: wave.enemies, deck: save.deck, gearCards: d.gearCards,
      hp: Math.min(save.hp, d.maxHp), maxHp: d.maxHp, maxEnergy: d.maxEnergy, energyRegen: d.energyRegen, maxMana: d.maxMana,
      durability: weaponDurability(save), bag,
      ctx: { stats: d.stats, mods: d.mods, flags: [...d.flags], weapon: d.weapon, foodBuffCount: save.activeFoodBuffs.length, carriedGold: save.gold, isBoss: !!dg.bossId && wave.enemies.includes(dg.bossId), biome: dg.biome },
    });
    set({ combat: c, dungeonPhase: 'combat', lastOutcome: null });
  };

  const afterCombatStep = (c: CombatState) => {
    if (c.phase === 'player') { set({ combat: c }); return; }
    const save = structuredClone(get().save!);
    const run = structuredClone(get().run!);
    const out = applyCombatResult(save, c);
    if (c.phase === 'won') {
      sfx('victory');
      run.cleared[run.waveIndex] = true;
      run.goldSoFar += out.gold; run.xpSoFar += out.xp;
      for (const [k, v] of Object.entries(out.loot)) run.lootSoFar[k] = (run.lootSoFar[k] ?? 0) + v;
      if (out.levelsGained) get().toast(`Level up! You are now level ${save.level}.`, '#ffd54a');
      for (const bc of out.bossCards) get().toast(`Boss card added to your deck: ${CARDS[bc].name}`, '#ffb0ff');
      const dg = DUNGEONS[run.dungeonId];
      const lastWave = run.waveIndex >= dg.waves.length - 1;
      if (lastWave) {
        save.flags[dg.clearFlag] = true;
        if (run.dungeonId === 'grimtooth_hideout') save.flags.liberated_grimtooth = true;
        autoProgressQuests(save, get().toast);
      }
      set({ save, run, combat: c, lastOutcome: out, dungeonPhase: lastWave ? 'cleared' : 'intermission' });
      persist(save, lastWave ? null : run);
    } else {
      sfx('defeat');
      const info = applyDefeat(save);
      set({ save, run: null, combat: c, lastOutcome: out, dungeonPhase: 'defeat', defeatInfo: info });
      persist(save, null);
    }
  };

  return {
    screen: 'title', save: null, run: null, combat: null, dungeonPhase: 'combat', lastOutcome: null, defeatInfo: null,
    panel: null, facility: null, dialog: null, toasts: [], settings: loadSettings(),

    toast: (text, color) => {
      const id = ++toastId;
      set({ toasts: [...get().toasts.slice(-4), { id, text, color }] });
      setTimeout(() => set({ toasts: get().toasts.filter((t) => t.id !== id) }), 3800);
    },
    setScreen: (screen) => set({ screen }),
    setPanel: (panel) => { sfx('click'); set({ panel }); },
    openFacility: (facility) => {
      sfx('click');
      set({ facility });
      const save = get().save;
      if (facility === 'tavern' && save && save.currentNodeId === 'oakhaven' && !save.flags.met_messenger) {
        mutate((s) => { s.flags.met_messenger = true; });
        set({ dialog: { title: 'The Rusty Tankard', speaker: 'Royal Messenger', sprite: 'npc_messenger', lines: [
          'You there! You look like you can swing a blade. Please, hear me out.',
          'I ride from Castle Valemont, far to the east. A Demon King has seized the old citadel of Emberfall.',
          'Its fires spread across the realm. Every road east is crawling with his corrupted servants.',
          'The first obstacle is close: the Big Monkey King has blocked the Whispering Woods road. Clear it, and the way east opens.',
          'Gather materials, forge stronger gear, bank your valuables in the Linked Chest... and please, hurry.',
        ] } });
      }
    },
    setDialog: (dialog) => set({ dialog }),
    setSettings: (s) => {
      const settings = { ...get().settings, ...s };
      set({ settings });
      try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* ignore */ }
    },

    startNewGame: (classId, name) => {
      const save = newGame(classId, name);
      set({ save, run: null, combat: null, screen: 'settlement', panel: null, facility: null });
      persist(save);
      get().setDialog({
        title: 'Oakhaven Village', speaker: 'Elder Bram', sprite: 'npc_elder',
        lines: [
          `Morning, ${save.name}! Another quiet day in Oakhaven... or so I thought.`,
          'A rider in royal colors just stumbled into the Rusty Tankard. Pale as milk, asking for anyone brave enough to help.',
          'Go see what this messenger wants. Click the Tavern to head inside.',
        ],
      });
    },
    continueGame: () => {
      try {
        const raw = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null');
        const save = migrateSave(raw?.save);
        if (!save) return false;
        const run: DungeonRun | null = raw?.run ?? null;
        set({ save, run, combat: null, panel: null, facility: null });
        if (run) { set({ screen: 'dungeon' }); beginWave(save, run); }
        else set({ screen: LOCATIONS[save.currentNodeId]?.facilities ? 'settlement' : 'world' });
        return true;
      } catch { return false; }
    },
    exportSave: () => JSON.stringify({ save: get().save, run: null, exported: new Date().toISOString() }, null, 2),
    importSave: (json) => {
      try {
        const raw = JSON.parse(json);
        const save = migrateSave(raw.save ?? raw);
        if (!save) return false;
        persist(save);
        set({ save, run: null, combat: null, screen: 'settlement', panel: null, facility: null });
        get().travel(save.lastVisitedTownId);
        return true;
      } catch { return false; }
    },
    deleteSave: () => { try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ } set({ save: null, screen: 'title' }); },

    travel: (locId) => {
      const save = get().save;
      if (!save || !locationUnlocked(save, locId)) return;
      const loc = LOCATIONS[locId];
      sfx('step');
      mutate((s) => {
        s.currentNodeId = locId;
        if (loc.facilities && (loc.type !== 'goblin_hideout' || s.flags.liberated_grimtooth)) {
          if (['town', 'castle_town', 'fairy_village', 'gnome_village'].includes(loc.type)) s.lastVisitedTownId = locId;
        }
      });
      set({ facility: null, panel: null, screen: loc.facilities && (loc.type !== 'goblin_hideout' || get().save!.flags.liberated_grimtooth) ? 'settlement' : 'world' });
    },
    gatherHere: () => {
      const save = get().save;
      if (!save) return;
      let got: Record<string, number> | null = null;
      mutate((s) => { got = engineGather(s, s.currentNodeId); });
      if (!got) { get().toast('Already gathered here today. Rest at an inn for a new day.'); return; }
      sfx('pickup');
      const list = Object.entries(got as Record<string, number>).map(([k, v]) => `${v}× ${itemInfo(k).name}`).join(', ');
      get().toast(list ? `Gathered: ${list}` : 'Found nothing this time.', '#8aff8a');
    },
    talkTo: (npcId) => {
      const save = get().save;
      if (!save) return;
      const loc = LOCATIONS[save.currentNodeId];
      const npc = loc.npcs?.find((n) => n.id === npcId);
      if (!npc) return;
      sfx('click');
      if (npcId === 'fairy_queen' && !save.flags.met_fairy_queen) mutate((s) => { s.flags.met_fairy_queen = true; });
      if (npcId === 'king' && !save.flags.met_king) mutate((s) => { s.flags.met_king = true; });
      if (npcId === 'tinker' && save.activeQuests.includes('q_gnome_scrap') && questComplete(save, 'q_gnome_scrap')) get().turnIn('q_gnome_scrap');
      set({ dialog: { title: loc.name, speaker: npc.name, sprite: npc.sprite, lines: npc.lines } });
    },

    restAtInn: () => {
      const save = get().save;
      if (!save) return;
      if (save.gold < BALANCE.innCost) { get().toast('Not enough gold.'); return; }
      sfx('rest');
      mutate((s) => {
        s.gold -= BALANCE.innCost;
        s.hp = computeDerived(s, { includeFood: true }).maxHp;
        s.wellRested = true;
        s.fullness = Math.max(0, s.fullness - 50);
        newDay(s);
      });
      get().toast('You rest and feel Well-Rested. A new day dawns.', '#8affff');
    },
    buy: (entry) => {
      const save = get().save;
      if (!save) return;
      const cur = entry.currency;
      const have = cur ? (save.carriedInventory[cur] ?? 0) : save.gold;
      if (have < entry.price) { get().toast(cur ? `Need ${entry.price}× ${itemInfo(cur).name}` : 'Not enough gold.'); sfx('error'); return; }
      sfx('coin');
      mutate((s) => {
        if (cur) addItem(s.carriedInventory, cur, -entry.price); else s.gold -= entry.price;
        if (entry.kind === 'card') {
          const id = entry.id === 'mystery' ? MYSTERY_CARDS[Math.floor(Math.random() * MYSTERY_CARDS.length)] : entry.id;
          s.deck.push(id);
          get().toast(`${CARDS[id].name} added to your deck.`, '#ffe08a');
        } else addItem(s.carriedInventory, entry.id, 1);
      });
    },
    sell: (key, qty = 1, blackMarket = false) => {
      const save = get().save;
      if (!save || (save.carriedInventory[key] ?? 0) < qty) return;
      const info = itemInfo(key);
      const ratio = blackMarket ? BALANCE.blackMarketSellRatio : BALANCE.sellRatio;
      const price = Math.max(1, Math.floor(info.value * ratio)) * qty;
      sfx('coin');
      mutate((s) => { addItem(s.carriedInventory, key, -qty); s.gold += price; });
      get().toast(`Sold ${qty}× ${info.name} for ${price}g`, '#ffd54a');
    },
    deposit: (key, qty) => mutate((s) => {
      const n = Math.min(qty, s.carriedInventory[key] ?? 0);
      addItem(s.carriedInventory, key, -n); addItem(s.globalChest, key, n);
    }),
    withdraw: (key, qty) => mutate((s) => {
      const n = Math.min(qty, s.globalChest[key] ?? 0);
      addItem(s.globalChest, key, -n); addItem(s.carriedInventory, key, n);
    }),
    depositGold: (n) => mutate((s) => { const v = Math.min(n, s.gold); s.gold -= v; s.bankedGold += v; }),
    withdrawGold: (n) => mutate((s) => { const v = Math.min(n, s.bankedGold); s.bankedGold -= v; s.gold += v; }),
    repair: () => {
      const save = get().save!;
      const cost = repairCost(save);
      if (cost <= 0) { get().toast('Your weapon is in perfect shape.'); return; }
      if (save.gold < cost) { get().toast(`Repairs cost ${cost}g.`); sfx('error'); return; }
      sfx('anvil');
      mutate((s) => { s.gold -= cost; repairWeapon(s); });
      get().toast('Weapon fully repaired.', '#8aff8a');
    },
    reinforce: () => {
      // Castle master smith: add Warden-style +10 durability via a one-time "reinforced" flag per weapon
      const save = get().save!;
      const key = save.equipped.mainHand;
      const flag = `reinforced_${key}`;
      if (save.flags[flag]) { get().toast('Already reinforced.'); return; }
      if (save.gold < 150) { get().toast('Reinforcing costs 150g.'); sfx('error'); return; }
      sfx('anvil');
      mutate((s) => { s.gold -= 150; s.flags[flag] = true; repairWeapon(s); });
      get().toast('Weapon reinforced and repaired!', '#8aff8a');
    },
    removeCard: (index) => {
      const save = get().save!;
      const cost = BALANCE.cardRemovalBase + (save.flags.removals_done ? 25 : 0);
      if (save.deck.length <= 5) { get().toast('Your deck needs at least 5 permanent cards.'); return; }
      if (save.gold < cost) { get().toast(`Card removal costs ${cost}g.`); sfx('error'); return; }
      sfx('paper');
      mutate((s) => { const [c] = s.deck.splice(index, 1); s.gold -= cost; s.flags.removals_done = true; get().toast(`Removed ${CARDS[c]?.name}.`); });
    },
    respecSkills: () => {
      const save = get().save!;
      if (save.gold < BALANCE.respecCost) { get().toast(`Respec costs ${BALANCE.respecCost}g.`); sfx('error'); return; }
      mutate((s) => { s.gold -= BALANCE.respecCost; respec(s); });
      get().toast('Skill points refunded.', '#8affff');
    },
    acceptQuest: (qid) => { sfx('paper'); mutate((s) => { if (!s.activeQuests.includes(qid)) s.activeQuests.push(qid); s.questProgress[qid] = 0; }); },
    turnIn: (qid) => {
      let levels = 0;
      const q = QUESTS[qid];
      mutate((s) => { levels = turnInQuest(s, qid).levels; });
      sfx('quest');
      get().toast(`Quest complete: ${q.name} (+${q.rewardGold}g)`, '#8aff8a');
      if (levels) get().toast(`Level up! You are now level ${get().save!.level}.`, '#ffd54a');
    },
    craft: (recipeId, stations) => {
      let ok = false;
      mutate((s) => { ok = engineCraft(s, recipeId, stations, true); });
      if (ok) { sfx('craft'); get().toast('Crafted!', '#8aff8a'); } else sfx('error');
    },
    combine: (a, b, stations) => {
      let res: { ok: boolean; result?: string; reason?: string } = { ok: false };
      mutate((s) => { res = engineCombine(s, a, b, stations, true); });
      if (res.ok && res.result) { sfx('infuse'); get().toast(`Created ${itemInfo(res.result).name}!`, '#ffb0ff'); }
      else { sfx('error'); get().toast(res.reason ?? 'Nothing happens.'); }
    },
    learn: (itemId) => {
      const it = ITEMS[itemId];
      if (!it?.blueprintRecipeId) return;
      mutate((s) => {
        if ((s.carriedInventory[itemId] ?? 0) < 1) return;
        addItem(s.carriedInventory, itemId, -1);
        const added = learnBlueprint(s, it.blueprintRecipeId!);
        get().toast(added.length ? `Learned ${added.length} new recipes!` : 'You already knew these.', '#8affff');
      });
      sfx('paper');
    },
    tradeSigil: () => mutate((s) => {
      if ((s.carriedInventory.ascended_sigil ?? 0) < 1) return;
      addItem(s.carriedInventory, 'ascended_sigil', -1);
      addItem(s.carriedInventory, 'essence', 3);
      get().toast('Traded an Ascended Sigil for 3 Dungeon Essence.', '#c8a0ff');
    }),

    equip: (key) => {
      sfx('equip');
      mutate((s) => {
        if ((s.carriedInventory[key] ?? 0) < 1) return;
        if (isWeaponKey(key)) {
          const old = s.equipped.mainHand;
          addItem(s.carriedInventory, key, -1);
          addItem(s.carriedInventory, old, 1);
          s.equipped.mainHand = key;
          if (s.weaponDurability[key] === undefined) s.weaponDurability[key] = resolveWeapon(key).maxDurability;
        } else if (isArmorKey(key)) {
          const slot = itemInfo(key).armor!.slot;
          const old = s.equipped[slot];
          addItem(s.carriedInventory, key, -1);
          if (old) addItem(s.carriedInventory, old, 1);
          s.equipped[slot] = key;
        }
        s.hp = Math.min(s.hp, computeDerived(s).maxHp);
      });
    },
    unequip: (slot) => {
      if (slot === 'mainHand') return;
      sfx('equip');
      mutate((s) => { const old = s.equipped[slot]; if (old) { addItem(s.carriedInventory, old, 1); delete s.equipped[slot]; } s.hp = Math.min(s.hp, computeDerived(s).maxHp); });
    },
    eat: (itemId) => {
      let r: { ok: boolean; reason?: string; healed?: number } = { ok: false };
      mutate((s) => { r = eatFood(s, itemId); });
      if (r.ok) { sfx('eat'); get().toast(`Yum! +${r.healed} HP`, '#8aff8a'); } else { sfx('error'); get().toast(r.reason ?? 'Cannot eat'); }
    },
    allocateStat: (k) => mutate((s) => {
      if (s.unspentStatPoints < 1) return;
      const before = computeDerived(s).maxHp;
      s.unspentStatPoints -= 1; s.stats[k] += 1;
      const after = computeDerived(s).maxHp;
      s.hp += Math.max(0, after - before);
    }),
    learnSkill: (id) => {
      let ok = false;
      mutate((s) => { ok = unlockSkill(s, id); });
      if (ok) sfx('levelup'); else sfx('error');
    },
    mastery: (b) => { let ok = false; mutate((s) => { ok = buyMastery(s, b); }); sfx(ok ? 'levelup' : 'error'); },
    fieldRepair: () => {
      const save = get().save!;
      const d = computeDerived(save);
      if ((save.carriedInventory.repair_kit ?? 0) > 0) {
        mutate((s) => { addItem(s.carriedInventory, 'repair_kit', -1); repairWeapon(s, 15); });
        sfx('anvil'); get().toast('Used a Repair Kit (+15 durability).', '#8aff8a');
        return;
      }
      if (d.flags.has('field_maintenance')) {
        const mat = (save.carriedInventory.scrap_metal ?? 0) > 0 ? 'scrap_metal' : (save.carriedInventory.iron_ore ?? 0) > 0 ? 'iron_ore' : null;
        if (mat) { mutate((s) => { addItem(s.carriedInventory, mat, -1); repairWeapon(s, 8); }); sfx('anvil'); get().toast(`Field Maintenance: used 1 ${itemInfo(mat).name} (+8).`, '#8aff8a'); return; }
      }
      sfx('error'); get().toast('You need a Repair Kit (or Field Maintenance + scrap/ore).');
    },

    enterDungeon: (dungeonId) => {
      const save = get().save;
      if (!save) return;
      const dg = DUNGEONS[dungeonId];
      const run: DungeonRun = { dungeonId, waveIndex: 0, cleared: dg.waves.map(() => false), lootSoFar: {}, goldSoFar: 0, xpSoFar: 0 };
      const s = structuredClone(save);
      set({ run, screen: 'dungeon', panel: null, facility: null, defeatInfo: null });
      persist(s, run);
      beginWave(s, run);
      sfx('enter');
    },
    playCard: (uid, target) => {
      const c = get().combat;
      if (!c) return;
      const n = enginePlay(c, uid, target);
      if (n !== c) sfx('card');
      afterCombatStep(n);
    },
    weaponStrike: (target, grades) => {
      const c = get().combat;
      if (!c) return;
      afterCombatStep(resolveWeaponAction(c, target, grades));
    },
    usePotion: (itemId, target) => {
      const c = get().combat;
      if (!c) return;
      const n = engineUsePotion(c, itemId, target);
      if (n !== c) sfx('potion');
      afterCombatStep(n);
    },
    endTurn: () => {
      const c = get().combat;
      if (!c) return;
      afterCombatStep(engineEndTurn(c));
    },
    advance: () => {
      const run = get().run;
      if (!run) return;
      let healed = 0;
      const save = structuredClone(get().save!);
      ({ healed } = intermissionWalk(save));
      save.wellRested = false;
      const nr = { ...run, waveIndex: run.waveIndex + 1 };
      set({ save, run: nr });
      persist(save, nr);
      if (healed) get().toast(`Trail Mending: +${healed} HP`, '#8aff8a');
      beginWave(save, nr);
    },
    retreat: () => {
      const save = get().save;
      if (!save) return;
      set({ run: null, combat: null, screen: 'world' });
      mutate((s) => { s.wellRested = false; intermissionWalk(s); });
      persist(get().save, null);
      get().toast('You retreat to the world map with your loot.');
    },
    leaveDungeon: () => {
      const save = get().save;
      if (!save) return;
      mutate((s) => { s.wellRested = false; intermissionWalk(s); });
      set({ run: null, combat: null, screen: 'world' });
      persist(get().save, null);
    },
    acknowledgeDefeat: () => {
      const save = get().save;
      if (!save) return;
      set({ run: null, combat: null, defeatInfo: null, screen: 'settlement', facility: null });
    },
  };
});

export function currentStations(save: PlayerSaveState | null): StationId[] {
  if (!save) return [];
  const loc = LOCATIONS[save.currentNodeId];
  const st = new Set<StationId>(['field']);
  for (const f of loc?.facilities ?? []) {
    if (f === 'forge') st.add('forge');
    if (f === 'master_forge') { st.add('forge'); st.add('master_forge'); }
    if (f === 'apothecary') { st.add('apothecary'); st.add('kitchen'); }
    if (f === 'enchanter') st.add('enchanter');
    if (f === 'witch') { st.add('witch'); st.add('apothecary'); }
  }
  return [...st];
}
