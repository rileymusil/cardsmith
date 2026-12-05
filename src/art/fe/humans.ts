// Humanoid enemies and NPCs built on the shared hero skeleton, plus custom
// small/large creatures. Authored facing right.
import { K, compose, ramp, type Pal } from './core.ts';
import { playerPalette, playerRows, type PlayerLook } from './heroes.ts';
import type { Sprite } from './types.ts';

type L = [string[], number, number];

function human(look: Partial<PlayerLook> & { weapon: string }, opts: { under?: L[]; over?: L[]; pal?: Pal; h?: number } = {}): Sprite {
  const full: PlayerLook = { classId: 'swordsman', hair: '#806040', skin: '', tunic: '#806040', legs: '#504060', ...look };
  const { rows, extraPal } = playerRows(full);
  const H = opts.h ?? 40;
  const dy = H - 40;
  const layers: L[] = [...(opts.under ?? []).map(([r, x, y]) => [r, x, y + dy] as L), [rows, 0, dy], ...(opts.over ?? []).map(([r, x, y]) => [r, x, y + dy] as L)];
  return { rows: compose(40, H, layers), pal: { ...playerPalette(full), ...extraPal, ...(opts.pal ?? {}) } };
}

const VISOR = ['....kkkkk', '..kkwaaaakk', '.kwaaaaaaaAk', 'kwaaaaaaaaAAk', 'kaaaaaaaaaAAk', 'kAAkkkkkkkkAk', 'kAAkXkkkXkkAk', 'kAAAaaaaaaAAk', '.kAAaaaaaAAk', '..kAAAAAAAk', '...kkkkkkk'];
const PLUME = ['..kk', '.kXXk', 'kXXk', 'kXk', 'kk'];
const BEARD = ['.kcccccck', 'kcccccccck', 'kccccccccck', '.kcccccccck', '..kccCcck', '...kcCck', '....kk'];
const BALD = ['...kkkkk', '..kssssSk', '.ksssssSSk', 'kSssssssSSk', 'kSSsssssSSk'];
const CROWN = ['.k.k.k.k', 'kykykykyk', 'kyyyyyyyk', 'kYeYYeYYk', 'kkkkkkkkk'];
const WITCH_HAT = ['.........kk', '........kMMk', '.......kMMMk', '......kMMMMk', '.....kmMMMMk', '....kmMMMMMMk', '..kkkkyyyyyykkkk', 'kmmmmmmmmmmmmmmMk', 'kkkkkkkkkkkkkkkkk'];
const WIZ_HOOD = ['.....kkkkk', '...kkrrrrrrk', '..krrrRrrrrrk', '.krrRRRrrrrrrk', '.krRRRqqqqqqRk', 'krRRqkkkkkkkqk', 'krRqk', 'kRRqk', 'kRqqk', 'kqqk', 'kkk'];
const SHADOW_FACE = ['kkkkkkkk', 'kXkkkXkk', 'kkkkkkkk', '.kkkkkk'];
const CAPE = ['...kkkk', '..kuuUk', '.kuuUUk', '.kuUUzk', 'kuuUUzk', 'kuUUzzk', 'kuUUzzk', 'kuUUzzk', 'kuUUzzk', 'kuUzzzk', 'kuUzzzk', 'kUUzzzk', 'kUzzzk', 'kUzzk', 'kzzk', 'kkk'];
const WINGS = ['.kk', 'kcck', 'kccck', 'kcCcck', '.kcCcck', '.kccCcck', '..kccccck', '...kkkkkk', '..kcccck', '.kcCcck', '.kccck', '..kkk'];
const APRON = ['.kcccck', 'kcccccck', 'kcccccck', 'kccCccck', 'kcccccck', 'kccccCck', 'kcccccck', 'kkkkkkkk'];
const BUN = ['..kkk', '.khhhk', '.khHhk', '..kkk'];
const MAILBAG = ['.kkkk', 'kbbbbk', 'kbyybk', 'kbbbbk', 'kkkkk'];

const capePal = (c: string): Pal => { const r = ramp(c); return { u: r[1], U: r[2], z: r[3] }; };
const beardPal = (c: string): Pal => { const r = ramp(c); return { c: r[1], C: r[3] }; };

