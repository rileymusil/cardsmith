// Bosses: larger hand-authored sprites (~44-56px). Facing right.
import { K, compose, ramp, type Pal } from './core.ts';
import { HUMANS } from './humans.ts';
import { BEASTS } from './beasts.ts';
import type { Sprite } from './types.ts';

/** Builds a symmetric body from left halves. */
const sym = (half: string[]) => half.map((r) => r + r.split('').reverse().join(''));

const WARDEN = sym([
  '.............kkkk',
  '...........kkwaaa',
  '..........kwaaaaa',
  '..........kaaaaaa',
  '..........kaakkkk',
  '..........kaakeee',
  '..........kAAkkkk',
  '..........kAAAAAA',
  '...........kkAAAA',
  '.....kkkkkkkkkkkk',
  '...kkwwaaakkkAAAA',
  '..kwwaaaaaAkaaaaa',
  '.kwaaaaaaAAAkaaaw',
  '.kaaaaaaAAAAkaaaa',
  '.kAaaaaAAAAkkaaaa',
  '.kkAAAAAAAkAkaaay',
  '..kkkkkkkkAAkaaay',
  '...kaaaAk.kAAkaay',
  '...kaaAAk.kAAAkaa',
  '...kaAAAk.kAAAkkA',
  '...kaAAAk..kAAAAk',
  '...kAAAAk.kkkkkkk',
  '..kaaaAAk.kbbbbyy',
  '..kwaaAAk.kkkkkkk',
  '..kkkkkkk.kaaaaaA',
  '..........kaaaaAA',
  '..........kaaaAAk',
  '..........kaaAAAk',
  '...........kkkkk.',
  '..........kaaaAk.',
  '..........kaaAAk.',
  '..........kaaAAk.',
  '.........kaaaAAk.',
  '.........kaaAAAk.',
  '........kwaaAAAk.',
  '........kaaaAAAk.',
  '.......kwaaaAAAk.',
  '.......kkkkkkkkk.',
]);
const TOWER_SHIELD = ['.kkkkkkkkk', 'kwaaaaaaAAk', 'kaaayyyaAAk', 'kaaayYyaAAk', 'kaayyyyyAAk', 'kaaayYyaAAk', 'kaaayYyaAAk', 'kaaaaaaaAAk', 'kaaaaaaaAAk', 'kaaaaaaaAAk', 'kAaaaaaaAAk', '.kAaaaaAAk', '..kAaaAAk', '...kAAAk', '....kkk'];
const GREAT_MACE = ['..k.k.k', '.kAkAkAk', 'kwaaaaAAk', 'kAaaaAAAk', 'kwaaaaAAk', '.kAAAAAk', '..kkbkk', '...kbk', '...kbk', '...kbk', '...kbk', '...kbk', '...kbk', '...kbk', '...kBk', '...kBk', '....k'];

