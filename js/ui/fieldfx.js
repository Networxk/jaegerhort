// Effekte für die Jagd zum Selbersteuern (ui/field.js): Warnflächen, Funken, Schadenszahlen, Hiebspuren,
// Druckwellen, Blitze, Eisdornen, Wetter und Dunkelheit. Alles rein optisch – das Spiel rechnet in systems/field.js.
import { canvas, glowOf } from './fieldart.js';

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

// Weicher Lichtpunkt je Farbe, einmal gezeichnet
const GLOW = new Map();
export function glowSprite(color) {
  if (GLOW.has(color)) return GLOW.get(color);
  const c = canvas(64, 64); const g = c.getContext('2d');
  const q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  q.addColorStop(0, rgba(color, 1)); q.addColorStop(0.3, rgba(color, 0.62)); q.addColorStop(1, rgba(color, 0));
  g.fillStyle = q; g.fillRect(0, 0, 64, 64);
  GLOW.set(color, c);
  return c;
}

// ── Warnflächen ──────────────────────────────────────────
function zonePath(g, z, k = 1) {
  g.beginPath();
  if (z.shape === 'cone') { g.moveTo(z.x, z.y); g.arc(z.x, z.y, z.r * k, z.a - z.arc / 2, z.a + z.arc / 2); g.closePath(); return; }
  if (z.shape === 'line') {
    const c = Math.cos(z.a); const s = Math.sin(z.a); const w = z.w / 2; const l = z.len * k;
    g.moveTo(z.x - s * w, z.y + c * w); g.lineTo(z.x + c * l - s * w, z.y + s * l + c * w); g.lineTo(z.x + c * l + s * w, z.y + s * l - c * w); g.lineTo(z.x + s * w, z.y - c * w); g.closePath();
    return;
  }
  if (z.shape === 'ring') { const r = z.r0 + (z.r - z.r0) * k; g.arc(z.x, z.y, r, 0, TAU); g.moveTo(z.x + z.r0, z.y); g.arc(z.x, z.y, z.r0, 0, TAU, true); return; }
  g.arc(z.x, z.y, z.r * k, 0, TAU);
}

const LOOK = { danger: ['#ff4a2a', '#ff5a36'], roar: ['#e2c4ff', '#b98cff'], gust: ['#e4f4ff', '#b8dcff'], web: ['#ffffff', '#e8e8f4'], shadow: ['#ffb08a', '#2a1a14'] };
export function drawZones(g, F, time) {
  g.lineJoin = 'round';
  for (const z of F.zones) {
    const [line, fill] = LOOK[z.stun ? 'roar' : z.gust ? 'gust' : z.web ? 'web' : z.shadow ? 'shadow' : 'danger'];
    if (z.t < 0) { g.globalAlpha = 0.35; zonePath(g, z); g.strokeStyle = line; g.lineWidth = 1.5; g.stroke(); continue; }
    if (z.done) { // Einschlag: kurz aufleuchten
      const a = clamp((z.t - z.warn) / 0.3, 0, 1);
      if (z.ghost) continue;
      g.globalAlpha = (1 - a) * 0.5; zonePath(g, z); g.fillStyle = z.elem ? glowOf(z.elem) : '#ffe6c8'; g.fill();
      continue;
    }
    const k = clamp(z.t / (z.fake || z.warn), 0, 1);
    const late = k > 0.7; const pulse = 0.5 + 0.5 * Math.sin(time * 26);
    if (z.vortex) { // Sog: Spiralarme drehen sich nach innen
      g.globalAlpha = 0.5; g.strokeStyle = '#c8a8ff'; g.lineWidth = 3;
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU - time * 2.4; g.beginPath(); for (let j = 0; j <= 9; j++) { const r = z.r * (1.25 - j * 0.1); const q = a + j * 0.22; g.lineTo(z.x + Math.cos(q) * r, z.y + Math.sin(q) * r); } g.stroke(); }
    }
    zonePath(g, z);
    g.globalAlpha = z.ghost && z.dmg === 0 && !z.fake ? 0.1 : 0.17 + (late ? 0.13 * pulse : 0); g.fillStyle = fill; g.fill();
    g.globalAlpha = 0.3; g.strokeStyle = '#000'; g.lineWidth = 4.5; g.stroke();
    g.globalAlpha = 0.95; g.strokeStyle = late && pulse > 0.5 ? '#ffffff' : line; g.lineWidth = late ? 3 : 2; g.stroke();
    zonePath(g, z, k); g.globalAlpha = 0.27; g.fillStyle = fill; g.fill();
  }
  g.globalAlpha = 1;
}

