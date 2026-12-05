// Settlement scenes in the GBA tactics style (320x180 logical, drawn at 2x).
import { K } from './core.ts';
import { Bitmap } from './bitmap.ts';
import { TREE } from './bg.ts';

export const SC_W = 320, SC_H = 180;
export type SceneKind = 'village' | 'castle_town' | 'fairy' | 'gnome' | 'witch' | 'goblin' | 'wild';
export interface SceneSpot { id: string; x: number; y: number; w: number; h: number; sign?: { x: number; y: number } }

const SHINGLE = ['kaaaaaaa', 'kaaaaaab', 'kbaaaabb', 'kbbbbbbc', 'cccccccc'];
const STONE = ['abbbbbcabbbc', 'abbbbbcabbbc', 'bbbbbccbbbcc', 'cccccccccccc', 'abbcabbbbbbc', 'abbcabbbbbbc', 'bbccbbbbbbcc', 'cccccccccccc'];
const PLASTER = ['aaaaaaaaaaaa', 'aaaaaaaaabaa', 'aaaaaaaaaaaa', 'aabaaaaaaaaa', 'aaaaaaaaaaaa', 'aaaaaabaaaaa'];
const GRASS = ['aabaaaacaaabaaaa', 'abbaaacaaabbaaca', 'bbcbaccabbbcbacc', 'bcccbcccbcccbccc'];
const GRASSFILL = ['bbbbcbbbbbbbcbbb', 'bbbbbbbcbbbbbbbb', 'bcbbbbbbbbcbbbbb', 'bbbbbbbbbbbbbbcb'];
const WINDOW = ['kkkkkkkk', 'kLLLLLLk', 'kLyykyyk', 'kLYokYok', 'kkkkkkkk', 'kLyykyyk', 'kLYokYok', 'kmmmmmmk', 'kkkkkkkk'];
const DOOR = ['..kkkkkk..', '.kLLllLLk.', 'kLLmllmLLk', 'kLLmllmLLk', 'kLLmllmLLk', 'kLLmkkmLLk', 'kLLmllmLLk', 'kLLmlyymLk', 'kLLmllmLLk', 'kLLmllmLLk', 'kLLmllmLLk', 'kLLmllmLLk', 'kLLmmmmLLk', 'kkkkkkkkkk'];
const WOOD = { k: K, L: '#905830', l: '#b07040', m: '#603820', y: '#f8e080', Y: '#f0b040', o: '#c07020' };
const CLOUD = ['......cccc', '....ccccccC..ccc', '..ccccccccccccccC', '.cccccccccccccccccC', 'ccccccccccccccccccC', 'CCccccccccccccccCC', '.CCCCCCCCCCCCCCC'];
const LANTERN = ['.kk', 'kyyk', 'kYYk', '.kk', '.kL', '.kL', '.kL', '.kL', '.kL', '.kL', 'kLLk'];
const ANVIL = ['kkkkkkkkk', 'kaaaaaaAk', '.kkaaAkk', '..kaaAk', '.kkkkkkk', 'kAAAAAAAk'];
const MUSHCAP = ['....kkkkkk', '..kkrrrrrrkk', '.krrwrrrrwrrk', 'krrrrrrrrrrrk', 'krwrrrrrrwrRk', 'kRRRRRRRRRRRk', '.kkkkkkkkkkk'];
const TENT_FLAG = ['k', 'kgg', 'kggg', 'kgg', 'k', 'k'];

function hash(i: number, s = 0) { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); }

