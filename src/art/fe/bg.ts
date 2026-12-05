// Battle backdrops in the GBA tactics style: 320x100 logical, layered for
// parallax, every layer tileable horizontally. Drawn at 2x on the stage.
import { K, type Pal } from './core.ts';
import { Bitmap } from './bitmap.ts';
import type { Biome } from '../../data/types.ts';

export const BG_W = 320;
export const BG_H = 100;
export const GROUND = 82; // logical ground line (stage GROUND_Y / 2)

export const TREE = [
  '..............kkkkkk..............',
  '..........kkkkGGggGGkkk...........',
  '........kkGGgGgGGgGGGGkk..........',
  '.......kGgGGgggGGgGGgGGGkkkk......',
  '......kGgggGGGggggGGgggGGGGGkk....',
  '.....kGGggggGGgggggGggggGGgGGGk...',
  '....kGGgggggGgggggGGgggggggGGGGk..',
  '...kGggggggGGggggGGgggggggggGgGk..',
  '...kGgggggGGgggggGgggggggggGGgGGk.',
  '..kGGgggggGGgggggGGgggggggGGgGGGk.',
  '..kGgggggGGGGgggGGGGgggggGGgggGGk.',
  '.kGGggggGGdGGGGGGGdGGGgGGGggggGGGk',
  '.kGgggGGGddGGGgGGGddGGGGGgggggGGGk',
  '.kGggGGGdddGgggggGdGGgGGgggggGGGdk',
  '.kGgGGGdddGGgggggGGdGgggggggggGGdk',
  '.kGGGddddGGggggggGGdGgggggggGGGddk',
  'kGGgGddGGGgggggggGddGGggggGGGGdddk',
  'kGgggGGGGggggggGGGdddGGGGGGdGddddk',
  'kGgggggGGgggggGGGddddddGGGddddddk.',
  'kGGgggGGGGgggGGdddddGGGGdddddDDdk.',
  '.kGGGGddGGGGGGddddGGggGGdddddDDk..',
  '.kdGGddddGGGdddddGGgggGGGddDDDDk..',
  '..kdddddddddddDDdGGGgGGdddDDDDk...',
  '..kDddddddddDDDDDdGGGGddDDDDDk....',
  '...kDDDddDDDDDDDDDddddDDDDDkk.....',
  '....kkDDDDDDDkkkDDDDDDDDkkk.......',
  '......kkkkkkk.kLlkkkkkkk..........',
  '..............kLlk................',
  '..............kLlLk...............',
  '.............kLLlLk...............',
  '.............kLLllk...............',
  '.............kLLllk...............',
  '............kmLLllk...............',
  '............kmLLlllk..............',
  '...........kmmLLllLLk.............',
  '..........kkkkkkkkkkkk............'
];
const treePal = (g: string, G: string, d: string, D: string, L = '#805030', l = '#a87040'): Pal => ({ k: K, g, G, d, D, L, l, m: '#503020' });
const PINE = [
  '.......kk',
  '......kGgk',
  '.....kGggk',
  '....kGgggGk',
  '.....kGGgk',
  '....kGgggGk',
  '...kGggggGGk',
  '....kkGGGkk',
  '...kGgggggGk',
  '..kGggggggGGk',
  '.kGGgggggGGGdk',
  '..kkGGGGGGdkk',
  '.kGgggggggGGdk',
  'kGggggggggGGddk',
  'kdGGGGGGGGGddDk',
  '.kkkkkLlkkkkkk',
  '......kLlk',
  '......kLlk',
  '......kkkk',
];
const ROCK = [
  '.......kkkk',
  '.....kkaaaAk',
  '....kaaaaaAAk',
  '...kaawaaaAAk',
  '..kaawaaaAAAAk',
  '..kaaaaaAAAAAk',
  '.kaaaaaAAAAAAAk',
  '.kaaaAAAAAAzAAk',
  'kaaAAAAAAAzzAAAk',
  'kAAAAAzAAAzAAAzk',
  'kkkkkkkkkkkkkkkk',
];
const SPIRE = [
  '....k',
  '...kak',
  '...kaAk',
  '..kaaAk',
  '..kaAAk',
  '.kaaAAk',
  '.kaaAzk',
  '.kaAAzk',
  'kaaAAzk',
  'kaAAzzk',
  'kaAAzzk',
  'kaAzzzk',
];
const STALACTITE = ['kkkkkkk', 'kaAAzzk', '.kaAzk', '.kaAzk', '..kAk', '..kAk', '...k'];
const MUSHROOM = ['..kkkk', '.kcCCck', 'kcCwCCck', 'kCCCCCCk', '.kkSSkk', '...kSk', '..kSSk', '..kkkk'];
const TORCH = ['..o', '.oOo', '.oOo', '.kOk', 'kbbbk', '.kbk', '.kbk', '.kk'];
const BANNER = ['kkkkkkk', 'kyyyyyk', 'krrrrrk', 'krryrrk', 'kryyyrk', 'krryrrk', 'krrrrrk', 'krrrrrk', 'krr.rrk', 'kr...rk', 'kk...kk'];
const ARCH = ['...kkkkk', '.kkqqqqqkk', 'kqqqqqqqqqk', 'kqqqqqqqqqk', 'kqqqqqqqqqk', 'kqqqqqqqqqk', 'kqqqqqqqqqk', 'kqqqqqqqqqk', 'kkkkkkkkkkk'];
const SKULL = ['.kkk', 'kwwwk', 'kkwkk', '.kwk', '..k'];
const CLOUD = ['......cccc', '....ccccccC..ccc', '..ccccccccccccccC', '.cccccccccccccccccC', 'ccccccccccccccccccC', 'CCccccccccccccccCC', '.CCCCCCCCCCCCCCC'];
const MOON = ['..kkkk', '.kwwwak', 'kwwwaaak', 'kwwaaaak', 'kwwaaAak', 'kwaaaaak', '.kaaaAk', '..kkkk'];
const BRICK = ['aaaaaaab', 'aaaaaaab', 'aaaaaaab', 'bbbbbbbb'];
const FLAG = ['aaaaaaaaaaab', 'aaaaaaaaaaab', 'aaaaaaaaaaab', 'aaaaaaaaaaab', 'aaaaaaaaaaab', 'bbbbbbbbbbbb'];
const GRASS_EDGE = ['aabaaaacaaabaaaa', 'abbaaacaaabbaaca', 'bbcbaccabbbcbacc', 'bcccbcccbcccbccc'];
const GRASS_FILL = ['bbbbcbbbbbbbcbbb', 'bbbbbbbcbbbbbbbb', 'bcbbbbbbbbcbbbbb', 'bbbbbbbbbbbbbbcb'];
const TUFT = ['.a..a.', '.ab.ab', 'abbabb'];