const KING_APE = [
  '.........k.k.k.k',
  '........kykykykyk',
  '........kyyyyyyyk',
  '.......kkGGGGGGGkk',
  '......kGGfffffffGGk',
  '.....kGffFFFFFFffGk',
  '.....kGfFsssssssfGk',
  '.....kGfskyysskyysk',
  '.....kGfsskssssksk',
  '.....kGfsssssssssk',
  '......kGsSkXXXkSsk',
  '......kGksSSSSSkkk',
  '...kkkkkGkkkkkkkGGkk',
  '.kkGGGGGkkfffffkkGGGkk',
  'kGGfffFFGGGGGGGGGGfGGGk',
  'kGffFFFFFfffGGGGGGffGGGk',
  'kGfFFsssssssfffGGGGfGGGk',
  'kGffFssssssssffGGGGGfGGGk',
  'kGfFFssssssssfGGGGGkGfGGk',
  'kGffFsssssssffGGGGkkGffGk',
  'kGfffFsssssfffGGGGk.kGfGk',
  'kGGffffffffffGGGGGk.kSsSk',
  '.kGGfffffffGGGGGGk..kSSk',
  '..kGGGGGGGGGGGGGk....kk',
  '..kGfGGkkkkkkGGfGk',
  '..kGffGk....kGffGk',
  '.kGfffGk....kGfffGk',
  '.kGffGk......kGffGk',
  'kSssSk......kSssSSk',
  'kkkkkk......kkkkkkk',
];
const GOLD_STAFF = ['.kkk', 'kyyyk', 'kyOyk', 'kyyyk', '.kYk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kbk', '.kBk', '..k'];
const ROYAL_CAPE = [
  '.....kkkkkkkkkkkkkkkkkkkkkkkk.....',
  '.....krrRRqrRRRqrRRRqRRRRqqqk.....',
  '.....krrRRqrRRRqrRRRqRRRRqqqk.....',
  '....krrRRRqrRRRqrRRRqRRRRqqqqk....',
  '....krrRRRqrRRRqrRRRqRRRRqqqqk....',
  '...krrrRRRqrRRRqrRRRqRRRRqRqqqk...',
  '...krrrRRRqrRRRqrRRRqRRRRqRqqqk...',
  '..krrrRRRqrRRRqrRRRqRRRRqRRRqqqk..',
  '..krrrRRRqrRRRqrRRRqRRRRqRRRqqqk..',
  '.krrqrRRRqrRRRqrRRRqRRRRqRRRRqqqk.',
  '.krrqrRRRqrRRRqrRRRqRRRRqRRRRqqqk.',
  'krrRqrRRRqrRRRqrRRRqRRRRqRRRRqqqqk',
  'krrRqrRRRqrRRRqrRRRqRRRRqRRRRqqqqk',
  'yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy',
  'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
];
const CAPE_R = ['..kkkk', '.krrrRk', 'krrrRRk', 'krrRRqk', 'krrRRqk', 'krRRqqk', 'krRRqqk', 'krRRqqk', 'krRqqqk', 'kRRqqqk', 'kRqqqk', 'kqqqk', 'kkkk'];

const DEMON = [
  '..kk......................kk',
  '.kXXk....................kXXk',
  '.kXXXk.......kkkkk......kXXXk',
  '..kXXXk....kkRRRRRkk...kXXXk',
  '...kXXXkkkkRrrrrrRRkkkkXXXk',
  '....kkkkkkRrrrrrrrRRkkkkkk',
  '.........kRrryykryyRk',
  '.........kRrrrrrrrrRk',
  '..........kRwXwXwXRk',
  '...........kRRRRRRk',
  '...kk...kkkkkRRkkkkk...kk',
  '..kuukkkRRRrrrrrrRRRkkkuuk',
  '.kuuuukRRrrrrrrrrrrRRkuuuuk',
  'kuuUUukRrrrrrrrrrrrRRRkuUUuk',
  'kuUUUkRRrrrrrrrrrrrRRRkkUUUuk',
  'kuUUzkRrrrrrrrrrrrRRRqk.kzUUk',
  'kUUzk.kRrrrrrrrrrrRRRqk..kzUk',
  'kUzk..kRRrrrrrrrrRRRqqk...kzk',
  'kzk...kqRRrrrrrrRRRqqqk....kk',
  'kk....kqqRRRRRRRRRqqqqk',
  '......kkbbbbbbyybbbbbkk',
  '......kqqRRRRRRRRRRqqqk',
  '.....kqRRRRRqkqRRRRRqqk',
  '.....kqRRRRqk.kqRRRRqqk',
  '.....kRRRRqk...kqRRRRqk',
  '....kRRRRqk.....kqRRRqk',
  '....kRRRqqk.....kqRRRqk',
  '...kRRRqqk.......kqRRRk',
  '...kRRqqk........kqqRRk',
  '..kRRRqk..........kqRRRk',
  '..kXXXXk..........kXXXXk',
  '..kkkkkk..........kkkkkk',
];
const DEMON_WINGS = ['..........kk', '........kkuuk', '......kkuuUUk', '....kkuuUUUzk', '..kkuuUUUzzk', '.kuuUUUzzzk', 'kuUUUzzzzk', 'kUUzzzzzk.', 'kUzzkzzk..', 'kzzk.kzk..', 'kzk...k...', 'kk........'];
const BIG_FLAME_SWORD = ['....kk', '...kbbk', '...kbbk.kk', '.kkkyyykkyk', '.kyYYYyyyYk', '..kkkkXoOkk', '.....kXoOOk', '.....kXooOk', '......kXoOk', '......kXooOk', '......kXoOOk', '.......kXoOk', '.......kXooOk', '.......kXoOOk', '........kXoOk', '........kXooOk', '........kXoOOk', '.........kXoOk', '.........kXk', '..........k'];

