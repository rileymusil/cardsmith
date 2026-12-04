import { ARMOR } from '../data/equipment';
import { CLASSES } from '../data/skills';
import type { PlayerSaveState } from '../data/types';
import { resolveWeapon } from '../engine/gear';
import { Painter, shadeHex, silhouette } from './pixel';

// All characters are drawn procedurally. Coordinates are authored in a 48px
// design space and multiplied by S so larger bosses keep the same shapes.

type Frame = 0 | 1 | 2; // 0 idle, 1/2 walk cycle

export interface HumanoidSpec {
  skin: string;
  hair?: string;
  hairStyle?: 'short' | 'long' | 'spiky' | 'bald' | 'bun';
  beard?: string;
  eyes?: string;
  tunic: string;
  chest?: string;
  chestType?: 'cloth' | 'medium' | 'heavy' | 'robe' | 'bones';
  legs?: string;
  boots?: string;
  helm?: { type: 'cap' | 'helm' | 'hood' | 'circlet' | 'crown' | 'horns' | 'witch' | 'bandana' | 'great'; color: string };
  weapon?: string;
  weaponTint?: string;
  offhand?: { type: 'shield' | 'orb' | 'bomb' | 'book'; color: string };
  cape?: string;
  ears?: 'pointy' | 'big';
  tusks?: boolean;
  wings?: string;
  glowEyes?: string;
  skeletal?: boolean;
  floating?: boolean;
  bulk?: number; // 1 normal, >1 broader torso
  height?: number; // scales legs
}

function R(p: Painter, S: number) {
  return {
    r: (x: number, y: number, w: number, h: number, c: string) => p.rect(x * S, y * S, Math.max(1, w * S), Math.max(1, h * S), c),
    e: (cx: number, cy: number, rx: number, ry: number, c: string) => p.ellipse(cx * S, cy * S, rx * S, ry * S, c),
    l: (x0: number, y0: number, x1: number, y1: number, c: string, w = 1) => p.line(x0 * S, y0 * S, x1 * S, y1 * S, c, Math.max(1, Math.round(w * S))),
    poly: (pts: Array<[number, number]>, c: string) => p.poly(pts.map(([x, y]) => [x * S, y * S]), c),
    px: (x: number, y: number, c: string) => p.rect(x * S, y * S, Math.max(1, Math.round(S)), Math.max(1, Math.round(S)), c),
  };
}

