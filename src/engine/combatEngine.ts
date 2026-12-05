import { BALANCE } from '../data/balance';
import { CARDS } from '../data/cards';
import { getEnemy } from '../data/enemies';
import { ITEMS } from '../data/items';
import type { CardDef, CardEffect, DamageType, EnemyFamily, EnemyMove, PassiveMods, StatusId, Stats } from '../data/types';
import { applyHit, matchupFor, matchupMult, perksFor, scaledValue, weaponStat, type Matchup } from './damageCalc';
import type { ResolvedWeapon } from './gear';

// ---------------- Types ----------------
export interface CardInst { uid: number; id: string; gear?: boolean }
export type Statuses = Partial<Record<StatusId, number>>;

export interface EnemyState {
  uid: number; defId: string; name: string;
  hp: number; maxHp: number; block: number;
  statuses: Statuses;
  phaseIndex: number; moveIndex: number;
  intent: EnemyMove | null;
  dead: boolean; summoned: boolean;
  interrupted?: boolean;
}

export interface PlayerCombat {
  hp: number; maxHp: number; block: number;
  energy: number; maxEnergy: number; energyRegen: number;
  mana: number; maxMana: number;
  statuses: Statuses;
}

export type QteGrade = 'miss' | 'good' | 'perfect';

export type CombatEvent =
  | { id: number; kind: 'damage'; target: number | 'player'; value: number; blocked: number; matchup?: Matchup; crit?: boolean; dmgType?: DamageType }
  | { id: number; kind: 'block'; target: number | 'player'; value: number }
  | { id: number; kind: 'heal'; target: number | 'player'; value: number }
  | { id: number; kind: 'status'; target: number | 'player'; status: StatusId; value: number }
  | { id: number; kind: 'attack'; source: number | 'player'; target: number | 'player'; weapon?: boolean }
  | { id: number; kind: 'death'; target: number }
  | { id: number; kind: 'text'; target: number | 'player'; text: string; color: string }
  | { id: number; kind: 'phase'; target: number; text: string }
  | { id: number; kind: 'summon'; target: number }
  | { id: number; kind: 'cast'; target: number | 'player'; element?: string };

export interface CombatContext {
  stats: Stats;
  mods: PassiveMods;
  flags: string[];
  weapon: ResolvedWeapon;
  foodBuffCount: number;
  carriedGold: number;
  isBoss: boolean;
  biome: string;
}

export interface CombatState {
  seed: number;
  turn: number;
  phase: 'player' | 'won' | 'lost';
  player: PlayerCombat;
  enemies: EnemyState[];
  draw: CardInst[]; hand: CardInst[]; discard: CardInst[]; exhaust: CardInst[];
  nextUid: number;
  durability: number; maxDurability: number;
  weaponBuff: { discount: number; perfectBonusPct: number; damageBonusPct: number; perfectZonePct: number };
  turnFlags: { momentumUsed: boolean; braceArmed: boolean; energyNextTurn: number; manaPenalty: number };
  lastWeaponResult: QteGrade | null;
  freshPlayer: StatusId[];
  events: CombatEvent[]; eventSeq: number;
  /** Unique per fight, so views can tell a new fight from the next state of the same one. */
  fightId?: number;
  log: string[];
  bag: Record<string, number>;
  goldStolen: number; foodTurnsStolen: number;
  loot: Record<string, number>; gold: number; xp: number;
  kills: Partial<Record<EnemyFamily, number>>;
  bossesKilled: string[];
  perfects: number;
  ctx: CombatContext;
}