// Feuerlachen, Giftwolken, Netze
export function drawHazards(g, F, time) {
  for (const q of F.hazards) {
    const life = clamp(Math.min(q.t * 5, (q.dur - q.t) * 2.2), 0, 1);
    if (q.slow && !q.dps) {
      g.globalAlpha = 0.6 * life; g.strokeStyle = '#f2f2fa'; g.lineWidth = 1.3;
      g.beginPath();
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.moveTo(q.x, q.y); g.lineTo(q.x + Math.cos(a) * q.r, q.y + Math.sin(a) * q.r); }
      for (const m of [0.35, 0.65, 0.95]) for (let i = 0; i <= 8; i++) { const a = (i / 8) * TAU; const x = q.x + Math.cos(a) * q.r * m; const y = q.y + Math.sin(a) * q.r * m; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
      g.stroke();
      continue;
    }
    const col = glowOf(q.elem || 'feuer'); const s = glowSprite(col);
    g.globalAlpha = 0.42 * life; g.drawImage(s, q.x - q.r * 1.15, q.y - q.r * 1.15, q.r * 2.3, q.r * 2.3);
    if (q.elem !== 'gift' && q.elem !== 'eis') g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const a = i * 1.9 + q.id; const r = q.r * (0.25 + 0.5 * ((i * 0.37 + q.id * 0.13) % 1)); const w = q.r * (0.5 + 0.16 * Math.sin(time * 7 + i * 2 + q.id));
      g.globalAlpha = 0.34 * life; g.drawImage(s, q.x + Math.cos(a) * r - w / 2, q.y + Math.sin(a) * r - w * 0.75 - 4 * Math.abs(Math.sin(time * 5 + i)), w, w * 1.25);
    }
    g.globalCompositeOperation = 'source-over';
  }
  g.globalAlpha = 1;
}

// Fallende Brocken über den Einschlagstellen
export function drawFalling(g, F) {
  for (const z of F.zones) {
    if (!z.meteor || z.done || z.t < z.warn * 0.35) continue;
    const k = clamp((z.t - z.warn * 0.35) / (z.warn * 0.65), 0, 1); const up = (1 - k) * 520; const x = z.x + (1 - k) * 130; const y = z.y - up;
    const s = glowSprite('#ff9040');
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) { g.globalAlpha = 0.5 - i * 0.11; const w = 54 - i * 9; g.drawImage(s, x + i * 7 - w / 2, y - i * 26 - w / 2, w, w); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.fillStyle = '#4a2c22'; g.beginPath(); g.arc(x, y, 13, 0, TAU); g.fill(); g.fillStyle = '#ffb060'; g.beginPath(); g.arc(x - 3, y + 3, 6, 0, TAU); g.fill();
  }
}

