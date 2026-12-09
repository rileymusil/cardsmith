import { rafLoop } from './loop';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { drawParallax, drawPlatform } from '../art/backgrounds';
import { getFlash, getPlayerFlash, getPlayerSprite, getSprite } from '../art/sprites';
import { sfx } from '../audio/sound';
import { CARDS } from '../data/cards';
import { FAMILY_MATCHUPS, getEnemy } from '../data/enemies';
import { ITEMS } from '../data/items';
import { DUNGEONS, LOCATIONS } from '../data/world';
import type { StatusId } from '../data/types';
import {
  canPlayCard, canWeaponAction, currentPhase, gradeQte, intentPreview, livingEnemies, potionCost, qteConfig, weaponCost, weaponHitPreview,
  type CombatEvent, type CombatState, type QteConfig, type QteGrade,
  type EnemyState,
} from '../engine/combatEngine';
import { matchupFor } from '../engine/damageCalc';
import { weaponDurability } from '../engine/dungeonFlow';
import { itemInfo } from '../engine/gear';
import { computeDerived } from '../engine/progression';
import { useGame } from '../store/gameStore';
import { GROUND_Y, layoutEnemies, PLAYER_X } from './battleLayout';
import { Bar, CardView, GoldLabel, Icon, ItemSlot, tipProps } from './ui';

// ------------------------------------------------------------------
// Animation model for the canvas stage
interface Fx { kind: 'slash' | 'claw' | 'ring'; x: number; y: number; t: number; c: string; big: boolean }
interface Floater { x: number; y: number; text: string; color: string; t: number; big?: boolean }
interface Particle { x: number; y: number; vx: number; vy: number; c: string; t: number; life: number }
interface Anim { lunge: number; hurt: number; death: number; flash: string }

const STATUS_ICON: Record<StatusId, { icon: string; color: string; label: string; desc: string }> = {
  bleed: { icon: 'drop', color: '#ff4a4a', label: 'Bleed', desc: 'Loses HP equal to stacks at turn start, then -1.' },
  poison: { icon: 'drop', color: '#8aff4a', label: 'Poison', desc: 'Loses HP equal to stacks at turn start, then -1.' },
  burn: { icon: 'fire', color: '#ff9a3a', label: 'Burn', desc: 'Takes fire damage equal to stacks each turn, then -1.' },
  shock: { icon: 'bolt', color: '#ffe14a', label: 'Shock', desc: '+1 damage taken per hit per stack.' },
  weak: { icon: 'claw', color: '#b0b0c0', label: 'Weak', desc: 'Deals 25% less damage.' },
  vulnerable: { icon: 'eye', color: '#ff7aff', label: 'Vulnerable', desc: 'Takes 50% more damage.' },
  stagger: { icon: 'star', color: '#ffe14a', label: 'Stagger', desc: 'Loses its next action.' },
  strength: { icon: 'fist', color: '#ff7a5a', label: 'Strength', desc: '+1 damage per stack on every hit.' },
  marked: { icon: 'eye', color: '#ff4a4a', label: 'Marked', desc: 'Takes +50% Weapon Action damage.' },
  regen: { icon: 'heart', color: '#8aff8a', label: 'Regen', desc: 'Heals at turn start.' },
  thorns: { icon: 'leaf', color: '#8ad84a', label: 'Thorns', desc: 'Attackers take damage.' },
  dodge: { icon: 'wind', color: '#cfefff', label: 'Dodge', desc: 'Evades the next hit.' },
};

const DMG_COLOR: Record<string, string> = { fire: '#ff9a3a', frost: '#9ae6ff', poison: '#8aff4a', lightning: '#ffe14a', holy: '#fff6c0', dark: '#c08aff', arcane: '#b08aff' };

