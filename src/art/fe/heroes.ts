// Player battle sprites in the GBA tactics style: ~36px humans, one shared
// skeleton per class, palette-swapped armour and overlay weapons/helms/shields.
import { K, compose, ramp, type Pal } from './core.ts';

// Palette slots: k outline | s S d skin | h H j hair | r R q tunic | w a A steel
// y Y gold | b B leather | p P trousers | e E gem/element | m M tome cover
export const BASE: string[] = [
  '',
  '',
  '...............kkkk.kk',
  '..............khhhhkhhk',
  '.............khhHhhhhhhk',
  '.............kHHHhHHhHHk',
  '............kjHHjHssHsHk',
  '............kjjHsskssksk',
  '............kjjdSskssksk',
  '.............kjdSsssssk',
  '..............kkdSSddk',
  '.............kkkkkddkkkk',
  '............kaawkRrrRkaak',
  '...........kawaAkrrrRRkaAk',
  '...........kaaAkRrrrRRqkAk',
  '...........kAAkqRRrRRRqkAk',
  '...........kkkkqRRRRRRqkkk',
  '...........kSkqqRRRRRqqkRk',
  '...........kSkqqRRRRRqqkRk',
  '...........kdkkBBByyBBBkSk',
  '...........kkkqBBByYBBqkSk',
  '.............kqRRRRRRRqkdk',
  '.............kqRRqkqRRqkk',
  '.............kkPpk.kPpkk',
  '..............kPpk.kPpk',
  '..............kPpk.kPpk',
  '..............kPpk.kPppk',
  '..............kPpk.kPppk',
  '..............kPppk.kPpk',
  '..............kPPpk.kPpk',
  '..............kPPpk.kPPpk',
  '..............kPPpk.kPPpk',
  '..............kbbbk.kbbbk',
  '..............kbbbk.kbbbk',
  '..............kbbbk.kbbbbk',
  '.............kbbbbk.kbbbbk',
  '.............kBbbbk.kBbbbbk',
  '.............kkkkkk.kkkkkkk',
  '',
  '',
];

// Ranger: ponytail behind the head.
const PONYTAIL = ['...k', '..khk', '.khHk', '.khHk', 'khHjk', 'khjk', 'kHjk', 'kjk', '.k'];
// Mage: long locks framing the face.
const LOCKS_BACK = ['..k', '.khk', 'khHk', 'kHHk', 'kHjk', 'kHjk', 'kjjk', 'kjk', 'kk'];
const MAGE_ROBE = [
  '.............kqRRRRRRRqkdk',
  '.............kqRRRrRRRqkk',
  '.............kqRRRrRRRRqk',
  '.............kqRRRrRRRRqk',
  '............kqRRRrRRRRRqk',
  '............kqRRRrRRRRRqk',
  '............kqRRrRRRRRRqk',
  '............kqRRrRRRRRRqqk',
  '...........kqRRRrRRRRRRqqk',
  '...........kqRRrRRRRRRRqqk',
  '...........kqRRrRRRRRRRqqk',
  '...........kqRRrRRRRRRRqqk',
  '...........kqqRrRRRRRRqqqk',
  '...........kyyyyyyyyyyyyyk',
  '...........kkqqqqqqqqqqqkk',
  '............kkbbkkkkbbkk',
  '............kkkkk..kkkk',
];

// Fist drawn over a held weapon so the grip reads.
const FIST = ['kSSk', 'kdSk', '.kk'];

interface Overlay { rows: string[]; x: number; y: number; fist?: boolean; under?: boolean }