// ── Funken, Zahlen, Hiebe, Wellen ────────────────────────
export function createFx({ calm = false } = {}) {
  const max = calm ? 90 : 260;
  const parts = []; let next = 0;
  let texts = []; let slashes = []; let rings = []; let bolts = []; let shards = [];
  let shake = 0;

  const put = (p) => { const q = { z: 0, vz: 0, grav: 0, drag: 1, kind: 'dot', t: 0, ...p }; if (parts.length < max) parts.push(q); else { parts[next] = q; next = (next + 1) % max; } };
  const fx = {
    sx: 0, sy: 0,
    shake(v) { if (!calm) shake = Math.min(15, Math.max(shake, v)); },
    spark(x, y, color, n = 8, { speed = 170, size = 2.6, z = 18, up = 90, life = 0.42 } = {}) {
      for (let i = 0; i < n; i++) { const a = Math.random() * TAU; const v = speed * rnd(0.35, 1); put({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.75, vz: rnd(0.2, 1) * up, grav: 320, life: life * rnd(0.6, 1.2), size: size * rnd(0.6, 1.3), color, kind: 'spark' }); }
    },
    puff(x, y, color, n = 5, { size = 16, speed = 40, life = 0.6, up = 18, alpha = 0.5 } = {}) {
      for (let i = 0; i < n; i++) { const a = Math.random() * TAU; const v = speed * rnd(0.3, 1); put({ x: x + rnd(-5, 5), y: y + rnd(-4, 4), z: rnd(0, 6), vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vz: up * rnd(0.5, 1), drag: 0.9, life: life * rnd(0.7, 1.2), size: size * rnd(0.7, 1.2), color, kind: 'puff', alpha }); }
    },
    flame(x, y, color, n = 6, { r = 20, speed = 26, size = 26, life = 0.55, up = 70, a = null, push = 0 } = {}) {
      for (let i = 0; i < n; i++) { const q = Math.random() * TAU; const d = Math.random() * r; put({ x: x + Math.cos(q) * d, y: y + Math.sin(q) * d, z: rnd(0, 10), vx: rnd(-speed, speed) + (a == null ? 0 : Math.cos(a) * push), vy: rnd(-speed, speed) * 0.6 + (a == null ? 0 : Math.sin(a) * push), vz: rnd(0.4, 1) * up, drag: 0.93, life: life * rnd(0.6, 1.2), size: size * rnd(0.6, 1.2), color, kind: 'flame' }); }
    },
    text(x, y, str, { size = 17, color = '#fff', dur = 0.8, up = 46, weight = 800, spread = 14 } = {}) {
      if (texts.length > 26) texts.shift();
      texts.push({ x: x + rnd(-spread, spread), y: y - 30, str: String(str), size, color, t: 0, dur, up, weight });
    },
    slash(f, o) { slashes.push({ f, t: 0, dur: 0.24, dir: 1, w: 13, color: '#ffffff', kind: 'arc', ...o }); },
    ring(x, y, r0, r1, color, { dur = 0.4, w = 5 } = {}) { rings.push({ x, y, r0, r1, color, dur, w, t: 0 }); },
    bolt(x, y, color = '#ffe45a') {
      const pts = []; let px = x + rnd(-50, 50); const top = y - 460;
      for (let i = 0; i <= 9; i++) { const k = i / 9; pts.push([px + (x - px) * k + (i && i < 9 ? rnd(-17, 17) : 0), top + (y - top) * k]); }
      bolts.push({ pts, x, y, color, t: 0, dur: 0.24 });
    },
    shard(x, y, r, color = '#c8f0ff') { for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + rnd(-0.3, 0.3); const d = i ? r * rnd(0.3, 0.78) : 0; shards.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, h: rnd(24, 46) * (i ? 0.8 : 1.25), w: rnd(8, 14), lean: rnd(-7, 7), color, t: 0, dur: 0.62 }); } },

    // Einschlag einer Warnfläche
    strike(z) {
      const el = z.elem; const col = el ? glowOf(el) : '#f0dcc0';
      if (z.meteor) { fx.flame(z.x, z.y, '#ff9040', 9, { r: 24, up: 130, size: 34 }); fx.spark(z.x, z.y, '#ffd08a', 9, { speed: 230 }); fx.ring(z.x, z.y, 10, z.r + 12, '#ffb070'); fx.shake(3.5); return; }
      if (z.shape === 'cone') {
        if (z.r < 235) { slashes.push({ f: { x: z.x, y: z.y }, a: z.a, r: z.r, arc: z.arc, t: 0, dur: 0.3, dir: Math.random() < 0.5 ? 1 : -1, w: 16, color: el ? col : '#fff0dc', kind: 'claw' }); fx.puff(z.x + Math.cos(z.a) * z.r * 0.7, z.y + Math.sin(z.a) * z.r * 0.7, '#d8c8b0', 4); return; }
        for (let i = 0; i < (calm ? 9 : 24); i++) { const a = z.a + rnd(-0.5, 0.5) * z.arc; const d = rnd(50, z.r); if (z.gust) put({ x: z.x + Math.cos(a) * d * 0.4, y: z.y + Math.sin(a) * d * 0.4, z: rnd(4, 40), vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, life: 0.42, size: 2, color: '#ffffff', kind: 'spark' }); else fx.flame(z.x + Math.cos(a) * d, z.y + Math.sin(a) * d, col, 1, { r: 8, up: 46, size: 40, a, push: 130 }); }
        return;
      }
      if (z.shape === 'line') { const n = calm ? 6 : 14; for (let i = 0; i < n; i++) { const d = (i / n) * z.len; const x = z.x + Math.cos(z.a) * d; const y = z.y + Math.sin(z.a) * d; if (z.root) shards.push({ x: x + rnd(-8, 8), y: y + rnd(-8, 8), h: rnd(26, 50), w: rnd(9, 15), lean: rnd(-12, 12), color: el === 'eis' ? '#bfe8ff' : '#6a8a3a', t: 0, dur: 0.7 }); else fx.puff(x, y, '#d8c8b0', 1); } return; }
      if (el === 'donner' && z.r < 75) { fx.bolt(z.x, z.y, col); fx.spark(z.x, z.y, col, 8, { speed: 220 }); } else if (el === 'eis' && z.r < 75) fx.shard(z.x, z.y, z.r); else if (el === 'gift') fx.puff(z.x, z.y, '#8fc83a', 8, { size: 26, speed: 70, up: 30 }); else fx.puff(z.x, z.y, '#d8c8b0', calm ? 4 : 9, { size: 22, speed: z.r * 1.1 });
      if (!z.web) fx.ring(z.x, z.y, z.shape === 'ring' ? z.r0 : z.r * 0.25, z.r, col, { w: 6 });
    },

    update(dt) {
      for (const p of parts) { if (p.t >= p.life) continue; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= p.grav * dt; if (p.z < 0) { p.z = 0; p.vz *= -0.35; p.vx *= 0.6; p.vy *= 0.6; } if (p.drag !== 1) { const k = Math.pow(p.drag, dt * 60); p.vx *= k; p.vy *= k; } }
      const age = (list) => { for (const x of list) x.t += dt; return list.filter((x) => x.t < x.dur); };
      texts = age(texts); slashes = age(slashes); rings = age(rings); bolts = age(bolts); shards = age(shards);
      shake = Math.max(0, shake - dt * 34);
      fx.sx = shake ? rnd(-shake, shake) : 0; fx.sy = shake ? rnd(-shake, shake) * 0.8 : 0;
    },

    drawBelow(g) {
      for (const r of rings) { const k = r.t / r.dur; g.globalAlpha = (1 - k) * 0.8; g.strokeStyle = r.color; g.lineWidth = r.w * (1 - k * 0.7); g.beginPath(); g.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * (1 - (1 - k) ** 2), 0, TAU); g.stroke(); }
      g.globalAlpha = 1;
    },
    drawAbove(g) {
      for (const s of shards) { const k = s.t / s.dur; const up = k < 0.14 ? k / 0.14 : k > 0.62 ? 1 - (k - 0.62) / 0.38 : 1; const hh = s.h * up; g.globalAlpha = 0.92; g.fillStyle = s.color; g.beginPath(); g.moveTo(s.x - s.w / 2, s.y); g.lineTo(s.x + s.lean, s.y - hh); g.lineTo(s.x + s.w / 2, s.y); g.closePath(); g.fill(); g.globalAlpha = 0.4; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(s.x - s.w / 2, s.y); g.lineTo(s.x + s.lean, s.y - hh); g.lineTo(s.x, s.y); g.closePath(); g.fill(); }
      // Hiebspuren
      g.lineCap = 'round';
      for (const s of slashes) {
        const k = s.t / s.dur; const x = s.f.x; const y = s.f.y - (s.kind === 'claw' ? 6 : 16);
        if (s.kind === 'thrust') {
          const r1 = s.r * Math.min(1, 0.4 + k * 2.4); const r0 = s.r * clamp(k * 1.7 - 0.5, 0, 0.9);
          for (let i = 0; i < 2; i++) { g.globalAlpha = (1 - k) * (i ? 0.45 : 0.95); g.strokeStyle = i ? s.color : '#ffffff'; g.lineWidth = s.w * (i ? 1 : 0.35) * (1 - k * 0.5); g.beginPath(); g.moveTo(x + Math.cos(s.a) * r0, y + Math.sin(s.a) * r0); g.lineTo(x + Math.cos(s.a) * r1, y + Math.sin(s.a) * r1); g.stroke(); }
          continue;
        }
        const a0 = s.a - s.dir * s.arc / 2; const head = a0 + s.dir * s.arc * Math.min(1, k * 2.1); const tail = a0 + s.dir * s.arc * clamp(k * 2.1 - 0.75, 0, 0.96);
        const lanes = s.kind === 'claw' ? [0.56, 0.74, 0.92] : s.kind === 'triple' ? [0.7, 0.85, 1] : [1];
        for (const m of lanes) for (let i = 0; i < 2; i++) { g.globalAlpha = (1 - k) * (i ? 0.42 : 0.95); g.strokeStyle = i ? s.color : '#ffffff'; g.lineWidth = Math.max(1, (s.w / (lanes.length > 1 ? 1.7 : 1)) * (i ? 1 : 0.34) * (1 - k * 0.45)); g.beginPath(); g.arc(x, y, s.r * m * (i ? 0.95 : 1), tail, head, s.dir < 0); g.stroke(); }
      }
      // Funken und Flammen
      for (const p of parts) {
        if (p.t >= p.life) continue;
        const k = p.t / p.life; const y = p.y - p.z;
        if (p.kind === 'spark') { g.globalAlpha = 1 - k; g.fillStyle = p.color; const s = p.size * (1 - k * 0.5); g.fillRect(p.x - s / 2, y - s / 2, s, s); } else if (p.kind === 'puff') { const s = p.size * (0.7 + k * 1.3); g.globalAlpha = (1 - k) * p.alpha; g.drawImage(glowSprite(p.color), p.x - s, y - s, s * 2, s * 2); }
      }
      g.globalCompositeOperation = 'lighter';
      for (const p of parts) { if (p.kind !== 'flame' || p.t >= p.life) continue; const k = p.t / p.life; const s = p.size * (1 - k * 0.55); g.globalAlpha = (1 - k) * 0.62; g.drawImage(glowSprite(p.color), p.x - s / 2, p.y - p.z - s / 2, s, s); }
      for (const b of bolts) {
        const k = b.t / b.dur; const blink = k < 0.5 || Math.random() < 0.6 ? 1 - k : 0.2;
        for (const [w, a, c] of [[11, 0.3, b.color], [4.5, 0.75, b.color], [2, 1, '#ffffff']]) { g.globalAlpha = a * blink; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); b.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
        g.globalAlpha = 0.7 * blink; g.drawImage(glowSprite(b.color), b.x - 55, b.y - 45, 110, 90);
      }
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    },
    drawTexts(g) {
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      for (const x of texts) {
        const k = x.t / x.dur; const pop = k < 0.16 ? 0.6 + (k / 0.16) * 0.65 : Math.max(1, 1.25 - (k - 0.16) * 1.5);
        g.globalAlpha = k > 0.65 ? (1 - k) / 0.35 : 1;
        g.font = `${x.weight} ${Math.round(x.size * pop)}px -apple-system, "Segoe UI", system-ui, sans-serif`;
        const y = x.y - x.up * (1 - (1 - k) ** 2);
        g.lineWidth = Math.max(3, x.size * 0.2); g.strokeStyle = 'rgba(20,10,6,.85)'; g.strokeText(x.str, x.x, y); g.fillStyle = x.color; g.fillText(x.str, x.x, y);
      }
      g.globalAlpha = 1;
    },
  };
  return fx;
}