export function drawWeapon(p: Painter, S: number, kind: string, hx: number, hy: number, tint?: string) {
  const { r, l, e, poly } = R(p, S);
  const steel = tint ?? '#d6dde6';
  const wood = '#7a4b22';
  switch (kind) {
    case 'sword': case 'sword_steel': case 'greatsword': {
      const len = kind === 'greatsword' ? 22 : kind === 'sword_steel' ? 18 : 15;
      const bl = kind === 'sword_steel' ? (tint ?? '#e6eef8') : steel;
      l(hx, hy, hx + len * 0.55, hy - len, bl, kind === 'greatsword' ? 3 : 2);
      l(hx + 1, hy, hx + len * 0.55 + 1, hy - len, shadeHex(bl, -0.3), 1);
      l(hx - 3, hy + 1, hx + 3, hy - 2, '#c9a24a', 2);
      l(hx, hy, hx - 1.5, hy + 3, '#5e3b1a', 2);
      break;
    }
    case 'dagger': case 'rapier': {
      const len = kind === 'rapier' ? 16 : 8;
      l(hx, hy, hx + len * 0.7, hy - len * 0.7, steel, kind === 'rapier' ? 1 : 2);
      l(hx - 2, hy - 1, hx + 1, hy + 2, '#c9a24a', 1);
      break;
    }
    case 'axe': {
      l(hx - 1, hy + 4, hx + 6, hy - 14, wood, 2);
      poly([[hx + 4, hy - 16], [hx + 12, hy - 18], [hx + 13, hy - 8], [hx + 6, hy - 9]], steel);
      break;
    }
    case 'mace': case 'mace_gold': case 'hammer': {
      l(hx - 1, hy + 4, hx + 5, hy - 12, wood, 2);
      const head = kind === 'mace_gold' ? '#e8c34a' : '#8e96a3';
      if (kind === 'hammer') r(hx + 1, hy - 17, 10, 6, head);
      else { e(hx + 5.5, hy - 13, 3.5, 3.5, head); r(hx + 5, hy - 18, 1, 2, head); r(hx + 9, hy - 14, 2, 1, head); r(hx + 1, hy - 14, 2, 1, head); }
      break;
    }
    case 'bow': {
      for (let i = -12; i <= 12; i++) {
        const x = hx + 4 + Math.round(4 * Math.cos((i / 12) * (Math.PI / 2)));
        r(x, hy + i * 0.9 - 2, 1.5, 1.2, wood);
      }
      l(hx + 4, hy - 13, hx + 4, hy + 9, '#e8e0d0', 1);
      break;
    }
    case 'crossbow': {
      r(hx - 2, hy - 2, 14, 2.5, wood);
      l(hx + 9, hy - 8, hx + 9, hy + 5, '#8e96a3', 2);
      l(hx + 1, hy - 1, hx + 9, hy - 8, '#e8e0d0', 1);
      l(hx + 1, hy - 1, hx + 9, hy + 5, '#e8e0d0', 1);
      break;
    }
    case 'staff': case 'staff_gem': {
      l(hx, hy + 12, hx + 2, hy - 20, wood, 2);
      e(hx + 2, hy - 22, 3, 3, kind === 'staff_gem' ? '#c06bff' : (tint ?? '#6bc4ff'));
      p.px((hx + 1) * S, (hy - 23) * S, '#ffffff');
      break;
    }
    case 'wand': {
      l(hx, hy + 1, hx + 6, hy - 8, '#c9a46b', 1.5);
      e(hx + 6.5, hy - 9, 1.5, 1.5, tint ?? '#ffe880');
      break;
    }
    case 'tome': {
      r(hx - 1, hy - 5, 8, 9, '#6a3fa0');
      r(hx, hy - 4, 6, 7, '#f2ead8');
      r(hx + 3, hy - 4, 1, 7, '#6a3fa0');
      break;
    }
    case 'club': {
      l(hx - 1, hy + 3, hx + 7, hy - 14, '#8a5a2b', 3);
      e(hx + 7, hy - 14, 3, 3, '#6b4123');
      break;
    }
    case 'cleaver': {
      l(hx, hy + 2, hx + 3, hy - 4, wood, 2);
      poly([[hx + 2, hy - 4], [hx + 14, hy - 10], [hx + 16, hy - 4], [hx + 4, hy + 1]], steel);
      break;
    }
    case 'skull_staff': {
      l(hx, hy + 12, hx + 2, hy - 18, '#5a4a3a', 2);
      e(hx + 2, hy - 20, 3, 3, '#e8e0d0');
      r(hx + 1, hy - 21, 1, 1, '#1a1220'); r(hx + 3, hy - 21, 1, 1, '#1a1220');
      break;
    }
    case 'briar_staff': {
      l(hx, hy + 12, hx + 3, hy - 20, '#3a5a2a', 2);
      for (let i = 0; i < 6; i++) p.px((hx + 1 + (i % 2) * 3) * S, (hy - 18 + i * 5) * S, '#a03a6a');
      e(hx + 3, hy - 22, 3, 3, '#c04ab0');
      break;
    }
    case 'scythe': {
      l(hx, hy + 12, hx + 2, hy - 20, '#3a2a2a', 2);
      poly([[hx + 2, hy - 20], [hx - 12, hy - 22], [hx - 14, hy - 18], [hx, hy - 17]], '#b0b8c8');
      break;
    }
    case 'flame_sword': {
      l(hx, hy, hx + 12, hy - 22, '#2a1a1a', 3);
      l(hx + 1, hy - 1, hx + 13, hy - 23, '#ff5a1a', 1);
      for (let i = 0; i < 6; i++) p.px((hx + 3 + i * 2) * S, (hy - 6 - i * 3.5) * S, '#ffd040');
      l(hx - 4, hy + 1, hx + 4, hy - 2, '#6a1a1a', 2);
      break;
    }
  }
}

