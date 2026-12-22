// Hintergrundmusik, im Browser gespielt (Web Audio, keine Dateien): ruhiger Dorf-Walzer mit Harfe, Flöte und
// Streichern, nachts leiser und langsamer, im Kampf Trommeln, Bass und Hörner. Eigene Komposition.
// Ablauf: Ein Zeitgeber plant immer einen Takt im Voraus. Die Melodien stehen fest (PHRASES), Begleitmuster wechseln.
import { settings } from './settings.js';
import { audioContext } from './sound.js';

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
// Akkorde als MIDI-Noten von tief nach hoch
const CH = {
  Dm: [50, 57, 62, 65, 69], C: [48, 55, 60, 64, 67], Am: [45, 52, 57, 60, 64], F: [41, 48, 53, 57, 60], G: [43, 50, 55, 59, 62],
  Bb: [46, 53, 58, 62, 65], Gm: [43, 50, 55, 58, 62], A: [45, 52, 57, 61, 64],
};
// Melodien: je Takt [Note, Dauer in Schlägen]; 0 = Pause
const VILLAGE = {
  beats: 3, chords: ['Dm', 'C', 'Dm', 'Am', 'F', 'C', 'Dm', 'Dm'],
  phrases: [
    [[[74, 1], [77, 1], [81, 1]], [[79, 2], [76, 1]], [[77, 1.5], [76, 0.5], [74, 1]], [[76, 2], [72, 1]], [[77, 1], [81, 1], [84, 1]], [[79, 2], [76, 1]], [[77, 0.5], [76, 0.5], [74, 1], [72, 1]], [[74, 3]]],
    [[[81, 2], [79, 0.5], [77, 0.5]], [[76, 1], [79, 2]], [[77, 1], [74, 1], [77, 1]], [[76, 3]], [[81, 1.5], [79, 0.5], [77, 1]], [[79, 1], [76, 1], [72, 1]], [[74, 1], [76, 1], [77, 1]], [[74, 3]]],
    [[[74, 3]], [[76, 1], [72, 2]], [[74, 2], [69, 1]], [[72, 3]], [[77, 2], [79, 1]], [[76, 3]], [[74, 1], [72, 1], [69, 1]], [[74, 3]]],
    null, // nur Harfe und Streicher
  ],
  order: [3, 0, 3, 2, 1, 3, 0, 2],
  harp: [[1, 2, 3, 4, 3, 2], [0, 2, 3, 2, 4, 3], [1, 3, 2, 4, 2, 3], [0, 2, 4, 3, 2, 1]],
};
const BATTLE = {
  beats: 4, chords: ['Dm', 'Bb', 'C', 'Dm', 'Dm', 'Bb', 'Gm', 'A'],
  phrases: [
    [[[62, 2], [69, 2]], [[65, 3], [67, 1]], [[67, 2], [64, 2]], [[62, 4]], [[65, 2], [69, 2]], [[70, 3], [69, 1]], [[67, 2], [70, 2]], [[69, 4]]],
    null,
    [[[74, 1], [72, 1], [69, 2]], [[70, 2], [65, 2]], [[67, 1], [69, 1], [72, 2]], [[69, 4]], [[74, 1], [72, 1], [69, 2]], [[70, 1], [69, 1], [65, 2]], [[67, 2], [62, 2]], [[64, 4]]],
  ],
  order: [1, 0, 2, 0],
  drum: ['x..x..x.', 'x..x.xx.'],
};
export const SCENES = {
  day: { song: VILLAGE, bpm: 92, vol: 0.5, pad: 0.8, harp: 1, flute: 1 },
  dusk: { song: VILLAGE, bpm: 84, vol: 0.46, pad: 1, harp: 0.85, flute: 0.8 },
  night: { song: VILLAGE, bpm: 70, vol: 0.36, pad: 1.1, harp: 0.6, flute: 0.5, down: 12 },
  battle: { song: BATTLE, bpm: 138, vol: 0.62 },
  boss: { song: BATTLE, bpm: 150, vol: 0.68 },
};