// ---------------- RNG ----------------
export function rand(s: CombatState): number {
  let t = (s.seed = (s.seed + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function shuffle<T>(s: CombatState, arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand(s) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const hasFlag = (s: CombatState, f: string) => s.ctx.flags.includes(f);
function ev(s: CombatState, e: DistributiveOmit<CombatEvent, 'id'>) {
  s.events.push({ ...e, id: ++s.eventSeq } as CombatEvent);
  if (s.events.length > 60) s.events.splice(0, s.events.length - 60);
}
type DistributiveOmit<T, K extends keyof never> = T extends unknown ? Omit<T, K> : never;
function log(s: CombatState, msg: string) {
  s.log.push(msg);
  if (s.log.length > 40) s.log.shift();
}

// ---------------- Setup ----------------
export interface StartCombatArgs {
  enemyIds: string[];
  deck: string[];
  gearCards: string[];
  hp: number; maxHp: number;
  maxEnergy: number; energyRegen: number; maxMana: number;
  durability: number;
  bag: Record<string, number>;
  ctx: CombatContext;
  seed?: number;
}

export function makeEnemy(s: CombatState, defId: string, summoned = false): EnemyState {
  const d = getEnemy(defId);
  return {
    uid: s.nextUid++, defId, name: d.name, hp: d.maxHp, maxHp: d.maxHp, block: d.startBlock ?? 0,
    statuses: {}, phaseIndex: 0, moveIndex: 0, intent: null, dead: false, summoned,
  };
}

export function startCombat(a: StartCombatArgs): CombatState {
  const s: CombatState = {
    seed: a.seed ?? Math.floor(Math.random() * 2 ** 31),
    turn: 0, phase: 'player',
    player: { hp: a.hp, maxHp: a.maxHp, block: a.ctx.mods.startBlock, energy: 0, maxEnergy: a.maxEnergy, energyRegen: a.energyRegen, mana: a.maxMana, maxMana: a.maxMana, statuses: {} },
    enemies: [], draw: [], hand: [], discard: [], exhaust: [], nextUid: 1, fightId: Date.now() + Math.random(),
    durability: a.durability, maxDurability: a.ctx.weapon.maxDurability,
    weaponBuff: { discount: 0, perfectBonusPct: 0, damageBonusPct: 0, perfectZonePct: 0 },
    turnFlags: { momentumUsed: false, braceArmed: false, energyNextTurn: 0, manaPenalty: 0 },
    lastWeaponResult: null, freshPlayer: [], events: [], eventSeq: 0, log: [],
    bag: { ...a.bag }, goldStolen: 0, foodTurnsStolen: 0, loot: {}, gold: 0, xp: 0, kills: {}, bossesKilled: [], perfects: 0,
    ctx: a.ctx,
  };
  s.enemies = a.enemyIds.map((id) => makeEnemy(s, id));
  const cards: CardInst[] = [
    ...a.deck.map((id) => ({ uid: s.nextUid++, id })),
    ...a.gearCards.map((id) => ({ uid: s.nextUid++, id, gear: true })),
  ].filter((c) => CARDS[c.id]);
  s.draw = shuffle(s, cards);
  // Opening energy: one turn of regen + 2 so a weapon action is possible early
  s.player.energy = Math.min(s.player.maxEnergy, 2);
  log(s, `Battle begins against ${s.enemies.map((e) => e.name).join(', ')}.`);
  startPlayerTurn(s);
  return s;
}

// ---------------- Helpers ----------------
export function livingEnemies(s: CombatState) {
  return s.enemies.filter((e) => !e.dead);
}
export function currentPhase(e: EnemyState) {
  return getEnemy(e.defId).phases[e.phaseIndex];
}
function addStatus(target: { statuses: Statuses }, st: StatusId, v: number) {
  target.statuses[st] = (target.statuses[st] ?? 0) + v;
  if ((target.statuses[st] ?? 0) <= 0) delete target.statuses[st];
}
function decStatus(target: { statuses: Statuses }, st: StatusId, by = 1) {
  if (!target.statuses[st]) return;
  target.statuses[st]! -= by;
  if (target.statuses[st]! <= 0) delete target.statuses[st];
}

function chooseIntent(s: CombatState, e: EnemyState) {
  const ph = currentPhase(e);
  if (ph.pattern === 'random') {
    let idx = Math.floor(rand(s) * ph.moves.length);
    if (ph.moves.length > 1 && e.intent && ph.moves[idx].id === e.intent.id) idx = (idx + 1) % ph.moves.length;
    e.intent = ph.moves[idx];
  } else {
    e.intent = ph.moves[e.moveIndex % ph.moves.length];
    e.moveIndex++;
  }
  // Summon moves fall back to attacks when the field is full
  if (e.intent.kind === 'summon' && livingEnemies(s).length >= 4) {
    e.intent = { id: 'swipe', name: 'Swipe', kind: 'attack', damage: 8 };
  }
  e.interrupted = false;
}

export function drawCards(s: CombatState, n: number) {
  for (let i = 0; i < n; i++) {
    if (s.hand.length >= 10) break;
    if (!s.draw.length) {
      if (!s.discard.length) break;
      s.draw = shuffle(s, s.discard);
      s.discard = [];
    }
    s.hand.push(s.draw.pop()!);
  }
}

function checkEnd(s: CombatState) {
  if (s.player.hp <= 0) {
    s.player.hp = 0;
    s.phase = 'lost';
    log(s, 'You have fallen...');
    return true;
  }
  if (livingEnemies(s).length === 0) {
    s.phase = 'won';
    log(s, 'Victory!');
    return true;
  }
  return false;
}

// ---------------- Turn flow ----------------
function startPlayerTurn(s: CombatState) {
  s.turn += 1;
  // Clear away all but the two most recent fallen summons so long summoner fights
  // don't grow the enemy list without bound (two stay as revive fodder).
  const fallen = s.enemies.filter((e) => e.dead && e.summoned);
  if (fallen.length > 2) {
    const drop = new Set(fallen.slice(2)); // summons are added at the front, so the first two are newest
    s.enemies = s.enemies.filter((e) => !drop.has(e));
  }
  // (1) Enemy intents lock in
  for (const e of livingEnemies(s)) chooseIntent(s, e);
  // (2) Block resets (Bulwark retains half)
  s.player.block = hasFlag(s, 'bulwark') ? Math.floor(s.player.block / 2) : 0;
  if (s.turn === 1) s.player.block += s.ctx.mods.startBlock;
  // (3) Mana resets
  s.player.mana = Math.max(0, s.player.maxMana - s.turnFlags.manaPenalty);
  if (s.turnFlags.manaPenalty) log(s, `Your Mana was drained by ${s.turnFlags.manaPenalty}.`);
  s.turnFlags.manaPenalty = 0;
  // (4) Energy regen
  let gain = s.player.energyRegen + s.turnFlags.energyNextTurn;
  if (s.turn === 1 && hasFlag(s, 'opening_volley')) gain += 1;
  s.player.energy = Math.min(s.player.maxEnergy, s.player.energy + gain);
  s.turnFlags = { momentumUsed: false, braceArmed: false, energyNextTurn: 0, manaPenalty: 0 };
  delete s.player.statuses.thorns;
  // DOT on player
  tickDots(s, s.player, 'player');
  if (checkEnd(s)) return;
  // (5) Draw
  drawCards(s, BALANCE.handSize + s.ctx.mods.drawBonus);
}

function tickDots(s: CombatState, unit: { hp: number; statuses: Statuses }, target: number | 'player') {
  for (const st of ['poison', 'bleed', 'burn'] as const) {
    const v = unit.statuses[st];
    if (v) {
      unit.hp -= v;
      ev(s, { kind: 'damage', target, value: v, blocked: 0, dmgType: st === 'burn' ? 'fire' : st === 'poison' ? 'poison' : 'neutral' });
      decStatus(unit, st);
    }
  }
  if (unit.statuses.regen) {
    const h = unit.statuses.regen;
    unit.hp += h;
    ev(s, { kind: 'heal', target, value: h });
    decStatus(unit, 'regen');
  }
}

export function endTurn(s0: CombatState): CombatState {
  const s = structuredClone(s0);
  if (s.phase !== 'player') return s;
  // discard hand
  for (const c of s.hand) {
    const def = CARDS[c.id];
    if (def?.category === 'curse' && def.id === 'curse_dread') s.discard.push(c);
    else s.discard.push(c);
  }
  s.hand = [];
  s.weaponBuff = { discount: 0, perfectBonusPct: 0, damageBonusPct: 0, perfectZonePct: 0 };
  s.freshPlayer = [];

  // Enemy turn
  for (const e of s.enemies) {
    if (e.dead) continue;
    tickDots(s, e, e.uid);
    if (e.hp <= 0) { killEnemy(s, e, false); continue; }
    e.block = 0;
    delete e.statuses.dodge;
    if (e.statuses.stagger) {
      decStatus(e, 'stagger');
      ev(s, { kind: 'text', target: e.uid, text: 'Staggered!', color: '#ffd54a' });
      log(s, `${e.name} is staggered and loses its turn.`);
    } else if (e.intent) {
      executeMove(s, e, e.intent);
    }
    for (const st of ['weak', 'vulnerable', 'shock', 'marked'] as const) decStatus(e, st);
    if (checkEnd(s)) return s;
  }
  if (checkEnd(s)) return s;
  // Player debuffs tick down at the end of the round, except ones applied this enemy phase
  for (const st of ['weak', 'vulnerable', 'shock'] as const) if (!s.freshPlayer.includes(st)) decStatus(s.player, st);
  startPlayerTurn(s);
  return s;
}

function enemyAttackDamage(s: CombatState, e: EnemyState, base: number) {
  let d = base + (e.statuses.strength ?? 0);
  if (e.statuses.weak) d *= 0.75;
  if (s.player.statuses.vulnerable) d *= 1.5;
  d += s.player.statuses.shock ?? 0;
  return Math.max(0, Math.floor(d));
}

export function intentPreview(s: CombatState, e: EnemyState): { dmg?: number; hits?: number } {
  if (!e.intent?.damage) return {};
  return { dmg: enemyAttackDamage(s, e, e.intent.damage), hits: e.intent.hits ?? 1 };
}

function executeMove(s: CombatState, e: EnemyState, m: EnemyMove) {
  log(s, `${e.name} uses ${m.name}.`);
  if (m.damage) {
    ev(s, { kind: 'attack', source: e.uid, target: 'player' });
    const hits = m.hits ?? 1;
    let unblockedTotal = 0;
    for (let i = 0; i < hits; i++) {
      const dmg = enemyAttackDamage(s, e, m.damage);
      const r = applyHit(s.player, dmg, { blockMult: 1, ignoreBlockPct: 0, hpBonusPct: 0 });
      unblockedTotal += r.hpDamage;
      ev(s, { kind: 'damage', target: 'player', value: r.hpDamage, blocked: r.blocked });
      if (r.blocked > 0 && s.turnFlags.braceArmed) { s.turnFlags.energyNextTurn += 1; s.turnFlags.braceArmed = false; }
      const thorns = s.player.statuses.thorns;
      if (thorns) {
        e.hp -= thorns;
        ev(s, { kind: 'damage', target: e.uid, value: thorns, blocked: 0 });
        if (e.hp <= 0) { killEnemy(s, e, false); break; }
      }
      if (s.player.hp <= 0) return;
    }
    if (m.stealGold && unblockedTotal > 0) {
      const amt = Math.min(m.stealGold, s.ctx.carriedGold - s.goldStolen);
      if (amt > 0) {
        s.goldStolen += amt;
        ev(s, { kind: 'text', target: 'player', text: `-${amt} gold!`, color: '#ffd54a' });
        log(s, `${e.name} stole ${amt} gold!`);
      }
    }
    if (m.stealFoodTurns && unblockedTotal > 0 && s.ctx.foodBuffCount > 0) {
      s.foodTurnsStolen += m.stealFoodTurns;
      ev(s, { kind: 'text', target: 'player', text: 'Snack stolen!', color: '#ffb347' });
    }
  }
  if (m.block) {
    e.block += m.block;
    ev(s, { kind: 'block', target: e.uid, value: m.block });
  }
  if (m.heal) {
    const h = Math.min(m.heal, e.maxHp - e.hp);
    e.hp += h;
    ev(s, { kind: 'heal', target: e.uid, value: h });
  }
  if (m.status) {
    const st = m.status;
    if (st.target === 'player') {
      addStatus(s.player, st.status, st.value);
      s.freshPlayer.push(st.status);
      ev(s, { kind: 'status', target: 'player', status: st.status, value: st.value });
    } else if (st.target === 'self') {
      addStatus(e, st.status, st.value);
      ev(s, { kind: 'status', target: e.uid, status: st.status, value: st.value });
    } else {
      for (const a of livingEnemies(s)) {
        addStatus(a, st.status, st.value);
        ev(s, { kind: 'status', target: a.uid, status: st.status, value: st.value });
      }
    }
  }
  if (m.drainMana) {
    s.turnFlags.manaPenalty += m.drainMana;
    ev(s, { kind: 'text', target: 'player', text: `-${m.drainMana} Mana next turn`, color: '#7fa8ff' });
  }
  if (m.insertCurse) {
    const c = { uid: s.nextUid++, id: m.insertCurse };
    const pos = Math.floor(rand(s) * (s.draw.length + 1));
    s.draw.splice(pos, 0, c);
    ev(s, { kind: 'text', target: 'player', text: `${CARDS[m.insertCurse].name} added!`, color: '#b06bd6' });
  }
  if (m.revive) {
    const dead = s.enemies.find((x) => x.dead && !getEnemy(x.defId).boss && x.uid !== e.uid);
    if (dead) {
      dead.dead = false; dead.hp = Math.ceil(dead.maxHp / 2); dead.block = 0; dead.statuses = {};
      dead.summoned = true;
      chooseIntent(s, dead);
      ev(s, { kind: 'summon', target: dead.uid });
      log(s, `${dead.name} rises again!`);
    } else if (m.summon) summon(s, m.summon);
  } else if (m.summon) {
    summon(s, m.summon);
  }
}

function summon(s: CombatState, defId: string) {
  if (livingEnemies(s).length >= 4) return;
  const n = makeEnemy(s, defId, true);
  // insert before the boss so the boss stays rightmost
  s.enemies.unshift(n);
  chooseIntent(s, n);
  ev(s, { kind: 'summon', target: n.uid });
  log(s, `${n.name} joins the fight!`);
}

function killEnemy(s: CombatState, e: EnemyState, scavenge: boolean) {
  if (e.dead) return;
  e.dead = true; e.hp = 0; e.block = 0; e.intent = null;
  const d = getEnemy(e.defId);
  ev(s, { kind: 'death', target: e.uid });
  log(s, `${e.name} is defeated!`);
  s.kills[d.family] = (s.kills[d.family] ?? 0) + 1;
  if (d.boss) s.bossesKilled.push(d.id);
  const lootMult = 1 + s.ctx.mods.lootBonusPct / 100;
  const goldMult = 1 + s.ctx.mods.goldFindPct / 100;
  s.xp += e.summoned ? Math.floor(d.xp / 3) : d.xp;
  if (e.summoned) return;
  s.gold += Math.round(d.gold * goldMult);
  for (const drop of d.drops) {
    if (rand(s) < Math.min(1, drop.chance * lootMult)) {
      s.loot[drop.itemId] = (s.loot[drop.itemId] ?? 0) + drop.qty;
    }
  }
  if (scavenge) {
    const rares = ['sapphire', 'storm_crystal', 'fae_silk', 'mithril_ore', 'troll_tooth', 'shiny_trinket'];
    const r = rares[Math.floor(rand(s) * rares.length)];
    s.loot[r] = (s.loot[r] ?? 0) + 1;
    ev(s, { kind: 'text', target: e.uid, text: `+${ITEMS[r].name}`, color: '#7fffd4' });
  }
}

function checkPhase(s: CombatState, e: EnemyState) {
  if (e.dead) return;
  const d = getEnemy(e.defId);
  const next = d.phases[e.phaseIndex + 1];
  if (next && e.hp / e.maxHp <= next.hpPct) {
    e.phaseIndex += 1;
    e.moveIndex = 0;
    ev(s, { kind: 'phase', target: e.uid, text: next.name ?? 'Phase shift!' });
    log(s, `${e.name} enters ${next.name ?? 'a new phase'}!`);
    if (next.onEnter) {
      const m = next.onEnter;
      if (m.block) { e.block += m.block; ev(s, { kind: 'block', target: e.uid, value: m.block }); }
      if (m.status) {
        if (m.status.target === 'player') addStatus(s.player, m.status.status, m.status.value);
        else addStatus(e, m.status.status, m.status.value);
      }
      if (m.insertCurse) s.draw.splice(Math.floor(rand(s) * (s.draw.length + 1)), 0, { uid: s.nextUid++, id: m.insertCurse });
      if (m.damage) {
        const r = applyHit(s.player, enemyAttackDamage(s, e, m.damage), { blockMult: 1, ignoreBlockPct: 0, hpBonusPct: 0 });
        ev(s, { kind: 'damage', target: 'player', value: r.hpDamage, blocked: r.blocked });
      }
    }
    chooseIntent(s, e);
    checkPhase(s, e); // big hits can skip a phase
  }
}

// ---------------- Damage to enemies ----------------
interface DealOpts {
  dmgType?: DamageType;
  blockMult?: number;
  weapon?: boolean;
  crit?: boolean;
  bonusIfNoBlock?: number;
  scavenge?: boolean;
}

function dealToEnemy(s: CombatState, e: EnemyState, raw: number, o: DealOpts): { killed: boolean; brokeBlock: boolean; hp: number } {
  if (e.dead) return { killed: false, brokeBlock: false, hp: 0 };
  if (e.statuses.dodge) {
    decStatus(e, 'dodge');
    ev(s, { kind: 'text', target: e.uid, text: 'Dodged!', color: '#cfe8ff' });
    return { killed: false, brokeBlock: false, hp: 0 };
  }
  const d = getEnemy(e.defId);
  const ph = currentPhase(e);
  const type = o.dmgType ?? 'neutral';
  if (d.immune && (type === 'poison') && d.immune.includes('poison')) {
    ev(s, { kind: 'text', target: e.uid, text: 'Immune', color: '#aaaaaa' });
    return { killed: false, brokeBlock: false, hp: 0 };
  }
  const mu = matchupFor(d, ph, type);
  let dmg = raw * matchupMult(mu, hasFlag(s, 'weakpoint'));
  if (o.bonusIfNoBlock && e.block <= 0) dmg += o.bonusIfNoBlock;
  if (e.statuses.vulnerable) dmg *= 1.5;
  if (o.weapon && e.statuses.marked) dmg *= 1.5;
  dmg += e.statuses.shock ?? 0;
  const r = applyHit(e, dmg, perksFor(type, o.blockMult));
  ev(s, { kind: 'damage', target: e.uid, value: r.hpDamage, blocked: r.blocked, matchup: mu, crit: o.crit, dmgType: type });
  let killed = false;
  if (e.hp <= 0) { killEnemy(s, e, !!o.scavenge); killed = true; }
  else checkPhase(s, e);
  return { killed, brokeBlock: r.brokeBlock, hp: r.hpDamage };
}

function playerDamageBase(s: CombatState, base: number) {
  let d = base + (s.player.statuses.strength ?? 0);
  if (s.player.statuses.weak) d *= 0.75;
  return d;
}

// ---------------- Card effects ----------------
function resolveEffects(s: CombatState, effects: CardEffect[], targetUid: number | null, potency = 1, source: 'card' | 'potion' = 'card', cardId?: string) {
  const st = s.ctx.stats;
  let anyKill = false;
  let brokeBlock = false;
  const target = () => s.enemies.find((e) => e.uid === targetUid && !e.dead) ?? livingEnemies(s)[0];
  for (const fx of effects) {
    if (s.phase !== 'player') break;
    switch (fx.type) {
      case 'damage': {
        const hits = fx.hits ?? 1;
        const base = playerDamageBase(s, scaledValue(fx.value, st, fx.scaling) * potency);
        for (let i = 0; i < hits; i++) {
          const targets = fx.random ? [livingEnemies(s)[Math.floor(rand(s) * livingEnemies(s).length)]] : (isAoE(cardId, source, targetUid) ? livingEnemies(s) : [target()]);
          for (const t of targets) {
            if (!t) continue;
            ev(s, { kind: 'cast', target: t.uid, element: fx.dmgType });
            const r = dealToEnemy(s, t, base, { dmgType: fx.dmgType, blockMult: fx.blockMult, bonusIfNoBlock: fx.bonusIfNoBlock, scavenge: cardId === 'scavenge' });
            anyKill ||= r.killed; brokeBlock ||= r.brokeBlock;
          }
        }
        break;
      }
      case 'damageFromBlock': {
        const t = target();
        if (t) { const r = dealToEnemy(s, t, playerDamageBase(s, s.player.block), { dmgType: 'bludgeoning' }); anyKill ||= r.killed; }
        break;
      }
      case 'elementSurge': {
        const t = target();
        const el = s.ctx.weapon.element ?? 'arcane';
        if (t) { const r = dealToEnemy(s, t, playerDamageBase(s, scaledValue(fx.value, st, 'arc')), { dmgType: el }); anyKill ||= r.killed; }
        break;
      }
      case 'buffScaledDamage': {
        const t = target();
        if (t) { const r = dealToEnemy(s, t, playerDamageBase(s, fx.base + fx.perBuff * s.ctx.foodBuffCount), {}); anyKill ||= r.killed; }
        break;
      }
      case 'block': {
        const v = Math.round((scaledValue(fx.value, st, fx.scaling) + s.ctx.mods.blockFlat) * potency);
        s.player.block += v;
        ev(s, { kind: 'block', target: 'player', value: v });
        break;
      }
      case 'heal': {
        const v = Math.round(scaledValue(fx.value, st, fx.scaling) * potency);
        const h = Math.min(v, s.player.maxHp - s.player.hp);
        s.player.hp += h;
        ev(s, { kind: 'heal', target: 'player', value: h });
        break;
      }
      case 'draw': {
        if (fx.condition === 'enemyAttacking' && !(target()?.intent?.damage)) break;
        if (fx.condition === 'lastPerfect' && s.lastWeaponResult !== 'perfect') break;
        drawCards(s, fx.value);
        break;
      }
      case 'gainEnergy': {
        if (fx.condition === 'blockAbsorbs') { s.turnFlags.braceArmed = true; break; }
        if (fx.condition === 'kill' && !anyKill) break;
        if (fx.nextTurn) { s.turnFlags.energyNextTurn += fx.value; break; }
        s.player.energy = Math.min(s.player.maxEnergy, s.player.energy + fx.value);
        ev(s, { kind: 'text', target: 'player', text: `+${fx.value} Energy`, color: '#ffd54a' });
        break;
      }
      case 'gainMana':
        s.player.mana += fx.value;
        ev(s, { kind: 'text', target: 'player', text: `+${fx.value} Mana`, color: '#7fa8ff' });
        break;
      case 'convertEnergy': {
        const v = Math.min(fx.value, s.player.energy);
        s.player.energy -= v; s.player.mana += v;
        ev(s, { kind: 'text', target: 'player', text: `+${v} Mana`, color: '#7fa8ff' });
        break;
      }
      case 'status': {
        const v = Math.round(fx.value * (source === 'potion' ? potency : 1));
        if (fx.target === 'self') { addStatus(s.player, fx.status, v); ev(s, { kind: 'status', target: 'player', status: fx.status, value: v }); }
        else if (fx.target === 'all') for (const e of livingEnemies(s)) applyEnemyStatus(s, e, fx.status, v);
        else { const t = target(); if (t) applyEnemyStatus(s, t, fx.status, v); }
        break;
      }
      case 'cleanse': {
        let n = fx.value;
        for (const k of ['poison', 'bleed', 'burn', 'weak', 'vulnerable', 'shock'] as StatusId[]) {
          if (n <= 0) break;
          if (s.player.statuses[k]) { delete s.player.statuses[k]; n--; }
        }
        break;
      }
      case 'weaponBuff':
        s.weaponBuff.discount += fx.discount ?? 0;
        s.weaponBuff.perfectBonusPct += fx.perfectBonusPct ?? 0;
        s.weaponBuff.damageBonusPct += fx.damageBonusPct ?? 0;
        s.weaponBuff.perfectZonePct += fx.perfectZonePct ?? 0;
        ev(s, { kind: 'text', target: 'player', text: 'Weapon primed!', color: '#ffe08a' });
        break;
      case 'randomPotion': {
        const pool = ['fire_potion', 'venom_flask', 'frost_potion', 'storm_potion', 'health_potion', 'steadfast_brew'];
        const pid = pool[Math.floor(rand(s) * pool.length)];
        const p = ITEMS[pid].potion!;
        ev(s, { kind: 'text', target: 'player', text: ITEMS[pid].name, color: '#c6ff8a' });
        resolveEffects(s, p.effects, targetUid ?? livingEnemies(s)[0]?.uid ?? null, hasFlag(s, 'master_alchemist') ? 1.5 : 1, 'potion');
        break;
      }
      case 'loseHp':
        s.player.hp -= fx.value;
        ev(s, { kind: 'damage', target: 'player', value: fx.value, blocked: 0 });
        break;
      case 'stagger': {
        const t = target();
        if (t && brokeBlock) applyEnemyStatus(s, t, 'stagger', 1);
        break;
      }
    }
    if (checkEnd(s)) return;
  }
}

function isAoE(cardId: string | undefined, source: 'card' | 'potion', _target: number | null) {
  if (!cardId) return false;
  if (source === 'potion') return ITEMS[cardId]?.potion?.target === 'all_enemies';
  return CARDS[cardId]?.target === 'all_enemies';
}

function applyEnemyStatus(s: CombatState, e: EnemyState, status: StatusId, v: number) {
  const d = getEnemy(e.defId);
  if (d.immune?.includes(status)) {
    ev(s, { kind: 'text', target: e.uid, text: 'Immune', color: '#aaaaaa' });
    return;
  }
  if (status === 'stagger' && d.boss && (e.statuses.stagger ?? 0) >= 1) return;
  addStatus(e, status, v);
  ev(s, { kind: 'status', target: e.uid, status, value: v });
  if (status === 'stagger' && e.intent) { e.interrupted = true; }
}

// ---------------- Player actions ----------------
export function canPlayCard(s: CombatState, c: CardInst): { ok: boolean; reason?: string } {
  const def = CARDS[c.id];
  if (!def) return { ok: false, reason: 'Unknown' };
  if (s.phase !== 'player') return { ok: false, reason: 'Not your turn' };
  if (def.unplayable) return { ok: false, reason: 'Unplayable' };
  if (def.manaCost > s.player.mana) return { ok: false, reason: 'Not enough Mana' };
  return { ok: true };
}

export function cardNeedsTarget(def: CardDef) {
  return def.target === 'single_enemy';
}

export function playCard(s0: CombatState, cardUid: number, targetUid: number | null): CombatState {
  const s = structuredClone(s0);
  const idx = s.hand.findIndex((c) => c.uid === cardUid);
  if (idx < 0) return s0;
  const c = s.hand[idx];
  const def = CARDS[c.id];
  if (!canPlayCard(s, c).ok) return s0;
  s.player.mana -= def.manaCost;
  s.hand.splice(idx, 1);
  log(s, `You play ${def.name}.`);
  resolveEffects(s, def.effects, targetUid, 1, 'card', def.id);
  if (def.exhaust || def.category === 'curse') s.exhaust.push(c);
  else s.discard.push(c);
  checkEnd(s);
  return s;
}

export function potionCost(s: CombatState, itemId: string) {
  const p = ITEMS[itemId]?.potion;
  if (!p) return 99;
  return Math.max(0, p.energyCost - (hasFlag(s, 'master_alchemist') ? 1 : 0));
}

export function usePotion(s0: CombatState, itemId: string, targetUid: number | null): CombatState {
  const s = structuredClone(s0);
  const it = ITEMS[itemId];
  if (!it?.potion || !s.bag[itemId] || s.phase !== 'player') return s0;
  const cost = potionCost(s, itemId);
  if (s.player.energy < cost) return s0;
  s.player.energy -= cost;
  s.bag[itemId] -= 1;
  if (s.bag[itemId] <= 0) delete s.bag[itemId];
  log(s, `You use ${it.name}.`);
  const potency = hasFlag(s, 'master_alchemist') ? 1.5 : 1;
  resolveEffects(s, it.potion.effects, targetUid, potency, 'potion', itemId);
  checkEnd(s);
  return s;
}

// ---------------- Weapon actions & QTE ----------------
export interface QteConfig { hits: number; speed: number; perfectZone: number; goodZone: number; perfectCenter: number[] }

export function weaponCost(s: CombatState) {
  return Math.max(0, s.ctx.weapon.energyCost - s.weaponBuff.discount);
}

export function canWeaponAction(s: CombatState): { ok: boolean; reason?: string } {
  if (s.phase !== 'player') return { ok: false, reason: 'Not your turn' };
  if (s.player.energy < weaponCost(s)) return { ok: false, reason: 'Not enough Energy' };
  return { ok: true };
}

export function qteConfig(s: CombatState): QteConfig {
  const w = s.ctx.weapon;
  const prc = s.ctx.stats.prc;
  let perfect = BALANCE.qteBasePerfectZone + Math.max(0, prc - 10) * 0.005;
  perfect *= 1 + (s.ctx.mods.perfectZonePct + s.weaponBuff.perfectZonePct) / 100;
  const faeAlive = livingEnemies(s).some((e) => getEnemy(e.defId).family === 'fae');
  if (faeAlive) perfect *= 0.8;
  perfect = Math.min(0.3, perfect);
  const good = Math.min(0.6, BALANCE.qteBaseGoodZone + perfect);
  const speed = w.qteSpeed * (hasFlag(s, 'steady_hand') ? 0.8 : 1);
  const centers: number[] = [];
  for (let i = 0; i < w.qteHits; i++) centers.push(0.35 + rand({ ...s } as CombatState) * 0.3 + (i * 0.07) % 0.2);
  return { hits: w.qteHits, speed, perfectZone: perfect, goodZone: good, perfectCenter: centers };
}

export function gradeQte(pos: number, center: number, cfg: QteConfig): QteGrade {
  const d = Math.abs(pos - center);
  if (d <= cfg.perfectZone / 2) return 'perfect';
  if (d <= cfg.goodZone / 2) return 'good';
  return 'miss';
}

export function weaponHitPreview(s: CombatState) {
  const w = s.ctx.weapon;
  const stat = weaponStat(w.physicalType, w.weaponClass);
  return w.baseDamage + w.flatDamage + Math.floor((s.ctx.stats[stat] * 0.5) / w.qteHits);
}

export function resolveWeaponAction(s0: CombatState, targetUid: number, grades: QteGrade[]): CombatState {
  const s = structuredClone(s0);
  if (!canWeaponAction(s).ok) return s0;
  const w = s.ctx.weapon;
  s.player.energy -= weaponCost(s);
  const dulled = s.durability <= 0;
  let anyPerfect = false;
  let best: QteGrade = 'miss';
  for (const g0 of grades) {
    const t = s.enemies.find((e) => e.uid === targetUid && !e.dead) ?? livingEnemies(s)[0];
    if (!t) break;
    const g: QteGrade = dulled && g0 === 'perfect' ? 'good' : g0;
    if (g === 'perfect') { anyPerfect = true; s.perfects += 1; }
    if (g === 'perfect' || (g === 'good' && best === 'miss')) best = g;
    let mult = g === 'perfect' ? BALANCE.qtePerfectMult + Math.max(0, s.ctx.stats.prc - 10) * BALANCE.qteCritPerPrc + s.weaponBuff.perfectBonusPct / 100
      : g === 'good' ? BALANCE.qteGoodMult : BALANCE.qteMissMult;
    if (dulled) mult *= BALANCE.dulledMult;
    const pct = 1 + (s.ctx.mods.weaponDamagePct + w.damageBonusPct + s.weaponBuff.damageBonusPct) / 100;
    const base = playerDamageBase(s, weaponHitPreview(s)) * mult * pct;
    ev(s, { kind: 'attack', source: 'player', target: t.uid, weapon: true });
    // Element (if infused) decides matchup when stronger; physical perks always apply
    const physMu = matchupFor(getEnemy(t.defId), currentPhase(t), w.physicalType);
    const elemMu = w.element ? matchupFor(getEnemy(t.defId), currentPhase(t), w.element) : 'neutral';
    const useType: DamageType = elemMu === 'effective' && physMu !== 'effective' ? (w.element as DamageType) : (physMu === 'resisted' && elemMu !== 'resisted' && w.element ? w.element : w.physicalType);
    const r = dealToEnemy(s, t, base, { dmgType: useType, weapon: true, crit: g === 'perfect', blockMult: perksFor(w.physicalType).blockMult });
    if (!r.killed && w.onHitStatus && g !== 'miss') {
      const v = w.onHitStatus.value * (hasFlag(s, 'resonance') && w.mods.some((m) => m.slotKind === 'element') ? 2 : 1);
      applyEnemyStatus(s, t, w.onHitStatus.status, v);
    }
    // Interrupt telegraphed finishers with a Perfect strike
    if (g === 'perfect' && !t.dead && t.intent?.telegraph) {
      t.intent = { id: 'stagger', name: 'Staggered', kind: 'special' };
      applyEnemyStatus(s, t, 'stagger', 1);
      ev(s, { kind: 'text', target: t.uid, text: 'INTERRUPTED!', color: '#ffe14a' });
      log(s, `Perfect strike! ${t.name}'s finisher is interrupted!`);
    }
    if (w.selfDamage) { s.player.hp -= w.selfDamage; }
    // Durability
    const armored = getEnemy(t.defId).family === 'armored';
    const wear = (w.physicalType === 'slashing' && armored ? BALANCE.slashVsArmoredWear : BALANCE.durabilityPerAction) * Math.max(0.25, 1 + s.ctx.mods.durabilityLossMult);
    s.durability = Math.max(0, s.durability - wear / grades.length);
    if (checkEnd(s)) break;
  }
  if (anyPerfect && hasFlag(s, 'momentum') && !s.turnFlags.momentumUsed) {
    s.turnFlags.momentumUsed = true;
    s.player.energy = Math.min(s.player.maxEnergy, s.player.energy + 1);
    ev(s, { kind: 'text', target: 'player', text: 'Momentum +1', color: '#ffd54a' });
  }
  s.lastWeaponResult = best;
  if (s.durability <= 0 && !dulled) ev(s, { kind: 'text', target: 'player', text: 'Weapon Dulled!', color: '#ff7b54' });
  s.weaponBuff = { discount: 0, perfectBonusPct: 0, damageBonusPct: 0, perfectZonePct: 0 };
  checkEnd(s);
  return s;
}