export function DungeonView() {
  const combat = useGame((s) => s.combat);
  const phase = useGame((s) => s.dungeonPhase);
  const run = useGame((s) => s.run);
  const save = useGame((s) => s.save)!;
  const settings = useGame((s) => s.settings);
  const [walking, setWalking] = useState(true);
  const [target, setTarget] = useState<number | null>(null);
  const [qte, setQte] = useState<null | { cfg: QteConfig; target: number }>(null);
  const shakeRef = useRef<HTMLDivElement>(null);

  const lastBiome = useRef<string>('woods');
  const dg = run ? DUNGEONS[run.dungeonId] : undefined;
  if (dg) lastBiome.current = dg.biome;
  const biome = (dg?.biome ?? lastBiome.current ?? LOCATIONS[save.currentNodeId]?.biome ?? 'woods') as typeof DUNGEONS[string]['biome'];

  // walk-in at the start of each wave
  const waveKey = `${run?.dungeonId}|${run?.waveIndex}`;
  useEffect(() => {
    setWalking(true);
    const t = setTimeout(() => setWalking(false), 900);
    return () => clearTimeout(t);
  }, [waveKey]);

  // keep a valid target
  useEffect(() => {
    if (!combat) return;
    const alive = livingEnemies(combat);
    if (!alive.find((e) => e.uid === target)) setTarget(alive[0]?.uid ?? null);
  }, [combat, target]);

  // Restart the CSS shake on the same element. (This used to re-key the stage wrapper, which
  // remounted the battle canvas on every big hit: animations reset, past hits replayed, and a
  // weapon-strike bar in progress was thrown away.)
  const onShake = useCallback(() => {
    const el = shakeRef.current;
    if (!settings.screenShake || !el) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
  }, [settings.screenShake]);

  return (
    <div style={{ position: 'absolute', inset: 0, background: '#0e0a14' }}>
      <div ref={shakeRef} onAnimationEnd={(e) => { if (e.target === e.currentTarget) e.currentTarget.classList.remove('shake'); }} style={{ position: 'absolute', left: 0, top: 0, width: 640, height: 200 }}>
        <BattleStage biome={biome} combat={combat} walking={walking} phase={phase} onShake={onShake} />
        {combat && !walking && phase === 'combat' && <EnemyOverlay combat={combat} target={target} setTarget={setTarget} />}
        {combat && <PlayerOverlay combat={combat} />}
        {combat?.ctx.isBoss && phase === 'combat' && !walking && <BossBanner key={waveKey} name={combat.enemies.find((e) => getEnemy(e.defId).boss)?.name ?? 'Boss'} where={dg?.name ?? ''} />}
        {qte && <QteBar cfg={qte.cfg} assist={settings.qteAssist} onDone={(grades) => { const t = qte.target; setQte(null); useGame.getState().weaponStrike(t, grades); }} />}
        {dg && run && (
          <div className="panel" style={{ position: 'absolute', left: 4, top: 4, padding: '1px 6px' }}>
            <span className="small"><b>{dg.name}</b> · {dg.waves[run.waveIndex]?.name} · Wave {run.waveIndex + 1}/{dg.waves.length}</span>
          </div>
        )}
      </div>
      <div style={{ position: 'absolute', left: 0, top: 200, width: 640, height: 160 }}>
        {phase === 'combat' && combat && <CombatHud combat={combat} target={target} busy={walking || !!qte} startQte={(t) => { const c = useGame.getState().combat!; setQte({ cfg: qteConfig(c), target: t }); }} />}
        {phase === 'intermission' && <Intermission onAdvance={() => { setWalking(true); sfx('step'); setTimeout(() => { useGame.getState().advance(); }, 1100); }} walking={walking} />}
        {phase === 'cleared' && <ClearedPanel />}
        {phase === 'defeat' && <DefeatPanel />}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
function BossBanner({ name, where }: { name: string; where: string }) {
  const [on, setOn] = useState(true);
  useEffect(() => { sfx('phase'); const t = setTimeout(() => setOn(false), 2300); return () => clearTimeout(t); }, []);
  if (!on) return null;
  return (
    <div className="boss-banner">
      <div className="boss-tag">BOSS</div>
      <div className="boss-name">{name}</div>
      {where && <div className="boss-where">{where}</div>}
    </div>
  );
}

// ------------------------------------------------------------------
function BattleStage({ biome, combat, walking, phase, onShake }: { biome: Parameters<typeof drawParallax>[1]; combat: CombatState | null; walking: boolean; phase: string; onShake: (n: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const st = useRef({ scroll: 0, t: 0, lastEvent: combat?.eventSeq ?? 0, lastCombat: combat, combatRef: combat, walking, phase, floaters: [] as Floater[], particles: [] as Particle[], fx: [] as Fx[], freeze: 0, anims: new Map<number | 'player', Anim>(), queue: [] as Array<{ at: number; ev: CombatEvent }> });
  const save = useGame((s) => s.save)!;
  const saveRef = useRef(save);
  saveRef.current = save;
  st.current.combatRef = combat;
  st.current.walking = walking;
  st.current.phase = phase;

  // enqueue new events with stagger so multi-hits read clearly
  useEffect(() => {
    const s = st.current;
    if (!combat) return;
    // A new fight restarts event ids and reuses enemy uids, so drop the old fight's animation state
    // (otherwise a new enemy can inherit a finished death fade and never be drawn).
    if (s.lastCombat && combat.fightId !== s.lastCombat.fightId) {
      s.anims.clear(); s.queue = []; s.fx = []; s.lastEvent = 0;
    }
    s.lastCombat = combat;
    const fresh = combat.events.filter((e) => e.id > s.lastEvent);
    if (!fresh.length) return;
    s.lastEvent = Math.max(...fresh.map((e) => e.id));
    let delay = 0;
    const now = performance.now();
    for (const ev of fresh) {
      s.queue.push({ at: now + delay, ev });
      if (ev.kind === 'damage' || ev.kind === 'attack') delay += 110;
    }
  }, [combat]);

  useEffect(() => {
    const s = st.current;
    const anim = (k: number | 'player') => { let a = s.anims.get(k); if (!a) { a = { lunge: 0, hurt: 0, death: 0, flash: '#ffffff' }; s.anims.set(k, a); } return a; };
    const keepE = (e: EnemyState) => !e.dead || !e.summoned || anim(e.uid).death < 1;
    const posOf = (k: number | 'player') => {
      if (k === 'player') return { x: PLAYER_X + 40, y: GROUND_Y - 44 };
      const c = s.combatRef;
      if (!c) return { x: 400, y: 100 };
      const slot = layoutEnemies(c.enemies, keepE).find((q) => q.uid === k);
      return slot ? { x: slot.x + slot.size / 2, y: slot.y + slot.size * 0.35 } : { x: 400, y: 100 };
    };
    const burst = (x: number, y: number, c: string, n: number) => {
      for (let i = 0; i < n; i++) s.particles.push({ x, y, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2.5 - 0.5, c, t: 0, life: 30 + Math.random() * 20 });
    };
    const handle = (ev: CombatEvent) => {
      switch (ev.kind) {
        case 'attack': {
          const a = anim(ev.source);
          a.lunge = 1;
          if (ev.source === 'player') sfx('card');
          break;
        }
        case 'damage': {
          const p = posOf(ev.target);
          const a = anim(ev.target);
          if (ev.value > 0) { a.hurt = 1; a.flash = ev.dmgType && DMG_COLOR[ev.dmgType] ? DMG_COLOR[ev.dmgType] : '#ffffff'; }
          const col = ev.target === 'player' ? '#ff6a5a' : ev.dmgType && DMG_COLOR[ev.dmgType] ? DMG_COLOR[ev.dmgType] : '#ffffff';
          if (ev.blocked > 0) s.floaters.push({ x: p.x - 10, y: p.y - 6, text: `${ev.blocked}`, color: '#8ab4d8', t: 0 });
          if (ev.value > 0 || !ev.blocked) s.floaters.push({ x: p.x + (Math.random() * 10 - 5), y: p.y, text: `${ev.value}${ev.crit ? '!' : ''}`, color: col, t: 0, big: ev.crit });
          if (ev.matchup === 'effective' && ev.value > 0) s.floaters.push({ x: p.x, y: p.y - 14, text: 'EFFECTIVE', color: '#8aff8a', t: 0 });
          if (ev.matchup === 'resisted') s.floaters.push({ x: p.x, y: p.y - 14, text: 'RESISTED', color: '#b0b0c0', t: 0 });
          burst(p.x, p.y, ev.blocked && !ev.value ? '#8ab4d8' : col, ev.crit ? 14 : 6);
          if (ev.value > 0) {
            const big = ev.crit || ev.value >= 15;
            s.fx.push({ kind: ev.target === 'player' ? 'claw' : 'slash', x: p.x, y: p.y, t: 0, c: ev.target === 'player' ? '#ff6a5a' : col, big });
            if (big) s.fx.push({ kind: 'ring', x: p.x, y: p.y, t: 0, c: col, big });
            s.freeze = Math.max(s.freeze, ev.crit ? 6 : big ? 4 : 2);
          }
          if (ev.target === 'player') { sfx(ev.value > 0 ? 'enemyHit' : 'block'); if (ev.value > 6) onShake(1); }
          else { sfx(ev.crit ? 'crit' : ev.value > 0 ? 'hit' : 'block'); if (ev.crit) onShake(1); }
          break;
        }
        case 'block': { const p = posOf(ev.target); s.floaters.push({ x: p.x, y: p.y - 4, text: `+${ev.value} Block`, color: '#8ab4d8', t: 0 }); sfx('block'); break; }
        case 'heal': { if (!ev.value) break; const p = posOf(ev.target); s.floaters.push({ x: p.x, y: p.y - 4, text: `+${ev.value}`, color: '#8aff8a', t: 0 }); burst(p.x, p.y, '#8aff8a', 6); sfx('heal'); break; }
        case 'status': { const p = posOf(ev.target); const si = STATUS_ICON[ev.status]; s.floaters.push({ x: p.x, y: p.y - 10, text: `${si.label} ${ev.value > 0 ? '+' : ''}${ev.value}`, color: si.color, t: 0 }); break; }
        case 'text': { const p = posOf(ev.target); s.floaters.push({ x: p.x, y: p.y - 18, text: ev.text, color: ev.color, t: 0 }); break; }
        case 'death': { const a = anim(ev.target); a.death = 0.001; const p = posOf(ev.target); burst(p.x, p.y + 10, '#ffffff', 18); sfx('death'); break; }
        case 'phase': { const p = posOf(ev.target); s.floaters.push({ x: p.x, y: p.y - 26, text: ev.text.toUpperCase(), color: '#ff7aff', t: 0, big: true }); sfx('phase'); onShake(2); break; }
        case 'summon': { const p = posOf(ev.target); burst(p.x, p.y, '#c07aff', 16); sfx('summon'); break; }
        case 'cast': { const p = posOf(ev.target); burst(p.x, p.y, ev.element && DMG_COLOR[ev.element] ? DMG_COLOR[ev.element] : '#ffffff', 5); break; }
      }
    };

    const loop = () => {
      const c = ref.current; if (!c) return;
      // hit-stop: hold the last frame for a beat when a blow lands
      if (s.freeze > 0) { s.freeze--; return; }
      const ctx = c.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;
      s.t++;
      const now = performance.now();
      while (s.queue.length && s.queue[0].at <= now) handle(s.queue.shift()!.ev);
      if (s.walking) s.scroll += 2;
      drawParallax(ctx, biome, s.scroll);

      const cb = s.combatRef;
      // FE-style platforms under each side during a fight
      if (cb && !s.walking && s.phase !== 'intermission') {
        drawPlatform(ctx, biome, PLAYER_X + 40, GROUND_Y - 10, 150);
        const slots = layoutEnemies(cb.enemies, keepE);
        const l = Math.min(...slots.map((q) => q.x)), r = Math.max(...slots.map((q) => q.x + q.size));
        drawPlatform(ctx, biome, (l + r) / 2, GROUND_Y - 10, r - l + 40);
      }
      // enemies
      if (cb && !s.walking && s.phase !== 'intermission') {
        const slots = layoutEnemies(cb.enemies, keepE);
        cb.enemies.forEach((e) => {
          const slot = slots.find((q) => q.uid === e.uid);
          if (!slot) return;
          const a = anim(e.uid);
          if (e.dead && a.death === 0) a.death = 0.001;
          if (a.death >= 1) return;
          const def = getEnemy(e.defId);
          const frame = (def.flying ? (Math.floor(s.t / 10) % 2 ? 1 : 2) : 0) as 0 | 1 | 2;
          const bob = Math.round(Math.sin((s.t + e.uid * 13) / (def.boss ? 22 : 16)) * (def.flying ? 2 : 0.6)) * 2;
          const lx = a.lunge > 0 ? -Math.round(Math.sin(a.lunge * Math.PI) * 9) * 2 : 0;
          const hx = a.hurt > 0 ? Math.round(Math.sin(a.hurt * 30)) * 2 : 0;
          ctx.globalAlpha = a.death > 0 ? 1 - a.death : 1;
          // shadow
          ctx.fillStyle = '#00000040';
          ctx.fillRect(Math.round(slot.x + slot.size * 0.25), GROUND_Y - 2, Math.round(slot.size * 0.5), 4);
          const img = getSprite(def.sprite, frame, true);
          ctx.drawImage(img, slot.x + lx + hx, slot.y + bob + (a.death > 0 ? Math.round(a.death * 10) : 0));
          if (a.hurt > 0.5 || (a.death > 0 && a.death < 0.4)) ctx.drawImage(getFlash(def.sprite, frame, true, a.flash), slot.x + lx + hx, slot.y + bob);
          if (e.statuses.stagger && !e.dead) { ctx.fillStyle = '#ffe14a'; for (let i = 0; i < 3; i++) ctx.fillRect(Math.round(slot.x + slot.size / 2 + Math.cos(s.t / 8 + i * 2) * 10), Math.round(slot.y + 4 + Math.sin(s.t / 8 + i * 2) * 3), 2, 2); }
          ctx.globalAlpha = 1;
          if (a.lunge > 0) a.lunge = Math.max(0, a.lunge - 0.08);
          if (a.hurt > 0) a.hurt = Math.max(0, a.hurt - 0.06);
          if (a.death > 0) a.death = Math.min(1, a.death + 0.03);
        });
      }
      // player
      const pa = anim('player');
      const pf = (s.walking ? (Math.floor(s.t / 7) % 2 ? 1 : 2) : Math.floor(s.t / 36) % 2 ? 2 : 0) as 0 | 1 | 2;
      const plx = pa.lunge > 0 ? Math.round(Math.sin(pa.lunge * Math.PI) * 13) * 2 : 0;
      const pbob = 0;
      ctx.fillStyle = '#00000040';
      ctx.fillRect(PLAYER_X + 24, GROUND_Y - 2, 32, 4);
      const sv = saveRef.current;
      if (!(s.phase === 'defeat')) {
        ctx.drawImage(getPlayerSprite(sv, pf), PLAYER_X + plx, GROUND_Y - 76 - pbob * 2);
        if (pa.hurt > 0.5) ctx.drawImage(getPlayerFlash(sv, pf, '#ff4a4a'), PLAYER_X + plx, GROUND_Y - 76 - pbob * 2);
      } else {
        // fallen: the hero lies on the ground, dimmed
        ctx.save();
        ctx.translate(PLAYER_X + 40, GROUND_Y + 2);
        ctx.rotate(-Math.PI / 2);
        ctx.globalAlpha = 0.85;
        ctx.filter = 'grayscale(0.6) brightness(0.8)';
        ctx.drawImage(getPlayerSprite(sv, 0), -32, -40);
        ctx.restore();
        ctx.filter = 'none';
        ctx.globalAlpha = 1;
      }
      if (pa.lunge > 0) pa.lunge = Math.max(0, pa.lunge - 0.07);
      if (pa.hurt > 0) pa.hurt = Math.max(0, pa.hurt - 0.06);

      // hit effects
      for (const f of s.fx) {
        f.t++;
        const k = f.t / (f.kind === 'ring' ? 14 : 10);
        ctx.globalAlpha = Math.max(0, 1 - k);
        if (f.kind === 'slash') {
          // a diagonal sword arc: three parallel pixel lines, white core with a colored edge
          const len = f.big ? 52 : 40, grow = Math.min(1, f.t / 2);
          for (let j = -1; j <= 1; j++) {
            ctx.fillStyle = j === 0 ? '#ffffff' : f.c;
            for (let i = 0; i < len * grow; i += 2) ctx.fillRect(Math.round((f.x - len / 2 + i) / 2) * 2, Math.round((f.y - len / 2 + i + j * 4) / 2) * 2, 2, j === 0 ? 4 : 2);
          }
        } else if (f.kind === 'claw') {
          ctx.fillStyle = f.c;
          for (let j = 0; j < 3; j++) for (let i = 0; i < 18 * Math.min(1, f.t / 3); i += 2) ctx.fillRect(Math.round((f.x + 10 - i * 0.6 + j * 6) / 2) * 2, Math.round((f.y - 14 + i) / 2) * 2, 2, 2);
        } else {
          const r = 6 + k * (f.big ? 26 : 16);
          ctx.fillStyle = f.c;
          for (let a = 0; a < 16; a++) ctx.fillRect(Math.round((f.x + Math.cos(a * Math.PI / 8) * r) / 2) * 2, Math.round((f.y + Math.sin(a * Math.PI / 8) * r * 0.7) / 2) * 2, 2, 2);
        }
      }
      ctx.globalAlpha = 1;
      s.fx = s.fx.filter((f) => f.t < (f.kind === 'ring' ? 14 : 10));
      // particles
      for (const p of s.particles) { p.t++; p.x += p.vx; p.y += p.vy; p.vy += 0.12; ctx.fillStyle = p.c; ctx.globalAlpha = Math.max(0, 1 - p.t / p.life); ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); }
      ctx.globalAlpha = 1;
      s.particles = s.particles.filter((p) => p.t < p.life);
      // floaters
      ctx.textAlign = 'center';
      for (const f of s.floaters) {
        f.t++;
        const y = Math.round(f.y - Math.min(20, f.t * 0.6));
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, f.t - 40) / 25);
        ctx.font = f.big ? '16px Silkscreen' : '8px Silkscreen';
        ctx.fillStyle = '#0e0a14';
        ctx.fillText(f.text, Math.round(f.x) + 1, y + 1);
        ctx.fillText(f.text, Math.round(f.x) - 1, y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, Math.round(f.x), y);
      }
      ctx.globalAlpha = 1;
      s.floaters = s.floaters.filter((f) => f.t < 65);
    };
    return rafLoop(loop, 60);
  }, [biome, onShake]);

  return <canvas ref={ref} width={640} height={200} style={{ position: 'absolute', left: 0, top: 0 }} />;
}

// ------------------------------------------------------------------
function StatusRow({ statuses }: { statuses: Partial<Record<StatusId, number>> }) {
  return (
    <div className="row" style={{ gap: 1, justifyContent: 'center', flexWrap: 'wrap' }}>
      {(Object.entries(statuses) as Array<[StatusId, number]>).map(([k, v]) => (
        <span key={k} className="row" style={{ gap: 0, background: '#0e0a14cc', padding: '0 1px' }} {...tipProps(() => <span><b style={{ color: STATUS_ICON[k].color }}>{STATUS_ICON[k].label} {v}</b><br />{STATUS_ICON[k].desc}</span>)}>
          <Icon k={STATUS_ICON[k].icon} size={8} /><span className="tiny mono" style={{ color: STATUS_ICON[k].color }}>{v}</span>
        </span>
      ))}
    </div>
  );
}

const INTENT_ICON: Record<string, string> = { attack: 'sword', defend: 'shield', buff: 'fist', debuff: 'skull', steal: 'coin', summon: 'star', heal: 'heart', special: 'eye' };

function EnemyOverlay({ combat, target, setTarget }: { combat: CombatState; target: number | null; setTarget: (n: number) => void }) {
  const slots = layoutEnemies(combat.enemies);
  const w = combat.ctx.weapon;
  return (
    <>
      {combat.enemies.map((e) => {
        if (e.dead) return null;
        const slot = slots.find((s) => s.uid === e.uid)!;
        const def = getEnemy(e.defId);
        const ph = currentPhase(e);
        const it = e.intent;
        const prev = intentPreview(combat, e);
        const fam = FAMILY_MATCHUPS[def.family];
        const mu = matchupFor(def, ph, w.physicalType);
        const muEl = w.element ? matchupFor(def, ph, w.element) : 'neutral';
        const best = mu === 'effective' || muEl === 'effective' ? 'effective' : mu === 'resisted' ? 'resisted' : 'neutral';
        const sel = target === e.uid;
        const barW = Math.max(40, Math.min(70, slot.size));
        return (
          <div key={e.uid}>
            <div style={{ position: 'absolute', left: slot.x, top: slot.y, width: slot.size, height: slot.size, cursor: 'crosshair' }} onClick={() => setTarget(e.uid)}
              {...tipProps(() => (
                <div className="col" style={{ gap: 2 }}>
                  <b>{def.name}</b>
                  <span className="tiny muted">{fam.label}{ph.name ? ` · ${ph.name}` : ''}</span>
                  <span className="tiny">Weak to: {(ph.weakTo ?? fam.weakTo).join(', ') || 'nothing'}</span>
                  <span className="tiny">Resists: {(ph.resists ?? fam.resists).join(', ') || 'nothing'}</span>
                  <span className="tiny muted">{fam.note}</span>
                  {it && <span className="tiny gold-t">Intends: {it.name}{prev.dmg !== undefined ? ` (${prev.dmg}${(prev.hits ?? 1) > 1 ? '×' + prev.hits : ''})` : ''}{it.telegraph ? ' — land a PERFECT weapon strike to interrupt!' : ''}</span>}
                </div>
              ))} />
            {sel && <div className="pulse" style={{ position: 'absolute', left: slot.x + slot.size / 2 - 5, top: GROUND_Y + 6, width: 0, height: 0, borderLeft: '5px solid transparent', borderRight: '5px solid transparent', borderBottom: '6px solid #ffe08a', pointerEvents: 'none' }} />}
            {it && (
              <div className={it.telegraph ? 'pulse' : ''} style={{ position: 'absolute', left: slot.x + slot.size / 2, top: slot.y - 14, transform: 'translateX(-50%)', pointerEvents: 'none' }}>
                <div className="row" style={{ gap: 1, background: it.telegraph ? '#6a0a0acc' : '#0e0a14cc', padding: '1px 3px', boxShadow: it.telegraph ? '0 0 0 1px #ff4a4a' : '0 0 0 1px #0e0a14' }}>
                  <Icon k={it.telegraph ? 'fire' : INTENT_ICON[it.kind] ?? 'eye'} size={10} />
                  {prev.dmg !== undefined && <span className="mono small" style={{ color: it.telegraph ? '#ff7a6a' : '#fff' }}>{prev.dmg}{(prev.hits ?? 1) > 1 ? `×${prev.hits}` : ''}</span>}
                  {it.telegraph && <span className="tiny" style={{ color: '#ffe14a' }}>!</span>}
                </div>
              </div>
            )}
            <div style={{ position: 'absolute', left: slot.x + slot.size / 2 - barW / 2, top: GROUND_Y + 10, width: barW, pointerEvents: 'none' }} className="col">
              <div className="row" style={{ gap: 2, justifyContent: 'center' }}>
                <span className="tiny" style={{ whiteSpace: 'nowrap', textShadow: '1px 1px 0 #000', color: sel ? '#ffe08a' : '#fff' }}>{def.name}</span>
                {best !== 'neutral' && <span className="tiny" style={{ color: best === 'effective' ? '#8aff8a' : '#ff9a8a' }}>{best === 'effective' ? '▲' : '▼'}</span>}
              </div>
              <div className="row" style={{ gap: 1 }}>
                {e.block > 0 && <span className="row" style={{ gap: 0 }}><Icon k="shield" size={9} /><span className="tiny mono" style={{ color: '#8ab4d8' }}>{e.block}</span></span>}
                <Bar value={e.hp} max={e.maxHp} color="var(--hp)" label={`${e.hp}/${e.maxHp}`} width="100%" height={6} />
              </div>
              <StatusRow statuses={e.statuses} />
            </div>
          </div>
        );
      })}
    </>
  );
}

function PlayerOverlay({ combat }: { combat: CombatState }) {
  const p = combat.player;
  return (
    <div className="col" style={{ position: 'absolute', left: PLAYER_X - 6, top: GROUND_Y + 10, width: 60, gap: 1 }}>
      <div className="row" style={{ gap: 1 }}>
        {p.block > 0 && <span className="row" style={{ gap: 0 }}><Icon k="shield" size={9} /><span className="tiny mono" style={{ color: '#8ab4d8' }}>{p.block}</span></span>}
        <Bar value={p.hp} max={p.maxHp} color="var(--hp)" label={`${p.hp}/${p.maxHp}`} width="100%" height={6} />
      </div>
      <StatusRow statuses={p.statuses} />
    </div>
  );
}

// ------------------------------------------------------------------
function QteBar({ cfg, onDone, assist }: { cfg: QteConfig; onDone: (g: QteGrade[]) => void; assist: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const state = useRef({ pos: 0, dir: 1, hit: 0, grades: [] as QteGrade[], passes: 0, done: false, flash: 0, last: '' as string, start: performance.now(), lastT: performance.now() });
  const [label, setLabel] = useState('');
  const press = useCallback(() => {
    const s = state.current;
    if (s.done) return;
    const g = gradeQte(s.pos, cfg.perfectCenter[s.hit], cfg);
    s.grades.push(g);
    s.flash = 1; s.last = g;
    sfx(g === 'perfect' ? 'perfect' : g === 'good' ? 'good' : 'miss');
    setLabel(g === 'perfect' ? 'PERFECT!' : g === 'good' ? 'Good' : 'Miss');
    s.hit++; s.passes = 0; s.pos = 0; s.dir = 1;
    if (s.hit >= cfg.hits) { s.done = true; setTimeout(() => onDone(s.grades), 260); }
  }, [cfg, onDone]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); press(); } };
    window.addEventListener('keydown', key);
    let raf = 0;
    const W = 300, H = 14;
    const loop = (now: number) => {
      const s = state.current;
      const dt = Math.min(50, now - s.lastT) / 1000; s.lastT = now;
      if (!s.done) {
        s.pos += s.dir * dt * 0.95 * cfg.speed * (assist ? 0.6 : 1);
        if (s.pos >= 1) { s.pos = 1; s.dir = -1; }
        if (s.pos <= 0) { s.pos = 0; s.dir = 1; s.passes++; if (s.passes >= 2) { s.grades.push('miss'); s.last = 'miss'; setLabel('Too slow!'); sfx('miss'); s.hit++; s.passes = 0; if (s.hit >= cfg.hits) { s.done = true; setTimeout(() => onDone(s.grades), 260); } } }
      }
      const c = ref.current; if (!c) return;
      const ctx = c.getContext('2d')!;
      ctx.clearRect(0, 0, W + 4, H + 4);
      ctx.fillStyle = '#0e0a14'; ctx.fillRect(0, 0, W + 4, H + 4);
      ctx.fillStyle = '#3a2a3a'; ctx.fillRect(2, 2, W, H);
      const center = cfg.perfectCenter[Math.min(s.hit, cfg.hits - 1)];
      const gw = cfg.goodZone * W, pw = Math.max(3, cfg.perfectZone * W);
      ctx.fillStyle = '#c8a03a'; ctx.fillRect(Math.round(2 + center * W - gw / 2), 2, Math.round(gw), H);
      ctx.fillStyle = '#4ad04a'; ctx.fillRect(Math.round(2 + center * W - pw / 2), 2, Math.round(pw), H);
      ctx.fillStyle = '#ffffff55'; ctx.fillRect(Math.round(2 + center * W - pw / 2), 2, Math.round(pw), 2);
      const cx = Math.round(2 + s.pos * W);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 1, 0, 3, H + 4);
      ctx.fillStyle = '#0e0a14'; ctx.fillRect(cx, 2, 1, H);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', key); };
  }, [cfg, press, onDone, assist]);

  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 10 }} onPointerDown={(e) => { e.preventDefault(); press(); }}>
      <div className="col" style={{ position: 'absolute', left: '50%', top: 26, transform: 'translateX(-50%)', alignItems: 'center', gap: 2 }}>
        <div className="row small" style={{ textShadow: '1px 1px 0 #000' }}><b>WEAPON STRIKE</b>{cfg.hits > 1 && <span className="mono">{Math.min(state.current.hit + 1, cfg.hits)}/{cfg.hits}</span>}<span className="muted">· Space / click / tap in the green!</span></div>
        <canvas ref={ref} width={304} height={18} />
        <div className="h2" style={{ color: label.startsWith('PERFECT') ? '#8aff8a' : label === 'Good' ? '#ffe08a' : '#ff9a8a', height: 14 }}>{label}</div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
