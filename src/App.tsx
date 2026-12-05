import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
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

const IS_TOUCH = typeof window !== 'undefined' && window.matchMedia?.('(hover: none) and (pointer: coarse)').matches;

// Fit the 640x360 stage into the safe area of the viewport. On a phone held upright
// the stage is turned sideways so it fills the screen (turn the phone to play).
function useStageFit(ref: RefObject<HTMLDivElement | null>) {
  const [fit, setFit] = useState({ scale: 1, rotate: false });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const cs = getComputedStyle(el);
      const w = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const h = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const rotate = IS_TOUCH && h > w * 1.1;
      const [W, H] = rotate ? [h, w] : [w, h];
      const s = Math.min(W / 640, H / 360);
      // Prefer half-step scaling when there is room for it (crisper pixels)
      setFit({ scale: s >= 2 ? Math.floor(s * 2) / 2 : s, rotate });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('orientationchange', measure);
    return () => { ro.disconnect(); window.removeEventListener('orientationchange', measure); };
  }, [ref]);
  return fit;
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
  const viewRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const { scale, rotate } = useStageFit(viewRef);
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
    stageMetrics.scale = scale; stageMetrics.left = r.left; stageMetrics.top = r.top; stageMetrics.right = r.right; stageMetrics.rotate = rotate;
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
    <div className={`viewport ${IS_TOUCH ? 'touch' : ''}`} ref={viewRef} onPointerDown={unlockAudio}>
      <div className="stage" ref={stageRef} style={{ transform: `translate(-50%, -50%) ${rotate ? 'rotate(90deg) ' : ''}scale(${scale})` }}>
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
