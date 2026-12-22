// Soundeffekte, im Browser erzeugt (Web Audio) – keine Audiodateien nötig.
// Auf dem iPhone erklingt Ton erst nach der ersten Berührung (Vorgabe von Safari) und
// folgt dem Stummschalter (Audio-Sitzung „ambient“, wo verfügbar).
import { settings } from './settings.js';
import { isMuted } from '../core/bus.js';

let ctx = null;
let master = null;
let lastPlay = 0;

try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* älteres Safari */ }

function audio() {
  if (!settings.sound) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

// Gemeinsamer Audio-Kontext, auch für die Musik (ui/music.js)
export const audioContext = () => audio();

// Beim ersten Antippen freischalten (Safari erlaubt Ton nur nach einer Berührung).
export function unlockAudio() {
  const unlock = () => { audio(); window.removeEventListener('pointerdown', unlock); window.removeEventListener('touchend', unlock); };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('touchend', unlock);
}

function tone(freq, { to = freq, dur = 0.12, type = 'sine', vol = 0.5, delay = 0, filter = 0 } = {}) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to !== freq) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = osc;
  if (filter) {
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = filter;
    osc.connect(f);
    node = f;
  }
  node.connect(gain);
  gain.connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noise({ dur = 0.15, vol = 0.4, delay = 0, freq = 800, type = 'lowpass' } = {}) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + delay;
  const buffer = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = c.createBufferSource();
  src.buffer = buffer;
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  const gain = c.createGain();
  gain.gain.value = vol;
  src.connect(f);
  f.connect(gain);
  gain.connect(master);
  src.start(t);
}

const arp = (notes, { step = 0.07, dur = 0.16, type = 'triangle', vol = 0.4, delay = 0 } = {}) =>
  notes.forEach((n, i) => tone(n, { dur, type, vol, delay: delay + i * step }));