export function drawHumanoid(p: Painter, S: number, sp: HumanoidSpec, frame: Frame = 0) {
  const { r, e, l, poly } = R(p, S);
  const bulk = sp.bulk ?? 1;
  const tw = Math.round(12 * bulk);
  const tx = 24 - tw / 2;
  const legsC = sp.legs ?? shadeHex(sp.tunic, -0.4);
  const boots = sp.boots ?? '#4a3020';
  const chest = sp.chest ?? sp.tunic;
  const lift = sp.floating ? -2 : 0;
  const legSwing = frame === 1 ? 2 : frame === 2 ? -2 : 0;

  // cape behind
  if (sp.cape) poly([[tx + 1, 22 + lift], [tx + tw - 1, 22 + lift], [tx + tw - 3, 44 + lift], [tx - 4, 44 + lift]], sp.cape);
  // wings
  if (sp.wings) {
    e(16, 22 + lift, 7, 9, sp.wings);
    e(13, 30 + lift, 5, 6, shadeHex(sp.wings, -0.15));
  }
  // back arm
  const armC = sp.chestType === 'heavy' ? chest : sp.chestType === 'robe' ? chest : sp.skeletal ? '#e8e0d0' : sp.skin;
  r(tx - 3, 23 + lift, 3, 9, shadeHex(armC, -0.25));
  // legs
  if (!sp.floating && sp.chestType !== 'robe') {
    if (sp.skeletal) {
      l(21 + legSwing, 34, 21 + legSwing, 44, '#e8e0d0', 2);
      l(27 - legSwing, 34, 27 - legSwing, 44, '#d8d0c0', 2);
    } else {
      r(19 + legSwing, 34, 4, 9, legsC);
      r(25 - legSwing, 34, 4, 9, shadeHex(legsC, -0.15));
    }
    r(18 + legSwing, 42, 6, 3, boots);
    r(25 - legSwing, 42, 6, 3, shadeHex(boots, -0.15));
  }
  // torso
  if (sp.chestType === 'robe') {
    poly([[tx, 22 + lift], [tx + tw, 22 + lift], [tx + tw + 4, 45 + lift], [tx - 4, 45 + lift]], chest);
    r(tx - 3, 43 + lift, tw + 6, 2, shadeHex(chest, -0.25));
    if (sp.floating) poly([[tx - 4, 45 + lift], [tx + tw + 4, 45 + lift], [24, 50]], shadeHex(chest, -0.35));
  } else if (sp.skeletal) {
    r(23, 22, 2, 12, '#e8e0d0');
    for (let i = 0; i < 4; i++) r(tx + 2, 23 + i * 3, tw - 4, 1, '#d8d0c0');
    r(tx + 2, 33, tw - 4, 2, '#c8c0b0');
  } else {
    r(tx, 22 + lift, tw, 13, sp.tunic);
    if (sp.chestType === 'medium' || sp.chestType === 'heavy') {
      r(tx, 22 + lift, tw, 11, chest);
      if (sp.chestType === 'heavy') {
        r(tx - 2, 21 + lift, 5, 4, shadeHex(chest, 0.15));
        r(tx + tw - 3, 21 + lift, 5, 4, shadeHex(chest, 0.15));
        r(tx + 2, 25 + lift, tw - 4, 1, shadeHex(chest, -0.25));
      } else {
        r(tx + tw / 2 - 1, 22 + lift, 1, 11, shadeHex(chest, -0.25));
      }
    }
    r(tx, 32 + lift, tw, 2, '#5a3a1a');
    r(tx + tw / 2 - 1, 32 + lift, 2, 2, '#e8c34a');
  }
  // head
  const hy = 14 + lift;
  const skin = sp.skeletal ? '#ece4d4' : sp.skin;
  if (sp.ears === 'big') {
    poly([[18, hy - 1], [10, hy - 5], [18, hy + 3]], skin);
    poly([[30, hy - 1], [38, hy - 5], [30, hy + 3]], skin);
  } else if (sp.ears === 'pointy') {
    poly([[18, hy], [14, hy - 4], [18, hy + 2]], skin);
  }
  e(24, hy, 7, 7, skin);
  // hair
  const hair = sp.hair;
  if (hair && !sp.helm) {
    switch (sp.hairStyle ?? 'short') {
      case 'short': e(23, hy - 4, 7, 4, hair); r(17, hy - 4, 3, 6, hair); break;
      case 'long': e(23, hy - 4, 7, 4, hair); r(16, hy - 4, 4, 13, hair); break;
      case 'spiky': for (let i = 0; i < 5; i++) poly([[17 + i * 3, hy - 3], [19 + i * 3, hy - 10 + (i % 2) * 2], [21 + i * 3, hy - 3]], hair); e(23, hy - 4, 7, 3, hair); break;
      case 'bun': e(23, hy - 4, 7, 4, hair); e(18, hy - 7, 3, 3, hair); break;
      case 'bald': break;
    }
  }
  if (sp.beard) poly([[22, hy + 3], [31, hy + 2], [29, hy + 9], [24, hy + 9]], sp.beard);
  // face
  if (sp.skeletal) {
    r(25, hy - 1, 2, 2, '#1a1220'); r(29, hy - 1, 2, 2, '#1a1220');
    r(26, hy + 4, 4, 1, '#1a1220');
  } else {
    const eyeC = sp.glowEyes ?? sp.eyes ?? '#1a1220';
    r(26, hy - 1, 1, 2, eyeC); r(29, hy - 1, 1, 2, eyeC);
    if (!sp.glowEyes) r(28, hy + 4, 2, 1, shadeHex(skin, -0.35));
  }
  if (sp.tusks) { r(26, hy + 4, 1, 2, '#f0ead8'); r(30, hy + 4, 1, 2, '#f0ead8'); }
  if (sp.glowEyes) { p.px(26 * S, (hy - 1) * S, '#ffffff'); }
  // helm
  if (sp.helm) {
    const c = sp.helm.color;
    switch (sp.helm.type) {
      case 'cap': e(24, hy - 4, 8, 4, c); r(24, hy - 2, 9, 2, shadeHex(c, -0.2)); break;
      case 'helm': e(24, hy - 2, 8, 7, c); r(24, hy - 1, 8, 2, '#1a1220'); r(16, hy + 1, 3, 5, shadeHex(c, -0.2)); break;
      case 'great': e(24, hy, 8, 8, c); r(25, hy - 1, 7, 2, sp.glowEyes ?? '#1a1220'); r(23, hy - 9, 2, 4, shadeHex(c, 0.2)); break;
      case 'hood': e(23, hy - 2, 9, 8, c); e(26, hy + 1, 5, 5, sp.skeletal ? '#1a1220' : skin); if (sp.glowEyes) { r(26, hy, 1, 1, sp.glowEyes); r(29, hy, 1, 1, sp.glowEyes); } else { r(26, hy, 1, 2, '#1a1220'); r(29, hy, 1, 2, '#1a1220'); } break;
      case 'circlet': r(17, hy - 4, 14, 1.5, c); p.px(24 * S, (hy - 5) * S, '#6bc4ff'); break;
      case 'crown': r(17, hy - 7, 14, 3, c); for (let i = 0; i < 4; i++) r(17 + i * 4, hy - 10, 2, 3, c); r(23, hy - 6, 2, 1, '#e0303a'); break;
      case 'horns': poly([[19, hy - 5], [14, hy - 14], [21, hy - 7]], c); poly([[28, hy - 6], [34, hy - 15], [30, hy - 4]], c); break;
      case 'witch': poly([[14, hy - 3], [34, hy - 3], [26, hy - 18], [20, hy - 10]], c); r(13, hy - 4, 22, 2, shadeHex(c, -0.2)); break;
      case 'bandana': e(24, hy - 4, 7, 3, c); r(15, hy - 3, 4, 2, c); break;
    }
  }
  // offhand (in back hand)
  if (sp.offhand) {
    const c = sp.offhand.color;
    if (sp.offhand.type === 'shield') { e(18, 29 + lift, 5, 6, c); e(18, 29 + lift, 2, 2, shadeHex(c, 0.4)); }
    if (sp.offhand.type === 'orb') { e(19, 31 + lift, 3, 3, c); p.px(18 * S, (30 + lift) * S, '#ffffff'); }
    if (sp.offhand.type === 'bomb') { e(19, 31 + lift, 3, 3, '#2a2a3a'); r(20, 26 + lift, 1, 3, '#ffd040'); }
    if (sp.offhand.type === 'book') { r(15, 27 + lift, 7, 8, c); r(16, 28 + lift, 5, 6, '#f2ead8'); }
  }
  // front arm + weapon
  const ax = tx + tw - 1;
  r(ax, 23 + lift, 3, 8, sp.skeletal ? '#e8e0d0' : armC);
  r(ax, 30 + lift, 3, 2, sp.skeletal ? '#d8d0c0' : skin);
  if (sp.weapon) drawWeapon(p, S, sp.weapon, ax + 2, 30 + lift, sp.weaponTint);
}