// Ein Orchester an einem Audio-Kontext (auch OfflineAudioContext – so lässt sich der Klang messen)
export function createEngine(ctx, destination) {
  const out = ctx.createGain();
  out.gain.value = 1;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -20; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25;
  out.connect(comp); comp.connect(destination);
  // Hall aus abklingendem Rauschen
  const rev = ctx.createConvolver();
  const len = Math.floor(ctx.sampleRate * 1.9);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.35; d[i] = lp * Math.pow(1 - i / len, 2.6); }
  }
  rev.buffer = ir;
  const wet = ctx.createGain(); wet.gain.value = 0.5;
  rev.connect(wet); wet.connect(out);
  const send = (node, amount) => { node.connect(out); if (amount) { const g = ctx.createGain(); g.gain.value = amount; node.connect(g); g.connect(rev); } };
  const noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  { const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }

  const env = (t, points) => { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); for (const [dt, v, kind] of points) { if (kind === 'exp') g.gain.exponentialRampToValueAtTime(Math.max(0.0001, v), t + dt); else g.gain.linearRampToValueAtTime(v, t + dt); } return g; };
  const osc = (type, f, t, dur, detune = 0) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune; o.start(t); o.stop(t + dur); return o; };
  const lowpass = (f, q = 0.5) => { const n = ctx.createBiquadFilter(); n.type = 'lowpass'; n.frequency.value = f; n.Q.value = q; return n; };

  const V = {
    harp(t, m, vel) {
      const f = hz(m); const dur = 1.7;
      const g = env(t, [[0.004, vel], [0.12, vel * 0.55, 'exp'], [dur, 0.0001, 'exp']]);
      const lp = lowpass(2600); lp.frequency.setValueAtTime(3400, t); lp.frequency.exponentialRampToValueAtTime(900, t + 0.5);
      osc('triangle', f, t, dur).connect(lp);
      const o2 = osc('sine', f * 2, t, 0.6); const g2 = env(t, [[0.003, 0.3], [0.5, 0.0001, 'exp']]); o2.connect(g2); g2.connect(lp);
      lp.connect(g); send(g, 0.35);
    },
    pad(t, notes, dur, vel) {
      const lp = lowpass(620, 0.3);
      const g = env(t, [[Math.min(1.1, dur * 0.4), vel], [dur * 0.8, vel * 0.85], [dur + 0.9, 0.0001]]);
      for (const m of notes) for (const d of [-6, 6]) osc('sawtooth', hz(m), t, dur + 1, d).connect(lp);
      lp.connect(g); send(g, 0.5);
    },
    flute(t, m, dur, vel) {
      const f = hz(m);
      const g = env(t, [[0.07, vel], [Math.max(0.1, dur - 0.12), vel * 0.8], [dur + 0.1, 0.0001]]);
      const o = osc('sine', f, t, dur + 0.15); const o2 = osc('triangle', f, t, dur + 0.15);
      const lfo = osc('sine', 5.1, t, dur + 0.15); const depth = ctx.createGain();
      depth.gain.setValueAtTime(0, t); depth.gain.linearRampToValueAtTime(f * 0.0035, t + Math.min(0.6, dur));
      lfo.connect(depth); depth.connect(o.frequency); depth.connect(o2.frequency);
      const mix = ctx.createGain(); mix.gain.value = 0.35; o2.connect(mix); mix.connect(g); o.connect(g);
      send(g, 0.6);
    },
    bass(t, m, dur, vel, type = 'triangle') {
      const lp = lowpass(type === 'sawtooth' ? 420 : 340);
      const g = env(t, [[0.012, vel], [dur * 0.6, vel * 0.6, 'exp'], [dur, 0.0001, 'exp']]);
      osc(type, hz(m), t, dur + 0.02).connect(lp); lp.connect(g); send(g, 0);
    },
    drum(t, vel, f0 = 105) {
      const o = osc('sine', f0, t, 0.42); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.42, t + 0.2);
      const g = env(t, [[0.004, vel], [0.4, 0.0001, 'exp']]); o.connect(g); send(g, 0.18);
      const n = ctx.createBufferSource(); n.buffer = noiseBuf; const lp = lowpass(900); const g2 = env(t, [[0.002, vel * 0.35], [0.07, 0.0001, 'exp']]);
      n.connect(lp); lp.connect(g2); send(g2, 0.1); n.start(t, Math.random() * 0.5, 0.1);
    },
    tick(t, vel) {
      const n = ctx.createBufferSource(); n.buffer = noiseBuf; const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 5200;
      const g = env(t, [[0.001, vel], [0.05, 0.0001, 'exp']]); n.connect(hp); hp.connect(g); send(g, 0.08); n.start(t, Math.random() * 0.5, 0.08);
    },
    horn(t, m, dur, vel) {
      const lp = lowpass(500, 0.7); lp.frequency.setValueAtTime(420, t); lp.frequency.linearRampToValueAtTime(1250, t + 0.16); lp.frequency.linearRampToValueAtTime(760, t + dur);
      const g = env(t, [[0.07, vel], [Math.max(0.12, dur - 0.1), vel * 0.8], [dur + 0.12, 0.0001]]);
      for (const d of [-7, 7]) osc('sawtooth', hz(m), t, dur + 0.15, d).connect(lp);
      osc('triangle', hz(m - 12), t, dur + 0.15).connect(lp);
      lp.connect(g); send(g, 0.4);
    },
    stab(t, notes, vel) {
      const lp = lowpass(1500, 0.4); const g = env(t, [[0.006, vel], [0.2, 0.0001, 'exp']]);
      for (const m of notes) osc('sawtooth', hz(m), t, 0.24, 4).connect(lp);
      lp.connect(g); send(g, 0.3);
    },
  };

  // Einen Takt planen. bar zählt durch, t = Startzeit. Liefert die Dauer des Takts.
  function scheduleBar(sceneId, bar, t, rnd = Math.random) {
    const S = SCENES[sceneId]; const song = S.song;
    const beat = 60 / S.bpm; const n = song.beats;
    const i = bar % 8; const section = Math.floor(bar / 8) % song.order.length;
    const chord = CH[song.chords[i]];
    const phrase = song.phrases[song.order[section]];
    const human = () => (rnd() - 0.5) * 0.012;
    if (song === VILLAGE) {
      const down = S.down || 0;
      V.pad(t, [chord[1], chord[2], chord[3]], beat * n, 0.02 * S.pad);
      V.bass(t, chord[0], beat * n * 0.95, 0.075);
      const pat = song.harp[(i + section) % song.harp.length];
      pat.forEach((k, j) => { if (sceneId === 'night' && j % 2) return; V.harp(t + j * beat * 0.5 + human(), chord[k] + (j === 0 ? 0 : 12) - down * 0, (j === 0 ? 0.085 : 0.05 + rnd() * 0.02) * S.harp); });
      if (phrase) { let b = 0; for (const [m, d] of phrase[i]) { if (m) V.flute(t + b * beat + human(), m - down, d * beat * 0.96, 0.05 * S.flute); b += d; } }
      if (sceneId === 'day' && section % 2 === 1) { V.drum(t, 0.05, 90); V.drum(t + 2 * beat, 0.025, 120); }
    } else {
      const root = chord[0] - 12;
      [0, 0, 12, 0, 7, 0, 12, 0].forEach((o, j) => V.bass(t + j * beat * 0.5, root + o, beat * 0.46, j % 2 ? 0.09 : 0.13, 'sawtooth'));
      const d = song.drum[i % 2];
      for (let j = 0; j < 8; j++) { if (d[j] === 'x') V.drum(t + j * beat * 0.5, j === 0 ? 0.34 : 0.22, j % 4 === 0 ? 100 : 140); V.tick(t + j * beat * 0.5, j % 2 ? 0.02 : 0.035); }
      if (i % 4 === 3) for (let j = 0; j < 4; j++) V.drum(t + (3 + j * 0.25) * beat, 0.12 + j * 0.05, 170 - j * 14);
      V.stab(t, [chord[2], chord[3], chord[4]], 0.05); V.stab(t + beat * 1.5, [chord[2], chord[3], chord[4]], 0.035);
      V.pad(t, [chord[1], chord[2]], beat * n, 0.018);
      if (phrase) { let b = 0; for (const [m, dd] of phrase[i]) { if (m) V.horn(t + b * beat, m, dd * beat * 0.94, 0.07); b += dd; } }
    }
    return beat * n;
  }
  return { out, scheduleBar };
}