function CombatHud({ combat, target, busy, startQte }: { combat: CombatState; target: number | null; busy: boolean; startQte: (t: number) => void }) {
  const play = useGame((s) => s.playCard);
  const usePotion = useGame((s) => s.usePotion);
  const endTurn = useGame((s) => s.endTurn);
  const w = combat.ctx.weapon;
  const p = combat.player;
  const wc = weaponCost(combat);
  const canStrike = canWeaponAction(combat).ok && !busy;
  const dulled = combat.durability <= 0;
  const potions = Object.entries(combat.bag).filter(([k]) => ITEMS[k]?.potion);
  const [peek, setPeek] = useState<number | null>(null);
  const touchRef = useRef(false);
  const doStrike = useCallback(() => { if (canStrike && target !== null) { sfx('click'); startQte(target); } }, [canStrike, target, startQte]);

  // keyboard shortcuts
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (busy) return;
      if (e.key >= '1' && e.key <= '9') { const c = combat.hand[+e.key - 1]; if (c) play(c.uid, target); }
      if (e.key === 'e' || e.key === 'E') endTurn();
      if (e.key === 'w' || e.key === 'W') doStrike();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [combat, target, busy, play, endTurn, doStrike]);

  const n = combat.hand.length;
  const overlap = n > 6 ? -Math.min(18, (n - 6) * 4 + 6) : -5;

  return (
    <div className="panel" style={{ position: 'absolute', inset: 0, padding: 4, display: 'flex', gap: 4 }}>
      {/* left: weapon + energy */}
      <div className="col" style={{ width: 132, gap: 3 }}>
        <div className="inset col" style={{ gap: 2 }}>
          <div className="row" style={{ gap: 3 }}>
            <ItemSlot k={w.key} />
            <div className="col" style={{ gap: 0, minWidth: 0 }}>
              <span className="small" style={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 96 }}>{w.name}</span>
              <span className="tiny muted">{w.physicalType}{w.element ? ` + ${w.element}` : ''} · {weaponHitPreview(combat)}{w.qteHits > 1 ? `×${w.qteHits}` : ''} dmg</span>
            </div>
          </div>
          <div className="row" style={{ gap: 2 }} {...tipProps(() => 'Durability. At 0 the weapon is Dulled: 50% damage and no Perfect crits. Repair at a Forge or with a Repair Kit.')}>
            <span className="tiny">Dur</span><Bar value={combat.durability} max={combat.maxDurability} color={dulled ? '#ff4a4a' : '#9aa3ad'} width={96} height={5} label={`${Math.ceil(combat.durability)}`} />
          </div>
          <button className={`btn ${canStrike ? 'gold' : ''}`} disabled={!canStrike} onClick={doStrike} style={{ padding: '3px 4px' }}>
            <span className="row" style={{ justifyContent: 'center', gap: 3 }}><Icon k="bolt" size={10} />Strike · {wc} Energy <span className="tiny muted kbd">[W]</span></span>
          </button>
        </div>
        <div className="col" style={{ gap: 1 }} {...tipProps(() => `Energy powers weapon strikes and potions. It does NOT refill each turn: you regain ${p.energyRegen} per turn (max ${p.maxEnergy}). Save up for big turns.`)}>
          <div className="row tiny"><b style={{ color: 'var(--energy)' }}>ENERGY</b><span className="mono">{p.energy}/{p.maxEnergy}</span><span className="muted">+{p.energyRegen}/turn</span></div>
          <div className="row" style={{ gap: 1, flexWrap: 'wrap' }}>
            {Array.from({ length: p.maxEnergy }).map((_, i) => <div key={i} style={{ width: 8, height: 8, background: i < p.energy ? 'var(--energy)' : '#3a3020', boxShadow: '0 0 0 1px #0e0a14, inset 0 1px 0 #ffffff55' }} />)}
          </div>
        </div>
        <div className="row tiny muted" style={{ marginTop: 'auto' }}>Draw {combat.draw.length} · Discard {combat.discard.length} · Exhaust {combat.exhaust.length}</div>
      </div>
      {/* center: mana + hand */}
      <div className="col grow" style={{ minWidth: 0, gap: 0 }}>
        <div className="row" style={{ justifyContent: 'center', gap: 6, height: 18 }}>
          <div className="row" {...tipProps(() => 'Mana pays for cards and fully refills every turn.')}>
            {Array.from({ length: Math.max(p.maxMana, p.mana) }).map((_, i) => (
              <div key={i} style={{ width: 9, height: 9, transform: 'rotate(45deg)', margin: 2, background: i < p.mana ? 'var(--mana)' : '#1a2440', boxShadow: '0 0 0 1px #0e0a14, inset 1px 1px 0 #ffffff55' }} />
            ))}
            <span className="mono small" style={{ color: '#8ab4ff', marginLeft: 3 }}>{p.mana}/{p.maxMana} MANA</span>
          </div>
          <span className="tiny muted">Turn {combat.turn}</span>
        </div>
        <div className="hand" style={{ height: 120 }}>
          {combat.hand.map((c, i) => {
            const ok = canPlayCard(combat, c).ok && !busy;
            return (
              <div key={c.uid} style={{ margin: `0 ${overlap / 2}px`, position: 'relative' }} onPointerDown={(e) => { touchRef.current = e.pointerType === 'touch'; }}>
                <CardView id={c.id} gear={c.gear} playable={ok} peek={peek === c.uid && !busy} onClick={() => {
                  // On touch, the first tap lifts the card so it can be read; a second tap plays it.
                  if (touchRef.current && peek !== c.uid) { setPeek(c.uid); sfx('click'); return; }
                  setPeek(null);
                  if (ok) play(c.uid, target);
                }} />
                <span className="tiny mono muted kbd" style={{ position: 'absolute', bottom: -9, left: 0, right: 0, textAlign: 'center' }}>{i + 1}</span>
              </div>
            );
          })}
          {!combat.hand.length && <span className="small muted">No cards in hand.</span>}
        </div>
      </div>
      {/* right: bag + end turn */}
      <div className="col" style={{ width: 120, gap: 3 }}>
        <div className="inset col" style={{ gap: 2, flex: 1, minHeight: 0 }}>
          <span className="tiny muted">BAG · potions cost Energy</span>
          <div className="row wrap scroll" style={{ gap: 2 }}>
            {potions.map(([k, n]) => {
              const cost = potionCost(combat, k);
              const ok = p.energy >= cost && !busy;
              return <ItemSlot key={k} k={k} qty={n} dim={!ok} onClick={() => ok && usePotion(k, target)} extraTip={<span className="tiny" style={{ color: 'var(--energy)' }}>Use: {cost} Energy</span>} />;
            })}
            {!potions.length && <span className="tiny muted">No potions</span>}
          </div>
        </div>
        <button className="btn big red" disabled={busy} onClick={endTurn}>End Turn <span className="tiny kbd">[E]</span></button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