// ---------------- Beasts & monsters ----------------
function quadruped(p: Painter, S: number, o: { body: string; belly?: string; eye: string; mane?: string; spikes?: string; flame?: boolean; big?: boolean }, frame: Frame) {
  const { r, e, poly } = R(p, S);
  const sw = frame === 1 ? 1.5 : frame === 2 ? -1.5 : 0;
  const dark = shadeHex(o.body, -0.3);
  // tail
  poly([[11, 28], [3, 18], [6, 17], [14, 26]], o.body);
  // back legs
  r(13 - sw, 34, 3, 10, dark); r(31 + sw, 34, 3, 10, dark);
  // body
  e(23, 31, 13, 7, o.body);
  if (o.belly) e(24, 35, 9, 3, o.belly);
  if (o.mane) e(32, 26, 7, 7, o.mane);
  if (o.spikes) for (let i = 0; i < 5; i++) poly([[14 + i * 4, 25], [16 + i * 4, 20], [18 + i * 4, 25]], o.spikes);
  // front legs
  r(17 + sw, 34, 3, 10, o.body); r(28 - sw, 34, 3, 10, o.body);
  r(16 + sw, 43, 4, 2, dark); r(27 - sw, 43, 4, 2, dark);
  // head
  e(37, 23, 7, 6, o.body);
  poly([[40, 21], [47, 25], [46, 28], [39, 28]], o.body);
  r(45, 24, 2, 2, '#1a1220');
  poly([[33, 18], [34, 10], [38, 17]], o.body);
  poly([[38, 18], [41, 11], [42, 19]], dark);
  r(38, 21, 2, 2, o.eye);
  r(42, 28, 1, 2, '#f0ead8'); r(44, 28, 1, 2, '#f0ead8');
  if (o.flame) for (let i = 0; i < 6; i++) poly([[14 + i * 4, 25], [15 + i * 4, 17 - (i % 2) * 3], [18 + i * 4, 25]], i % 2 ? '#ff7a1a' : '#ffd040');
}

function spider(p: Painter, S: number, o: { body: string; mark?: string; eye: string }, frame: Frame) {
  const { e, l, r } = R(p, S);
  const sw = frame === 1 ? 1 : frame === 2 ? -1 : 0;
  const leg = shadeHex(o.body, -0.2);
  for (let i = 0; i < 4; i++) {
    const bx = 22 + i * 3;
    l(bx, 30, bx - 8 + i * 2, 24 + sw, leg, 2); l(bx - 8 + i * 2, 24 + sw, bx - 12 + i * 4, 42, leg, 2);
    l(bx, 31, bx + 10 - i, 25 - sw, leg, 2); l(bx + 10 - i, 25 - sw, bx + 14 - i * 1.5, 42, leg, 2);
  }
  e(17, 29, 10, 8, o.body);
  if (o.mark) { e(16, 27, 3, 4, o.mark); r(15, 32, 3, 2, o.mark); }
  e(32, 31, 7, 6, shadeHex(o.body, 0.1));
  for (const [x, y] of [[35, 29], [37, 31], [34, 32], [36, 27]]) r(x, y, 1.5, 1.5, o.eye);
  r(37, 35, 1, 3, '#f0ead8'); r(34, 36, 1, 3, '#f0ead8');
}

