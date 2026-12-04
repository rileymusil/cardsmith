import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { playMusic, setVolumes, unlockAudio, type Track } from './audio/sound';
import { DUNGEONS, LOCATIONS } from './data/world';
import { useGame } from './store/gameStore';
import { stageMetrics, TooltipLayer, useTip } from './components/ui';
import { TitleScreen, CreateScreen } from './components/TitleScreens';
import { WorldMapView } from './components/WorldMapView';
import { SettlementView } from './components/SettlementView';
import { DungeonView } from './components/DungeonView';
import { Hud } from './components/Hud';
import { Panels } from './components/Panels';
import { DialogBox } from './components/DialogBox';

function useStageScale() {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const fit = () => {
      const s = Math.min(window.innerWidth / 640, window.innerHeight / 360);
      // Prefer integer scaling when there is room for it (crisper pixels)
      const snapped = s >= 2 ? Math.floor(s * 2) / 2 : s;
      setScale(snapped);
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  return scale;
}

function musicFor(screen: string, save: ReturnType<typeof useGame.getState>['save'], run: ReturnType<typeof useGame.getState>['run'], isBoss: boolean): Track {
  if (screen === 'title' || screen === 'create') return 'title';
  if (screen === 'world') return 'world';
  if (screen === 'settlement') {
    const loc = save ? LOCATIONS[save.currentNodeId] : undefined;
    return loc?.biome === 'mystic' ? 'mystic' : 'town';
  }
  if (screen === 'dungeon' && run) {
    const dg = DUNGEONS[run.dungeonId];
    if (isBoss) return 'boss';
    if (dg.biome === 'citadel') return 'citadel';
    if (dg.biome === 'mystic') return 'mystic';
    if (dg.biome === 'crypt' || dg.biome === 'castle' || dg.biome === 'goblin') return 'dungeon';
    return 'battle';
  }
  return 'none';
}

export default function App() {
  const scale = useStageScale();
  const stageRef = useRef<HTMLDivElement>(null);
  const screen = useGame((s) => s.screen);
  const save = useGame((s) => s.save);
  const run = useGame((s) => s.run);
  const isBoss = useGame((s) => !!s.combat?.ctx.isBoss && s.dungeonPhase === 'combat');
  const settings = useGame((s) => s.settings);
  const toasts = useGame((s) => s.toasts);

  useEffect(() => {
    const unsub = useGame.subscribe((n, o) => {
      if (n.screen !== o.screen || n.panel !== o.panel || n.facility !== o.facility || n.dialog !== o.dialog) useTip.getState().hide();
    });
    const down = () => useTip.getState().hide();
    window.addEventListener('pointerdown', down);
    window.addEventListener('keydown', down);
    return () => { unsub(); window.removeEventListener('pointerdown', down); window.removeEventListener('keydown', down); };
  }, []);
  useEffect(() => { setVolumes(settings.music, settings.sfx); }, [settings.music, settings.sfx]);
  useEffect(() => { playMusic(musicFor(screen, save, run, isBoss)); }, [screen, save?.currentNodeId, run?.dungeonId, isBoss]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    stageMetrics.scale = scale; stageMetrics.left = r.left; stageMetrics.top = r.top;
  });

  // play time tracking
  useEffect(() => {
    const t = setInterval(() => {
      const st = useGame.getState();
      if (st.save && st.screen !== 'title') st.save.stats_meta.playMs += 5000;
    }, 5000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="viewport" onPointerDown={unlockAudio}>
      <div className="stage" ref={stageRef} style={{ transform: `scale(${scale})` }}>
        {screen === 'title' && <TitleScreen />}
        {screen === 'create' && <CreateScreen />}
        {screen === 'world' && <WorldMapView />}
        {screen === 'settlement' && <SettlementView />}
        {screen === 'dungeon' && <DungeonView />}
        {save && (screen === 'world' || screen === 'settlement') && <Hud />}
        {save && <Panels />}
        <DialogBox />
        <div className="toast-stack">
          {toasts.map((t) => <div key={t.id} className="toast" style={{ color: t.color }}>{t.text}</div>)}
        </div>
        <TooltipLayer />
      </div>
    </div>
  );
}