function Intermission({ onAdvance, walking }: { onAdvance: () => void; walking: boolean }) {
  const save = useGame((s) => s.save)!;
  const run = useGame((s) => s.run)!;
  const out = useGame((s) => s.lastOutcome);
  const eat = useGame((s) => s.eat);
  const retreat = useGame((s) => s.retreat);
  const setPanel = useGame((s) => s.setPanel);
  const fieldRepair = useGame((s) => s.fieldRepair);
  const dg = DUNGEONS[run.dungeonId];
  const d = computeDerived(save);
  const next = dg.waves[run.waveIndex + 1];
  const foods = Object.entries(save.carriedInventory).filter(([k]) => ITEMS[k]?.food);
  const scouting = d.mods.scouting > 0;
  const dur = weaponDurability(save);
  const families = useMemo(() => next ? [...new Set(next.enemies.map((e) => getEnemy(e).family))] : [], [next]);
  return (
    <div className="panel" style={{ position: 'absolute', inset: 0, padding: 5, display: 'flex', gap: 6 }}>
      <div className="col" style={{ width: 150, gap: 3 }}>
        <div className="h3 good-t">Wave cleared!</div>
        {out && <div className="row wrap" style={{ gap: 2 }}>{Object.entries(out.loot).map(([k, v]) => <ItemSlot key={k} k={k} qty={v} />)}</div>}
        {out && <div className="row small"><GoldLabel n={out.gold} /><span className="muted">+{out.xp} XP</span></div>}
        <div className="row small" {...tipProps(() => 'HP, durability and fullness carry between waves.')}><span>HP</span><Bar value={save.hp} max={d.maxHp} color="var(--hp)" width={90} label={`${save.hp}/${d.maxHp}`} /></div>
        <div className="row small"><span>Dur</span><Bar value={dur} max={d.weapon.maxDurability} color="#9aa3ad" width={90} label={`${Math.ceil(dur)}`} /></div>
        <div className="row small" {...tipProps(() => 'Walking to the next wave digests 25% fullness.')}><span>Full</span><Bar value={save.fullness} max={100} color="#d8a03a" width={90} label={`${save.fullness}%`} /></div>
      </div>
      <div className="col grow" style={{ gap: 3, minWidth: 0 }}>
        <div className="row"><b className="small">Eat</b><span className="tiny muted">food heals and grants buffs for several fights</span></div>
        <div className="row wrap" style={{ gap: 2 }}>
          {foods.map(([k, n]) => <ItemSlot key={k} k={k} qty={n} onClick={() => eat(k)} extraTip={<span className="tiny gold-t">Click to eat</span>} />)}
          {!foods.length && <span className="tiny muted">No food in your bag.</span>}
        </div>
        {save.activeFoodBuffs.length > 0 && <div className="tiny good-t">Buffs: {save.activeFoodBuffs.map((b) => `${b.name} (${b.encountersLeft})`).join(', ')}</div>}
        <div className="row" style={{ gap: 3 }}>
          <button className="btn small" onClick={() => setPanel('character')}>Swap Gear</button>
          <button className="btn small" onClick={fieldRepair} {...tipProps(() => 'Use a Repair Kit (+15), or with Field Maintenance, 1 Scrap/Ore (+8).')}>Field Repair</button>
        </div>
        <div className="inset small" style={{ marginTop: 2 }}>
          <b>Next: {next?.name}</b>{' '}
          {scouting ? (
            <span>— {next?.enemies.map((e) => getEnemy(e).name).join(', ')} <span className="muted">({families.map((f) => FAMILY_MATCHUPS[f].label).join(', ')}. Weak to {[...new Set(families.flatMap((f) => FAMILY_MATCHUPS[f].weakTo))].join(', ')})</span></span>
          ) : <span className="muted">Enemies hidden. Equip a scouting item (Tracker's Spyglass) or learn Scout's Instinct to preview.</span>}
        </div>
      </div>
      <div className="col" style={{ width: 120, gap: 4, justifyContent: 'center' }}>
        <button className="btn big gold" disabled={walking} onClick={onAdvance}>Advance ▶</button>
        <button className="btn" disabled={walking} onClick={retreat} {...tipProps(() => 'Return to the world map keeping your loot. The dungeon resets.')}>Retreat to map</button>
        <span className="tiny muted" style={{ textAlign: 'center' }}>Wave {run.waveIndex + 2} of {dg.waves.length}</span>
      </div>
    </div>
  );
}

function ClearedPanel() {
  const run = useGame((s) => s.run);
  const out = useGame((s) => s.lastOutcome);
  const leave = useGame((s) => s.leaveDungeon);
  const save = useGame((s) => s.save)!;
  const dg = run ? DUNGEONS[run.dungeonId] : undefined;
  return (
    <div className="panel col" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
      <div className="h1 gold-t">{dg?.name ?? 'Dungeon'} cleared!</div>
      {run && <div className="row wrap" style={{ gap: 2, justifyContent: 'center', maxWidth: 520 }}>{Object.entries(run.lootSoFar).map(([k, v]) => <ItemSlot key={k} k={k} qty={v} />)}</div>}
      {run && <div className="row"><GoldLabel n={run.goldSoFar} /><span className="small">+{run.xpSoFar} XP</span><span className="small muted">Level {save.level}</span></div>}
      {out?.bossCards.map((c) => <div key={c} className="small" style={{ color: '#ffb0ff' }}>New boss card: <b>{CARDS[c].name}</b> — {CARDS[c].description}</div>)}
      {out?.loot && Object.keys(out.loot).some((k) => itemInfo(k).kind === 'trophy') && <div className="tiny muted">Boss trophies can be combined with weapons or dishes for powerful effects. Bank them to keep them safe!</div>}
      <button className="btn big gold" onClick={leave}>Return to World Map</button>
    </div>
  );
}

function DefeatPanel() {
  const info = useGame((s) => s.defeatInfo);
  const ack = useGame((s) => s.acknowledgeDefeat);
  const save = useGame((s) => s.save)!;
  return (
    <div className="panel col" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
      <div className="h1 bad-t">You have fallen...</div>
      <div className="small">You wake in {LOCATIONS[save.lastVisitedTownId].name} at half health. Your deck, gear and story progress are safe.</div>
      {info && (
        <div className="row small" style={{ gap: 6 }}>
          <span>Lost:</span><GoldLabel n={info.goldLost} />
          {Object.entries(info.itemsLost).map(([k, v]) => <ItemSlot key={k} k={k} qty={v} />)}
        </div>
      )}
      <div className="tiny muted">Tip: deposit valuables in the Global Linked Chest before delving.</div>
      <button className="btn big gold" onClick={ack}>Continue</button>
    </div>
  );
}