function ape(p: Painter, S: number, o: { fur: string; face: string; crown?: boolean; cape?: string; banana?: boolean }, frame: Frame) {
  const { r, e, poly } = R(p, S);
  const sw = frame === 1 ? 1 : frame === 2 ? -1 : 0;
  const dark = shadeHex(o.fur, -0.3);
  if (o.cape) poly([[14, 20], [34, 20], [38, 44], [10, 44]], o.cape);
  r(15 - sw, 36, 6, 8, dark); r(27 + sw, 36, 6, 8, dark);
  r(14 - sw, 43, 8, 2, shadeHex(dark, -0.2)); r(26 + sw, 43, 8, 2, shadeHex(dark, -0.2));
  e(24, 29, 12, 11, o.fur);
  e(25, 31, 7, 7, o.face);
  // arms (long)
  r(8, 22, 5, 18, dark);
  e(10, 41, 4, 3, dark);
  r(35, 22, 5, 16, o.fur);
  e(38, 39, 4, 3, o.fur);
  // head
  e(25, 14, 9, 8, o.fur);
  e(27, 16, 6, 5, o.face);
  r(25, 13, 2, 2, '#1a1220'); r(30, 13, 2, 2, '#1a1220');
  r(26, 19, 5, 1, '#5a2a1a');
  e(16, 14, 2.5, 3, o.face);
  if (o.crown) { r(19, 4, 13, 3, '#e8c34a'); for (let i = 0; i < 4; i++) r(19 + i * 4, 1, 2, 3, '#e8c34a'); r(25, 5, 2, 1, '#e0303a'); }
  if (o.banana) { poly([[38, 36], [44, 28], [46, 22], [44, 30], [40, 38]], '#ffd83a'); r(45, 21, 1, 2, '#6a4a2a'); }
}

function blobSpirit(p: Painter, S: number, o: { core: string; glow: string; face?: string }, frame: Frame) {
  const { e, r } = R(p, S);
  const wob = frame === 0 ? 0 : frame === 1 ? 1 : -1;
  e(24, 26, 10 + wob, 11, o.glow);
  e(24, 28, 7, 8, o.core);
  for (let i = 0; i < 4; i++) e(18 + i * 4, 37 + (i % 2) * 2, 2, 3, o.glow);
  e(24, 14 - wob, 3, 5, o.glow);
  const f = o.face ?? '#1a1220';
  r(20, 25, 2, 3, f); r(26, 25, 2, 3, f); r(22, 31, 4, 2, f);
}

function treant(p: Painter, S: number, frame: Frame) {
  const { r, e, poly, l } = R(p, S);
  const sw = frame === 1 ? 1 : frame === 2 ? -1 : 0;
  const bark = '#6a4a2a', barkD = '#4a321a', leaf = '#3f7a3a';
  e(24, 10, 15, 9, leaf); e(14, 14, 8, 6, shadeHex(leaf, -0.15)); e(34, 13, 8, 6, shadeHex(leaf, 0.1));
  r(16, 14, 16, 26, bark);
  r(18, 16, 2, 22, barkD); r(27, 18, 2, 18, barkD);
  l(16, 22, 5 + sw, 30, bark, 3); l(5 + sw, 30, 3 + sw, 26, bark, 2);
  l(32, 22, 43 - sw, 28, bark, 3); l(43 - sw, 28, 45 - sw, 23, bark, 2);
  e(5 + sw, 24, 4, 3, leaf); e(45 - sw, 21, 4, 3, leaf);
  poly([[14, 40], [10, 45], [20, 44]], barkD); poly([[34, 40], [38, 45], [28, 44]], barkD); r(18, 39, 12, 6, bark);
  r(20, 22, 3, 2, '#ffe14a'); r(26, 22, 3, 2, '#ffe14a');
  r(21, 29, 7, 2, '#2a1a0a');
}

function golem(p: Painter, S: number, o: { stone: string; glow: string; plates?: string; mech?: boolean }, frame: Frame) {
  const { r, e, l } = R(p, S);
  const sw = frame === 1 ? 1 : frame === 2 ? -1 : 0;
  const d = shadeHex(o.stone, -0.25);
  r(15 - sw, 34, 7, 11, d); r(27 + sw, 34, 7, 11, d);
  r(12, 18, 24, 17, o.stone);
  if (o.plates) { r(12, 18, 24, 4, o.plates); r(14, 27, 20, 2, o.plates); }
  e(24, 26, 3, 3, o.glow);
  r(5, 19, 7, 14, d); r(36, 19, 7, 14, o.stone);
  r(4, 31, 9, 6, d); r(35, 31, 9, 6, o.stone);
  r(17, 8, 14, 10, o.stone);
  r(19, 12, 3, 2, o.glow); r(26, 12, 3, 2, o.glow);
  if (o.mech) {
    e(9, 18, 4, 4, '#8e96a3'); e(39, 18, 4, 4, '#8e96a3');
    r(8, 17, 2, 2, '#4a4a52'); r(38, 17, 2, 2, '#4a4a52');
    l(24, 8, 24, 3, '#8e96a3', 2); e(24, 3, 2, 2, o.glow);
  } else {
    l(14, 22, 19, 30, shadeHex(o.glow, -0.2), 1);
    l(30, 20, 33, 28, shadeHex(o.glow, -0.2), 1);
  }
}

