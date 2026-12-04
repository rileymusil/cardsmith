import { useEffect, useRef, useState } from 'react';
import { getSprite } from '../art/sprites';
import { useGame } from '../store/gameStore';
import { sfx } from '../audio/sound';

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
      <div className="panel row" style={{ width: 600, marginBottom: 12, alignItems: 'flex-start', gap: 8, minHeight: 74 }}>
        {dialog.sprite && <div className="inset"><SpriteImg k={dialog.sprite} size={48} scale={1.2} faceLeft={false} /></div>}
        <div className="col grow" style={{ gap: 3 }}>
          <div className="h3 gold-t">{dialog.speaker ?? dialog.title}</div>
          <div style={{ fontSize: 9, lineHeight: 1.35 }}>{line.slice(0, shown)}</div>
        </div>
        <div className="small muted" style={{ alignSelf: 'flex-end' }}>{i + 1}/{dialog.lines.length} ▶</div>
      </div>
    </div>
  );
}
