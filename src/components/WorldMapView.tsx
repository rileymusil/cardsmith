import { useEffect, useMemo, useRef, useState } from 'react';
import { getWorldMap, mapToken } from '../art/worldmap';
import { playerLook } from '../art/sprites';
import { ENEMIES } from '../data/enemies';
import { DUNGEONS, LOCATIONS, REGIONS } from '../data/world';
import { locationUnlocked } from '../engine/dungeonFlow';
import { useGame } from '../store/gameStore';
import { Icon, tipProps } from './ui';

const PIN_ICON: Record<string, string> = {
  town: 'mug', castle_town: 'crown', fairy_village: 'mushroom', gnome_village: 'gear', witch_hut: 'cauldron', goblin_hideout: 'bomb',
  forest: 'leaf', dungeon: 'skull', castle: 'shield', citadel: 'fire', gather: 'herb',
};

export function WorldMapView() {
  const save = useGame((s) => s.save)!;
  const travel = useGame((s) => s.travel);
  const gather = useGame((s) => s.gatherHere);
  const enter = useGame((s) => s.enterDungeon);
  const [sel, setSel] = useState(save.currentNodeId);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const unlockedRegions = useMemo(() => Object.entries(REGIONS).filter(([, r]) => !r.requiresFlag || save.flags[r.requiresFlag]).map(([k]) => k), [save.flags]);

  useEffect(() => {
    let raf = 0; let t = 0;
    const map = getWorldMap(unlockedRegions);
    const loop = () => {
      const c = canvasRef.current; if (!c) return;
      const ctx = c.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(map, 0, 0);
      t++;
      const here = LOCATIONS[save.currentNodeId];
      const img = mapToken(save.classId, playerLook(save).tunic, Math.floor(t / 20) % 2);
      ctx.drawImage(img, Math.round((here.x - 11) / 2) * 2, Math.round((here.y - 36) / 2) * 2);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [unlockedRegions, save]);

  const loc = LOCATIONS[sel];
  const unlocked = locationUnlocked(save, sel);
  const isHere = sel === save.currentNodeId;
  const dg = loc.dungeonId ? DUNGEONS[loc.dungeonId] : undefined;
  const apex = save.flags.boss_demon_king && dg?.bossId ? DUNGEONS[`apex_${dg.bossId}`] : undefined;

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <canvas ref={canvasRef} width={640} height={360} style={{ position: 'absolute', inset: 0 }} />
      {Object.values(LOCATIONS).map((l) => {
        const ok = locationUnlocked(save, l.id);
        const regionOpen = unlockedRegions.includes(l.region);
        if (!ok && !regionOpen) return null;
        const cleared = l.dungeonId && save.flags[DUNGEONS[l.dungeonId].clearFlag];
        return (
          <div key={l.id} className={`pin ${ok ? '' : 'locked'} ${l.id === save.currentNodeId ? 'here' : ''} ${sel === l.id ? 'sel' : ''}`} style={{ left: l.x, top: l.y }} onClick={() => setSel(l.id)} {...tipProps(() => l.name)}>
            <div className="pin-ico"><Icon k={PIN_ICON[l.type] ?? 'star'} size={14} /></div>
            <div className="pin-name">{l.name}{cleared ? ' ✓' : ''}</div>
          </div>
        );
      })}
      <div className="panel col" style={{ position: 'absolute', left: 6, bottom: 6, width: 230, gap: 3 }}>
        <div className="row"><Icon k={PIN_ICON[loc.type] ?? 'star'} /><div className="h2">{loc.name}</div></div>
        <div className="tiny muted" style={{ textTransform: 'uppercase' }}>{REGIONS[loc.region].name} · {loc.type.replace('_', ' ')}</div>
        <div className="small">{unlocked ? loc.description : 'This land is shrouded. Progress the main quest to open the way.'}</div>
        {dg && unlocked && (
          <div className="inset small col" style={{ gap: 1 }}>
            <div className="row"><b>{dg.name}</b><span className="muted">· Lv {dg.level} · {dg.waves.length} waves</span>{save.flags[dg.clearFlag] && <span className="good-t">· Cleared</span>}</div>
            {dg.bossId && <div className="row"><Icon k="skull" size={10} /><span>Boss: {ENEMIES[dg.bossId].name}</span>{(save.bossRespawnCounters[dg.bossId] ?? 0) > 0 && <span className="muted">(defeated ×{save.bossRespawnCounters[dg.bossId]}, farmable)</span>}</div>}
          </div>
        )}
        <div className="row wrap" style={{ gap: 4 }}>
          {!isHere && unlocked && <button className="btn gold" onClick={() => travel(sel)}>Travel here</button>}
          {isHere && loc.facilities && (loc.type !== 'goblin_hideout' || save.flags.liberated_grimtooth) && <button className="btn gold" onClick={() => travel(sel)}>Enter</button>}
          {isHere && loc.gather && <button className="btn green" disabled={save.gatheredToday.includes(sel)} onClick={gather} {...tipProps(() => `Forage: ${loc.gather!.map((g) => g.itemId.replace(/_/g, ' ')).join(', ')}. Once per day (rest at an inn to refresh).`)}>{save.gatheredToday.includes(sel) ? 'Gathered today' : 'Gather'}</button>}
          {isHere && dg && <button className="btn red" onClick={() => enter(dg.id)}>{save.flags[dg.clearFlag] ? 'Delve again' : 'Enter dungeon'}</button>}
          {isHere && apex && <button className="btn red" onClick={() => enter(apex.id)} {...tipProps(() => 'Post-game Apex bounty: an Ascended boss. Drops Ascended Sigils and Dungeon Essence.')}>Apex Bounty</button>}
        </div>
        {isHere && dg && <div className="tiny muted">Tip: bank valuables first. If you fall you return to {LOCATIONS[save.lastVisitedTownId].name} and drop 25% of carried gold and materials.</div>}
      </div>
    </div>
  );
}
