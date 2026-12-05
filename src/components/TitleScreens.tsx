import { rafLoop } from './loop';
import { useEffect, useRef, useState } from 'react';
import { drawParallax } from '../art/backgrounds';
import { getPlayerSprite } from '../art/sprites';
import { CLASSES } from '../data/skills';
import { WEAPONS, ARMOR } from '../data/equipment';
import { hasSave, useGame } from '../store/gameStore';
import type { ClassDef } from '../data/types';
import { CardView, Icon, canFullscreen, isTouch, toggleFullscreen } from './ui';
import { sfx } from '../audio/sound';

function AnimatedBackdrop({ biome = 'woods' as const }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let t = 0;
    let skyGrad: CanvasGradient | undefined;
    const loop = () => {
      const c = ref.current; if (!c) return;
      const ctx = c.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;
      t += 0.8;
      ctx.fillStyle = skyGrad ??= (() => { const g = ctx.createLinearGradient(0, 0, 0, 160); g.addColorStop(0, '#3c64c0'); g.addColorStop(1, '#6098e0'); return g; })();
      ctx.fillRect(0, 0, 640, 160);
      ctx.save();
      ctx.translate(0, 160);
      drawParallax(ctx, biome, t);
      const f = (Math.floor(t / 8) % 2 ? 1 : 2) as 1 | 2;
      ctx.drawImage(getPlayerSprite({ classId: 'swordsman', equipped: { mainHand: 'iron_shortsword', chest: 'tattered_brigandine' } }, f), 150, 84);
      ctx.drawImage(getPlayerSprite({ classId: 'ranger', equipped: { mainHand: 'hunters_shortbow', chest: 'leather_vest' } }, f === 1 ? 2 : 1), 104, 84);
      ctx.drawImage(getPlayerSprite({ classId: 'mage', equipped: { mainHand: 'oak_staff', chest: 'apprentice_robe' } }, f), 58, 84);
      ctx.restore();
    };
    return rafLoop(loop, 30);
  }, [biome]);
  return <canvas ref={ref} width={640} height={360} style={{ position: 'absolute', left: 0, top: 0 }} />;
}