function imp(p: Painter, S: number, o: { skin: string; wing: string; big?: boolean }, frame: Frame) {
  const { r, e, poly } = R(p, S);
  const flap = frame === 1 ? -2 : frame === 2 ? 1 : 0;
  poly([[18, 22], [4, 12 + flap], [8, 28]], o.wing);
  poly([[30, 22], [44, 12 + flap], [40, 28]], shadeHex(o.wing, -0.15));
  e(24, 28, 7, 8, o.skin);
  r(20, 35, 3, 6, shadeHex(o.skin, -0.2)); r(26, 35, 3, 6, shadeHex(o.skin, -0.2));
  e(24, 17, 6, 6, o.skin);
  poly([[19, 14], [16, 6], [21, 12]], '#2a1a1a'); poly([[29, 12], [32, 6], [28, 14]], '#2a1a1a');
  r(22, 16, 2, 2, '#ffe14a'); r(27, 16, 2, 2, '#ffe14a');
  r(23, 20, 4, 1, '#2a1a1a');
  poly([[30, 34], [38, 38], [40, 34], [36, 36]], o.skin);
}

// ---------------- Sprite registry ----------------
interface SpriteDef { size: number; draw: (p: Painter, S: number, frame: Frame) => void; facesLeft?: boolean }

const H = (spec: HumanoidSpec): SpriteDef['draw'] => (p, S, f) => drawHumanoid(p, S, spec, f);

