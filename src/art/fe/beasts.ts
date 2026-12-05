// Beasts and goblins. All authored facing right; the game mirrors enemies.
import { K, compose, ramp, type Pal } from './core.ts';
import type { Sprite } from './types.ts';

const furPal = (base: string, eye = '#f8d848'): Pal => {
  const r = ramp(base);
  return { k: K, v: r[0], F: r[1], f: r[2], G: r[3], g: ramp(r[3])[3], y: eye, w: '#f8f8f8', X: '#a02838', o: '#f89838', O: '#f8e060' };
};

const WOLF = [
  '....................................kk..kk',
  '...................................kvk.kvk',
  '...kk..............................kFfkkFfk',
  '..kvFk..........k..k.k.kk.........kvFfFFFfk',
  '.kvFFk.......kk.kvkkvkvkvkk......kvFFFFFFFk',
  '.kFFfk.....kkvFkvFFvFvFvFFFkk...kvFFFkkkFFfkk',
  '.kFffGk..kkvFFFFFFFFFFFFFFFFFkkkvFFFkyykFFFffkk',
  '..kfGGk.kvFFFFFFFFFFFFFFFFFFFFFvFFFFFkkFFFFFFFvk',
  '..kfGGkkvFFfffFFFFFfffFFFFFFFFFFFFFFFFFFFFFFFFFk',
  '...kGGkvFffffffFFfffffffFFFfffFFFFFFFFffffGGGkkk',
  '...kGkFffffGffffffGfffffffffffFFFFFfffGGkkkkkk',
  '...kgkfffffGGfffffGGffffffffffFFFffGGkwkwkwk',
  '....kffGffffGGfffffGGfffffffffffffGGkXXXXXXk',
  '....kfGGffffGGGkkkkkGGffffffffffGGGkwkwkwkk',
  '....kGGGGfffGGk....kkGGfffffffGGGGGkkkkkk',
  '....kgGGGGGGGk.......kGGGGfffGGGGGk',
  '.....kgGGGGGk........kgGGGGGGGGGGk',
  '.....kgGGkGGk........kgGGkkgGGGGk',
  '.....kgGkkgGk........kgGk.kgGfGk',
  '.....kgGk.kgGk.......kgGk.kgGfGk',
  '....kgGk..kgGk......kgGk..kgGfGk',
  '....kgGk..kgfk......kgGk..kgGfGk',
  '....kgfk..kgfk......kgfk..kgGffk',
  '...kgGfk.kgGfk.....kgGfk.kgGfffk',
  '...kkkkk.kkkkk.....kkkkk.kkkkkkk',
];
// flame mane for the hellhound
const FLAMES = ['......o..o', '..o..oOooOo.o', '.oOooOOOOOOoOo', 'oOOOOOOOOOOOOOo', '.ooooooooooooo'];
const HORNS = ['..kk..kk', '.kwk.kwk', 'kwk.kwk'];

const SPIDER = [
  '.........kkkkkk',
  '.......kkGfffGGkk',
  '......kGfffFfffGGk',
  '..k..kGffFFvFfffGGk..k',
  '.kGk.kfffFvvFffffGk.kGk',
  'kGkGkkGfffFFffffGGkkGkGk',
  'kGk.kGkGGfffffGGGkGk.kGk',
  'kk.kGk.kkGGGGGGkk.kGk.kk',
  '..kGk.kGkkkkkkkkGk.kGk',
  '.kGk.kGk.kffGGk.kGk.kGk',
  'kGk.kGk.kfFffGGk.kGk.kGk',
  'kk.kGk.kfFyfyfGGk.kGk.kk',
  '..kGk..kffyfyffGk..kGk',
  '.kGk...kkfffffGkk...kGk',
  'kGk......kXkXkk......kGk',
  'kk........k.k.........kk',
];