const SKELETON = [
  '',
  '',
  '...............kkkkk',
  '..............kccccck',
  '.............kccccccck',
  '.............kccccCcck',
  '.............kckkckkck',
  '.............kcXkcXkck',
  '..............kcckcck',
  '..............kckckck',
  '...............kkkkk',
  '................kCk',
  '............kkkkcCkkkk',
  '...........kccCkcCkCcck',
  '...........kcCkkcCkkCck',
  '...........kck.kcCk.kck',
  '...........kck.kcCk.kck',
  '...........kck.kcCk.kck',
  '...........kck.kcCk.kck',
  '...........kCk.kcCk.kCk',
  '...........kck.kkkk.kck',
  '...........kkkkccCCkkkk',
  '..............kcCkkcCk',
  '..............kck..kck',
  '..............kck..kck',
  '..............kck..kck',
  '..............kCk..kCk',
  '..............kck..kck',
  '..............kck..kck',
  '..............kck..kck',
  '..............kck..kck',
  '..............kCk..kCk',
  '..............kck..kck',
  '.............kcck.kcck',
  '.............kkkk.kkkk',
];
const BONE_SWORD = ['kk', 'kak', '.kak', '..kak', '...kak', '...kAk', '....k'];

const WRAITH = [
  '',
  '..............kkkkkk',
  '............kkrrrrrrk',
  '...........krrrRRRrrrk',
  '..........krrRRRRRRrrk',
  '..........krRRkkkkkRrk',
  '..........krRkkkkkkkRk',
  '..........krRkXkkXkkRk',
  '..........krRkkkkkkkRk',
  '..........kqRRkkkkkRRk',
  '.........kqqRRRkkkRRRqk',
  '........kqqRRRRRRRRRRqk',
  '.......kqqRRRRrRRRRRRqqk',
  '.......kqRRRRRrRRRRRRqqk',
  '......kqqRRRRrRRRRRRRqk',
  '......kqRRRRRrRRRRRRqqk..k',
  '.....kqqRRRRrRRRRRRRqqkkck',
  '.....kqRRRRRrRRRRRRqqkkcck',
  '....kqqRRRRrRRRRRRRqqkcck',
  '....kqRRRRRrRRRRRRqqk.kk',
  '...kqqRRRRrRRRRRRRqqk',
  '...kqRRRRRrRRRRRRqqqk',
  '..kqqRRRRrRRRRRRqqqk',
  '..kqRRRRRrRRRRRqqqk',
  '.kqqRRRRrRRRRRqqqk',
  '.kqRRRqRRRqRRqqk',
  'kqRRk.kRqk.kRqk',
  'kqqk...kk...kk',
  '.kk',
];

const IMP = [
  '...k......k',
  '..kXk....kXk',
  '..kXXkkkkXXk',
  '...kRRRRRRk',
  '..kRrrrrrRRk',
  '..kRrykrykRk',
  '..kRrrrrrrRk',
  '...kRwXwXRk',
  '....kkRRkk...kk',
  'kk.kRRrrRRk.kuk',
  'kuk.kRrrRRkkuuk',
  'kuukkRrrRRkuuuk',
  '.kuukRRRRqkuuk',
  '..kkkRRRqqkkk',
  '....kRRkqRk',
  '....kRk.kRk',
  '...kqRk.kqRk',
  '...kkkk.kkkk',
];

const PIT_FIEND = [
  '...kk...............kk',
  '..kXk...............kXk',
  '..kXXk....kkkkk....kXXk',
  '...kXXk.kkRRRRRkk.kXXk',
  '....kkkkRrrrrrRRkkkk',
  '.......kRrrrrrrRRk',
  '.......kRryykryyRk',
  '.......kRrrrrrrrRk',
  '........kRwXwXwRk',
  '.....kk..kRRRRRk..kk',
  '...kkuukkkkRRkkkkuukk',
  '..kuuuuukRRrrrRRkuuuuuk',
  '.kuuUUuukRrrrrrRRkuuUUuk',
  '.kuUUUuRRRrrrrrRRRkuUUUuk',
  'kuUUzkRRrrrrrrrrRRRkzUUuk',
  'kuUzk.kRRrrrrrrRRRqk.kzUuk',
  'kUzk..kRRrrrrrRRRqqk..kzUk',
  'kzk...kqRRRRRRRRqqqk...kzk',
  'kk....kkqqRRRRRqqqkk....kk',
  '......kRRkqqqqqqkRRk',
  '.....kRRk.kkkkkk.kRRk',
  '.....kRRk........kRRk',
  '....kRRqk........kqRRk',
  '....kRqqk........kqqRk',
  '...kRRqk..........kqRRk',
  '...kRqqk..........kqqRk',
  '..kRRqk............kqRRk',
  '..kXXXk............kXXXk',
  '..kkkkk............kkkkk',
];

const FAE = [
  '.kk.......kk',
  'kcck.....kcck',
  'kcCck...kcCck',
  '.kcCckkkcCck',
  '..kcckhhkcck',
  '...kkhhhhkk',
  '....khsskk',
  '....ksesk',
  '.....kssk',
  '....kmmmk',
  '...kmMmmMk',
  '....kmMmk',
  '....kmmmk',
  '.....kkk',
  '......o',
  '.....oOo',
  '......o',
];

