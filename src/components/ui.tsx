import { create } from 'zustand';
import type { CSSProperties, ReactNode } from 'react';
import { iconUrl } from '../art/icons';
import { CARDS } from '../data/cards';
import { itemInfo } from '../engine/gear';
import type { CardDef } from '../data/types';
import { STATION_NAMES } from '../data/recipes';

// ---------- stage coordinate helper ----------
export const stageMetrics = { scale: 1, left: 0, top: 0, right: 0, rotate: false };
export function toStage(clientX: number, clientY: number) {
  const m = stageMetrics;
  if (m.rotate) return { x: (clientY - m.top) / m.scale, y: (m.right - clientX) / m.scale };
  return { x: (clientX - m.left) / m.scale, y: (clientY - m.top) / m.scale };
}

// ---------- tooltip ----------
interface TipState { content: ReactNode | null; x: number; y: number; show: (c: ReactNode, e: { clientX: number; clientY: number }) => void; hide: () => void }
export const useTip = create<TipState>((set) => ({
  content: null, x: 0, y: 0,
  show: (content, e) => { const p = toStage(e.clientX, e.clientY); set({ content, x: p.x, y: p.y }); },
  hide: () => set({ content: null }),
}));

export function TooltipLayer() {
  const { content, x, y } = useTip();
  if (!content) return null;
  const left = Math.min(x + 8, 640 - 175);
  const top = y > 220 ? undefined : y + 10;
  const bottom = y > 220 ? 360 - y + 6 : undefined;
  return <div className="tooltip panel light" style={{ left, top, bottom }}>{content}</div>;
}

// Touch: press and hold to read a tooltip. The tap that ends a long press is swallowed
// so holding a card to read it never plays it.
let pressTimer = 0;
let swallowClickUntil = 0;
if (typeof window !== 'undefined') {
  window.addEventListener('click', (e) => { if (performance.now() < swallowClickUntil) { e.stopPropagation(); e.preventDefault(); } }, true);
  window.addEventListener('contextmenu', (e) => { if (matchMedia('(hover: none)').matches) e.preventDefault(); });
}
export function tipProps(content: () => ReactNode) {
  return {
    onMouseEnter: (e: React.MouseEvent) => useTip.getState().show(content(), e),
    onMouseMove: (e: React.MouseEvent) => useTip.getState().show(content(), e),
    onMouseLeave: () => useTip.getState().hide(),
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      const at = { clientX: e.clientX, clientY: e.clientY };
      clearTimeout(pressTimer);
      pressTimer = window.setTimeout(() => { useTip.getState().show(content(), at); swallowClickUntil = performance.now() + 600; }, 380);
    },
    onPointerUp: () => clearTimeout(pressTimer),
    onPointerCancel: () => clearTimeout(pressTimer),
  };
}

// ---------- basics ----------
export function Icon({ k, size = 16, style }: { k: string; size?: number; style?: CSSProperties }) {
  return <img className="px" src={iconUrl(k)} width={size} height={size} style={{ display: 'block', ...style }} alt="" draggable={false} />;
}

export function Bar({ value, max, color, label, width = 80, height = 7 }: { value: number; max: number; color: string; label?: string; width?: number | string; height?: number }) {
  const pct = Math.max(0, Math.min(1, max ? value / max : 0));
  return (
    <div className="bar" style={{ width, height }}>
      <i style={{ width: `${pct * 100}%`, background: color, boxShadow: `inset 0 1px 0 #ffffff55, inset 0 -1px 0 #00000044` }} />
      {label !== undefined && <span style={{ lineHeight: `${height}px` }}>{label}</span>}
    </div>
  );
}

export function Modal({ title, icon, onClose, children, width = 560, height }: { title: string; icon?: string; onClose: () => void; children: ReactNode; width?: number; height?: number }) {
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="panel modal" style={{ width, height }}>
        <div className="modal-head">
          {icon && <Icon k={icon} />}
          <div className="h2">{title}</div>
        </div>
        <button className="btn small close-x red" onClick={onClose}>X</button>
        {children}
      </div>
    </div>
  );
}

