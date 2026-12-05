import { useEffect, useRef, useState } from 'react';
import { getSprite, getBust, hasBust } from '../art/sprites';
import { useGame } from '../store/gameStore';
import { sfx } from '../audio/sound';

function Portrait({ k }: { k: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    const g = ctx.createLinearGradient(0, 0, 0, 72);
    g.addColorStop(0, '#88b8e8'); g.addColorStop(1, '#d8ecf8');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 72, 72);
    if (hasBust(k)) ctx.drawImage(getBust(k, 3), 0, 0);
    else { const img = getSprite(k, 0, false); const s = img.width > 80 ? 72 / img.width : 72 / 80; const w = Math.floor(img.width * s / 2) * 2; ctx.drawImage(img, (72 - w) / 2, 72 - w, w, w); }
  }, [k]);
  return <canvas ref={ref} width={72} height={72} className="portrait" />;
}

function SpriteImg({ k, size = 48, scale = 1, faceLeft = false }: { k: string; size?: number; scale?: number; faceLeft?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, c.width, c.height);
    const img = getSprite(k, 0, faceLeft);
    ctx.drawImage(img, 0, 0, img.width, img.height, 0, 0, c.width, c.height);
  }, [k, faceLeft]);
  return <canvas ref={ref} width={size} height={size} style={{ width: size * scale, height: size * scale }} />;
}

export { SpriteImg };

export function DialogBox() {
  const dialog = useGame((s) => s.dialog);
  const setDialog = useGame((s) => s.setDialog);
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(0);
  useEffect(() => { setI(0); setShown(0); }, [dialog]);
  const line = dialog?.lines[i] ?? '';
  useEffect(() => {
    if (!dialog) return;
    if (shown >= line.length) return;
    const t = setTimeout(() => { setShown((n) => Math.min(line.length, n + 2)); if (shown % 6 === 0) sfx('qteTick'); }, 16);
    return () => clearTimeout(t);
  }, [dialog, shown, line]);
  if (!dialog) return null;
  const next = () => {
    if (shown < line.length) { setShown(line.length); return; }
    if (i + 1 < dialog.lines.length) { setI(i + 1); setShown(0); }
    else setDialog(null);
  };
  return (
    <div className="overlay" style={{ alignItems: 'flex-end', background: '#07050b88', zIndex: 60 }} onClick={next}>
      <div className="row" style={{ width: 600, marginBottom: 12, alignItems: 'flex-end', gap: 6 }}>
        {dialog.sprite && <div className="portrait-frame"><Portrait k={dialog.sprite} /></div>}
        <div className="talk grow" style={{ minHeight: 70 }}>
          <div className="talk-name">{dialog.speaker ?? dialog.title}</div>
          <div style={{ fontSize: 9, lineHeight: 1.4 }}>{line.slice(0, shown)}</div>
          <div className="talk-more">{i + 1}/{dialog.lines.length} ▼</div>
        </div>
      </div>
    </div>
  );
}