const SPIDER_BIG = [
  '......................k',
  '.................kkkkkFkkkkk',
  '......k........kkFFFFFFFFFFFkk........k',
  '.....kFk......kFFFFFvvvvvFFFFFk......kFk',
  '.....kffk....kFFFvvvvvXvvvvvFFFk....kffk',
  '.....kfGfk..kGfffffffXfXfffffffGk..kfGfk',
  '....kfGGGfkkGGffffffXfffXffffffGGkkfGGGfk',
  '....kfkkGGkkGfffffffffXfffffffffGkkGGkkfk',
  '....kfkkFGfkGffffffffXfXffffffffGkfGFkkfk',
  '....kfkkGGkGGfffffffffffffffffffGGkGGkkfk',
  '....kfkkGgGkGfffffffffXfffffffffGkGgGkkfk',
  '...kfGkkGggkGGGGGGGGGXGXGGGGGGGGGkggGkkGfk',
  '...kfkkGgkgkGGGGGGGGGGGGGGGGGGGGGkgkgGkkfk',
  '...kfkkGk.kfkGGGGGGGFFFFFGGGGGGGkfk.kGkkfk',
  '...kfkkGk.kfGkGGGGFFFFFFFFFGGGGkGfk.kGkkfk',
  '...kfkkGk.kfGGkGGFFFFyFyFFFFGGkGGfk.kGkkfk',
  '..kfGkkGkkffkGGkGffyyfffyyffGkGGkffkkGkkGfk',
  '..kfk.kGkkfGkkFkGyfyyfffyyfyGkFkkGfkkGk.kfk',
  '..kfkkGGkkfk.kkGfffffffffffffGkk.kfkkGGkkfk',
  '..kfkkGgkkfk.kGkGfffffffffffGkGk.kfkkgGkkfk',
  '.kffkkGk.kfk.kGkGfffffffffffGkGk.kfk.kGkkffk',
  '.kfGkkGk.kfk.kGkkGGGGGGGGGGGkkGk.kfk.kGkkGfk',
  '.kfk.kGk.kfk.kGk.kGGGGGGGGGk.kGk.kfk.kGk.kfk',
  '.kfk.kGk.kfk.kGk..kkwGGGwkk..kGk.kfk.kGk.kfk',
  '.kfkkGGkkfGk.kGk...kwkkkwk...kGk.kGfkkGGkkfk',
  'kffkkGgkkfk..kGk....k...k....kGk..kfkkgGkkffk',
  'kfGkkGk.kfk..kGk.............kGk..kfk.kGkkGfk',
  'kfk.kGk.kfk..kGk.............kGk..kfk.kGk.kfk',
  'kGk.kgk.kGk..kgk.............kgk..kGk.kgk.kGk',
];

const APE = [
  '...........kkkkk',
  '.........kkGGGGGkk',
  '........kGGfffffGGk',
  '.......kGffFFFFffGk',
  '.......kGfFsssssfGk',
  '.......kGfskyskysk',
  '.......kGfsssssssk',
  '........kGsSXXXSsk',
  '.....kkkkGkssssskk',
  '...kkGGGGkkkkkkkGGkk',
  '..kGfffFFGGGGGGGGfGGk',
  '.kGffFFFFfffGGGGGffGGk',
  '.kGfFFsssssfffGGGGfGGk',
  'kGffFsssssssffGGGGGfGGk',
  'kGfFFsssssssfGGGGkGfGGk',
  'kGffFssssssfffGGGkkGfGGk',
  'kGfffFssssfffGGGGk.kGfGk',
  'kGGffffffffffGGGGk.kGfGk',
  '.kGGfffffffGGGGGk..kSsSk',
  '..kGGGGGGGGGGGGk...kSSk',
  '..kGfGk.....kGfGk...kk',
  '..kGfGk.....kGfGk',
  '.kGffGk.....kGffGk',
  '.kGffGk.....kGffGk',
  'kSsSSk.....kSsSSk',
  'kkkkkk.....kkkkkk',
];

const GOBLIN = [
  '..........kkkk',
  '........kkggggk',
  '.......kggggggk',
  'kk....kgGggggggk',
  'kgkk.kgGGgggykgk',
  '.kgGkkgGGggggggggk',
  '..kGGgGGnggggggkkk',
  '...kGGnnGgggXttk',
  '....knnnGGgggggk',
  '.....kknnGGGGkk',
  '.....kCkknnkkck',
  '....kCccCCccccck',
  '...kgkCcccccCCCkk',
  '...kgkCccccCCCkgk',
  '...kGkCcccCCCCkGgk',
  '...knkkbbbbbbbkkGk',
  '....kkCccCCCCCk.kk',
  '.....kCcCCkCCCk',
  '.....kCCCk.kCCk',
  '.....kGGk...kGGk',
  '.....kGnk...kGnk',
  '....kGGnk...kGGnk',
  '....knnnk..kGGnnk',
  '...kkkkkk..kkkkkk',
];
const goblinPal = (cloth = '#a08060'): Pal => { const c = ramp(cloth); return { k: K, g: '#a8d060', G: '#70a840', n: '#407030', c: c[1], C: c[3], b: '#805030', y: '#f8e040', t: '#f8f8e8', X: '#702020', w: '#f8f8f8', a: '#b8c0d8', A: '#6870a0', e: '#a060f0', E: '#5030a0', r: '#d04040', R: '#802028', o: '#f8a030', O: '#f8e060', F: '#f8f8f8', l: '#a87048', L: '#704030' }; };
const DAGGER = ['...kk', '..kwk', '.kwak', 'kkak', 'kLk', 'kk'];
const G_BOW = ['.kk', 'klLk', 'kwklk', 'kw.klk', 'kw.klk', 'kw.klk', 'kw.klk', 'kwklk', 'klLk', '.kk'];
const BOMB = ['....ko', '...kOk', '..kkk', '.kAAAk', 'kAaAAAk', 'kAAAAAk', '.kAAAk', '..kkk'];
const TOTEM = ['.kkk', 'kFkFk', 'kFFFk', '.kek', '.kLk', '.kLk', '.kLk', '.kLk', '.kLk', '.kLk', '.kLk', '.kLk', '.kLk', '..k'];
const MASK = ['.k.k.k', 'kekrker', '.kkkkk'].map((r) => r.replace(/r/g, 'e'));
const HOOD_G = ['....kkkk', '..kkCcccck', '.kCcccccck', 'kCcccCk', 'kCcCk', 'kCk'];