export interface BgLayers { sky: Bitmap; far: Bitmap; mid: Bitmap; near: Bitmap; ground: Bitmap }

function hash(i: number, s = 0) { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); }
/** Stamp across the width so it tiles (draws wrapped copies). */
function stampRow(b: Bitmap, rows: string[], pal: Pal, xs: Array<[number, number]>, flipOdd = false) {
  const w = Math.max(...rows.map((r) => r.length));
  xs.forEach(([x, y], i) => { const f = flipOdd && i % 2 === 1; b.grid(rows, pal, x, y, f); if (x + w > b.w) b.grid(rows, pal, x - b.w, y, f); if (x < 0) b.grid(rows, pal, x + b.w, y, f); });
}
function hills(b: Bitmap, base: number, amp: number, f1: number, col: string, top: string, seed: number) {
  for (let x = 0; x < b.w; x++) {
    const t = (x / b.w) * Math.PI * 2;
    const h = Math.round(base - amp * (0.6 * Math.sin(t * f1 + seed) + 0.4 * Math.sin(t * (f1 * 2 + 1) + seed * 2)));
    b.fill(x, h, 1, b.h - h, col); b.set(x, h, top);
  }
}
function grassGround(b: Bitmap, y: number, light: string, mid: string, dark: string) {
  b.tile(0, y, b.w, 4, GRASS_EDGE, { a: light, b: mid, c: dark });
  b.tile(0, y + 4, b.w, b.h - y - 4, GRASS_FILL, { b: mid, c: dark });
  for (let i = 0; i < 26; i++) b.grid(TUFT, { a: light, b: mid }, Math.floor(hash(i, 3) * b.w), y + 6 + Math.floor(hash(i, 4) * (b.h - y - 9)));
}
function stoneGround(b: Bitmap, y: number, a: string, bb: string, edge: string) {
  b.fill(0, y, b.w, 1, edge);
  b.tile(0, y + 1, b.w, b.h - y - 1, FLAG, { a, b: bb }, true);
}
const layers = (): BgLayers => ({ sky: new Bitmap(BG_W, BG_H), far: new Bitmap(BG_W, BG_H), mid: new Bitmap(BG_W, BG_H), near: new Bitmap(BG_W, BG_H), ground: new Bitmap(BG_W, BG_H) });