// ── Steuerung ────────────────────────────────────────────
let engine = null; let timer = null; let scene = null; let wanted = null; let bar = 0; let nextAt = 0; let fight = null;

const villageScene = () => { const hr = new Date().getHours(); return hr >= 21 || hr < 5 ? 'night' : hr >= 17 || hr < 8 ? 'dusk' : 'day'; };

function step() {
  const ctx = audioContext();
  if (!ctx || ctx.state !== 'running' || !engine) return;
  const target = fight || villageScene();
  if (target !== wanted) { // Szenenwechsel: kurz ausblenden, dann neu beginnen
    wanted = target;
    const g = engine.out.gain; const t = ctx.currentTime;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0.0001, t + 0.7);
    setTimeout(() => {
      if (wanted !== target || !engine) return;
      const now = ctx.currentTime;
      try { engine.out.disconnect(); } catch { /* schon getrennt */ }
      engine = createEngine(ctx, ctx.destination); // alte, schon geplante Töne verstummen
      engine.out.gain.setValueAtTime(0.0001, now); engine.out.gain.linearRampToValueAtTime(SCENES[target].vol, now + 1.2);
      scene = target; bar = target === 'battle' || target === 'boss' ? 8 : 0; nextAt = now + 0.1;
    }, scene ? 720 : 0);
    return;
  }
  if (!scene) return;
  if (nextAt < ctx.currentTime - 0.5) nextAt = ctx.currentTime + 0.1; // nach einer Pause neu ansetzen
  while (nextAt < ctx.currentTime + 0.9) { nextAt += engine.scheduleBar(scene, bar, nextAt); bar += 1; }
}

const shouldPlay = () => settings.sound && settings.music && !document.hidden;

// An Einstellungen und Sichtbarkeit anpassen (nach dem ersten Antippen aufrufen – Vorgabe von Safari)
export function syncMusic() {
  if (shouldPlay()) {
    const ctx = audioContext();
    if (!ctx) return;
    if (!engine) { engine = createEngine(ctx, ctx.destination); engine.out.gain.value = 0.0001; scene = null; wanted = null; }
    if (!timer) timer = setInterval(() => { try { step(); } catch { /* Musik ist nie wichtig genug für einen Fehler */ } }, 220);
  } else {
    clearInterval(timer); timer = null;
    if (engine) { try { engine.out.disconnect(); } catch { /* egal */ } engine = null; scene = null; wanted = null; }
  }
}
// Kampfmusik an ('battle', 'boss') oder aus (null)
export function battleMusic(kind) { fight = kind; if (timer) step(); }

export function initMusic() {
  const first = () => { window.removeEventListener('pointerdown', first); setTimeout(syncMusic, 300); };
  window.addEventListener('pointerdown', first);
  document.addEventListener('visibilitychange', () => { if (timer || shouldPlay()) syncMusic(); });
}
