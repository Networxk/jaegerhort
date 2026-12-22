// Grafik für die Jagd zum Selbersteuern (ui/field.js): Landschaften je Gebiet, Monster und Jäger als Bilder,
// Felsen, Symbole. Alles wird einmal vorgezeichnet (Leinwände), damit im Kampf nur noch kopiert wird.
import { REGIONS } from '../data/regions.js';
import { regionOfMonster } from '../systems/worldmap.js';
import { spriteSvg } from './portraits.js';
import { figureSvg } from './figures.js';

// ground = Bodenfarben hell/dunkel, detail = Bodenzeichnung, weather = Wetter, dark = Dunkelheit (0–1), rock = Felsfarbe
const THEMES = {
  fluesterwald: { ground: ['#5a7a40', '#40592e'], detail: 'grass', weather: 'leaves', rock: '#7d7f74' },
  rotsand: { ground: ['#c98046', '#a86534'], detail: 'crack', weather: 'sand', rock: '#a9714a' },
  nebelsumpf: { ground: ['#526b58', '#3c5143'], detail: 'ripple', weather: 'fog', rock: '#5f6b62', dark: 0.12 },
  splitterschlucht: { ground: ['#8a6f54', '#6d5640'], detail: 'crack', weather: 'sand', rock: '#93806c' },
  weisshorn: { ground: ['#c6dae6', '#a4c0d2'], detail: 'snow', weather: 'snow', rock: '#8fa6b8' },
  donnerklippen: { ground: ['#6a6276', '#524b60'], detail: 'crack', weather: 'rain', rock: '#7b7489', dark: 0.14 },
  aschegipfel: { ground: ['#5e4841', '#453530'], detail: 'lava', weather: 'embers', rock: '#6b5852', dark: 0.12 },
  wolkenthron: { ground: ['#a3b0d2', '#8593bc'], detail: 'cloud', weather: 'wind', rock: '#8e99b8' },
  schattenforst: { ground: ['#40344f', '#2e243a'], detail: 'grass', weather: 'fireflies', rock: '#554a64', dark: 0.42 },
  kristallgrotten: { ground: ['#4f7198', '#38557a'], detail: 'crystal', weather: 'glints', rock: '#7aa6d6', dark: 0.26 },
  urzeitkluft: { ground: ['#8a6641', '#6a4d30'], detail: 'crack', weather: 'sand', rock: '#8b7356' },
  glutschlund: { ground: ['#54291d', '#3a1a12'], detail: 'lava', weather: 'embers', rock: '#5b3a30', dark: 0.2 },
  frostgipfel: { ground: ['#b9d5e8', '#95b8d2'], detail: 'snow', weather: 'blizzard', rock: '#86a4bc' },
  wolkenmeer: { ground: ['#b2c6e2', '#93abd0'], detail: 'cloud', weather: 'rain', rock: '#98a9c6' },
  faulgarten: { ground: ['#66793f', '#4b5c2d'], detail: 'grass', weather: 'spores', rock: '#6c7556' },
  sonnenschmiede: { ground: ['#d29a45', '#b07a30'], detail: 'lava', weather: 'embers', rock: '#b98a4c' },
  eismeer: { ground: ['#92bfdb', '#6f9fc2'], detail: 'ice', weather: 'snow', rock: '#a9d2ea' },
  leerenschlund: { ground: ['#372a50', '#20163a'], detail: 'star', weather: 'void', rock: '#4b3b69', dark: 0.36 },
  weltenrand: { ground: ['#463a68', '#2b2246'], detail: 'star', weather: 'stars', rock: '#6a5c92', dark: 0.24 },
};
const FALLBACK = { ground: ['#6d6a4a', '#514f36'], detail: 'grass', weather: 'leaves', rock: '#7d7f74' };

export function themeFor(monsterId) {
  const id = regionOfMonster(monsterId);
  return { id, name: REGIONS[id]?.name || 'Wildnis', deco: REGIONS[id]?.map?.deco || ['🌲', '🌳', '🌿'], ...(THEMES[id] || FALLBACK) };
}

export const ELEMENT_GLOW = { feuer: '#ff8a3a', eis: '#9fe0ff', gift: '#a6e04a', donner: '#ffe45a' };
export const glowOf = (el) => ELEMENT_GLOW[el] || '#fff1d0';

// ── Hilfen ───────────────────────────────────────────────
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const loadSvg = (svg) => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error('Grafik nicht lesbar'));
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
});
async function raster(svg, w, h) {
  const img = await loadSvg(svg);
  const c = canvas(w, h);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c;
}
function tinted(src, color, alpha) {
  const c = canvas(src.width, src.height); const g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = alpha; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  return c;
}