function forest(day: boolean, tint: 'green' | 'teal'): BgLayers {
  const L = layers();
  if (day) L.sky.ramp(0, 0, BG_W, 70, ['#6098e0', '#68a0e8', '#78b0f0', '#90c0f2', '#a8d0f6', '#c4e0f8']);
  else { L.sky.ramp(0, 0, BG_W, 70, ['#141030', '#1c1840', '#28245a', '#383470', '#4a4480']); for (let i = 0; i < 70; i++) L.sky.set(Math.floor(hash(i, 1) * BG_W), Math.floor(hash(i, 2) * 50), i % 6 ? '#9098d0' : '#ffffff'); L.sky.grid(MOON, { k: '#383470', w: '#fffff0', a: '#e0e0d0', A: '#b0b0a8' }, 240, 10); }
  if (day) [[30, 10], [150, 20], [250, 6]].forEach(([x, y]) => L.sky.grid(CLOUD, { c: '#ffffff', C: '#d8e8f8' }, x, y));
  const g = tint === 'green' ? treePal('#90d058', '#58a038', '#387830', '#205028') : treePal('#68c8a8', '#389888', '#246868', '#184448', '#584860', '#786880');
  hills(L.far, 52, 6, 2, day ? '#5c9450' : '#283c58', day ? '#78b068' : '#344c68', 1);
  const dark = day ? treePal('#5c9c48', '#3c7834', '#2c5c28', '#1c4020') : treePal('#2c5868', '#1c4050', '#143040', '#0c2030');
  stampRow(L.far, TREE, dark, Array.from({ length: 14 }, (_, i) => [i * 24 - 6, 26 + Math.floor(hash(i, 5) * 8)] as [number, number]));
  stampRow(L.mid, TREE, g, [[4, 34], [70, 38], [150, 33], [212, 37], [276, 35]], true);
  if (tint === 'teal') stampRow(L.near, MUSHROOM, { k: K, c: '#f8b0f0', C: '#c060d0', w: '#ffffff', S: '#e8e0d0' }, [[20, 74], [130, 76], [230, 73], [300, 75]]);
  else stampRow(L.near, PINE, g, [[40, 62], [200, 64]]);
  if (day) grassGround(L.ground, GROUND - 6, '#a0e068', '#70b848', '#4c8c38');
  else grassGround(L.ground, GROUND - 6, '#58b8a0', '#388878', '#246060');
  return L;
}

function cave(kind: 'goblin' | 'dungeon' | 'crypt'): BgLayers {
  const L = layers();
  const P = { goblin: { bg: ['#140c0a', '#20140e', '#2c1e14'], a: '#7a6048', A: '#4a3828', z: '#2e2218', fl: ['#6a5038', '#4a3828'], glow: '#f8a030' },
    dungeon: { bg: ['#0e0c14', '#16141e', '#201c2a'], a: '#6a6478', A: '#433e52', z: '#2a2636', fl: ['#585468', '#3a3648'], glow: '#f8b040' },
    crypt: { bg: ['#0a1012', '#10181c', '#182428'], a: '#5a7070', A: '#3a4c4c', z: '#243232', fl: ['#4a6060', '#304040'], glow: '#70f8c8' } }[kind];
  L.sky.ramp(0, 0, BG_W, BG_H, P.bg);
  const rp = { k: K, a: P.a, A: P.A, z: P.z, w: '#c8b8a0' };
  if (kind === 'goblin') {
    hills(L.far, 40, 10, 3, P.z, P.A, 2);
    stampRow(L.far, STALACTITE, rp, Array.from({ length: 12 }, (_, i) => [i * 27 + 5, 0] as [number, number]));
    stampRow(L.mid, ROCK, rp, [[10, 62], [110, 64], [210, 61], [280, 63]]);
    stampRow(L.mid, SPIRE, rp, [[70, 60], [170, 58], [250, 61]]);
  } else {
    // brick wall with arches/niches
    L.far.tile(0, 0, BG_W, 70, BRICK, { a: P.A, b: P.z }, true);
    for (let x = 0; x < BG_W; x += 64) L.far.grid(ARCH, { k: K, q: P.bg[0] }, x + 20, 30);
    if (kind === 'crypt') for (let x = 0; x < BG_W; x += 64) { L.far.grid(SKULL, { k: K, w: '#d8d0b8' }, x + 24, 40); L.far.grid(SKULL, { k: K, w: '#d8d0b8' }, x + 28, 44); }
    L.far.ramp(0, 60, BG_W, 12, [P.z, P.bg[2]]);
    stampRow(L.mid, kind === 'dungeon' ? BANNER : SKULL, { k: K, y: '#f8d860', r: '#a02830', w: '#d8d0b8' }, kind === 'dungeon' ? [[52, 18], [180, 18]] : [[100, 60], [260, 62]]);
  }
  stampRow(L.mid, TORCH, { k: K, o: P.glow, O: '#ffffd0', b: '#805030' }, [[36, 30], [116, 30], [196, 30], [276, 30]]);
  for (const x of [37, 117, 197, 277]) for (let r = 1; r < 10; r++) for (let a = 0; a < 20; a++) { const ang = (a / 20) * Math.PI * 2; L.mid.set(x + 1 + Math.round(Math.cos(ang) * r * 1.3), 31 + Math.round(Math.sin(ang) * r), P.glow + (r < 4 ? '30' : '14')); }
  stoneGround(L.ground, GROUND - 6, P.fl[0], P.fl[1], K);
  return L;
}