const SKULL_FACE = ['.kkkkkkk', 'kccccccck', 'kcckcckcck', 'kckXkkXkck', 'kccckkccck', '.kckckckk', '..kkkkk'];
const LICH_CROWN = ['.k..k..k', 'kXkkXkkXk', 'kyyyyyyyk', 'kkkkkkkkk'];
const AURA = ['....k....k', '...kek..kek', '..kek....kek', '..kek....kek', '...k......k'];
const THORN_SKIRT = ['......k..k...k..k', '....kgkkgk.kgkkgk', '...kgGgGGgkgGgGGgk', '..kgGGkGGGgGGkGGGgk', '..kgGkXkGGGGkXkGGgk', '.kgGGGkGGGGGGkGGGGgk', '.kgGGGGGGkGGGGGGkGGgk', 'kgGGkGGGkXkGGGkGGGGgk', 'kgGkXkGGGkGGGkXkGGGgk', 'kgGGkGGGGGGGGGkGGGGgk', '.kkkGkkkGkkkkGkkkGkk', '....k...k....k...k'];

const grimPal = (base: Pal): Pal => ({ ...base, y: '#f8d860', Y: '#c08828' });

export const BOSSES: Record<string, () => Sprite> = {
  iron_warden: () => ({ rows: compose(52, 46, [[WARDEN, 6, 8], [GREAT_MACE, 37, 15], [TOWER_SHIELD, 1, 16]]), pal: { k: K, w: '#e0e8f8', a: '#9aa8c0', A: '#586078', e: '#f8a030', b: '#805030', B: '#503020', y: '#f8d860', Y: '#c08828' } }),
  monkey_king: () => ({ rows: compose(36, 40, [[ROYAL_CAPE, 0, 20], [KING_APE, 4, 10], [GOLD_STAFF, 27, 9]]), pal: { k: K, ...rampPal('#a07040'), s: '#e8b890', S: '#b07850', X: '#682020', y: '#f8d860', Y: '#c08828', O: '#f84040', b: '#805030', B: '#503020', r: '#e04848', R: '#a02830', q: '#601828' } }),
  grimtooth: () => {
    const h = BEASTS.hobgoblin();
    return { rows: compose(36, 36, [[CAPE_R, 3, 16], [h.rows, 0, 4], [['.k.k.k.k', 'kykykykyk', 'kyyyyyyyk', 'kkkkkkkkk'], 13, 4]]), pal: grimPal({ ...h.pal, r: '#c04040', R: '#802028', q: '#501818' }) };
  },
  demon_king: () => ({ rows: compose(56, 52, [[DEMON_WINGS.map((r) => r.padEnd(12, '.').split('').reverse().join('')), 2, 16], [DEMON_WINGS.map((r) => r.padEnd(12, '.').split('').reverse().join('')), 0, 10], [DEMON_WINGS, 41, 16], [DEMON_WINGS, 43, 10], [DEMON, 12, 18], [BIG_FLAME_SWORD, 33, 28]]), pal: { k: K, r: '#a83848', R: '#702030', q: '#401828', X: '#f8d8a0', y: '#f8b030', w: '#f8f8f8', u: '#5c3058', U: '#402040', z: '#281430', b: '#403038', Y: '#c08828', o: '#f88830', O: '#f8e060' } }),
  lich: () => {
    const n = HUMANS.necromancer();
    return { rows: compose(40, 46, [[AURA, 13, 6], [n.rows.map((r, y) => (y < 2 ? '' : r)), 0, 6], [SKULL_FACE, 13, 11], [LICH_CROWN, 14, 7]]), pal: { ...n.pal, c: '#e8e4d0', X: '#60f8a0', e: '#60f8a0', y: '#f8d860' } };
  },
  briar_witch: () => {
    const w = HUMANS.npc_witch();
    return { rows: compose(44, 48, [[w.rows, 2, 0], [THORN_SKIRT, 11, 33]]), pal: { ...w.pal, g: '#70a848', G: '#3c6830', X: '#e04080' } };
  },
};
function rampPal(c: string): Pal { const r = ramp(c); return { v: r[0], F: r[1], f: r[2], G: r[3] }; }