// Symbole (Emoji) einmal zeichnen und wiederverwenden
const EMOJI = new Map();
export function emoji(ch, px) {
  const key = `${ch}|${px}`;
  if (EMOJI.has(key)) return EMOJI.get(key);
  const s = Math.ceil(px * 1.35);
  const c = canvas(s * 2, s * 2); const g = c.getContext('2d');
  g.scale(2, 2); g.font = `${px}px "Apple Color Emoji", "Segoe UI Emoji", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(ch, s / 2, s / 2 + px * 0.06);
  c.size = s;
  if (EMOJI.size > 160) EMOJI.clear();
  EMOJI.set(key, c);
  return c;
}

// Unterkante des Bildes (0–1): dort stehen die Füße
function footLine(c) {
  try {
    const w = c.width; const d = c.getContext('2d').getImageData(0, 0, w, c.height).data;
    for (let y = c.height - 1; y > 0; y -= 2) { let n = 0; for (let x = 0; x < w; x += 3) if (d[(y * w + x) * 4 + 3] > 150) n += 1; if (n > 5) return y / c.height; }
  } catch { /* Bild nicht lesbar: Standardwert */ }
  return 0.88;
}

// Monster, die über dem Boden schweben
export const HOVER = new Set(['glutschwinge', 'funkenfalter', 'sturmadler', 'phoenix', 'leerenfresser', 'sturmwal', 'schlundhai', 'himmelsfuerst']);

// Monster- und Jägerbilder: normal, weiß (Treffer), rötlich (Ausholen)
export async function loadSprites(F, hunterOf, state) {
  const out = { boss: null, bossHit: null, bossRage: null, foot: 0.88, fighters: new Map() };
  const svg = spriteSvg(F.monsterId, 420);
  if (svg) {
    out.boss = await raster(svg, 420, 420);
    out.bossHit = tinted(out.boss, '#ffffff', 0.72);
    out.bossRage = tinted(out.boss, '#ff3010', 0.34);
  } else {
    const c = canvas(420, 420); const g = c.getContext('2d');
    g.font = '300px "Apple Color Emoji", "Segoe UI Emoji", system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(F.m.icon, 210, 225);
    out.boss = c; out.bossHit = tinted(c, '#ffffff', 0.72); out.bossRage = tinted(c, '#ff3010', 0.34);
  }
  out.foot = footLine(out.boss);
  for (const f of F.fighters) {
    const h = hunterOf(f.uid);
    if (!h) continue;
    const s = figureSvg(h, state).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="200" ');
    const img = await raster(s, 160, 200);
    // goldener Umriss für den Jäger, den du gerade steuerst (Rand = 5 % rundum)
    const gold = canvas(176, 220); const gg = gold.getContext('2d'); const sil = tinted(img, '#ffdf7a', 1);
    for (let i = 0; i < 12; i++) gg.drawImage(sil, 8 + Math.cos(i / 12 * 6.283) * 5, 10 + Math.sin(i / 12 * 6.283) * 5);
    out.fighters.set(f.uid, { img, gold, hit: tinted(img, '#ff5030', 0.6), white: tinted(img, '#ffffff', 0.75) });
  }
  return out;
}

// ── Landschaft ───────────────────────────────────────────
function rngFrom(seed) { let x = (seed * 7919 + 17) >>> 0; return () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; }; }
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

// Zeichnet das ganze Revier samt Rand auf eine Leinwand. M = Rand um das begehbare Feld, scale = Auflösung.
export function paintGround(theme, W, H, M, scale) {
  const c = canvas((W + 2 * M) * scale, (H + 2 * M) * scale);
  const g = c.getContext('2d');
  const rnd = rngFrom((theme.id || 'x').length * 31 + (theme.id || 'x').charCodeAt(0));
  g.scale(scale, scale); g.translate(M, M);
  const [A, B] = theme.ground;
  const bg = g.createRadialGradient(W / 2, H * 0.46, 60, W / 2, H * 0.5, H * 0.72);
  bg.addColorStop(0, shade(A, 1.08)); bg.addColorStop(0.55, A); bg.addColorStop(1, B);
  g.fillStyle = bg; g.fillRect(-M, -M, W + 2 * M, H + 2 * M);
  // weiche Flecken
  const soft = [[0, 0, 0], [255, 255, 255]].map((rgb) => {
    const s = canvas(64, 64); const q = s.getContext('2d'); const d = q.createRadialGradient(32, 32, 0, 32, 32, 32);
    d.addColorStop(0, `rgba(${rgb},1)`); d.addColorStop(0.55, `rgba(${rgb},.5)`); d.addColorStop(1, `rgba(${rgb},0)`); q.fillStyle = d; q.fillRect(0, 0, 64, 64);
    return s;
  });
  for (let i = 0; i < 190; i++) {
    const x = rnd() * (W + 2 * M) - M; const y = rnd() * (H + 2 * M) - M; const r = 40 + rnd() * 130;
    g.globalAlpha = 0.05 + rnd() * 0.09; g.drawImage(soft[rnd() < 0.55 ? 0 : 1], x - r, y - r * 0.6, r * 2, r * 1.2);
  }
  g.globalAlpha = 1;
  // kleine Steine und Tupfen geben dem Boden Halt
  for (let i = 0; i < 420; i++) {
    const x = rnd() * W; const y = rnd() * H; const r = 1 + rnd() * 3.4;
    g.globalAlpha = 0.16 + rnd() * 0.2; g.fillStyle = '#000'; g.beginPath(); g.ellipse(x + 1, y + r * 0.7, r * 1.2, r * 0.6, 0, 0, 7); g.fill();
    g.globalAlpha = 0.35 + rnd() * 0.35; g.fillStyle = shade(rnd() < 0.5 ? A : theme.rock, 0.8 + rnd() * 0.6); g.beginPath(); g.ellipse(x, y, r, r * 0.72, 0, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  const spot = () => [rnd() * W, rnd() * H];
  const lines = (n, color, width, len, glow = 0) => {
    g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round';
    if (glow) { g.shadowColor = color; g.shadowBlur = glow * scale; }
    for (let i = 0; i < n; i++) {
      let [x, y] = spot(); let a = rnd() * 6.28;
      g.beginPath(); g.moveTo(x, y);
      const k = 3 + Math.floor(rnd() * 4);
      for (let j = 0; j < k; j++) { a += (rnd() - 0.5) * 1.5; x += Math.cos(a) * len * (0.5 + rnd()); y += Math.sin(a) * len * (0.5 + rnd()); g.lineTo(x, y); }
      g.stroke();
    }
    g.shadowBlur = 0;
  };
  const dots = (n, colors, r0, r1, alpha = 0.6) => { for (let i = 0; i < n; i++) { const [x, y] = spot(); g.globalAlpha = alpha * (0.5 + rnd() * 0.5); g.fillStyle = colors[Math.floor(rnd() * colors.length)]; g.beginPath(); g.ellipse(x, y, r0 + rnd() * (r1 - r0), (r0 + rnd() * (r1 - r0)) * 0.7, 0, 0, 7); g.fill(); } g.globalAlpha = 1; };
  switch (theme.detail) {
    case 'grass': {
      g.lineCap = 'round';
      for (let i = 0; i < 620; i++) { const [x, y] = spot(); g.strokeStyle = shade(rnd() < 0.5 ? A : B, 0.72 + rnd() * 0.62); g.globalAlpha = 0.65; g.lineWidth = 1.5; g.beginPath(); for (const d of [-3, 0, 3]) { g.moveTo(x + d, y); g.lineTo(x + d * 1.9, y - 5 - rnd() * 5); } g.stroke(); }
      g.globalAlpha = 1; dots(46, theme.id === 'schattenforst' ? ['#8a7ab8', '#6a5a9a'] : ['#f0e6b0', '#e8c0d8', '#ffffff'], 1.4, 2.6, 0.9);
      break;
    }
    case 'crack': lines(46, 'rgba(30,16,8,.3)', 1.5, 22); dots(190, [shade(A, 1.25), shade(B, 0.75)], 1.5, 5, 0.6); break;
    case 'snow': dots(230, ['#ffffff', '#e8f4fc'], 4, 20, 0.32); lines(24, 'rgba(120,160,190,.28)', 1.5, 30); break;
    case 'lava': lines(26, theme.id === 'sonnenschmiede' ? '#fff0a0' : '#ff7a28', 2.4, 24, 9); dots(150, [shade(B, 0.7), shade(A, 1.2)], 1.5, 5, 0.6); break;
    case 'ripple': {
      for (let i = 0; i < 16; i++) { const [x, y] = spot(); const r = 26 + rnd() * 54; g.fillStyle = 'rgba(40,66,66,.5)'; g.beginPath(); g.ellipse(x, y, r, r * 0.55, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(180,215,200,.26)'; g.lineWidth = 1.4; for (const k of [0.95, 0.62]) { g.beginPath(); g.ellipse(x, y, r * k, r * 0.55 * k, 0, 0, 7); g.stroke(); } }
      for (let i = 0; i < 210; i++) { const [x, y] = spot(); g.strokeStyle = '#7d8f58'; g.globalAlpha = 0.6; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 6, y - 9 - rnd() * 7); g.stroke(); } g.globalAlpha = 1;
      break;
    }
    case 'cloud': for (let i = 0; i < 100; i++) { const [x, y] = spot(); const r = 30 + rnd() * 80; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.2)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); } break;
    case 'ice': lines(34, 'rgba(255,255,255,.5)', 1.6, 44); lines(20, 'rgba(40,90,130,.28)', 2, 40); dots(60, ['#ffffff'], 4, 14, 0.25); break;
    case 'crystal': for (let i = 0; i < 90; i++) { const [x, y] = spot(); const r = 4 + rnd() * 9; g.globalAlpha = 0.35 + rnd() * 0.4; g.fillStyle = ['#a8dcff', '#d8b8ff', '#8ab8f0'][i % 3]; g.beginPath(); g.moveTo(x, y - r * 1.5); g.lineTo(x + r * 0.7, y); g.lineTo(x, y + r * 0.6); g.lineTo(x - r * 0.7, y); g.fill(); } g.globalAlpha = 1; lines(20, 'rgba(15,30,60,.3)', 1.4, 22); break;
    default: dots(260, ['#ffffff', '#d8c8ff', '#a8d8ff'], 0.6, 1.9, 0.85); lines(12, 'rgba(180,150,255,.2)', 2, 46, 6); break;
  }
  // Rand: dunkler werdend, dicht bewachsen – so ist die Grenze des Reviers klar
  for (const [x0, y0, x1, y1] of [[0, 0, -M, 0], [W, 0, W + M, 0], [0, 0, 0, -M], [0, H, 0, H + M]]) {
    const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.62)');
    g.fillStyle = q; g.fillRect(-M, -M, W + 2 * M, H + 2 * M);
  }
  const put = (ch, x, y, px, alpha = 1) => { const e = emoji(ch, px); g.globalAlpha = 0.28 * alpha; g.fillStyle = '#000'; g.beginPath(); g.ellipse(x, y + px * 0.42, px * 0.42, px * 0.14, 0, 0, 7); g.fill(); g.globalAlpha = alpha; g.drawImage(e, x - e.size / 2, y - e.size / 2, e.size, e.size); g.globalAlpha = 1; };
  // Dichter Rand in drei Reihen, nach außen dunkler
  const edge = [];
  for (const [d, step] of [[128, 50], [76, 46], [26, 42]]) {
    for (let x = -d - 40; x < W + d + 40; x += step) edge.push([x + rnd() * 20, -d - rnd() * 22, d], [x + rnd() * 20, H + d + rnd() * 24, d]);
    for (let y = -d; y < H + d; y += step) edge.push([-d - rnd() * 24, y + rnd() * 20, d], [W + d + rnd() * 24, y + rnd() * 20, d]);
  }
  edge.sort((p, q) => p[1] - q[1]).forEach(([x, y, d]) => put(theme.deco[Math.floor(rnd() * theme.deco.length)], x, y, 34 + Math.floor(rnd() * 3) * 9, d > 100 ? 0.45 : d > 50 ? 0.75 : 1));
  return c;
}

export function rockSprite(theme, r, v, scale) {
  const S = r * 2.7; const c = canvas(S * scale, S * scale); const g = c.getContext('2d');
  g.scale(scale, scale); g.translate(S / 2, S / 2);
  const rnd = rngFrom(v * 13 + Math.round(r));
  const pts = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 6.283; const k = r * (0.86 + rnd() * 0.26); return [Math.cos(a) * k, Math.sin(a) * k * 0.86 - r * 0.16]; });
  const path = () => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(2, r * 0.62, r * 1.06, r * 0.42, 0, 0, 7); g.fill();
  path(); const q = g.createLinearGradient(-r, -r, r * 0.6, r); q.addColorStop(0, shade(theme.rock, 1.35)); q.addColorStop(0.5, theme.rock); q.addColorStop(1, shade(theme.rock, 0.55)); g.fillStyle = q; g.fill();
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.5; g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.moveTo(-r * 0.5, -r * 0.55); g.lineTo(-r * 0.05, -r * 0.2); g.lineTo(r * 0.2, -r * 0.62); g.stroke();
  c.size = S;
  return c;
}