const SOUNDS = {
  collect: () => { tone(880, { to: 1320, dur: 0.09, type: 'triangle', vol: 0.35 }); tone(1320, { dur: 0.12, type: 'triangle', vol: 0.25, delay: 0.06 }); },
  coin: () => { tone(1568, { dur: 0.08, type: 'square', vol: 0.12 }); tone(2093, { dur: 0.18, type: 'square', vol: 0.1, delay: 0.07 }); },
  build: () => { noise({ dur: 0.25, vol: 0.6, freq: 300 }); tone(110, { to: 70, dur: 0.25, type: 'sine', vol: 0.6 }); },
  upgrade: () => arp([523, 659, 784, 1047], { step: 0.06 }),
  forge: () => { tone(880, { dur: 0.35, type: 'square', vol: 0.12 }); tone(1397, { dur: 0.3, type: 'square', vol: 0.08 }); noise({ dur: 0.08, vol: 0.5, freq: 3000, type: 'highpass' }); arp([784, 1047, 1319], { step: 0.08, delay: 0.15 }); },
  depart: () => { tone(196, { to: 233, dur: 0.45, type: 'sawtooth', vol: 0.25, filter: 900 }); tone(294, { dur: 0.5, type: 'sawtooth', vol: 0.15, filter: 900, delay: 0.3 }); },
  arrive: () => arp([392, 523], { step: 0.1, type: 'sine', vol: 0.3 }),
  success: () => { arp([523, 659, 784], { step: 0.1, dur: 0.14 }); tone(1047, { dur: 0.45, type: 'triangle', vol: 0.4, delay: 0.3 }); },
  fail: () => { tone(392, { to: 330, dur: 0.25, type: 'triangle', vol: 0.35 }); tone(330, { to: 220, dur: 0.4, type: 'triangle', vol: 0.35, delay: 0.22 }); },
  alarm: () => [0, 0.36, 0.72].forEach((d) => { tone(440, { dur: 0.16, type: 'square', vol: 0.14, delay: d, filter: 1800 }); tone(330, { dur: 0.16, type: 'square', vol: 0.14, delay: d + 0.17, filter: 1800 }); }),
  chest: () => { [0, 0.12, 0.24, 0.36].forEach((d) => noise({ dur: 0.06, vol: 0.35, freq: 1200, delay: d })); arp([1047, 1319, 1568, 2093], { step: 0.06, dur: 0.2, type: 'sine', vol: 0.3, delay: 0.65 }); },
  claim: () => arp([1319, 1760], { step: 0.07, dur: 0.18, type: 'sine', vol: 0.25 }),
  levelup: () => arp([392, 523, 659, 784, 1047], { step: 0.055, dur: 0.14 }),
  achievement: () => { arp([659, 784, 988], { step: 0.09 }); tone(1319, { dur: 0.6, type: 'triangle', vol: 0.3, delay: 0.27 }); },
  pet: () => { tone(1200, { to: 1800, dur: 0.08, vol: 0.25 }); tone(1300, { to: 2000, dur: 0.09, vol: 0.22, delay: 0.12 }); },
  strike: () => { noise({ dur: 0.07, vol: 0.45, freq: 1400 }); tone(220, { to: 120, dur: 0.08, type: 'square', vol: 0.12 }); },
  whoosh: () => noise({ dur: 0.25, vol: 0.4, freq: 2200, type: 'bandpass' }),
  boom: () => { noise({ dur: 0.5, vol: 0.7, freq: 400 }); tone(90, { to: 40, dur: 0.5, type: 'sine', vol: 0.7 }); },
  hurt: () => { tone(180, { to: 90, dur: 0.15, type: 'sawtooth', vol: 0.2, filter: 800 }); noise({ dur: 0.1, vol: 0.4, freq: 600 }); },
  alarmShort: () => tone(660, { to: 520, dur: 0.18, type: 'square', vol: 0.1, filter: 2000 }),
  // Jagd zum Selbersteuern (ui/field.js)
  slash: () => { noise({ dur: 0.09, vol: 0.3, freq: 3200, type: 'bandpass' }); },
  hit: () => { noise({ dur: 0.06, vol: 0.5, freq: 1700 }); tone(200, { to: 110, dur: 0.07, type: 'square', vol: 0.13 }); },
  heavy: () => { noise({ dur: 0.18, vol: 0.75, freq: 700 }); tone(120, { to: 50, dur: 0.22, type: 'sine', vol: 0.8 }); },
  bow: () => { tone(520, { to: 180, dur: 0.09, type: 'triangle', vol: 0.3 }); noise({ dur: 0.12, vol: 0.22, freq: 2600, type: 'bandpass' }); },
  roll: () => noise({ dur: 0.2, vol: 0.32, freq: 1300, type: 'bandpass' }),
  perfect: () => { tone(1320, { to: 1980, dur: 0.16, type: 'sine', vol: 0.4 }); tone(2640, { dur: 0.3, type: 'sine', vol: 0.18, delay: 0.08 }); },
  roarBig: () => { tone(95, { to: 62, dur: 0.9, type: 'sawtooth', vol: 0.5, filter: 700 }); tone(142, { to: 80, dur: 0.8, type: 'sawtooth', vol: 0.32, filter: 900, delay: 0.04 }); noise({ dur: 0.8, vol: 0.4, freq: 520 }); },
  stomp: () => { noise({ dur: 0.3, vol: 0.8, freq: 260 }); tone(70, { to: 34, dur: 0.35, type: 'sine', vol: 0.9 }); },
  breakPart: () => { noise({ dur: 0.22, vol: 0.7, freq: 2400, type: 'highpass' }); tone(330, { to: 110, dur: 0.25, type: 'square', vol: 0.2 }); arp([784, 988, 1319], { step: 0.06, delay: 0.12, vol: 0.3 }); },
  drink: () => { [0, 0.09, 0.18].forEach((d) => tone(480 + d * 900, { to: 620 + d * 900, dur: 0.07, type: 'sine', vol: 0.3, delay: d })); },
  charge: () => tone(180, { to: 540, dur: 0.4, type: 'sawtooth', vol: 0.1, filter: 1400 }),
  swap: () => { tone(660, { dur: 0.06, type: 'triangle', vol: 0.3 }); tone(990, { dur: 0.1, type: 'triangle', vol: 0.3, delay: 0.05 }); },
};

// Gleichzeitige Effekte vermeiden: „claim“ (leise Belohnung) entfällt, wenn gerade ein anderer Ton lief.
export function play(name) {
  if (!settings.sound || isMuted() || !SOUNDS[name]) return;
  const now = performance.now();
  if (name === 'claim' && now - lastPlay < 300) return;
  lastPlay = now;
  try { SOUNDS[name](); } catch { /* Ton ist nie wichtig genug für einen Fehler */ }
}

export const SOUND_NAMES = Object.keys(SOUNDS);
