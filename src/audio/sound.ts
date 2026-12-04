// Chiptune synth: all music and sound effects are generated with WebAudio.

let ac: AudioContext | null = null;
let master: GainNode, musicBus: GainNode, sfxBus: GainNode;
let noiseBuf: AudioBuffer;
let vol = { music: 0.5, sfx: 0.7 };

function ensure(): AudioContext | null {
  if (ac) return ac;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ac = new AC();
  } catch { return null; }
  master = ac.createGain(); master.gain.value = 0.6; master.connect(ac.destination);
  musicBus = ac.createGain(); musicBus.gain.value = vol.music * 0.35; musicBus.connect(master);
  sfxBus = ac.createGain(); sfxBus.gain.value = vol.sfx * 0.6; sfxBus.connect(master);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ac;
}

export function unlockAudio() {
  const a = ensure();
  if (a && a.state === 'suspended') void a.resume();
}

export function setVolumes(music: number, sfxV: number) {
  vol = { music, sfx: sfxV };
  if (!ac) return;
  musicBus.gain.value = music * 0.35;
  sfxBus.gain.value = sfxV * 0.6;
}

function tone(freq: number, t: number, dur: number, type: OscillatorType, gain: number, bus: GainNode, slideTo?: number) {
  const a = ac!;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(t: number, dur: number, gain: number, bus: GainNode, hp = 800) {
  const a = ac!;
  const s = a.createBufferSource();
  s.buffer = noiseBuf;
  const f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
  const g = a.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(bus);
  s.start(t); s.stop(t + dur + 0.02);
}

const N = (semi: number) => 440 * Math.pow(2, (semi - 9) / 12); // semitone offset from C4

export type SfxName = 'click' | 'card' | 'hit' | 'crit' | 'block' | 'miss' | 'heal' | 'potion' | 'coin' | 'error' | 'equip' | 'craft' | 'infuse' | 'eat'
  | 'victory' | 'defeat' | 'levelup' | 'step' | 'pickup' | 'rest' | 'anvil' | 'paper' | 'quest' | 'enter' | 'perfect' | 'good' | 'enemyHit' | 'death' | 'qteTick' | 'phase' | 'summon';

export function sfx(name: SfxName) {
  const a = ensure();
  if (!a || vol.sfx <= 0) return;
  const t = a.currentTime + 0.005;
  const b = sfxBus;
  switch (name) {
    case 'click': tone(880, t, 0.04, 'square', 0.15, b); break;
    case 'card': noise(t, 0.08, 0.25, b, 2500); tone(660, t, 0.06, 'triangle', 0.2, b, 990); break;
    case 'hit': noise(t, 0.12, 0.5, b, 600); tone(180, t, 0.12, 'square', 0.25, b, 60); break;
    case 'enemyHit': noise(t, 0.14, 0.5, b, 400); tone(140, t, 0.16, 'sawtooth', 0.25, b, 50); break;
    case 'crit': noise(t, 0.18, 0.6, b, 500); tone(220, t, 0.2, 'square', 0.3, b, 55); tone(1320, t + 0.02, 0.12, 'square', 0.15, b, 1760); break;
    case 'block': tone(520, t, 0.08, 'square', 0.18, b, 380); noise(t, 0.05, 0.2, b, 3000); break;
    case 'miss': tone(300, t, 0.15, 'triangle', 0.2, b, 150); break;
    case 'heal': [0, 4, 7, 12].forEach((s, i) => tone(N(12 + s), t + i * 0.05, 0.12, 'triangle', 0.18, b)); break;
    case 'potion': tone(400, t, 0.15, 'sine', 0.25, b, 900); noise(t + 0.05, 0.1, 0.15, b, 4000); break;
    case 'coin': tone(N(24), t, 0.06, 'square', 0.15, b); tone(N(31), t + 0.06, 0.12, 'square', 0.15, b); break;
    case 'error': tone(160, t, 0.12, 'square', 0.18, b); tone(120, t + 0.1, 0.14, 'square', 0.18, b); break;
    case 'equip': noise(t, 0.06, 0.25, b, 1500); tone(330, t, 0.08, 'square', 0.15, b, 440); break;
    case 'craft': [0, 7, 12].forEach((s, i) => tone(N(12 + s), t + i * 0.07, 0.1, 'square', 0.15, b)); noise(t, 0.08, 0.3, b, 1000); break;
    case 'infuse': [0, 3, 7, 10, 14].forEach((s, i) => tone(N(12 + s), t + i * 0.05, 0.16, 'triangle', 0.18, b)); noise(t, 0.4, 0.12, b, 5000); break;
    case 'eat': for (let i = 0; i < 3; i++) noise(t + i * 0.09, 0.05, 0.25, b, 1200); break;
    case 'victory': [0, 4, 7, 12, 7, 12, 16].forEach((s, i) => tone(N(12 + s), t + i * 0.09, 0.16, 'square', 0.18, b)); break;
    case 'defeat': [7, 3, 0, -5].forEach((s, i) => tone(N(s), t + i * 0.18, 0.3, 'triangle', 0.25, b)); break;
    case 'levelup': [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => tone(N(12 + s), t + i * 0.05, 0.2, 'square', 0.14, b)); break;
    case 'step': noise(t, 0.04, 0.12, b, 300); break;
    case 'pickup': tone(N(19), t, 0.05, 'square', 0.15, b); tone(N(26), t + 0.05, 0.08, 'square', 0.15, b); break;
    case 'rest': [0, 4, 7, 11].forEach((s, i) => tone(N(s), t + i * 0.2, 0.5, 'triangle', 0.15, b)); break;
    case 'anvil': tone(1200, t, 0.3, 'square', 0.12, b, 1100); noise(t, 0.08, 0.4, b, 2000); break;
    case 'paper': noise(t, 0.12, 0.2, b, 3500); break;
    case 'quest': [0, 7, 12, 16].forEach((s, i) => tone(N(12 + s), t + i * 0.08, 0.2, 'triangle', 0.2, b)); break;
    case 'enter': tone(110, t, 0.5, 'sawtooth', 0.12, b, 55); noise(t, 0.4, 0.1, b, 400); break;
    case 'perfect': tone(N(24), t, 0.08, 'square', 0.2, b); tone(N(31), t + 0.05, 0.15, 'square', 0.2, b); break;
    case 'good': tone(N(19), t, 0.08, 'square', 0.18, b); break;
    case 'death': noise(t, 0.35, 0.4, b, 300); tone(200, t, 0.4, 'square', 0.18, b, 40); break;
    case 'qteTick': tone(1600, t, 0.02, 'square', 0.06, b); break;
    case 'phase': tone(80, t, 0.6, 'sawtooth', 0.25, b, 160); noise(t, 0.6, 0.2, b, 200); break;
    case 'summon': tone(300, t, 0.3, 'triangle', 0.2, b, 900); break;
  }
}

// ---------------- Music ----------------
export type Track = 'title' | 'town' | 'world' | 'battle' | 'boss' | 'mystic' | 'dungeon' | 'citadel' | 'none';

interface Song { bpm: number; root: number; prog: number[][]; lead: Array<number | null>; leadType: OscillatorType; arp: boolean; drums: boolean; bassType: OscillatorType }

// prog: chords as semitone offsets from root; lead: scale-ish semitone offsets (null = rest), one per 8th note
const SONGS: Record<Exclude<Track, 'none'>, Song> = {
  title: { bpm: 92, root: -3, prog: [[0, 3, 7], [-4, 0, 3], [-7, -3, 0], [-5, -1, 2]], lead: [12, null, 15, 14, 12, null, 10, 12, 7, null, null, 10, 12, 14, 15, null, 17, null, 15, 14, 12, null, 10, null, 14, null, 12, 10, 7, null, null, null], leadType: 'triangle', arp: true, drums: false, bassType: 'triangle' },
  town: { bpm: 112, root: 0, prog: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], lead: [12, 14, 16, null, 19, null, 16, 14, 12, null, 9, null, 11, 12, 14, null, 17, 16, 14, null, 12, 14, 11, null, 12, null, null, null, 7, 9, 11, null], leadType: 'square', arp: true, drums: false, bassType: 'triangle' },
  world: { bpm: 104, root: 2, prog: [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]], lead: [7, null, 12, null, 14, 16, 14, 12, 9, null, 12, null, 11, null, 7, null, 5, null, 9, 12, 14, null, 12, 9, 7, null, 11, null, 12, null, null, null], leadType: 'square', arp: true, drums: true, bassType: 'triangle' },
  battle: { bpm: 148, root: -3, prog: [[0, 3, 7], [0, 3, 7], [-4, 0, 3], [-2, 2, 5]], lead: [12, 12, 15, 12, 17, 15, 12, 10, 12, null, 7, 10, 12, 15, 14, null, 12, 12, 15, 17, 19, 17, 15, 14, 15, null, 14, 12, 10, null, 12, null], leadType: 'square', arp: true, drums: true, bassType: 'square' },
  boss: { bpm: 160, root: -5, prog: [[0, 3, 7], [1, 5, 8], [0, 3, 7], [-2, 1, 5]], lead: [12, 13, 12, 10, 12, null, 15, null, 13, 12, 10, 8, 7, null, 8, 10, 12, 13, 15, 17, 18, null, 17, 15, 13, 12, 10, null, 12, null, null, null], leadType: 'sawtooth', arp: true, drums: true, bassType: 'square' },
  mystic: { bpm: 84, root: 1, prog: [[0, 3, 7, 10], [-2, 2, 5, 9], [-4, 0, 3, 7], [-5, -1, 2, 5]], lead: [15, null, null, 14, 10, null, 12, null, 7, null, null, null, 10, 12, 14, null, 15, null, 17, null, 14, null, 10, null, 12, null, null, null, null, null, null, null], leadType: 'sine', arp: true, drums: false, bassType: 'triangle' },
  dungeon: { bpm: 96, root: -4, prog: [[0, 3, 7], [1, 4, 8], [0, 3, 7], [-1, 3, 6]], lead: [7, null, 8, null, 7, null, 3, null, 2, null, 3, 5, 7, null, null, null, 12, null, 11, null, 8, null, 7, null, 8, 7, 5, 3, 2, null, null, null], leadType: 'triangle', arp: false, drums: true, bassType: 'triangle' },
  citadel: { bpm: 138, root: -7, prog: [[0, 3, 6], [0, 3, 7], [1, 4, 8], [-1, 3, 6]], lead: [12, null, 12, 13, 15, null, 13, 12, 11, null, 12, null, 8, null, 7, null, 12, 15, 18, null, 17, 15, 13, null, 12, 13, 12, 11, 12, null, null, null], leadType: 'sawtooth', arp: true, drums: true, bassType: 'sawtooth' },
};