const WISP = [
  '.....k',
  '....kok',
  '...koOok',
  '..koOOok.k',
  '.koOccOokok',
  'koOccccOok',
  'kOcccccOOk',
  'kOcceceOOk',
  'kOcccccOok',
  '.kOcccOok',
  '..kOOOok',
  '...kkkk',
];

const TREANT = [
  '..........k...k',
  '.......k.kGk.kGk.k',
  '......kGkGgGkGgkGk',
  '.....kGgGgggGggGgGk',
  '....kGggggGGgggGgggk',
  '...kGgggGGgggggGgGgGk',
  '...kgGGgggggGGgggggGk',
  '...kGgggGGggggggGGggk',
  '....kkGgggGGGGggggkk',
  '......kkbbbbbbbbkk',
  '......kbbBbbbBbbk',
  '......kbykbbbkybk',
  '......kbbbbBbbbbk',
  '.....kkbBkkkkkBbkk',
  '...kkbbbBbbbbbbBbbkk',
  '..kbbkkbBbbbbbbBkkbbk',
  '.kbbk.kbbBbbbbBbk.kbbk',
  'kbbk..kbbBbbbBbbk..kbbk',
  'kbBk..kbbbBbbBbbk..kBbk',
  'kGgk..kbbbBbBbbbk..kgGk',
  '.kk...kbbbbBbbbbk...kk',
  '......kbbbbBbbbbk',
  '......kbbBbkbBbbk',
  '.....kbbBbk.kbBbbk',
  '.....kbBbk...kbBbk',
  '....kbbBbk...kbBbbk',
  '...kbbbBk.....kBbbbk',
  '..kbbkbbk.....kbbkbbk',
  '..kkkkkkk.....kkkkkkk',
];

const GOLEM = [
  '.........kkkkkk',
  '.......kkaaaaaakk',
  '......kawaaaaaaAk',
  '......kaaaaaaaaAk',
  '......kaakkaakkAk',
  '......kaakeakekAk',
  '......kAaaaaaaAAk',
  '.......kkAAAAAkk',
  '...kkkkkkkkkkkkkkkk',
  '..kawaakawaaaaaAkaaAk',
  '.kawaaAkaaaaaaaAAkaaAk',
  '.kaaaAAkaaaaeaaAAkaAAk',
  'kaaaAAkkaaaaaaaAAkkaAAk',
  'kaaAAAk.kaaaaaAAAk.kAAk',
  'kaAAAk..kAAAAAAAAk.kAAk',
  'kAAAk...kkkkkkkkkk.kAAk',
  'kaaaak..kaaAkkaaAk.kaaak',
  'kaAAAk..kaaAkkaaAk.kaAAk',
  '.kkkk...kaAAkkaAAk..kkkk',
  '.......kaaAAkkaaAAk',
  '.......kaAAAkkaAAAk',
  '.......kaAAAkkaAAAk',
  '......kaaAAAkkaaAAAk',
  '......kkkkkkkkkkkkkk',
];
const stonePal = (c: string, glow: string): Pal => { const r = ramp(c); return { k: K, w: r[0], a: r[1], A: r[3], e: glow }; };

const GNOME = [
  '.......kk',
  '......kXXk',
  '.....kXXXk',
  '....kXXXXk',
  '...kXXXXXXk',
  '..kkkkkkkkkk',
  '...kssssssk',
  '...kskssks',
  '...ksssssSk',
  '..kccscccck',
  '.kcccccccck',
  '.kcccccccck',
  '..kcccccck',
  '..krrcccrrk',
  '.kRrrkcckrRk',
  '.kskRRRRRksk',
  '..kkbbybbkk',
  '...kRRRRRk',
  '...kpk.kpk',
  '..kbbk.kbbk',
  '..kkkk.kkkk',
];
const HAMMER_S = ['kkkk', 'kaaAk', 'kAAAk', '.kbk', '.kbk', '.kbk', '.kk'];