const W: Record<string, Overlay> = {
  none: { x: 0, y: 0, rows: [] },
  sword: { x: 23, y: 22, rows: ['kkyk..kk', 'kyYykkyk', '.kkbykk', '...kwak', '...kwak', '....kwak', '....kwak', '.....kwak', '.....kwak', '......kwak', '......kAak', '.......kAk', '........k'] },
  sword_steel: { x: 23, y: 22, rows: ['kkyk...kk', 'kyYykkkyk', '.kkbbykk', '...kkwak', '....kwak', '....kwwak', '.....kwak', '.....kwwak', '......kwak', '......kwwak', '.......kwak', '.......kAak', '........kAk', '........kk'] },
  greatsword: { x: 21, y: 19, fist: true, rows: ['...kk', '..kbbk', '..kbbk.kk', 'kkkyyykkyk', 'kyYYYyyyYk', '.kkkkwaAkk', '....kwwaAk', '....kwwaAk', '.....kwaAk', '.....kwwaAk', '.....kwwaAk', '......kwaAk', '......kwwaAk', '......kwwaAk', '.......kwaAk', '.......kwaAk', '........kAk', '........kk'] },
  dagger: { x: 23, y: 22, rows: ['kkyk', 'kyykk', '.kkwak', '...kwak', '....kAk', '.....k'] },
  rapier: { x: 23, y: 20, fist: true, rows: ['..kkk', '.kyyyk', 'kykkyk', 'kyYbyk', '.kkkwk', '....kwk', '....kwk', '.....kwk', '.....kwk', '......kwk', '......kwk', '.......kwk', '.......kAk', '........k'] },
  axe: { x: 22, y: 9, fist: true, rows: ['.....kkkk', '....kwaaAk', '...kwaaAAAk', '...kaakAAAk', '....kkbkAk', '.....kbkk', '....kbk', '....kbk', '...kbk', '...kbk', '..kbk', '..kbk', '..kBk', '..kk'] },
  mace: { x: 22, y: 10, fist: true, rows: ['...k.k', '..kAkAk', '.kwaaAAk', 'kAwaaAAAk', '.kaaAAAk', '..kkbkk', '...kbk', '...kbk', '..kbk', '..kbk', '..kbk', '..kBk', '..kk'] },
  mace_gold: { x: 22, y: 10, fist: true, rows: ['...k.k', '..kYkYk', '.kyyyYYk', 'kYyyyYYYk', '.kyyYYYk', '..kkbkk', '...kbk', '...kbk', '..kbk', '..kbk', '..kbk', '..kBk', '..kk'] },
  hammer: { x: 20, y: 10, fist: true, rows: ['.kkkkkkk', 'kwaaaaAAk', 'kaaaaaAAk', 'kAAAAAAAk', '.kkkbkkk', '....kbk', '....kbk', '....kbk', '....kbk', '....kbk', '....kbk', '....kBk', '....kk'] },
  bow: { x: 19, y: 10, fist: true, under: false, rows: ['...kk', '..kbbk', '..kwkbk', '..kw.kbk', '..kw..kbk', '..kw..kbk', '..kw...kbk', '..kw...kbk', '..kw...kbk', '..kw...kbk', '..kw...kbk', '..kw...kbk', '..kw...kbk', '..kw...kbk', '..kw..kbk', '..kw..kbk', '..kw.kbk', '..kwkbk', '..kbbk', '...kk'] },
  crossbow: { x: 21, y: 19, fist: true, rows: ['.......k', '......kAk', 'kkkkkkkAkkk', 'kbbbbbbAbbwk', 'kBkkkkkAkkkk', '.k....kAk', '.......k'] },
  staff: { x: 23, y: 3, fist: true, rows: ['.kkk', 'kbbbk', 'kbBbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kBk', '.kBk', '.kBk', '.kBk', '.kBk', '..k'] },
  staff_gem: { x: 23, y: 1, fist: true, rows: ['..k', '.kek', 'keEEk', 'kEeEk', '.kEk', 'kbbbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kBk', '.kBk', '.kBk', '.kBk', '.kBk', '..k'] },
  wand: { x: 23, y: 13, fist: true, rows: ['....kk', '...keek', '...kek', '..kbk', '..kbk', '.kbk', '.kbk', 'kbk', 'kk'] },
  skull_staff: { x: 23, y: 2, fist: true, rows: ['.kkk', 'kwwwk', 'kXwXk', 'kwwwk', '.kwk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kBk', '.kBk', '.kBk', '.kBk', '.kBk', '..k'] },
  scythe: { x: 14, y: 2, fist: true, rows: ['.kkkkkkkkkk', 'kwaaaaaaAAkk', '.kkkkkkkkAAbk', '.........kAbk', '..........kbk', '..........kbk', '..........kbk', '..........kbk', '..........kbk', '..........kbk', '..........kbk', '..........kbk', '..........kbk', '..........kbk', '..........kbk', '..........kbk', '..........kbk', '..........kbk', '..........kbk', '..........kbk', '..........kbk', '..........kbk', '..........kbk', '..........kbk', '..........kbk', '..........kBk', '..........kBk', '..........kBk', '..........kBk', '..........kBk', '...........k'] },
  cleaver: { x: 23, y: 21, fist: true, rows: ['kkk', 'kbk', 'kbkkkkk', 'kkwaaaAk', '.kwaaaAk', '.kwaaAAk', '.kaaAAk', '.kkkkk'] },
  flame_sword: { x: 21, y: 19, fist: true, rows: ['...kk', '..kbbk', '..kbbk.kk', 'kkkyyykkyk', 'kyYYYyyyYk', '.kkkkXoOkk', '....kXoOOk', '....kXooOk', '.....kXoOk', '.....kXooOk', '.....kXoOOk', '......kXoOk', '......kXooOk', '......kXoOOk', '.......kXoOk', '.......kXoOk', '........kXk', '........kk'] },
  tome: { x: 21, y: 19, fist: true, rows: ['kkkkkkk', 'kmmmmmk', 'kmwwwwk', 'kmwaawk', 'kmwwwwk', 'kMMMMMk', 'kkkkkkk'] },
};
export const PLAYER_WEAPONS = Object.keys(W);