const SPRITES: Record<string, SpriteDef> = {
  // Beasts
  wolf: { size: 48, draw: (p, S, f) => quadruped(p, S, { body: '#8a8a96', belly: '#b0b0ba', eye: '#ffd040' }, f) },
  direwolf: { size: 48, draw: (p, S, f) => quadruped(p, S, { body: '#4a4a5a', belly: '#6a6a7a', eye: '#ff3a3a', spikes: '#2a2a3a' }, f) },
  hellhound: { size: 64, draw: (p, S, f) => quadruped(p, S, { body: '#2a1a1a', belly: '#5a1a1a', eye: '#ffd040', flame: true }, f) },
  spider: { size: 48, draw: (p, S, f) => spider(p, S, { body: '#3a6a3a', mark: '#ffd040', eye: '#ff3a3a' }, f) },
  spider_big: { size: 64, draw: (p, S, f) => spider(p, S, { body: '#4a2a5a', mark: '#e0303a', eye: '#9affc0' }, f) },
  ape: { size: 48, draw: (p, S, f) => ape(p, S, { fur: '#7a4a2a', face: '#d8a07a' }, f) },
  monkey_king: { size: 96, draw: (p, S, f) => ape(p, S, { fur: '#8a5226', face: '#e0b088', crown: true, cape: '#a02a3a', banana: true }, f) },
  // Goblins
  goblin: { size: 48, draw: H({ skin: '#6aa84a', ears: 'big', tunic: '#7a5a3a', legs: '#4a3a2a', weapon: 'dagger', hair: '#3a2a1a', hairStyle: 'bald', eyes: '#ffd040', bulk: 0.9 }) },
  goblin_archer: { size: 48, draw: H({ skin: '#5a9a4a', ears: 'big', tunic: '#4a6a3a', legs: '#3a3a2a', weapon: 'bow', helm: { type: 'hood', color: '#3a5a2a' }, eyes: '#ffd040', bulk: 0.9 }) },
  goblin_bomber: { size: 48, draw: H({ skin: '#7ab04a', ears: 'big', tunic: '#8a3a2a', legs: '#4a3a2a', offhand: { type: 'bomb', color: '#2a2a3a' }, helm: { type: 'bandana', color: '#e0303a' }, eyes: '#ffd040', bulk: 0.9 }) },
  goblin_shaman: { size: 48, draw: H({ skin: '#5a8a5a', ears: 'big', tunic: '#5a3a6a', chestType: 'robe', weapon: 'skull_staff', helm: { type: 'horns', color: '#e8e0d0' }, eyes: '#ff7aff', bulk: 0.9 }) },
  hobgoblin: { size: 64, draw: H({ skin: '#4a8a3a', ears: 'pointy', tusks: true, tunic: '#5a4a3a', chest: '#7a6a5a', chestType: 'medium', legs: '#3a2a1a', weapon: 'club', eyes: '#ff3a3a', bulk: 1.4 }) },
  grimtooth: { size: 96, draw: H({ skin: '#4a7a3a', ears: 'big', tusks: true, tunic: '#4a3a2a', chest: '#8a8a96', chestType: 'heavy', legs: '#3a2a1a', weapon: 'cleaver', helm: { type: 'horns', color: '#d8d0c0' }, cape: '#6a2a2a', eyes: '#ff3a3a', bulk: 1.5 }) },
  // Armored
  sentinel: { size: 48, draw: H({ skin: '#7a5a4a', tunic: '#6a4a3a', chest: '#9a6a4a', chestType: 'heavy', legs: '#7a5a4a', boots: '#5a3a2a', helm: { type: 'great', color: '#9a6a4a' }, glowEyes: '#ffb040', weapon: 'sword', weaponTint: '#a07a5a', offhand: { type: 'shield', color: '#7a5a3a' }, bulk: 1.2 }) },
  knight_dark: { size: 48, draw: H({ skin: '#5a5a6a', tunic: '#3a2a4a', chest: '#4a3a5a', chestType: 'heavy', legs: '#3a2a4a', boots: '#2a1a2a', helm: { type: 'great', color: '#4a3a5a' }, glowEyes: '#ff3a3a', weapon: 'sword', weaponTint: '#8a7aaa', offhand: { type: 'shield', color: '#3a2a4a' }, cape: '#6a1a2a', bulk: 1.2 }) },
  living_armor: { size: 48, draw: H({ skin: '#2a3a5a', tunic: '#2a3a5a', chest: '#8e96a3', chestType: 'heavy', legs: '#8e96a3', boots: '#6a7380', helm: { type: 'great', color: '#8e96a3' }, glowEyes: '#6bc4ff', weapon: 'mace', floating: true, bulk: 1.15 }) },
  golem: { size: 64, draw: (p, S, f) => golem(p, S, { stone: '#8a8478', glow: '#6bc4ff' }, f) },
  iron_warden: { size: 96, draw: (p, S, f) => golem(p, S, { stone: '#6a7380', glow: '#ff7a1a', plates: '#9aa3ad', mech: true }, f) },
  // Fae
  sprite_fae: { size: 48, draw: H({ skin: '#a8e0a0', hair: '#e070c0', hairStyle: 'spiky', tunic: '#4a9a4a', chestType: 'robe', wings: '#cfefff', ears: 'pointy', floating: true, weapon: 'wand', weaponTint: '#ff9aff', bulk: 0.8, eyes: '#c03ab0' }) },
  wisp: { size: 48, draw: (p, S, f) => blobSpirit(p, S, { core: '#c8ffe8', glow: '#5ad0a0' }, f) },
  treant: { size: 64, draw: (p, S, f) => treant(p, S, f) },
  briar_witch: { size: 96, draw: H({ skin: '#9a7aaa', hair: '#2a4a2a', hairStyle: 'long', tunic: '#3a5a2a', chest: '#2a4a2a', chestType: 'robe', helm: { type: 'witch', color: '#3a2a4a' }, weapon: 'briar_staff', eyes: '#ff3ab0', cape: '#5a2a5a', bulk: 1.1 }) },
  // Undead
  skeleton: { size: 48, draw: H({ skin: '#ece4d4', tunic: '#5a4a3a', skeletal: true, weapon: 'sword', weaponTint: '#a0a8b0', offhand: { type: 'shield', color: '#6a5a4a' }, chestType: 'bones' }) },
  wraith: { size: 48, draw: H({ skin: '#2a2a3a', tunic: '#3a3a5a', chestType: 'robe', chest: '#3a3a5a', helm: { type: 'hood', color: '#2a2a4a' }, glowEyes: '#9affc0', floating: true, weapon: 'scythe', skeletal: true }) },
  necromancer: { size: 48, draw: H({ skin: '#b0b8a0', tunic: '#3a1a4a', chest: '#3a1a4a', chestType: 'robe', helm: { type: 'hood', color: '#2a0a3a' }, glowEyes: '#9affc0', weapon: 'skull_staff' }) },
  lich: { size: 96, draw: H({ skin: '#ece4d4', tunic: '#2a1a4a', chest: '#3a1a5a', chestType: 'robe', skeletal: true, helm: { type: 'crown', color: '#c9a24a' }, glowEyes: '#6bffcf', weapon: 'staff_gem', offhand: { type: 'orb', color: '#4aff9a' }, cape: '#1a0a2a', floating: true, bulk: 1.1 }) },
  // Demons
  imp: { size: 48, draw: (p, S, f) => imp(p, S, { skin: '#c03a2a', wing: '#6a1a1a' }, f) },
  cultist: { size: 48, draw: H({ skin: '#d8b090', tunic: '#8a1a1a', chest: '#7a1a1a', chestType: 'robe', helm: { type: 'hood', color: '#6a0a0a' }, glowEyes: '#ffd040', weapon: 'dagger', weaponTint: '#c0c0c0' }) },
  pit_fiend: { size: 64, draw: H({ skin: '#a02a1a', tunic: '#3a1a1a', legs: '#5a1a1a', helm: { type: 'horns', color: '#2a1a1a' }, glowEyes: '#ffd040', weapon: 'axe', tusks: true, bulk: 1.5, wings: '#4a0a0a' }) },
  demon_king: { size: 96, draw: H({ skin: '#7a1a2a', tunic: '#1a0a1a', chest: '#2a1a2a', chestType: 'heavy', legs: '#2a1a2a', boots: '#1a0a0a', helm: { type: 'horns', color: '#1a1a1a' }, glowEyes: '#ffb030', weapon: 'flame_sword', cape: '#8a0a1a', wings: '#3a0a1a', bulk: 1.4 }) },
  // NPCs
  npc_barkeep: { size: 48, draw: H({ skin: '#e8b48a', hair: '#a0402a', hairStyle: 'bun', tunic: '#7a5a8a', chest: '#f0e8d8', chestType: 'medium', legs: '#5a3a2a' }) },
  npc_elder: { size: 48, draw: H({ skin: '#e0b08a', hair: '#e8e8e8', hairStyle: 'bald', beard: '#e8e8e8', tunic: '#5a6a3a', chestType: 'robe', chest: '#5a6a3a', weapon: 'staff', weaponTint: '#8a5a2b' }) },
  npc_messenger: { size: 48, draw: H({ skin: '#d8a07a', hair: '#2a1a1a', tunic: '#2a4a8a', chest: '#2a4a8a', chestType: 'medium', cape: '#c9a24a', helm: { type: 'cap', color: '#2a4a8a' } }) },
  npc_fairy: { size: 48, draw: H({ skin: '#f0d0e0', hair: '#ffe14a', hairStyle: 'long', tunic: '#c07ae0', chestType: 'robe', chest: '#c07ae0', wings: '#cfefff', helm: { type: 'circlet', color: '#e8c34a' }, floating: true, ears: 'pointy', bulk: 0.85 }) },
  npc_gnome: { size: 48, draw: H({ skin: '#f0c0a0', hair: '#e8e8e8', beard: '#e8e8e8', tunic: '#3a6a9a', legs: '#5a3a2a', helm: { type: 'witch', color: '#c03a3a' }, weapon: 'hammer', bulk: 0.9 }) },
  npc_witch: { size: 48, draw: H({ skin: '#a0c090', hair: '#d0d0d0', hairStyle: 'long', tunic: '#3a2a3a', chestType: 'robe', chest: '#3a2a3a', helm: { type: 'witch', color: '#1a1a2a' }, weapon: 'staff', weaponTint: '#9affc0' }) },
  npc_king: { size: 48, draw: H({ skin: '#e8b48a', hair: '#8a6a4a', beard: '#8a6a4a', tunic: '#6a1a2a', chest: '#6a1a2a', chestType: 'robe', cape: '#c03a3a', helm: { type: 'crown', color: '#e8c34a' } }) },
};