function cottage(b: Bitmap, x: number, base: number, w: number, h: number, roof: [string, string, string, string], wall: 'plaster' | 'stone', chimney: boolean) {
  const roofTop = base - h, eave = base - Math.round(h * 0.52);
  if (chimney) { b.fill(x + w - 16, roofTop - 2, 8, eave - roofTop, K); b.tile(x + w - 15, roofTop - 1, 6, eave - roofTop - 2, STONE, { a: '#b0a8a0', b: '#888090', c: '#585068' }); b.fill(x + w - 17, roofTop - 3, 10, 2, K); b.fill(x + w - 16, roofTop - 2, 8, 1, '#a09898'); }
  // roof trapezoid
  for (let y = roofTop; y <= eave; y++) {
    const t = (y - roofTop) / Math.max(1, eave - roofTop);
    const half = Math.round(w * 0.28 + t * (w * 0.5 + 3));
    const cx = x + w / 2, x0 = Math.round(cx - half), x1 = Math.round(cx + half);
    b.fill(x0, y, x1 - x0, 1, K);
    if (y > roofTop && y < eave) for (let xx = x0 + 1; xx < x1 - 1; xx++) {
      const ty = (y - roofTop) % 5, tx = (xx + (Math.floor((y - roofTop) / 5) % 2) * 4) % 8;
      const ch = SHINGLE[ty][tx];
      b.set(xx, y, ch === 'k' ? roof[2] : ch === 'a' ? roof[0] : ch === 'b' ? roof[1] : roof[2]);
    }
  }
  b.fill(Math.round(x + w / 2 - w * 0.28) + 1, roofTop + 1, Math.round(w * 0.56) - 2, 1, roof[3]);
  b.fill(x - 2, eave + 1, w + 4, 2, '#5a4048');
  // walls
  const wy = eave + 1, wh = base - wy;
  b.fill(x, wy, w, wh, K);
  if (wall === 'plaster') {
    b.tile(x + 1, wy, w - 2, wh - 6, PLASTER, { a: '#f0e0c0', b: '#d8c8a8' });
    b.ramp(x + 1, wy, w - 2, 3, ['#b8a088', '#d8c8a8']);
    const beam = (bx: number, by: number, bw: number, bh: number) => { b.fill(bx, by, bw, bh, '#603820'); b.fill(bx, by, 1, bh, '#905830'); };
    beam(x + 1, wy + 3, w - 2, 2); [x + 1, x + w - 3].forEach((bx) => beam(bx, wy + 3, 2, wh - 8));
  } else {
    b.tile(x + 1, wy, w - 2, wh - 1, STONE, { a: '#a8a0a0', b: '#807888', c: '#504860' });
  }
  b.tile(x + 1, base - 6, w - 2, 5, STONE, { a: '#a8a0a0', b: '#807888', c: '#504860' });
  b.grid(DOOR, WOOD, Math.round(x + w / 2 - 5), base - 14);
  if (w >= 44) { b.grid(WINDOW, WOOD, x + 5, wy + 8); b.grid(WINDOW, WOOD, x + w - 13, wy + 8); }
  return { signX: Math.round(x + w / 2 - 9), signY: roofTop + Math.round((eave - roofTop) * 0.45) };
}

function sign(b: Bitmap, x: number, y: number) { b.fill(x, y, 18, 18, K); b.fill(x + 1, y + 1, 16, 16, '#905830'); b.fill(x + 2, y + 2, 14, 14, '#e8d0a0'); }

function sky(b: Bitmap, night: boolean, castle: boolean) {
  if (night) { b.ramp(0, 0, SC_W, 120, ['#141030', '#1c1840', '#28245a', '#383470', '#4a4480']); for (let i = 0; i < 90; i++) b.set(Math.floor(hash(i, 1) * SC_W), Math.floor(hash(i, 2) * 80), i % 6 ? '#9098d0' : '#ffffff'); }
  else b.ramp(0, 0, SC_W, 120, castle ? ['#5880c8', '#6890d0', '#80a4d8', '#a0bce0', '#c8d4e0', '#e8dcc8'] : ['#6098e0', '#68a0e8', '#70a8ec', '#80b4f0', '#90c0f2', '#a0ccf4', '#b4d8f6', '#c8e4f8']);
  if (!night) [[20, 14], [130, 26], [236, 10]].forEach(([x, y]) => b.grid(CLOUD, { c: '#ffffff', C: '#d0e0f0' }, x, y));
}
function hills(b: Bitmap, night: boolean) {
  for (let x = 0; x < SC_W; x++) { const h = Math.round(92 - 10 * Math.sin(x / 37) - 6 * Math.sin(x / 13 + 1)); b.fill(x, h, 1, SC_H - h, night ? '#283c58' : '#88b8a0'); b.set(x, h, night ? '#344c68' : '#a8d0b8'); }
  for (let x = 0; x < SC_W; x++) { const h = Math.round(108 - 8 * Math.sin(x / 29 + 2) - 4 * Math.sin(x / 9)); b.fill(x, h, 1, SC_H - h, night ? '#1c3040' : '#5c9860'); b.set(x, h, night ? '#284050' : '#78b070'); }
}