export function TitleScreen() {
  const setScreen = useGame((s) => s.setScreen);
  const cont = useGame((s) => s.continueGame);
  const importSave = useGame((s) => s.importSave);
  const toast = useGame((s) => s.toast);
  const [importing, setImporting] = useState(false);
  const [text, setText] = useState('');
  const saved = hasSave();
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <AnimatedBackdrop />
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(#00000000 55%, #07050baa 95%)' }} />
      <div className="col" style={{ position: 'absolute', left: 0, right: 0, top: 22, alignItems: 'center', gap: 2 }}>
        <div className="row" style={{ gap: 6 }}>
          <Icon k="sword" size={32} />
          <div className="title" style={{ fontSize: 40, color: '#ffe08a', textShadow: '2px 2px 0 #6a3a1a, 4px 4px 0 #0e0a14', letterSpacing: 1 }}>CardSmith</div>
          <Icon k="book" size={32} />
        </div>
        <div className="mono" style={{ fontSize: 8, color: '#fff6dc', textShadow: '1px 1px 0 #000' }}>A STORY DECKBUILDER RPG</div>
      </div>
      <div className="col" style={{ position: 'absolute', left: 0, right: 0, bottom: 40, alignItems: 'center', gap: 6 }}>
        {saved && <button className="btn big gold" style={{ width: 160 }} onClick={() => { sfx('enter'); if (!cont()) toast('Could not load save.'); }}>Continue</button>}
        <button className="btn big" style={{ width: 160 }} onClick={() => { sfx('click'); setScreen('create'); }}>{saved ? 'New Game' : 'Begin Adventure'}</button>
        <button className="btn" style={{ width: 160 }} onClick={() => setImporting(true)}>Import Save</button>
        {canFullscreen && isTouch && <button className="btn" style={{ width: 160 }} onClick={toggleFullscreen}>Fullscreen</button>}
        <div className="tiny muted" style={{ marginTop: 4 }}>{isTouch ? 'Tap a card to lift it, tap again to play · Hold anything to read it · Tap in the green for strikes' : 'Mouse or touch · Space for timing strikes · 1-9 play cards · E end turn'}</div>
      </div>
      {importing && (
        <div className="overlay">
          <div className="panel col" style={{ width: 360 }}>
            <div className="h2">Import Save</div>
            <div className="small muted">Paste an exported save (JSON):</div>
            <textarea className="txt" value={text} onChange={(e) => setText(e.target.value)} />
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button className="btn" onClick={() => setImporting(false)}>Cancel</button>
              <button className="btn gold" onClick={() => { if (!importSave(text)) toast('That save could not be read.'); else setImporting(false); }}>Import</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ClassPortrait({ id }: { id: ClassDef['id'] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let t = 0;
    const cls = CLASSES[id];
    const loop = () => {
      const c = ref.current; if (!c) return;
      const ctx = c.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 80, 80);
      t += 2;
            ctx.drawImage(getPlayerSprite({ classId: id, equipped: { mainHand: cls.mainHand, chest: cls.chest } }, Math.floor(t / 30) % 2 ? 2 : 0), 0, 0);
    };
    return rafLoop(loop, 30);
  }, [id]);
  return <canvas ref={ref} width={80} height={80} style={{ width: 120, height: 120 }} />;
}

export function CreateScreen() {
  const start = useGame((s) => s.startNewGame);
  const setScreen = useGame((s) => s.setScreen);
  const [sel, setSel] = useState<ClassDef['id']>('swordsman');
  const [name, setName] = useState('');
  const cls = CLASSES[sel];
  const w = WEAPONS[cls.mainHand];
  const a = ARMOR[cls.chest];
  const deck = [...cls.deck, ...w.boundCardIds, ...a.boundCardIds];
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <AnimatedBackdrop />
      <div style={{ position: 'absolute', inset: 0, background: '#07050bcc' }} />
      <div className="col" style={{ position: 'absolute', inset: 10, gap: 6 }}>
        <div className="row"><div className="h1 gold-t">Choose your beginning</div><div className="grow" /><button className="btn" onClick={() => setScreen('title')}>Back</button></div>
        <div className="row" style={{ gap: 6, alignItems: 'stretch' }}>
          {(Object.keys(CLASSES) as Array<ClassDef['id']>).map((id) => (
            <div key={id} className={`panel ${sel === id ? 'light' : ''}`} style={{ flex: 1, cursor: 'pointer', outline: sel === id ? '1px solid #ffe08a' : undefined }} onClick={() => { sfx('click'); setSel(id); }}>
              <div className="row" style={{ alignItems: 'flex-start' }}>
                <div className="inset"><ClassPortrait id={id} /></div>
                <div className="col" style={{ gap: 2 }}>
                  <div className="h2">{CLASSES[id].name}</div>
                  <div className="small muted">{CLASSES[id].description}</div>
                  <div className="tiny mono">
                    VIT {CLASSES[id].stats.vit} · MGT {CLASSES[id].stats.mgt} · PRC {CLASSES[id].stats.prc}<br />ARC {CLASSES[id].stats.arc} · RES {CLASSES[id].stats.res}
                  </div>
                  <div className="row small"><Icon k={WEAPONS[CLASSES[id].mainHand].icon} />{WEAPONS[CLASSES[id].mainHand].name}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="panel col" style={{ gap: 4 }}>
          <div className="row small"><b>Starting deck</b><span className="muted">· 10 cards (gear cards marked with a gold dot swap out when you change gear)</span></div>
          <div className="row" style={{ gap: 0, paddingLeft: 6, paddingTop: 2 }}>
            {deck.map((c, i) => <CardView key={i} id={c} gear={i >= cls.deck.length} style={{ marginRight: 1 }} />)}
          </div>
        </div>
        <div className="row" style={{ justifyContent: 'center', gap: 8, marginTop: 2 }}>
          <span>Name:</span>
          <input className="txt" maxLength={14} value={name} placeholder="Hero" onChange={(e) => setName(e.target.value)} />
          <button className="btn big gold" onClick={() => { sfx('enter'); start(sel, name); }}>Start in Oakhaven</button>
        </div>
        <div className="tiny muted" style={{ textAlign: 'center' }}>Your class only sets your starting gear. Any character can craft any weapon and learn every skill branch.</div>
      </div>
    </div>
  );
}
