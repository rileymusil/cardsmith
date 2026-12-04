import { describe, expect, it } from 'vitest';
import { applyHit } from './damageCalc';
import { endTurn, playCard, resolveWeaponAction, startCombat, type CombatState } from './combatEngine';
import { combine, craft } from './craftingEngine';
import { applyCombatResult, applyDefeat, eatFood } from './dungeonFlow';
import { computeDerived } from './progression';
import { newGame } from './newGame';
import { DUNGEONS } from '../data/world';
import { RECIPES } from '../data/recipes';
import { ITEMS } from '../data/items';
import { ENEMIES } from '../data/enemies';
import { CARDS } from '../data/cards';
import { WEAPONS, ARMOR } from '../data/equipment';
import { SKILLS } from '../data/skills';

function fight(enemyIds: string[], seed = 1): CombatState {
  const save = newGame('swordsman', 'T');
  const d = computeDerived(save);
  return startCombat({
    enemyIds, deck: save.deck, gearCards: d.gearCards, hp: save.hp, maxHp: d.maxHp, maxEnergy: d.maxEnergy,
    energyRegen: d.energyRegen, maxMana: d.maxMana, durability: 25, bag: {}, seed,
    ctx: { stats: d.stats, mods: d.mods, flags: [...d.flags], weapon: d.weapon, foodBuffCount: 0, carriedGold: 40, isBoss: false, biome: 'woods' },
  });
}

describe('content integrity', () => {
  it('every referenced id exists', () => {
    for (const dg of Object.values(DUNGEONS)) for (const w of dg.waves) for (const e of w.enemies) expect(ENEMIES[e], e).toBeTruthy();
    for (const r of Object.values(RECIPES)) {
      expect(ITEMS[r.outputId] || WEAPONS[r.outputId] || ARMOR[r.outputId], r.id).toBeTruthy();
      for (const i of Object.keys(r.inputs)) expect(ITEMS[i], `${r.id}:${i}`).toBeTruthy();
    }
    for (const w of Object.values(WEAPONS)) for (const c of w.boundCardIds) expect(CARDS[c], c).toBeTruthy();
    for (const a of Object.values(ARMOR)) for (const c of a.boundCardIds) expect(CARDS[c], c).toBeTruthy();
    for (const s of Object.values(SKILLS)) if (s.cardId) expect(CARDS[s.cardId], s.cardId).toBeTruthy();
    for (const e of Object.values(ENEMIES)) for (const d of e.drops) expect(ITEMS[d.itemId], `${e.id}:${d.itemId}`).toBeTruthy();
  });
});

describe('starter slice numbers (GDD §12)', () => {
  it('swordsman starts with 60 HP, 4 energy, 3 mana, 10 card deck', () => {
    const s = newGame('swordsman', 'A');
    const d = computeDerived(s);
    expect(d.maxHp).toBe(60);
    expect(d.maxEnergy).toBe(4);
    expect(d.maxMana).toBe(3);
    expect(s.deck.length + d.gearCards.length).toBe(10);
  });
  it('mage has 4 mana and ranger 55 HP', () => {
    expect(computeDerived(newGame('mage', 'M')).maxMana).toBe(4);
    expect(computeDerived(newGame('ranger', 'R')).maxHp).toBe(55);
  });
});

describe('damage perks', () => {
  it('bludgeoning deals 2x against block', () => {
    const t = { hp: 40, block: 12 };
    applyHit(t, 10, { blockMult: 2, ignoreBlockPct: 0, hpBonusPct: 0 });
    expect(t.block).toBe(0);
    expect(t.hp).toBe(36);
  });
  it('piercing ignores 30% of block', () => {
    const t = { hp: 40, block: 10 };
    applyHit(t, 10, { blockMult: 1, ignoreBlockPct: 0.3, hpBonusPct: 0 });
    expect(t.hp).toBe(37);
  });
});