const HOBGOBLIN = [
  '..............kkkkk',
  '............kkgggggk',
  '...........kggggggggk',
  'kkk.......kgGggggggggk',
  'kgGkk....kgGGgggggykgk',
  '.kgGGkkkkgGGGggggggggggk',
  '..kkGGGgGGGnggggggkkkkk',
  '....kkGGGnnGgggXtXtXk',
  '......knnnnGGggggggk',
  '.....kkknnnnGGGGGkk',
  '...kkGGGkkknnnkkkGGkk',
  '..kgGGGGgkCccccckgGGGk',
  '.kgGGGGgkCcccccCCkgGGGk',
  '.kgGGGGkCcccccCCCCkgGGk',
  '.kGGGnkCcccccCCCCCkkGGk',
  'kGGGnkkCcccccCCCCCk.kGGk',
  'kGGnk.kCccccCCCCCCk.kGGk',
  'knnnk.kbbbbbbbbbbbk.kGnk',
  'kGGGk.kCccCCCCkCCCk.kggk',
  '.kkk..kCcCCCk.kCCCk..kk',
  '......kGGGGk...kGGGk',
  '......kGGGnk...kGGGk',
  '......kGGnnk...kGGnk',
  '......kGGnk....kGGnk',
  '.....kGGGnk...kGGGnk',
  '.....kGGnnk...kGGnnk',
  '....kGGnnnk..kGGnnnk',
  '....kkkkkkk..kkkkkkk',
];
const CLUB = ['..kkk', '.klllk', 'klllLk', 'kllLLk', 'kllLk', '.kLLk', '.kLk', 'kLk', 'kLk', 'kLk', 'kk'];

export const BEASTS: Record<string, () => Sprite> = {
  wolf: () => ({ rows: WOLF, pal: furPal('#888898') }),
  direwolf: () => ({ rows: WOLF, pal: furPal('#7a5a48', '#f84030') }),
  hellhound: () => ({ rows: compose(48, 30, [[WOLF, 0, 5], [FLAMES, 6, 3], [FLAMES, 20, 4], [HORNS, 36, 2]]), pal: furPal('#583040', '#f8a030') }),
  spider: () => ({ rows: SPIDER, pal: { ...furPal('#504868', '#f84050'), X: '#c8c8b0' } }),
  spider_big: () => ({ rows: SPIDER_BIG, pal: { ...furPal('#3c5040', '#a0f040'), X: '#c8c8b0' } }),
  ape: () => ({ rows: APE, pal: { ...furPal('#806048'), s: '#d8a880', S: '#a87050', X: '#682020' } }),
  goblin: () => ({ rows: compose(26, 24, [[GOBLIN, 0, 0], [DAGGER, 17, 10]]), pal: goblinPal() }),
  goblin_archer: () => ({ rows: compose(26, 24, [[GOBLIN, 0, 0], [HOOD_G, 6, 0], [G_BOW, 17, 7]]), pal: goblinPal('#6a8040') }),
  goblin_bomber: () => ({ rows: compose(26, 24, [[GOBLIN, 0, 0], [BOMB, 16, 8]]), pal: goblinPal('#a05040') }),
  goblin_shaman: () => ({ rows: compose(26, 24, [[GOBLIN, 0, 0], [MASK, 9, 3], [TOTEM, 17, 3]]), pal: goblinPal('#6050a0') }),
  hobgoblin: () => ({ rows: compose(30, 30, [[HOBGOBLIN, 0, 2], [CLUB, 22, 6]]), pal: goblinPal('#806040') }),
};