let current: Track = 'none';
let timer: number | null = null;
let step = 0;
let nextTime = 0;

export function playMusic(track: Track) {
  if (track === current) return;
  current = track;
  if (timer) { clearInterval(timer); timer = null; }
  if (track === 'none') return;
  const a = ensure();
  if (!a) return;
  step = 0;
  nextTime = a.currentTime + 0.1;
  timer = window.setInterval(schedule, 50);
}

function schedule() {
  if (!ac || current === 'none') return;
  if (ac.state !== 'running') return;
  const song = SONGS[current as Exclude<Track, 'none'>];
  const eighth = 60 / song.bpm / 2;
  while (nextTime < ac.currentTime + 0.25) {
    const bar = Math.floor(step / 8) % song.prog.length;
    const chord = song.prog[bar];
    const r = song.root;
    const t = nextTime;
    const inBar = step % 8;
    if (vol.music > 0) {
      // bass on beats
      if (inBar % 2 === 0) tone(N(r + chord[0] - 24 + (inBar === 4 ? 7 : 0)), t, eighth * 1.6, song.bassType, 0.22, musicBus);
      // arpeggio 16ths
      if (song.arp) {
        for (let k = 0; k < 2; k++) {
          const n = chord[(inBar * 2 + k) % chord.length];
          tone(N(r + n), t + k * eighth / 2, eighth / 2 * 0.9, 'square', 0.05, musicBus);
        }
      }
      const ln = song.lead[step % song.lead.length];
      if (ln !== null && ln !== undefined) tone(N(r + ln), t, eighth * 0.95, song.leadType, 0.09, musicBus);
      if (song.drums) {
        if (inBar % 4 === 0) tone(120, t, 0.12, 'sine', 0.35, musicBus, 40);
        if (inBar % 4 === 2) noise(t, 0.08, 0.18, musicBus, 1800);
        noise(t, 0.02, 0.05, musicBus, 7000);
      }
    }
    nextTime += eighth;
    step++;
  }
}