function castle(): BgLayers {
  const L = layers();
  L.sky.ramp(0, 0, BG_W, 70, ['#5a6a90', '#7a8aa8', '#a0a8b8', '#c8c0b0']);
  [[40, 12], [200, 22]].forEach(([x, y]) => L.sky.grid(CLOUD, { c: '#e8e8f0', C: '#b8b8c8' }, x, y));
  hills(L.far, 56, 5, 2, '#7a8090', '#8a90a0', 3);
  // battlements
  L.mid.tile(0, 34, BG_W, 40, BRICK, { a: '#8a8a98', b: '#5a5a68' }, true);
  for (let x = 0; x < BG_W; x += 16) L.mid.fill(x, 28, 10, 6, '#8a8a98'), L.mid.fill(x, 28, 10, 1, '#a8a8b8'), L.mid.fill(x + 10, 28, 6, 6, '#00000000');
  L.mid.fill(0, 34, BG_W, 1, '#a8a8b8');
  stampRow(L.mid, BANNER, { k: K, y: '#f8d860', r: '#2848a0' }, [[40, 38], [140, 38], [240, 38]]);
  stoneGround(L.ground, GROUND - 6, '#8a8a90', '#5a5a64', K);
  return L;
}

function citadel(): BgLayers {
  const L = layers();
  L.sky.ramp(0, 0, BG_W, 80, ['#1a0606', '#3a0a08', '#6a160c', '#a02a10', '#d04818']);
  const rp = { k: K, a: '#3a2028', A: '#24141a', z: '#140a0e', w: '#5a3038' };
  hills(L.far, 58, 8, 3, '#2a1014', '#3a1a1c', 4);
  stampRow(L.far, SPIRE, rp, Array.from({ length: 10 }, (_, i) => [i * 33 + 8, 46 + Math.floor(hash(i, 7) * 10)] as [number, number]));
  stampRow(L.mid, ROCK, rp, [[20, 64], [140, 66], [250, 63]]);
  // lava river glow
  L.mid.ramp(0, 74, BG_W, 4, ['#f86818', '#c03010']);
  for (let i = 0; i < 40; i++) L.mid.set(Math.floor(hash(i, 9) * BG_W), 74 + Math.floor(hash(i, 8) * 4), '#f8d048');
  stoneGround(L.ground, GROUND - 6, '#3a2a2e', '#24181c', '#f86818');
  return L;
}

export function battleLayers(biome: Biome): BgLayers {
  switch (biome) {
    case 'town': case 'woods': return forest(true, 'green');
    case 'mystic': return forest(false, 'teal');
    case 'goblin': return cave('goblin');
    case 'dungeon': return cave('dungeon');
    case 'crypt': return cave('crypt');
    case 'castle': return castle();
    case 'citadel': return citadel();
  }
}

/** FE-style battle platform for a biome, w wide. */
export function platform(biome: Biome, w: number): Bitmap {
  const b = new Bitmap(w, 14);
  const top = biome === 'town' || biome === 'woods' ? ['#78b450', '#5c9c40', '#88c060', '#2c5028'] : biome === 'mystic' ? ['#48a890', '#348070', '#68c8a8', '#1c4848'] : biome === 'citadel' ? ['#4a3438', '#34242a', '#6a4448', '#1a0e10'] : ['#8a8a98', '#6a6a78', '#a8a8b8', '#3a3a48'];
  const side = biome === 'citadel' ? ['#2a1a1e', '#1a0e12'] : biome === 'town' || biome === 'woods' || biome === 'mystic' ? ['#a07c50', '#7a5a38'] : ['#5a5a68', '#3a3a48'];
  const h = 5;
  for (let y = 0; y < 14; y++) {
    const inset = y < h ? Math.max(0, Math.round((h - y) * 1.6)) : Math.round((y - h) * 0.9);
    for (let x = inset; x < w - inset; x++) {
      let c: string;
      if (y < h) c = y === 0 || x === inset || x === w - inset - 1 ? top[3] : (x + y) % 7 === 0 ? top[2] : y < 2 ? top[0] : top[1];
      else c = y === 13 || x === inset || x === w - inset - 1 ? K : y === h ? '#3c3020' : (x * 3 + y) % 5 === 0 ? side[0] : y < 9 ? side[0] : side[1];
      b.set(x, y, c);
    }
  }
  return b;
}