export function buildScene(kind: SceneKind, facilities: string[]): { bmp: Bitmap; spots: SceneSpot[] } {
  const b = new Bitmap(SC_W, SC_H);
  const night = kind === 'fairy' || kind === 'witch' || kind === 'goblin';
  sky(b, night, kind === 'castle_town');
  hills(b, night);
  if (kind === 'castle_town') {
    const cx = 160, wall = { a: '#a8a8b8', b: '#80808f', c: '#585868' };
    b.fill(cx - 46, 52, 92, 70, K); b.tile(cx - 45, 53, 90, 68, STONE, wall);
    for (let i = 0; i < 90; i += 8) { b.fill(cx - 46 + i, 47, 6, 6, K); b.fill(cx - 45 + i, 48, 4, 5, '#a8a8b8'); }
    for (const tx of [cx - 58, cx + 44]) { b.fill(tx, 36, 16, 86, K); b.tile(tx + 1, 37, 14, 84, STONE, wall); for (let y = 0; y < 14; y++) b.fill(tx - 2 + Math.floor(y / 2), 22 + y, 20 - Math.floor(y / 2) * 2, 1, y === 13 ? K : '#3850a0'); b.fill(tx + 6, 50, 4, 6, '#f8d860'); }
    b.fill(cx - 10, 24, 20, 98, K); b.tile(cx - 9, 25, 18, 96, STONE, wall);
    for (let y = 0; y < 18; y++) b.fill(cx - 12 + Math.floor(y / 1.6), 6 + y, 24 - Math.floor(y / 1.6) * 2, 1, y === 17 ? K : '#3850a0');
    b.fill(cx, 0, 1, 7, '#503020'); b.fill(cx + 1, 1, 6, 3, '#c03a3a');
    b.fill(cx - 6, 102, 12, 20, K); b.fill(cx - 5, 103, 10, 19, '#402818');
  }
  // ground
  const gy = 128;
  const gp = night ? { a: '#58a080', b: '#386858', c: '#264c40' } : { a: '#a0e068', b: '#70b848', c: '#4c8c38' };
  b.tile(0, gy, SC_W, 4, GRASS, gp);
  b.tile(0, gy + 4, SC_W, SC_H - gy - 4, GRASSFILL, gp);
  const pc = kind === 'goblin' ? ['#6a5038', '#4a3828'] : kind === 'castle_town' ? ['#b0a8a0', '#888088'] : ['#d8b078', '#b88858'];
  b.ramp(0, 150, SC_W, 12, pc); b.fill(0, 149, SC_W, 1, gp.c); b.fill(0, 162, SC_W, 1, '#00000040');

  const spots: SceneSpot[] = [];
  const n = Math.max(1, facilities.length);
  const slotW = Math.floor((SC_W - 16) / n);
  const roofs: Record<string, [string, string, string, string]> = {
    tavern: ['#d85840', '#a83830', '#702028', '#f08060'], forge: ['#686878', '#484858', '#2c2c3c', '#8888a0'], master_forge: ['#686878', '#484858', '#2c2c3c', '#8888a0'],
    apothecary: ['#58a858', '#3c7c40', '#245028', '#80c878'], scribe: ['#5878c8', '#384c98', '#202c60', '#80a0e8'], royal_court: ['#5878c8', '#384c98', '#202c60', '#80a0e8'],
    bank: ['#b08850', '#886030', '#5c4020', '#d0a870'],
  };
  facilities.forEach((f, i) => {
    const w = Math.min(68, slotW - 8);
    const x = 8 + i * slotW + Math.round((slotW - w) / 2);
    const base = gy + 12;
    const h = 52 + (i % 2) * 6 + (f === 'tavern' ? 6 : 0);
    let signPos = { x: x + Math.round(w / 2) - 9, y: base - h + 6 };
    if (kind === 'fairy') {
      const caps = [['#e05898', '#a03068'], ['#9058e0', '#6030a8'], ['#5890e0', '#3060a8'], ['#e09058', '#a86030']][i % 4];
      b.fill(x + Math.round(w * 0.25), base - 30, Math.round(w * 0.5), 30, K); b.fill(x + Math.round(w * 0.25) + 1, base - 29, Math.round(w * 0.5) - 2, 29, '#f0e4cf');
      b.grid(DOOR.slice(4), WOOD, Math.round(x + w / 2 - 5), base - 10);
      const capW = Math.round(w * 0.9), cx = x + Math.round((w - capW) / 2);
      for (let y = 0; y < 22; y++) { const half = Math.round((capW / 2) * Math.sqrt(1 - ((21 - y) / 22) ** 2)); b.fill(cx + capW / 2 - half, base - 52 + y, half * 2, 1, y === 21 || y === 0 ? K : y > 16 ? caps[1] : caps[0]); b.set(cx + capW / 2 - half, base - 52 + y, K); b.set(cx + capW / 2 + half - 1, base - 52 + y, K); }
      for (let k = 0; k < 5; k++) b.fill(cx + 6 + k * Math.round(capW / 6), base - 46 + (k % 2) * 4, 3, 2, '#ffffff');
      signPos = { x: x + Math.round(w / 2) - 9, y: base - 74 };
    } else if (kind === 'gnome' && f !== 'bank' && f !== 'tavern') {
      for (let y = 0; y < 26; y++) { const half = Math.round((w / 2 + 4) * Math.sqrt(1 - ((25 - y) / 26) ** 2)); b.fill(x + w / 2 - half, base - 26 + y, half * 2, 1, y < 2 ? '#88c060' : '#5c9c40'); }
      for (let y = 0; y < 16; y++) { const half = Math.round(8 * Math.sqrt(1 - ((15 - y) / 16) ** 2)); b.fill(x + w / 2 - half - 1, base - 16 + y, half * 2 + 2, 1, K); b.fill(x + w / 2 - half, base - 15 + y, half * 2, 1, ['#3a6aa0', '#a03a3a', '#3aa06a'][i % 3]); }
      b.set(Math.round(x + w / 2 + 3), base - 7, '#f8d860');
      signPos = { x: x + Math.round(w / 2) - 9, y: base - 46 };
    } else if (kind === 'goblin') {
      const c = [['#8a6a40', '#5a4428'], ['#7a7a40', '#4a4a28'], ['#6a5038', '#40301c']][i % 3];
      for (let y = 0; y < h - 6; y++) { const half = Math.round((w / 2) * (y / (h - 6))); b.fill(x + w / 2 - half, base - h + 6 + y, half * 2 + 1, 1, y === h - 7 ? K : half > w * 0.25 ? c[1] : c[0]); b.set(x + w / 2 - half, base - h + 6 + y, K); b.set(x + w / 2 + half, base - h + 6 + y, K); }
      for (let y = 0; y < 18; y++) { const half = Math.round(7 * (y / 18)); b.fill(x + w / 2 - half, base - 18 + y, half * 2 + 1, 1, '#1a1210'); }
      b.grid(TENT_FLAG, { k: '#503020', g: '#b6ff3a' }, Math.round(x + w / 2), base - h);
      signPos = { x: x + Math.round(w / 2) - 9, y: base - h + 18 };
    } else if (kind === 'witch') {
      cottage(b, x, base, w, h, ['#3c5040', '#2c3c30', '#1c2820', '#506850'], 'stone', true);
      signPos = { x: x + Math.round(w / 2) - 9, y: base - h + 10 };
      b.fill(x + w - 4, base - 8, 14, 8, K); b.fill(x + w - 3, base - 7, 12, 6, '#2a2a3a'); b.fill(x + w - 2, base - 8, 10, 2, '#6aff6a');
    } else {
      const s = cottage(b, x, base, w, h, roofs[f] ?? ['#c09060', '#906838', '#604020', '#e0b080'], f === 'forge' || f === 'master_forge' || kind === 'castle_town' ? 'stone' : 'plaster', f === 'forge' || f === 'master_forge' || f === 'tavern');
      signPos = { x: s.signX, y: s.signY };
      if (f === 'forge' || f === 'master_forge') b.grid(ANVIL, { k: K, a: '#a0a8b8', A: '#585868' }, x + w + 1, base - 6);
    }
    sign(b, signPos.x, signPos.y);
    spots.push({ id: f, x: (x - 3) * 2, y: (base - h - 6) * 2, w: (w + 6) * 2, h: (h + 6) * 2, sign: { x: signPos.x + 1, y: signPos.y + 1 } });
  });
  // props: lanterns and a couple of trees at the edges
  for (let x = 14; x < SC_W; x += 76) b.grid(LANTERN, { k: K, y: '#f8e080', Y: '#f0b040', L: '#503020' }, x, 141);
  if (kind === 'wild') { b.grid(TREE, { k: K, g: '#90d058', G: '#58a038', d: '#387830', D: '#205028', L: '#805030', l: '#a87040', m: '#503020' }, 40, 100); b.grid(TREE, { k: K, g: '#90d058', G: '#58a038', d: '#387830', D: '#205028', L: '#805030', l: '#a87040', m: '#503020' }, 230, 102); }
  if (kind === 'fairy') b.grid(MUSHCAP, { k: K, r: '#f8b0f0', R: '#c060d0', w: '#ffffff' }, 300, 150);
  return { bmp: b, spots };
}