const HELM: Record<string, Overlay> = {
  cap: { x: 12, y: 2, rows: ['....kkkkk', '..kkbbbbbkk', '.kbbbbbbbbbk', 'kBbbbbbbbbbk', 'kkkkkkkkkkkk'] },
  helm: { x: 12, y: 1, rows: ['....kkkk', '..kkwaaakk', '.kwaaaaaAAk', 'kwaaaaaaAAAk', 'kaaaaaaaaAAk', 'kAAAAAAAAAAk', 'kkkkkkkkkkkk', 'kAk', 'kAk', 'kk'] },
  hood: { x: 11, y: 1, rows: ['.....kkkkk', '...kkrrrrrrk', '..krrrRrrrrrk', '.krrRRRrrrrrrk', '.krRRRqrrrrRk', 'krRRqqk....kk', 'krRqqk', 'kRRqk', 'kRqqk', 'kqqk', 'kkk'] },
  circlet: { x: 13, y: 5, rows: ['.kkkkkkkkk', 'kyyyyyeyyk', '.kkkkkkkk'] },
};

const OFF: Record<string, Overlay> = {
  shield: { x: 6, y: 13, rows: ['..kkkk', '.kbbbbk', 'kbbyybbk', 'kbyYYybk', 'kbyYYybk', 'kbbyybbk', '.kBBBBk', '..kkkk'] },
  kite: { x: 5, y: 12, rows: ['.kkkkkk', 'kwaaaaAk', 'kaaayaAk', 'kaayyyAk', 'kaaayaAk', 'kaaayaAk', '.kaaaAk', '.kaaaAk', '..kaAk', '..kaAk', '...kk'] },
  orb: { x: 5, y: 15, rows: ['.kkk', 'kewek', 'keeEk', 'kEEEk', '.kkk'] },
};

export interface PlayerLook {
  classId: 'swordsman' | 'ranger' | 'mage';
  hair: string; skin: string; tunic: string; legs: string;
  weapon: string; element?: string;
  helm?: { type: string; color: string };
  offhand?: { type: 'shield' | 'kite' | 'orb'; color: string };
  heavy?: boolean;
}