describe('combat loop', () => {
  it('turn start draws 5 and sets mana', () => {
    const c = fight(['forest_wolf', 'forest_wolf']);
    expect(c.hand.length).toBe(5);
    expect(c.player.mana).toBe(3);
    expect(c.player.energy).toBe(4);
    expect(c.enemies.every((e) => e.intent)).toBe(true);
  });
  it('weapon action costs energy and wears durability', () => {
    const c = fight(['forest_wolf']);
    const t = c.enemies[0].uid;
    const n = resolveWeaponAction(c, t, ['perfect']);
    expect(n.player.energy).toBe(0);
    expect(n.durability).toBe(24);
    expect(n.enemies[0].hp).toBeLessThan(22);
  });
  it('can win a fight by playing cards and weapon', () => {
    let c = fight(['forest_wolf'], 7);
    for (let i = 0; i < 30 && c.phase === 'player'; i++) {
      const t = c.enemies.find((e) => !e.dead)?.uid ?? 0;
      if (c.player.energy >= 4) c = resolveWeaponAction(c, t, ['good']);
      for (const card of [...c.hand]) c = playCard(c, card.uid, t);
      if (c.phase === 'player') c = endTurn(c);
    }
    expect(c.phase).toBe('won');
    const save = newGame('swordsman', 'T');
    const out = applyCombatResult(save, c);
    expect(out.won).toBe(true);
    expect(save.carriedInventory.raw_meat).toBeGreaterThanOrEqual(1);
  });
});

describe('crafting & combining', () => {
  it('crafts a steel sword and infuses it with fire', () => {
    const s = newGame('swordsman', 'C');
    s.carriedInventory = { iron_ingot: 3, hardwood: 1, fire_potion: 1 };
    expect(craft(s, 'steel_sword', ['forge'], false)).toBe(true);
    expect(s.carriedInventory.steel_sword).toBe(1);
    const r = combine(s, 'steel_sword', 'fire_potion', ['forge'], false);
    expect(r.ok).toBe(true);
    expect(r.result).toBe('steel_sword@fire');
    expect(s.carriedInventory['steel_sword@fire']).toBe(1);
  });
  it('makes strawberry cake', () => {
    const s = newGame('swordsman', 'C');
    s.carriedInventory = { plain_cake: 1, strawberries: 1 };
    expect(combine(s, 'plain_cake', 'strawberries', [], false).result).toBe('strawberry_cake');
  });
  it('eating respects fullness', () => {
    const s = newGame('swordsman', 'C');
    s.hp = 10;
    s.carriedInventory = { hearty_venison_stew: 3 };
    expect(eatFood(s, 'hearty_venison_stew').ok).toBe(true);
    expect(eatFood(s, 'hearty_venison_stew').ok).toBe(true);
    expect(eatFood(s, 'hearty_venison_stew').ok).toBe(false);
  });
});

describe('defeat penalty', () => {
  it('loses 25% gold and resources, keeps chest', () => {
    const s = newGame('swordsman', 'D');
    s.gold = 100; s.carriedInventory = { iron_ore: 8, golden_banana: 1 }; s.globalChest = { iron_ore: 10 };
    s.currentNodeId = 'whispering_woods';
    applyDefeat(s);
    expect(s.gold).toBe(75);
    expect(s.carriedInventory.iron_ore).toBe(6);
    expect(s.carriedInventory.golden_banana).toBe(1);
    expect(s.globalChest.iron_ore).toBe(10);
    expect(s.currentNodeId).toBe('oakhaven');
  });
});

describe('auto-battle smoke test (every dungeon wave)', () => {
  it('runs every wave of every dungeon without throwing', async () => {
    const { canPlayCard, cardNeedsTarget, canWeaponAction, livingEnemies } = await import('./combatEngine');
    const { CARDS: C } = await import('../data/cards');
    for (const dg of Object.values(DUNGEONS)) {
      for (const [wi, w] of dg.waves.entries()) {
        let s = fight(w.enemies, wi + 7);
        s.player.hp = 9999; s.player.maxHp = 9999;
        for (let t = 0; t < 40 && s.phase === 'player'; t++) {
          for (let k = 0; k < 10 && s.phase === 'player'; k++) {
            const tgt = livingEnemies(s)[0]?.uid ?? null;
            const card = s.hand.find((c) => canPlayCard(s, c).ok);
            if (card) { s = playCard(s, card.uid, cardNeedsTarget(C[card.id]) ? tgt : null); continue; }
            if (canWeaponAction(s).ok && tgt !== null) { s = resolveWeaponAction(s, tgt, Array(s.ctx.weapon.qteHits).fill('perfect')); continue; }
            break;
          }
          if (s.phase === 'player') s = endTurn(s);
        }
        expect(['player', 'won', 'lost'], `${dg.id} wave ${wi}`).toContain(s.phase);
        expect(Number.isFinite(s.player.hp), `${dg.id} wave ${wi} hp`).toBe(true);
        for (const e of s.enemies) expect(Number.isFinite(e.hp), `${dg.id}:${e.defId}`).toBe(true);
      }
    }
  });
});