const cache = new Map<string, HTMLCanvasElement>();

/** Returns a facing-right (player) or facing-left (enemy) sprite canvas. */
export function getSprite(key: string, frame: Frame = 0, faceLeft = true): HTMLCanvasElement {
  const ck = `${key}|${frame}|${faceLeft}`;
  const hit = cache.get(ck);
  if (hit) return hit;
  const def = SPRITES[key] ?? SPRITES.goblin;
  const S = def.size / 48;
  const p = new Painter(def.size, def.size);
  def.draw(p, S, frame);
  p.highlight(0.12);
  p.shade(0.18, 'down');
  p.outline();
  const c = faceLeft ? p.flipped() : p.canvas;
  cache.set(ck, c);
  return c;
}

export function getFlash(key: string, frame: Frame, faceLeft: boolean, color = '#ffffff') {
  const ck = `flash|${key}|${frame}|${faceLeft}|${color}`;
  const hit = cache.get(ck);
  if (hit) return hit;
  const c = silhouette(getSprite(key, frame, faceLeft), color);
  cache.set(ck, c);
  return c;
}

// ---------------- Player ----------------

const ELEMENT_TINT: Record<string, string> = { fire: '#ff8a3a', frost: '#9ae6ff', poison: '#8aff6a', lightning: '#ffe14a', holy: '#fff6c0', dark: '#a06aff' };

export function playerSpec(save: Pick<PlayerSaveState, 'classId' | 'equipped'>): HumanoidSpec {
  const cls = CLASSES[save.classId];
  const w = resolveWeapon(save.equipped.mainHand);
  const chest = save.equipped.chest ? ARMOR[save.equipped.chest] : undefined;
  const head = save.equipped.head ? ARMOR[save.equipped.head] : undefined;
  const legs = save.equipped.legs ? ARMOR[save.equipped.legs] : undefined;
  const off = save.equipped.offHand ? ARMOR[save.equipped.offHand] : undefined;
  const helmType: Record<string, NonNullable<HumanoidSpec['helm']>['type']> = { leather_cap: 'cap', iron_helm: 'helm', hunters_hood: 'hood', circlet: 'circlet' };
  return {
    skin: cls.sprite.skin, hair: cls.sprite.hair, hairStyle: cls.id === 'mage' ? 'long' : cls.id === 'ranger' ? 'bun' : 'short',
    tunic: cls.sprite.tunic,
    chest: chest?.tint ?? cls.sprite.tunic,
    chestType: chest?.weight === 'heavy' ? 'heavy' : chest?.weight === 'light' ? 'robe' : chest ? 'medium' : 'cloth',
    legs: legs?.tint ?? '#5a4a3a',
    helm: head ? { type: helmType[head.id] ?? 'cap', color: head.tint ?? '#8a5a2b' } : undefined,
    weapon: w.sprite,
    weaponTint: w.element ? ELEMENT_TINT[w.element] : undefined,
    offhand: off ? (off.id === 'spell_focus' ? { type: 'orb', color: '#6bc4d6' } : off.id === 'parrying_dagger' ? undefined : { type: 'shield', color: off.tint ?? '#8a5a2b' }) : undefined,
  };
}

export function getPlayerSprite(save: Pick<PlayerSaveState, 'classId' | 'equipped'>, frame: Frame = 0): HTMLCanvasElement {
  const key = `player|${save.classId}|${JSON.stringify(save.equipped)}|${frame}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const p = new Painter(48, 48);
  drawHumanoid(p, 1, playerSpec(save), frame);
  p.highlight(0.12);
  p.shade(0.18, 'down');
  p.outline();
  cache.set(key, p.canvas);
  return p.canvas;
}

export function getPlayerFlash(save: Pick<PlayerSaveState, 'classId' | 'equipped'>, frame: Frame, color: string) {
  const key = `playerflash|${save.classId}|${JSON.stringify(save.equipped)}|${frame}|${color}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = silhouette(getPlayerSprite(save, frame), color);
  cache.set(key, c);
  return c;
}

export function spriteSize(key: string) {
  return SPRITES[key]?.size ?? 48;
}