const SKIN: Record<string, [string, string, string]> = {
  light: ['#f8d8b0', '#e09870', '#a05840'],
};

export function playerPalette(look: PlayerLook): Pal {
  const hr = ramp(look.hair);
  const tu = ramp(look.tunic);
  const le = ramp(look.legs);
  const steel = look.heavy ? ramp(look.tunic) : ['#f8f8f8', '#b8c0d8', '#6870a0', '#383c68'];
  const el = look.element ? ramp(look.element) : ramp('#4890e0');
  const [s, S, d] = SKIN.light;
  const pal: Pal = {
    k: K, s, S, d,
    h: hr[1], H: hr[2], j: hr[3],
    r: tu[1], R: tu[2], q: tu[3],
    w: steel[0], a: steel[1], A: steel[2],
    y: '#f8d860', Y: '#c08828',
    b: '#a87048', B: '#704030',
    p: le[1], P: le[3],
    e: el[1], E: el[3],
    m: '#7048a8', M: '#402868',
    X: '#d03828', o: '#f88830', O: '#f8e060',
  };
  if (look.classId === 'mage' && !look.heavy) { pal.w = tu[0]; pal.a = tu[1]; pal.A = tu[2]; }
  if (look.classId === 'ranger' && !look.heavy) { pal.w = '#d8a070'; pal.a = '#a87048'; pal.A = '#704030'; }
  return pal;
}

/** Builds the player grid (40x40) for a look. Weapon/armour palette is applied separately. */
export function playerRows(look: PlayerLook): { rows: string[]; extraPal: Pal } {
  const layers: Array<[string[], number, number]> = [];
  const extraPal: Pal = {};
  if (look.classId === 'ranger') layers.push([PONYTAIL, 8, 4]);
  if (look.classId === 'mage') layers.push([LOCKS_BACK, 10, 6]);
  let body = BASE.slice();
  if (look.classId === 'mage') body = compose(40, 40, [[body, 0, 0], [MAGE_ROBE.map((r) => r), 0, 21]]).map((r, y) => (y >= 21 ? (MAGE_ROBE[y - 21] ?? '').padEnd(40, '.') : r));
  layers.push([body, 0, 0]);
  const off = look.offhand ? OFF[look.offhand.type] : undefined;
  if (off) {
    const c = ramp(look.offhand!.color);
    const map: Record<string, string> = look.offhand!.type === 'orb' ? {} : look.offhand!.type === 'kite' ? { w: '1', a: '2', A: '3' } : { b: '4', B: '5' };
    Object.assign(extraPal, { '1': c[0], '2': c[1], '3': c[2], '4': c[1], '5': c[3] });
    layers.push([off.rows.map((r) => r.replace(/./g, (ch) => map[ch] ?? ch)), off.x, off.y]);
  }
  if (look.helm && HELM[look.helm.type]) {
    const hm = HELM[look.helm.type];
    const c = ramp(look.helm.color);
    const map: Record<string, string> = look.helm.type === 'circlet' ? {} : look.helm.type === 'hood' ? { r: '6', R: '7', q: '8' } : look.helm.type === 'cap' ? { b: '6', B: '8' } : { w: '6', a: '7', A: '8' };
    Object.assign(extraPal, { '6': c[1], '7': c[2], '8': c[3] });
    layers.push([hm.rows.map((r) => r.replace(/./g, (ch) => map[ch] ?? ch)), hm.x, hm.y]);
  }
  const wp = W[look.weapon] ?? W.sword;
  // element tint applies to blades only
  const wmap: Record<string, string> = look.element ? { w: '9', a: '0', A: '%' } : {};
  if (look.element) { const c = ramp(look.element); Object.assign(extraPal, { '9': c[0], '0': c[1], '%': c[2] }); }
  layers.push([wp.rows.map((r) => r.replace(/./g, (ch) => wmap[ch] ?? ch)), wp.x, wp.y]);
  if (wp.fist) layers.push([FIST, 23, 20]);
  return { rows: compose(40, 40, layers), extraPal };
}