// ---------- items ----------
export function ItemTip({ k, extra }: { k: string; extra?: ReactNode }) {
  const info = itemInfo(k);
  const color = { common: '#f2ead8', uncommon: '#7fb0ff', rare: '#d0a0ff', legendary: '#ffc060' }[info.rarity];
  return (
    <div className="col" style={{ gap: 2 }}>
      <div className="row"><Icon k={info.icon} /><b style={{ color }}>{info.name}</b></div>
      <div className="muted tiny" style={{ textTransform: 'uppercase' }}>{info.kind}{info.weapon ? ` · ${info.weapon.physicalType}${info.weapon.element ? ' + ' + info.weapon.element : ''}` : ''}{info.armor ? ` · ${info.armor.slot}${info.armor.weight ? ' · ' + info.armor.weight : ''}` : ''}</div>
      {info.weapon && (
        <div className="small">
          {info.weapon.energyCost} Energy · {info.weapon.baseDamage + info.weapon.flatDamage} dmg{info.weapon.qteHits > 1 ? ` ×${info.weapon.qteHits}` : ''} · {info.weapon.maxDurability} Dur
        </div>
      )}
      <div className="small">{info.description}</div>
      {(info.weapon?.boundCardIds.length || info.armor?.boundCardIds.length) ? (
        <div className="small" style={{ color: '#ffe08a' }}>Adds: {(info.weapon?.boundCardIds ?? info.armor?.boundCardIds ?? []).map((c) => CARDS[c]?.name).join(', ')}</div>
      ) : null}
      {info.armor?.passive && <div className="small good-t">{Object.entries(info.armor.passive).map(([k2, v]) => `+${v} ${statLabel(k2)}`).join(', ')}</div>}
      {info.item?.food && <div className="small good-t">Heals {info.item.food.healPct ? `${info.item.food.healPct * 100}%` : info.item.food.heal} · Fullness +{info.item.food.fullness}%</div>}
      {info.item?.potion && <div className="small" style={{ color: '#ffc93a' }}>Combat: costs {info.item.potion.energyCost} Energy</div>}
      <div className="tiny muted">Value {info.value}g</div>
      {extra}
    </div>
  );
}

export function statLabel(k: string) {
  return ({ maxEnergy: 'Max Energy', energyRegen: 'Energy Regen', maxMana: 'Max Mana', maxHp: 'Max HP', vit: 'VIT', mgt: 'MGT', prc: 'PRC', arc: 'ARC', res: 'RES', perfectZonePct: '% Perfect zone', weaponDamagePct: '% Weapon dmg', blockFlat: 'Block', drawBonus: 'Draw', lootBonusPct: '% Loot', scouting: 'Scouting', goldFindPct: '% Gold', startBlock: 'Starting Block', durabilityLossMult: 'Durability loss' } as Record<string, string>)[k] ?? k;
}

export function ItemSlot({ k, qty, onClick, selected, size = 22, extraTip, dim }: { k: string; qty?: number; onClick?: () => void; selected?: boolean; size?: number; extraTip?: ReactNode; dim?: boolean }) {
  const info = itemInfo(k);
  return (
    <div className={`slot rar-${info.rarity} ${selected ? 'sel' : ''}`} style={{ width: size, height: size, opacity: dim ? 0.45 : 1 }} onClick={onClick} {...tipProps(() => <ItemTip k={k} extra={extraTip} />)}>
      <Icon k={info.icon} />
      {qty !== undefined && qty > 1 && <span className="qty">{qty}</span>}
    </div>
  );
}

// ---------- cards ----------
export function CardView({ id, gear, playable = true, selected, peek, onClick, style, cost }: { id: string; gear?: boolean; playable?: boolean; selected?: boolean; peek?: boolean; onClick?: () => void; style?: CSSProperties; cost?: number }) {
  const def: CardDef | undefined = CARDS[id];
  if (!def) return null;
  return (
    <div className={`card ${def.category} ${gear ? 'gear' : ''} ${def.rarity === 'legendary' ? 'legendary' : ''} ${playable ? '' : 'unplayable'} ${selected ? 'selected' : ''} ${peek ? 'peek' : ''}`} onClick={onClick} style={style}>
      {!def.unplayable && <div className="cost"><b>{cost ?? def.manaCost}</b></div>}
      <div className="name">{def.name}</div>
      <div className="art"><Icon k={def.icon} size={24} /></div>
      <div className="desc">{def.description}</div>
      <div className="ctype">{def.category}{def.source === 'gear' ? ' · gear' : def.source === 'boss' ? ' · boss' : def.source === 'skill_tree' ? ' · skill' : ''}</div>
    </div>
  );
}

export function GoldLabel({ n, currency }: { n: number; currency?: string }) {
  if (currency) {
    const info = itemInfo(currency);
    return <span className="row" style={{ gap: 2 }}><Icon k={info.icon} size={12} /><span className="mono">{n}</span></span>;
  }
  return <span className="row gold-t" style={{ gap: 2 }}><Icon k="coin" size={12} /><span className="mono">{n}</span></span>;
}

export function stationLabel(s: string) {
  return STATION_NAMES[s] ?? s;
}

// ---------- fullscreen (Android / desktop; iPhone uses Add to Home Screen) ----------
export const canFullscreen = typeof document !== 'undefined' && !!document.fullscreenEnabled;
export async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) { await document.exitFullscreen(); return; }
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    await o.lock?.('landscape').catch(() => {});
  } catch { /* not allowed here */ }
}
export const isTouch = typeof window !== 'undefined' && !!window.matchMedia?.('(hover: none) and (pointer: coarse)').matches;