// ── Wetter (Bildschirmkoordinaten, zieht leicht mit der Kamera mit) ──
const WEATHER = {
  leaves: { n: 15, colors: ['#c8d86a', '#e0a840', '#9fbe5a'], size: [3, 5], vx: [14, 36], vy: [26, 52], sway: 24, alpha: 0.85, shape: 'leaf' },
  sand: { n: 34, colors: ['#ffe2b8', '#f0c890'], size: [0.8, 1.8], vx: [140, 260], vy: [4, 24], alpha: 0.5, shape: 'streak' },
  fog: { n: 7, colors: ['#dce8e0'], size: [120, 210], vx: [8, 20], vy: [-2, 2], alpha: 0.16, shape: 'glow' },
  snow: { n: 44, colors: ['#ffffff'], size: [1.2, 3], vx: [-14, 14], vy: [34, 72], sway: 16, alpha: 0.9 },
  blizzard: { n: 74, colors: ['#ffffff'], size: [1.2, 3], vx: [-200, -120], vy: [70, 130], alpha: 0.85 },
  rain: { n: 52, colors: ['#cfe0fa'], size: [1, 1.5], vx: [-80, -60], vy: [640, 840], alpha: 0.42, shape: 'rain' },
  embers: { n: 24, colors: ['#ffb050', '#ff7030'], size: [4, 9], vx: [-10, 16], vy: [-72, -28], sway: 18, alpha: 0.9, shape: 'glow' },
  wind: { n: 13, colors: ['#ffffff'], size: [1, 1.6], vx: [280, 440], vy: [-10, 10], alpha: 0.4, shape: 'streak' },
  fireflies: { n: 20, colors: ['#d8ff8a', '#a0ffd0'], size: [6, 11], vx: [-10, 10], vy: [-10, 10], sway: 30, alpha: 0.95, blink: true, shape: 'glow' },
  glints: { n: 18, colors: ['#bfe6ff', '#e6c8ff'], size: [5, 10], vx: [-4, 4], vy: [-12, -2], alpha: 0.95, blink: true, shape: 'glow' },
  spores: { n: 24, colors: ['#d0e86a', '#a8c84a'], size: [5, 11], vx: [-10, 10], vy: [-22, -6], sway: 26, alpha: 0.6, shape: 'glow' },
  void: { n: 24, colors: ['#b08aff', '#6a4ac0'], size: [5, 12], vx: [-16, 16], vy: [-40, -12], sway: 20, alpha: 0.8, shape: 'glow' },
  stars: { n: 28, colors: ['#ffffff', '#cfe0ff', '#ffe6b0'], size: [1, 2.3], vx: [-4, 4], vy: [6, 16], alpha: 0.95, blink: true },
};
export function createWeather(type, w, h, calm = false) {
  const D = WEATHER[type];
  if (!D) return { update() {}, draw() {} };
  const list = Array.from({ length: Math.round(D.n * (calm ? 0.4 : 1)) }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: rnd(...D.vx), vy: rnd(...D.vy), s: rnd(...D.size), c: pick(D.colors), p: Math.random() * TAU, d: rnd(0.75, 1.1) }));
  let t = 0;
  return {
    update(dt, dx, dy) {
      t += dt;
      const M = 40 + D.size[1];
      for (const q of list) {
        q.x += (q.vx + (D.sway ? Math.sin(t * 1.3 + q.p) * D.sway : 0)) * dt - dx * q.d; q.y += q.vy * dt - dy * q.d;
        if (q.x < -M) q.x += w + 2 * M; else if (q.x > w + M) q.x -= w + 2 * M;
        if (q.y < -M) q.y += h + 2 * M; else if (q.y > h + M) q.y -= h + 2 * M;
      }
    },
    draw(g) {
      if (D.shape === 'glow' && type !== 'fog') g.globalCompositeOperation = 'lighter';
      for (const q of list) {
        g.globalAlpha = D.alpha * (D.blink ? 0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + q.p)) : 1);
        if (D.shape === 'glow') { g.drawImage(glowSprite(q.c), q.x - q.s, q.y - q.s, q.s * 2, q.s * 2); continue; }
        g.fillStyle = q.c;
        if (D.shape === 'rain') { g.strokeStyle = q.c; g.lineWidth = q.s; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x + 2.4, q.y - 20); g.stroke(); } else if (D.shape === 'streak') g.fillRect(q.x, q.y, q.s * 13, q.s); else if (D.shape === 'leaf') { g.save(); g.translate(q.x, q.y); g.rotate(t * 1.7 + q.p); g.beginPath(); g.ellipse(0, 0, q.s, q.s * 0.45, 0, 0, TAU); g.fill(); g.restore(); } else { g.beginPath(); g.arc(q.x, q.y, q.s, 0, TAU); g.fill(); }
      }
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    },
  };
}

// ── Dunkelheit mit Lichtkreisen, Randabdunklung ──────────
export function createDark(w, h) {
  const k = 6; const c = canvas(w / k, h / k); const g = c.getContext('2d');
  return (out, dark, lights) => {
    if (dark < 0.03) return;
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = `rgba(8,6,26,${dark})`; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'destination-out';
    for (const l of lights) { g.globalAlpha = l.a ?? 1; const r = l.r / k; g.drawImage(glowSprite('#ffffff'), l.x / k - r, l.y / k - r, r * 2, r * 2); }
    g.globalAlpha = 1;
    out.drawImage(c, 0, 0, w, h);
  };
}
export function vignette(w, h) {
  const c = canvas(w / 4, h / 4); const g = c.getContext('2d');
  const q = g.createRadialGradient(c.width / 2, c.height * 0.46, c.height * 0.3, c.width / 2, c.height * 0.5, c.height * 0.72);
  q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.5)');
  g.fillStyle = q; g.fillRect(0, 0, c.width, c.height);
  return c;
}