export const HUMANS: Record<string, () => Sprite> = {
  sentinel: () => human({ tunic: '#a06838', legs: '#805030', heavy: true, weapon: 'sword' }, { over: [[VISOR, 12, 1]], pal: { w: '#e8b878', a: '#b07840', A: '#704828' } }),
  knight_dark: () => human({ tunic: '#404058', legs: '#303040', heavy: true, weapon: 'greatsword' }, { over: [[VISOR, 12, 1], [PLUME, 19, 0]], pal: { w: '#9090b0', a: '#606080', A: '#383850' } }),
  living_armor: () => human({ tunic: '#6878a0', legs: '#505878', heavy: true, weapon: 'axe' }, { over: [[VISOR, 12, 1]], pal: { X: '#60f0f8' } }),
  cultist: () => human({ classId: 'mage', tunic: '#902838', hair: '#302028', weapon: 'dagger' }, { over: [[WIZ_HOOD, 11, 1], [SHADOW_FACE, 14, 7]], pal: { X: '#f8d040' } }),
  necromancer: () => human({ classId: 'mage', tunic: '#383050', hair: '#c8c8d0', weapon: 'skull_staff' }, { over: [[WIZ_HOOD, 11, 1]], pal: { s: '#d8d8c8', S: '#a8a8a0', d: '#706878', X: '#60f080' } }),
  skeleton: () => ({ rows: compose(40, 40, [[SKELETON, 0, 0], [BONE_SWORD, 23, 21]]), pal: { k: K, c: '#f0ecd8', C: '#a8a088', X: '#f84838', a: '#b8c0d8', A: '#6870a0' } }),
  wraith: () => ({ rows: compose(40, 40, [[WRAITH, 2, 6], [['.kkkkkkk', 'kwaaaaAAkk', '.kkkkkkAbk', '.......kbk', '.......kbk', '.......kbk', '.......kbk', '.......kbk', '.......kbk', '.......kBk', '........k'], 22, 10]]), pal: { k: K, r: '#7880a8', R: '#4c5078', q: '#2c2c48', X: '#80f8f0', c: '#c8d0f0', w: '#f8f8f8', a: '#b8c0d8', A: '#6870a0', b: '#584848', B: '#382828' } }),
  imp: () => ({ rows: IMP, pal: { k: K, r: '#f06850', R: '#b83040', q: '#702030', X: '#f8d8a0', y: '#f8f040', w: '#f8f8f8', u: '#904050' } }),
  pit_fiend: () => ({ rows: PIT_FIEND, pal: { k: K, r: '#d85040', R: '#982838', q: '#581828', X: '#f8e0b0', y: '#f8f040', w: '#f8f8f8', u: '#704068', U: '#502850', z: '#301838' } }),
  sprite_fae: () => ({ rows: FAE, pal: { k: K, c: '#d8f8f8', C: '#80d8f0', h: '#f8e060', s: '#f8e0d0', e: '#304080', m: '#a0f080', M: '#50a050', o: '#f8f8a0', O: '#f8f8f8' } }),
  wisp: () => ({ rows: WISP, pal: { k: K, o: '#4080f0', O: '#80c0f8', c: '#e0f8f8', e: '#304080' } }),
  treant: () => ({ rows: TREANT, pal: { k: K, G: '#58a038', g: '#88c858', b: '#906038', B: '#603820', y: '#f8e040' } }),
  golem: () => ({ rows: GOLEM, pal: stonePal('#988878', '#60f0f8') }),
  // NPCs
  npc_barkeep: () => human({ classId: 'mage', tunic: '#7a5a8a', hair: '#a0402a', weapon: 'none' }, { over: [[BUN, 12, 0], [APRON, 16, 17]], pal: { c: '#f8f0e0', C: '#c8b8a0' } }),
  npc_elder: () => human({ classId: 'mage', tunic: '#5a7a3a', hair: '#e0e0e0', weapon: 'staff' }, { over: [[BALD, 12, 2], [BEARD, 14, 9]], pal: beardPal('#f0f0f0') }),
  npc_messenger: () => human({ tunic: '#2a4a8a', legs: '#5a4a3a', hair: '#3a2a1a', weapon: 'none', helm: { type: 'cap', color: '#2a4a8a' } }, { under: [[CAPE, 7, 12]], over: [[MAILBAG, 9, 19]], pal: capePal('#c9a24a') }),
  npc_fairy: () => human({ classId: 'mage', tunic: '#c07ae0', hair: '#ffe14a', weapon: 'wand', helm: { type: 'circlet', color: '#e8c34a' } }, { under: [[WINGS, 3, 9], [WINGS.map((r) => r), 6, 7]], pal: { c: '#e0f8ff', C: '#90d8f0' } }),
  npc_gnome: () => ({ rows: compose(26, 22, [[GNOME, 0, 1], [HAMMER_S, 11, 12]]), pal: { k: K, X: '#d04040', s: '#f8c8a8', S: '#d89878', c: '#f0f0f0', r: '#5080c0', R: '#305090', p: '#604030', b: '#805030', y: '#f8d860', a: '#b8c0d8', A: '#6870a0' } }),
  npc_witch: () => human({ classId: 'mage', tunic: '#3a2a4a', hair: '#c8c8c8', weapon: 'staff_gem', element: '#9affc0' }, { h: 44, over: [[WITCH_HAT, 8, 0]], pal: { s: '#c0d8a8', S: '#90b080', d: '#608060', m: '#3a2a4a', M: '#20182c' } }),
  npc_king: () => human({ classId: 'mage', tunic: '#7a1a2a', hair: '#8a6a4a', weapon: 'none' }, { under: [[CAPE, 7, 12]], over: [[BEARD, 14, 9], [CROWN, 13, 0]], pal: { ...capePal('#c03a3a'), ...beardPal('#8a6a4a') } }),
};
