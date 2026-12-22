// Jagd zum Selbersteuern: Bildschirm, Steuerung und Darstellung. Gerechnet wird in systems/field.js,
// gezeichnet mit fieldart.js (Landschaft, Figuren) und fieldfx.js (Effekte).
//   openFieldHunt(expUid, { onNext })   eine laufende Jagd selbst spielen
//   fieldScreen(F, opts)                allgemein (auch für die Bestienarena)
import { game } from '../game.js';
import { CONFIG } from '../config.js';
import { MONSTERS } from '../data/monsters.js';
import { MATERIALS } from '../data/items.js';
import { CHESTS } from '../data/chests.js';
import { WEAPON_CLASSES } from '../data/weapons.js';
import { TRAITS } from '../systems/traits.js';
import { getHunter } from '../core/state.js';
import { createField, stepField, leadOf, fieldScore, gradeOf, finishField } from '../systems/field.js';
import { h, fmt, fmtTime } from './dom.js';
import { themeFor, paintGround, rockSprite, loadSprites, emoji, glowOf, HOVER } from './fieldart.js';
import { createFx, createWeather, createDark, vignette, glowSprite, drawZones, drawHazards, drawFalling } from './fieldfx.js';
import { portraitEl } from './portraits.js';
import { figureEl } from './figures.js';
import { confetti } from './fx.js';
import { play } from './sound.js';
import { battleMusic } from './music.js';
import { pref, setPref } from './listtools.js';
import { HEROES } from '../data/heroes.js';
import { REGIONS } from '../data/regions.js';
import '../systems/heropowers.js'; // Heldenkräfte melden sich bei systems/field.js an

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const M = 230;                 // gemalter Rand um das Revier
const RESULT_LOCK_MS = 1200;   // Schutz vor Fehltipps am Kampfende
let active = null;
export const fieldOpen = () => !!active;

const MOVE_NAMES = {
  claw: 'Prankenhieb', double: 'Doppelhieb', tail: 'Schwanzschlag', slam: 'Stampfer', breath: 'Feueratem', spikes: 'Eisdornen', spores: 'Giftsporen', bolts: 'Blitze',
  charge: 'Sturmangriff', leap: 'Sprung', feint: 'Prankenhieb', roar: 'Gebrüll', spit: 'Geschosse', quake: 'Erdbeben', meteors: 'Meteore', dive: 'Taucht ab',
  vortex: 'Sog – lauf weg!', roots: 'Ranken', web: 'Klebenetze', swarmstorm: 'Schwarm', sidestep: 'Krebsgang', gust: 'Windstoß',
};
const TIPS = [
  'Ausweichen im letzten Moment gilt als „perfekt“: kurze Zeitlupe und ein sicherer kritischer Treffer.',
  'Von hinten trifft dich kein Prankenhieb – aber bleib nicht zu lange dort, sonst schlägt der Schwanz zu.',
  'Lock ein stürmendes Monster gegen einen Felsen: Es ist dann benommen.',
  'Kopf und Schwanz brechen nach genug Schaden und geben Extrabeute.',
  'Schwere Schläge werfen Monster schneller um. Liegt es am Boden, trifft alles härter.',
  'Tippe auf ein Trupp-Bild, um den Jäger zu wechseln. Alle anderen kämpfen von selbst mit.',
  'Leuchtende Heilkräuter im Revier füllen Leben auf.',
  'Führst du einen Helden, wird aus dem Rudelangriff seine eigene Heldenkraft.',
];

// ── Jagd ─────────────────────────────────────────────────
export function openFieldHunt(expUid, { onNext } = {}) {
  const s = game.state;
  const exp = s.expeditions.find((e) => e.uid === expUid);
  if (!exp || active) return;
  exp.hold = s.time + 60000; // solange du spielst, löst sich die Jagd nicht von selbst auf (systems/expeditions.js)
  const F = createField(s, exp);
  fieldScreen(F, {
    title: F.m.name, sub: F.raid ? `Weltboss · ${CONFIG.field.raidTime} s für so viel Schaden wie möglich` : F.m.region,
    quitText: 'Kampf verlassen? Der Trupp kämpft dann von selbst weiter – das Ergebnis kommt wie bei einer normalen Jagd.',
    keep: () => { const e = game.state.expeditions.find((x) => x.uid === expUid); if (e) e.hold = game.state.time + 60000; },
    onQuit: () => { const e = game.state.expeditions.find((x) => x.uid === expUid); if (e) e.hold = 0; },
    result: (F2, close) => {
      const r = finishField(game.state, expUid, F2);
      if (r) r.seen = true;
      return [r && lootView(r), h('div', { class: 'f-result-btns' },
        h('button', { class: 'btn block', onClick: () => close() }, 'Weiter'),
        onNext && h('button', { class: 'btn block secondary', onClick: () => { close(); onNext(); } }, '🏹 Nächste Jagd'))];
    },
  });
}

function lootView(r) {
  const loot = Object.entries(r.loot || {}).sort((a, b) => MATERIALS[b[0]].rarity - MATERIALS[a[0]].rarity);
  const ups = r.party.filter((p) => p.levelUps > 0);
  return h('div', { class: 'f-loot' },
    h('div', { class: 'row wrap small center-row' },
      r.coins > 0 && h('span', { class: 'tag gold' }, `🪙 ${fmt(r.coins)}`), h('span', { class: 'tag' }, `⭐ ${fmt(r.xp)} EP`),
      loot.map(([id, n]) => h('span', { class: `tag rar-${MATERIALS[id].rarity}` }, `${MATERIALS[id].icon} ${MATERIALS[id].name} ×${n}`)),
      [r.chest, r.bossChest].filter(Boolean).map((id) => h('span', { class: 'tag gold' }, `${CHESTS[id].icon} ${CHESTS[id].name}`))),
    r.success && !r.raid && h('div', { class: 'small muted' }, r.bonusRolls > 0 ? `Darin: +${r.bonusRolls} Beute für Wertung ${r.grade}${r.bossChest ? ' und eine Kiste' : ''}` : 'Leichter Gegner – die Wertung bringt hier keine Extrabeute.'),
    r.raid && h('div', { class: 'small' }, `🌍 ${fmt(r.raid.dealt)} Schaden am Weltboss (${Math.round(r.raid.pct * 100)} % der Woche)${r.raid.killed ? ' – bezwungen!' : ''}`),
    ups.length > 0 && h('div', { class: 'small good-text' }, `⬆️ ${ups.map((p) => p.name).join(', ')} ${ups.length > 1 ? 'steigen' : 'steigt'} auf`),
    r.freed && h('div', { class: 'small good-text' }, `🛖 Außenposten befreit: ${REGIONS[r.freed.id].name} – 12 h doppelter Ertrag`),
    r.trophy && h('div', { class: 'small good-text' }, '🏆 Neue Trophäe!'),
    r.bounties && h('div', { class: 'small good-text' }, '🎯 Kopfgeld erfüllt – am Brett abholen'),
    r.pet && h('div', { class: 'small good-text' }, '🐾 Ein Jungtier ist dem Trupp gefolgt!'));
}

// ── Bildschirm ───────────────────────────────────────────
// opts: title, sub, cls, quitText, keep() (läuft alle paar Sekunden), onQuit(), result(F, close) → Elemente
export async function fieldScreen(F, opts) {
  if (active) return;
  const s = game.state;
  const theme = themeFor(F.monsterId);
  const calm = document.body.classList.contains('no-motion') || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const v = F.veteran;
  const tr = F.m.trait && TRAITS[F.m.trait];
  const cleanup = [];
  const listen = (el, type, fn, o) => { el.addEventListener(type, fn, o); cleanup.push(() => el.removeEventListener(type, fn, o)); };

  // ── Aufbau ──
  const cv = h('canvas', { class: 'f-canvas' });
  const hpCur = h('i', { class: 'cur' }); const hpTrail = h('i', { class: 'trail' }); const hpText = h('b', {}, '');
  const poiseBar = h('i'); const timer = h('b', { class: 'f-time' }, ''); const lives = h('div', { class: 'f-lives' }, '');
  const partEls = F.raid ? {} : { kopf: h('span', { class: 'f-part' }, h('i'), h('em', {}, 'Kopf')), schwanz: h('span', { class: 'f-part tailpart' }, h('i'), h('em', {}, 'Schwanz')) };
  const moveEl = h('div', { class: 'f-move' });
  const call = h('div', { class: 'f-call' });
  const combo = h('div', { class: 'f-combo' });
  const members = F.fighters.map((f) => {
    const hunter = getHunter(s, f.uid);
    const hp = h('i'); const cd = h('span', { class: 'cd' }, '');
    const el = h('button', { class: 'f-member', 'aria-label': `Zu ${f.name} wechseln` }, h('span', { class: 'pic' }, hunter ? figureEl(hunter, s) : '🧑'), h('span', { class: 'mhp' }, hp), cd);
    return { f, el, hp, cd };
  });
  const B = (cls, icon, label) => h('button', { class: `f-btn ${cls}`, 'aria-label': label }, h('b', {}, icon), h('span', {}, label));
  const bAtk = B('atk', '⚔️', 'Angriff'); const bDodge = B('dodge', '🌀', 'Rolle'); const bHeavy = B('heavy', '💪', 'Schwer');
  const bSpecial = B('special', '💥', 'Spezial'); const bPotion = B('potion', '🧪', '');
  const knob = h('i'); const base = h('div', { class: 'f-stick idle' }, knob);
  const stickZone = h('div', { class: 'f-stickzone' }, base);
  const btns = h('div', { class: 'f-btns' }, bAtk, bDodge, bHeavy, bSpecial, bPotion);
  const pauseBox = h('div', { class: 'f-pausebox hidden' });
  const resultBox = h('div', { class: 'boss-result f-result hidden' });
  const cover = h('div', { class: 'f-cover' }, portraitEl(F.monsterId, { veteran: v, cls: 'f-cover-pic' }), h('h2', {}, opts.title || F.m.name), h('div', { class: 'small muted' }, opts.sub || theme.name),
    tr && h('div', { class: 'small f-trait' }, `${tr.icon} ${tr.name}: ${tr.text}`), h('p', { class: 'small f-tip' }, `💡 ${TIPS[Math.floor(Math.random() * TIPS.length)]}`));
  const root = h('div', { id: 'field', class: `${v ? 'vet' : ''} ${v === 'legend' ? 'legend' : ''} ${v === 'alpha' ? 'alpha' : ''} ${opts.cls || ''} ${pref('fieldLeft', false) ? 'lefty' : ''}` },
    cv, stickZone,
    h('div', { class: 'f-top' },
      h('div', { class: 'f-row' },
        h('button', { class: 'f-pause', 'aria-label': 'Pause', onClick: () => pause() }, '⏸'),
        h('div', { class: 'f-boss' },
          h('div', { class: 'f-name' }, h('span', { class: 'n' }, opts.title || F.m.name), tr && h('span', { class: 'f-tr' }, tr.icon)),
          h('div', { class: 'f-hp' }, hpTrail, hpCur, hpText),
          h('div', { class: 'f-sub' }, h('div', { class: 'f-poise' }, poiseBar), Object.values(partEls))),
        h('div', { class: 'f-info' }, timer, lives)),
      h('div', { class: 'f-party' }, members.map((x) => x.el)),
      moveEl),
    combo, call, btns, pauseBox, cover, resultBox);
  document.body.append(root);
  active = { F, root };
  setTimeout(() => root.classList.add('in'), 20);

  // ── Zeichenfläche ──
  const g = cv.getContext('2d', { alpha: false });
  let quality = 2; let W = 0; let H = 0; let dpr = 1; let baseZ = 1; let dark = null; let vig = null; let weather = null;
  const resize = () => {
    W = root.clientWidth || window.innerWidth; H = root.clientHeight || window.innerHeight;
    dpr = Math.min(quality, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    baseZ = clamp(Math.sqrt(W * H) / 640, 0.78, 1.7);
    dark = createDark(W, H); vig = vignette(W, H); weather = createWeather(theme.weather, W, H, calm || quality < 1.5);
  };
  resize();
  listen(window, 'resize', resize);

  const fx = createFx({ calm: calm || pref('fieldCalm', false) });
  const vis = new Map(F.fighters.map((f) => [f.uid, { flip: false, flash: 0, bob: Math.random() * 6, px: f.x - 20, py: f.y + 10 }]));
  const V = { flip: false, flash: 0, red: 0, white: 0, perf: 0, dead: 0, combo: 0, comboT: 0, trail: 1, breath: 0, moveT: 0, time: 0, callT: 0, spin: 0 };
  const cam = { x: 0, y: 0, k: 1 };
  let ground = null; let rocks = new Map(); let art = null;
  let paused = true; let ready = false; let closed = false; let shown = false; let intro = 1.5; let keepT = 0;

  // ── Steuerung ──
  const inp = { x: 0, y: 0, attack: false, heavy: false, dodge: false, special: false, potion: false, swap: null };
  const keys = new Set();
  let held = false; let tapT = 0; let sid = null; let sx = 0; let sy = 0;
  const R = 46;
  const stick = (e) => {
    const box = stickZone.getBoundingClientRect();
    let dx = e.clientX - sx; let dy = e.clientY - sy; let d = Math.hypot(dx, dy);
    if (d > R * 1.45) { const o = 1 - (R * 1.45) / d; sx += dx * o; sy += dy * o; dx = e.clientX - sx; dy = e.clientY - sy; d = Math.hypot(dx, dy); } // Knüppel zieht nach
    const mag = clamp((d - 5) / (R - 5), 0, 1);
    inp.x = d ? (dx / d) * mag : 0; inp.y = d ? (dy / d) * mag : 0;
    base.style.transform = `translate(${sx - box.left}px, ${sy - box.top}px)`;
    const q = Math.min(d, R); knob.style.transform = `translate(${d ? (dx / d) * q : 0}px, ${d ? (dy / d) * q : 0}px)`;
  };
  const stickHome = () => { base.classList.add('idle'); knob.style.transform = ''; base.style.transform = ''; };
  listen(stickZone, 'pointerdown', (e) => { e.preventDefault(); if (sid != null) return; sid = e.pointerId; try { stickZone.setPointerCapture(sid); } catch { /* egal */ } sx = e.clientX; sy = e.clientY; base.classList.remove('idle'); stick(e); });
  listen(stickZone, 'pointermove', (e) => { if (e.pointerId === sid) stick(e); });
  for (const t of ['pointerup', 'pointercancel']) listen(stickZone, t, (e) => { if (e.pointerId !== sid) return; sid = null; inp.x = 0; inp.y = 0; stickHome(); });
  const press = (el, down, up) => {
    listen(el, 'pointerdown', (e) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* egal */ } el.classList.add('on'); down(); });
    for (const t of ['pointerup', 'pointercancel']) listen(el, t, () => { el.classList.remove('on'); up?.(); });
  };
  press(bAtk, () => { held = true; tapT = 0.16; }, () => { held = false; });
  press(bDodge, () => { inp.dodge = true; });
  press(bHeavy, () => { inp.heavy = true; });
  press(bSpecial, () => { inp.special = true; });
  press(bPotion, () => { inp.potion = true; });
  for (const x of members) press(x.el, () => { inp.swap = x.f.uid; });
  listen(root, 'contextmenu', (e) => e.preventDefault());
  listen(root, 'touchmove', (e) => { if (!e.target.closest?.('.f-pausebox, .f-result')) e.preventDefault(); }, { passive: false });
  const KEY = { KeyJ: 'attack', KeyK: 'dodge', Space: 'dodge', KeyL: 'heavy', KeyI: 'special', KeyU: 'special', KeyO: 'potion' };
  listen(window, 'keydown', (e) => {
    if (e.code === 'Escape' && !shown) { if (paused && ready) resume(); else pause(); return; }
    if (paused || e.repeat) return;
    keys.add(e.code);
    const k = KEY[e.code];
    if (k === 'attack') { held = true; tapT = 0.16; } else if (k) inp[k] = true;
    if (/^Digit[1-9]$/.test(e.code)) { const x = members[Number(e.code[5]) - 1]; if (x) inp.swap = x.f.uid; }
    if (k || e.code.startsWith('Arrow')) e.preventDefault();
  });
  listen(window, 'keyup', (e) => { keys.delete(e.code); if (KEY[e.code] === 'attack') held = false; });
  const keyDir = () => { const x = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0); const y = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0); return x || y ? [x, y] : null; };
  listen(document, 'visibilitychange', () => { if (document.hidden && ready && !F.over) pause(); });

  // ── Meldungen ──
  const callout = (text, sub = '', cls = '') => { call.replaceChildren(h('div', { class: `c ${cls}` }, h('b', {}, text), sub && h('span', {}, sub))); V.callT = 1.5; };
  const lastPlay = {};
  const say = (name, gap = 0.07) => { if ((lastPlay[name] ?? -9) + gap > V.time) return; lastPlay[name] = V.time; play(name); };
  const leadIcon = () => { const l = leadOf(F); bAtk.firstChild.textContent = WEAPON_CLASSES[l.cls]?.icon || '⚔️'; bSpecial.firstChild.textContent = HEROES[l.hero]?.power.icon || '💥'; };

  // Heldenkräfte (systems/heropowers.js)
  function heroFx({ kind, x, y, icon }) {
    if (kind === 'arrow') { fx.slash({ x: x - 26, y: y - 74 }, { kind: 'thrust', a: 1.2, r: 96, w: 7, color: '#ffe9c4', dur: 0.2 }); fx.spark(x, y, '#ffe2a8', 5); say('bow', 0.05); } else if (kind === 'bolt') { fx.bolt(x, y); fx.spark(x, y, '#ffe45a', 9, { speed: 230 }); fx.shake(5); V.white = Math.max(V.white, 0.2); say('boom', 0.12); } else if (kind === 'heal') { fx.puff(x, y, '#8fe06a', 9, { size: 13, up: 70 }); fx.ring(x, y, 5, 44, '#b8f09a', { dur: 0.55 }); fx.text(x, y, '+Leben', { size: 15, color: '#9ff07a', dur: 1 }); say('claim'); } else if (kind === 'quake') { for (const r of [120, 200, 280]) fx.ring(x, y, 20, r, '#e8c89a', { dur: 0.4 + r / 700, w: 9 }); fx.shard(x, y, 150, '#a89478'); fx.shard(x, y, 90, '#c8b090'); fx.puff(x, y, '#d8c8b0', 14, { size: 30, speed: 170 }); fx.shake(15); play('stomp'); } else if (kind === 'pet') { fx.text(x, y, icon, { size: 30, dur: 0.6, up: 26, spread: 0 }); fx.slash({ x, y }, { kind: 'claw', a: Math.random() * TAU, r: 46, arc: 1.8, w: 14, color: '#ffe6b0' }); fx.spark(x, y, '#ffe6b0', 6); say('hit', 0.05); } else if (kind === 'shield') { fx.ring(x, y, 6, 40, '#9ac8ff', { dur: 0.6, w: 6 }); fx.puff(x, y, '#9ac8ff', 5, { size: 15, up: 36 }); say('swap'); } else if (kind === 'flame') { fx.flame(x, y, '#ff8a3a', 9, { r: 14, up: 110 }); say('boom', 0.3); } else if (kind === 'shadow') { for (const r of [90, 170, 260]) fx.ring(x, y, 10, r, '#8a6aff', { dur: 0.5 + r / 500, w: 8 }); fx.puff(x, y, '#4a3a8a', 12, { size: 30, speed: 120 }); V.perf = 0.9; }
  }

  function onEvent(ev) {
    const b = F.boss; const f = ev.f; const isLead = f && f.i === F.lead; const x = f && vis.get(f.uid);
    switch (ev.type) {
      case 'swing2': {
        const C = WEAPON_CLASSES[f.cls]; const A = f.atk;
        if (isLead) say(C.shot ? 'bow' : ev.heavy ? 'heavy' : 'slash', 0.04);
        if (C.shot || !A) break;
        const color = ev.elem ? glowOf(ev.elem) : '#ffe9c4'; const r = A.range + 14;
        if (ev.heavy && A.times > 1) for (let i = 0; i < 3; i++) setTimeout(() => { if (!closed) fx.slash(f, { a: f.face + i * 2, r, arc: 5, dur: 0.2, w: 11, color, kind: 'triple', dir: i % 2 ? 1 : -1 }); }, i * 110);
        else fx.slash(f, { a: f.face, r, arc: Math.min(A.arc, 5.6) * (ev.heavy ? 1 : 1.15), dur: ev.heavy ? 0.36 : f.cls === 'axe' ? 0.32 : 0.22, w: (ev.heavy ? 22 : f.cls === 'axe' ? 19 : 12) * (isLead ? 1 : 0.7), color, dir: ev.n % 2 ? -1 : 1, kind: f.cls === 'spear' ? 'thrust' : f.cls === 'claw' ? 'triple' : 'arc' });
        break;
      }
      case 'hit': {
        const col = ev.elem ? glowOf(ev.elem) : '#ffe2a8'; const block = ev.note === 'block';
        fx.spark(ev.x, ev.y, block ? '#cfd8e4' : col, ev.lead ? (ev.heavy ? 16 : 8) : 3, { speed: ev.heavy ? 260 : 170 });
        if (!ev.add && (ev.lead || V.flash < 0.05)) V.flash = Math.max(V.flash, ev.lead ? 0.9 : 0.22);
        fx.text(ev.x, ev.y, `${block ? '🛡️' : ''}${fmt(Math.max(1, Math.round(ev.dmg)))}`, ev.lead
          ? { size: ev.heavy ? 27 : ev.crit ? 24 : 18, color: block ? '#c8d4e4' : ev.crit ? '#ffe066' : '#ffffff', dur: ev.crit || ev.heavy ? 1 : 0.75 }
          : { size: 12, color: '#e6d8bc', dur: 0.6, up: 30, weight: 700, spread: 34 });
        if (ev.lead) { say(ev.heavy ? 'heavy' : 'hit', 0.05); fx.shake(ev.heavy ? 7 : ev.crit ? 3.6 : 1.5); V.combo += 1; V.comboT = 2.4; }
        break;
      }
      case 'hurt':
        x.flash = 1;
        if (ev.lead) { V.red = 1; V.combo = 0; fx.shake(8); say('hurt'); fx.text(f.x, f.y, `−${Math.round(ev.dmg)}`, { size: 20, color: '#ff7a5a', dur: 0.9 }); } else fx.text(f.x, f.y, `−${Math.round(ev.dmg)}`, { size: 11, color: '#ff9a7a', dur: 0.6, up: 26, weight: 700 });
        fx.spark(f.x, f.y, '#ff6a4a', ev.lead ? 8 : 3);
        break;
      case 'perfect': V.perf = 0.7; callout('PERFEKT!', 'Nächster Treffer kritisch', 'good'); play('perfect'); fx.ring(f.x, f.y, 8, 70, '#a8f0ff', { dur: 0.45 }); break;
      case 'dodge': fx.text(f.x, f.y, 'Ausgewichen', { size: 13, color: '#b8f09a', dur: 0.7 }); say('whoosh'); break;
      case 'stun': fx.text(f.x, f.y, 'Gelähmt!', { size: 17, color: '#e2c4ff', dur: 1 }); break;
      case 'roll': fx.puff(f.x, f.y + 4, '#d8ccb8', isLead ? 5 : 2, { size: 11 }); if (isLead) say('roll'); break;
      case 'wind': say('charge'); break;
      case 'swap': leadIcon(); say('swap'); fx.ring(f.x, f.y, 6, 44, '#ffe08a', { dur: 0.4 }); if (!ev.forced) fx.text(f.x, f.y - 14, f.name, { size: 14, color: '#ffe08a', dur: 1, spread: 0 }); break;
      case 'faint': callout(`💫 ${f.name} geht zu Boden!`, F.over ? '' : `Noch ${CONFIG.hunt.faintLimit - ev.n}× erlaubt`, 'bad'); fx.shake(10); play('fail'); break;
      case 'ko': fx.text(f.x, f.y, '💫', { size: 18, dur: 1 }); break;
      case 'back': fx.text(f.x, f.y, `${f.name} ist zurück`, { size: 12, color: '#b8f09a', dur: 1.1 }); fx.ring(f.x, f.y, 4, 34, '#b8f09a'); break;
      case 'drink': say('drink'); break;
      case 'healed': case 'herb': fx.text(f.x, f.y, ev.type === 'herb' ? '🌿 +Leben' : '+Leben', { size: 15, color: '#9ff07a', dur: 1 }); fx.puff(f.x, f.y, '#8fe06a', 7, { size: 11, up: 50 }); if (ev.type === 'herb') say('claim'); break;
      case 'special': { const p = HEROES[f.hero]?.power; callout(p ? `${p.icon} ${p.name}!` : '💥 Rudelangriff!', p ? f.name : '', 'gold'); play('charge'); V.white = 0.35; break; }
      case 'heroFx': heroFx(ev); break;
      case 'specialHit': play('boom'); fx.shake(14); V.white = 0.8; fx.ring(b.x, b.y, 20, b.r + 170, '#ffe08a', { dur: 0.6, w: 12 }); fx.spark(b.x, b.y, '#ffe08a', 26, { speed: 380, size: 4 }); break;
      case 'strike': { const z = ev.zone; if (z.stun) break; fx.strike(z); if (z.dmg >= 1) { say('stomp', 0.16); fx.shake(ev.big ? 7 : 3); } break; }
      case 'cast': V.moveT = 1.3; if (MOVE_NAMES[ev.id]) { moveEl.textContent = MOVE_NAMES[ev.id]; moveEl.classList.add('in'); } if (['slam', 'charge', 'quake', 'leap', 'meteors', 'dive', 'vortex', 'breath'].includes(ev.id)) say('alarmShort'); break;
      case 'roar': say('roarBig', 0.5); if (!ev.quiet) { fx.shake(9); for (let i = 0; i < 3; i++) setTimeout(() => { if (!closed) fx.ring(b.x, b.y, b.r, 250, '#d8b8ff', { dur: 0.5, w: 7 }); }, i * 110); } break;
      case 'breath': say('boom', 0.3); V.breath = 0.35; break;
      case 'spit': say('whoosh'); break;
      case 'dash': say('whoosh'); fx.puff(b.x, b.y + b.r * 0.5, '#d8c8b0', 8, { size: 24, speed: 80 }); break;
      case 'jump': say('whoosh'); fx.puff(b.x, b.y + b.r * 0.5, '#d8c8b0', 7, { size: 22, speed: 90 }); break;
      case 'dive': say('stomp'); fx.puff(b.x, b.y, '#b89a78', 10, { size: 26, speed: 110 }); break;
      case 'surface': play('boom'); fx.shake(9); for (let i = 0; i < 12; i++) fx.spark(b.x, b.y, theme.rock, 2, { speed: 280, size: 6, up: 260, life: 0.8 }); break;
      case 'feint': fx.text(b.x, b.y - b.r, 'Finte!', { size: 15, color: '#ffc08a' }); break;
      case 'evade': fx.text(b.x, b.y - b.r, 'Weicht aus!', { size: 14, color: '#cfe4ff' }); fx.puff(b.x, b.y + b.r * 0.4, '#d8c8b0', 4); break;
      case 'vortex': say('charge'); break;
      case 'channel': callout(ev.kind === 'heal' ? '💚 Es regeneriert sich!' : '🛡️ Es panzert sich!', ev.kind === 'heal' ? 'Greif an, um es zu stören' : 'Schwerer Schlag bricht den Panzer', 'warn'); break;
      case 'interrupt': callout('✋ Unterbrochen!', '', 'good'); play('breakPart'); break;
      case 'shieldBreak': case 'armorBreak': callout('💥 Panzer gebrochen!', '', 'good'); play('breakPart'); fx.shake(8); fx.spark(b.x, b.y, '#d8e0ea', 18, { speed: 280, size: 4 }); break;
      case 'topple': callout('UMGEWORFEN!', 'Jetzt draufhauen', 'gold'); play('stomp'); fx.shake(10); fx.puff(b.x, b.y + b.r * 0.4, '#d8c8b0', 12, { size: 28, speed: 130 }); break;
      case 'partBreak': callout(`🔨 ${ev.part === 'kopf' ? 'Kopf' : 'Schwanz'} gebrochen!`, 'Extrabeute gesichert', 'gold'); play('breakPart'); fx.shake(8); fx.spark(b.x, b.y, '#ffd36a', 20, { speed: 300, size: 4.4, up: 200 }); break;
      case 'bonk': callout('Gegen den Felsen!', 'Es ist benommen', 'gold'); play('stomp'); fx.shake(12); for (let i = 0; i < 14; i++) fx.spark(ev.x, ev.y, theme.rock, 1, { speed: 260, size: 7, up: 240, life: 0.9 }); break;
      case 'enrage': callout('💢 RASEREI!', '', 'bad'); root.classList.add('enraged'); play('roarBig'); fx.shake(9); break;
      case 'revive': callout('💀 Es erhebt sich wieder!', '', 'bad'); play('roarBig'); V.white = 0.6; fx.shake(12); break;
      case 'brood': fx.text(b.x, b.y - b.r, 'Ruft Brut!', { size: 15, color: '#ffc08a' }); break;
      case 'addDown': fx.puff(ev.x, ev.y, '#a88a6a', 6); break;
      case 'over': finish(); break;
      default: break;
    }
  }

  // ── Zeichnen ──
  const ell = (x, y, rx, ry, color, a) => { g.globalAlpha = a; g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
  function drawHunter(f) {
    const x = vis.get(f.uid); const I = art.fighters.get(f.uid); const lead = f.i === F.lead;
    const down = f.out > 0;
    ell(f.x, f.y + 3, 13, 5, '#000', 0.3);
    if (lead && !down) {
      g.globalAlpha = 0.95; g.strokeStyle = '#ffd86a'; g.lineWidth = 2.4; g.beginPath(); g.ellipse(f.x, f.y + 3, 19, 8.5, 0, 0, TAU); g.stroke();
      if (f.stam < 99) { g.lineWidth = 4; g.strokeStyle = f.stam < CONFIG.field.rollCost ? '#ff6a4a' : '#8fe06a'; g.beginPath(); g.ellipse(f.x, f.y + 3, 24, 11.5, 0, Math.PI * 0.5, Math.PI * 0.5 + TAU * (f.stam / 100)); g.stroke(); }
    }
    if (f.pet && !down) { const e = emoji(f.pet, 17); g.globalAlpha = 1; g.drawImage(e, x.px - e.size / 2, x.py - e.size / 2 - (x.pmove ? Math.abs(Math.sin(V.time * 11 + f.i)) * 4 : 0), e.size, e.size); }
    if (!I) return;
    const c = Math.cos(f.face); if (c > 0.15) x.flip = false; else if (c < -0.15) x.flip = true;
    let rot = 0; let oy = 0; let ox = 0; let sxs = 1; let sys = 1;
    if (down) rot = Math.PI / 2 * (x.flip ? -1 : 1); else if (f.state === 'roll') { rot = (f.st / f.dur) * TAU * (Math.cos(f.dir) < 0 ? -1 : 1); sxs = sys = 0.84; oy = -5; } else if (f.moving) { oy = -Math.abs(Math.sin(V.time * 12 + x.bob)) * 4.5; rot = Math.cos(f.face) * 0.09; } else if (f.state === 'atk' && f.atk) { const k = clamp(f.st / (f.atk.hitAt + 0.06), 0, 1); rot = (x.flip ? -1 : 1) * (0.34 * k - 0.12); ox = c * 5 * k; } else if (f.state === 'wind') { rot = (x.flip ? 1 : -1) * 0.22; ox = Math.sin(V.time * 60) * 1.2; } else if (f.state === 'special') { oy = -Math.sin(Math.min(1, f.st / 0.62) * Math.PI) * 62; rot = (f.st / 0.62) * TAU * (x.flip ? -1 : 1); if (f.st > 0.62) rot = 0; } else sys = 1 + Math.sin(V.time * 3 + x.bob) * 0.015;
    const hh = lead ? 60 : 54; const ww = hh * 0.8;
    if (F.guard > 0 && !down) { g.globalAlpha = 0.5 + 0.15 * Math.sin(V.time * 7 + f.i); g.strokeStyle = '#9ad0ff'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(f.x, f.y - 20, 21, 32, 0, 0, TAU); g.stroke(); g.globalAlpha = 0.14; g.fillStyle = '#7ab8ff'; g.fill(); }
    if (f.critT > 0) { const w = 92; g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.42; g.drawImage(glowSprite('#8a6aff'), f.x - w / 2, f.y - 22 - w / 2, w, w); g.globalCompositeOperation = 'source-over'; }
    if (f.state === 'wind' || f.buff > 0) { const s1 = glowSprite(f.buff > 0 ? '#ff9040' : glowOf(f.elem)); const w = 70 + (f.state === 'wind' ? 50 * (f.st / f.dur) : 10); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5; g.drawImage(s1, f.x - w / 2, f.y - 22 - w / 2, w, w); g.globalCompositeOperation = 'source-over'; }
    g.save(); g.translate(f.x + ox, f.y + 5 + oy - (f.state === 'roll' || f.state === 'special' ? hh * 0.45 : 0)); g.rotate(rot); g.scale((x.flip ? -1 : 1) * sxs, sys);
    g.globalAlpha = down ? 0.62 : f.inv > 0.4 && Math.sin(V.time * 30) > 0.3 ? 0.55 : 1;
    const top = f.state === 'roll' || f.state === 'special' ? -hh * 0.52 : -hh * 0.96;
    if (lead && !down) g.drawImage(I.gold, -ww / 2 - ww * 0.05, top - hh * 0.05, ww * 1.1, hh * 1.1);
    g.drawImage(I.img, -ww / 2, top, ww, hh);
    if (x.flash > 0) { g.globalAlpha = x.flash; g.drawImage(I.hit, -ww / 2, top, ww, hh); }
    if (f.nextCrit) { g.globalAlpha = 0.35 + 0.25 * Math.sin(V.time * 12); g.drawImage(I.white, -ww / 2, top, ww, hh); }
    g.restore();
    g.globalAlpha = 1;
    if (down) { g.font = '800 13px system-ui'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#000'; g.fillStyle = '#ffd8a8'; const t = `💫 ${Math.ceil(f.out)}`; g.strokeText(t, f.x, f.y - 22); g.fillText(t, f.x, f.y - 22); return; }
    if (!lead && f.hp < f.maxHp * 0.98) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(f.x - 14, f.y - hh + 1, 28, 4); g.fillStyle = f.hp < f.maxHp * 0.35 ? '#ff6a4a' : '#8fe06a'; g.fillRect(f.x - 13, f.y - hh + 2, 26 * (f.hp / f.maxHp), 2); }
    if (lead) { g.fillStyle = '#ffd86a'; const y = f.y - hh - 9 + Math.sin(V.time * 5) * 2; g.beginPath(); g.moveTo(f.x - 6, y - 7); g.lineTo(f.x + 6, y - 7); g.lineTo(f.x, y + 1); g.closePath(); g.fill(); }
    const badge = f.state === 'stun' ? '💫' : f.state === 'drink' ? '🧪' : f.dot ? (f.dot.elem === 'gift' ? '🤢' : '🔥') : f.slowT > 0.3 ? '🥶' : null;
    if (badge) { const e = emoji(badge, 15); g.drawImage(e, f.x + 8, f.y - hh - 4, e.size, e.size); }
  }

  function drawBoss() {
    const b = F.boss; const dead = V.dead;
    if (b.hidden) return;
    const hover = HOVER.has(F.monsterId) && b.state !== 'down' && !dead;
    const alt = (b.air ? Math.sin(Math.PI * clamp(b.air.k || 0, 0, 1)) * 170 : 0) + (hover ? 13 + Math.sin(V.time * 2.4) * 5 : 0);
    const foot = b.y + b.r * 0.62;
    ell(b.x, foot, b.r * 1.12 * (1 - alt / 420), b.r * 0.42 * (1 - alt / 420), '#000', 0.36 * (1 - dead * 0.6));
    if (!dead && !F.raid) { // goldener Bogen = Kopf, blauer = Schwanz (bis sie gebrochen sind)
      g.lineWidth = 3.5; g.lineCap = 'round';
      if (!b.parts.kopf.broken) { g.globalAlpha = 0.6; g.strokeStyle = '#ffd36a'; g.beginPath(); g.arc(b.x, b.y, b.r + 9, b.face - 0.62, b.face + 0.62); g.stroke(); }
      if (!b.parts.schwanz.broken) { g.globalAlpha = 0.6; g.strokeStyle = '#7ac0ff'; g.beginPath(); g.arc(b.x, b.y, b.r + 9, b.face + Math.PI - 0.62, b.face + Math.PI + 0.62); g.stroke(); }
    }
    if (b.enraged && !dead) { const q = glowSprite('#ff4020'); const w = b.r * (3.6 + Math.sin(V.time * 9) * 0.3); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.34; g.drawImage(q, b.x - w / 2, b.y - w * 0.56, w, w); g.globalCompositeOperation = 'source-over'; }
    const c = Math.cos(b.face); if (c > 0.25) V.flip = false; else if (c < -0.25) V.flip = true;
    const dir = V.flip ? -1 : 1;
    const z = b.zone && !b.zone.done && b.zone.t >= 0 ? b.zone : null; const k = z ? clamp(z.t / (z.fake || z.warn), 0, 1) : 0;
    let rot = 0; let kx = 1; let ky = 1; let ox = 0; let oy = 0;
    const size = b.r * 3.35;
    if (dead) { rot = dir * -1.35 * Math.min(1, dead * 1.6); ky = 1 - 0.1 * dead; } else if (b.state === 'down') { const q = Math.min(1, b.st * 5, (b.dur - b.st) * 4); rot = dir * -1.2 * q; oy = -4 * q; } else if (b.state === 'intro') { ky = 1 + Math.sin(b.st * 5) * 0.05; kx = 1 / ky; } else if (b.state === 'cast') {
      const back = Math.sin(k * Math.PI * 0.5) * 0.13; ky = 1 - back * 0.8; kx = 1 + back * 0.6; rot = -dir * back * 0.6; ox = -Math.cos(b.face) * back * 60;
      if (b.air) { ky = 1.08; kx = 0.95; rot = dir * 0.2; }
      if (b.channel) kx = ky = 1 + Math.sin(V.time * 8) * 0.03;
    } else if (b.moving) { rot = Math.sin(V.time * 9) * 0.045; oy = -Math.abs(Math.sin(V.time * 9)) * 5; } else { ky = 1 + Math.sin(V.time * 2.6) * 0.018; }
    if (b.lunge > 0) { const q = b.lunge; ox += Math.cos(b.face) * 26 * q; oy += Math.sin(b.face) * 16 * q; kx *= 1 + 0.1 * q; rot += dir * 0.16 * q; }
    if (b.dash) { rot = dir * 0.17; kx = 1.1; ky = 0.93; }
    g.save(); g.translate(b.x + ox, foot - alt + oy); g.rotate(rot); g.scale(dir * kx, ky);
    g.globalAlpha = dead ? Math.max(0.35, 1 - dead * 0.5) : 1;
    const top = -size * art.foot;
    g.drawImage(art.boss, -size / 2, top, size, size);
    const rage = b.state === 'cast' && z && z.dmg > 0 ? k * 0.75 : b.enraged ? 0.3 + 0.2 * Math.sin(V.time * 9) : 0;
    if (rage > 0.02 && !dead) { g.globalAlpha = rage; g.drawImage(art.bossRage, -size / 2, top, size, size); }
    if (V.flash > 0) { g.globalAlpha = V.flash * 0.85; g.drawImage(art.bossHit, -size / 2, top, size, size); }
    g.restore(); g.globalAlpha = 1;
    const head = foot - size * 0.86 - alt;
    if (b.state === 'down' && !dead) for (let i = 0; i < 3; i++) { const a = V.time * 4 + (i / 3) * TAU; const e = emoji('⭐', 15); g.drawImage(e, b.x + Math.cos(a) * b.r * 0.8 - e.size / 2, b.y - b.r * 0.9 + Math.sin(a) * 9 - e.size / 2, e.size, e.size); }
    if (b.channel) {
      const heal = b.channel.type === 'heal'; const col = heal ? '#7ae06a' : '#a8d8ff'; const w = b.r * 3.3;
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.4 + 0.15 * Math.sin(V.time * 8); g.drawImage(glowSprite(col), b.x - w / 2, b.y - w / 2, w, w); g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 0.9; g.strokeStyle = col; g.lineWidth = 4; g.beginPath(); g.arc(b.x, b.y, b.r + 20, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - b.channel.t / b.channel.dur)); g.stroke();
      if (heal && Math.random() < 0.4) fx.text(b.x, head + 40, '+', { size: 18, color: '#9ff07a', dur: 0.8, spread: b.r });
    }
    g.globalAlpha = 1;
  }

  function draw() {
    const z = baseZ * cam.k; const Z = z * dpr;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#0c0806'; g.fillRect(0, 0, cv.width, cv.height);
    if (!ground || !art) return;
    g.setTransform(Z, 0, 0, Z, -cam.x * Z + fx.sx * dpr, -cam.y * Z + fx.sy * dpr);
    g.drawImage(ground, -M, -M, F.W + 2 * M, F.H + 2 * M);
    drawHazards(g, F, V.time);
    drawZones(g, F, V.time);
    fx.drawBelow(g);
    // Alles, was steht, von hinten nach vorn
    const list = [];
    for (const r of F.rocks) list.push([r.y + r.r * 0.6, () => { const c = rocks.get(r.v + '|' + Math.round(r.r)); if (c) g.drawImage(c, r.x - c.size / 2, r.y - c.size / 2, c.size, c.size); }]);
    for (const q of F.herbs) list.push([q.y, () => { const s1 = glowSprite('#9ff07a'); g.globalAlpha = 0.45 + 0.2 * Math.sin(V.time * 3); g.drawImage(s1, q.x - 32, q.y - 32, 64, 64); g.globalAlpha = 1; const e = emoji('🌿', 26); g.drawImage(e, q.x - e.size / 2, q.y - e.size / 2 - 5 - Math.sin(V.time * 3) * 2, e.size, e.size); }]);
    for (const f of F.fighters) list.push([f.y + (f.state === 'special' ? 400 : 0), () => drawHunter(f)]);
    for (const a of F.adds) list.push([a.y, () => { ell(a.x, a.y + 10, 12, 5, '#000', 0.3); g.globalAlpha = 1; const e = emoji(F.m.icon, 26); g.drawImage(e, a.x - e.size / 2, a.y - e.size / 2 - Math.abs(Math.sin(V.time * 10 + a.id)) * 4, e.size, e.size); }]);
    list.push([F.boss.air ? 9999 : F.boss.y + F.boss.r * 0.55, drawBoss]);
    list.sort((a, b) => a[0] - b[0]);
    for (const [, fn] of list) fn();
    // Steht dein Jäger hinter dem Monster, schimmert er durch
    const me = leadOf(F); const bb = F.boss;
    if (!bb.hidden && !bb.air && me.out <= 0 && me.y < bb.y + bb.r * 0.55 && me.y > bb.y - bb.r * 2.2 && Math.abs(me.x - bb.x) < bb.r * 1.25) {
      const I = art.fighters.get(me.uid);
      if (I) { const x = vis.get(me.uid); g.save(); g.translate(me.x, me.y + 5); g.scale(x.flip ? -1 : 1, 1); g.globalAlpha = 0.55; g.drawImage(I.gold, -26, -61, 52, 66); g.drawImage(I.img, -24, -57.6, 48, 60); g.restore(); g.globalAlpha = 1; }
    }
    // Geschosse
    g.globalAlpha = 1;
    for (const q of F.shots) {
      if (q.mine) { const a = Math.atan2(q.vy, q.vx); g.strokeStyle = q.elem ? glowOf(q.elem) : '#f4e2b8'; g.lineWidth = q.heavy ? 4 : 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(q.x - Math.cos(a) * 20, q.y - 14 - Math.sin(a) * 20); g.lineTo(q.x, q.y - 14); g.stroke(); } else { const col = glowOf(q.elem || 'gift'); g.globalCompositeOperation = 'lighter'; g.drawImage(glowSprite(col), q.x - 24, q.y - 30, 48, 48); g.globalCompositeOperation = 'source-over'; g.fillStyle = col; g.beginPath(); g.arc(q.x, q.y - 6, 8, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(q.x - 2, q.y - 8, 3, 0, TAU); g.fill(); }
    }
    drawFalling(g, F);
    fx.drawAbove(g);
    // Bildschirmebene
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const P = (o) => [(o.x - cam.x) * z, (o.y - cam.y) * z];
    const dk = clamp((theme.dark || 0) + (F.night ? 0.44 : 0), 0, 0.74);
    if (dk) {
      const lights = []; const L = (o, r, a = 1) => { const [x, y] = P(o); lights.push({ x, y, r: r * z, a }); };
      L(leadOf(F), 270); if (!F.boss.hidden) L(F.boss, F.boss.r * 3.6, 0.85);
      for (const f of F.fighters) if (f.i !== F.lead && f.out <= 0) L(f, 120, 0.7);
      for (const q of F.hazards) if (q.dps && q.elem !== 'gift') L(q, 110, 0.7); for (const q of F.herbs) L(q, 90, 0.8); for (const q of F.shots) L(q, 70, 0.7);
      for (const q of F.zones) if (!q.done && q.t >= 0 && q.shape === 'circle') L(q, q.r * 1.5, 0.45);
      dark(g, dk, lights);
    }
    weather.draw(g);
    g.globalAlpha = 1; g.drawImage(vig, 0, 0, W, H);
    const l = leadOf(F); const low = l.hp / l.maxHp < 0.3 && l.out <= 0 && !F.over ? 0.22 + 0.12 * Math.sin(V.time * 6) : 0;
    if (V.red > 0 || low) { g.globalAlpha = Math.max(V.red * 0.42, low); g.strokeStyle = '#ff2a10'; g.lineWidth = 44; g.strokeRect(0, 0, W, H); g.globalAlpha *= 0.45; g.lineWidth = 110; g.strokeRect(0, 0, W, H); }
    if (V.perf > 0) { g.globalAlpha = Math.min(0.24, V.perf * 0.4); g.fillStyle = '#4ac0ff'; g.fillRect(0, 0, W, H); }
    if (V.white > 0) { g.globalAlpha = V.white * 0.5; g.fillStyle = '#fff6da'; g.fillRect(0, 0, W, H); }
    g.globalAlpha = 1;
    // Schadenszahlen über allem
    g.setTransform(Z, 0, 0, Z, -cam.x * Z, -cam.y * Z);
    fx.drawTexts(g);
    // Pfeil zum Monster, wenn es außerhalb des Bildes ist
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!F.over && !F.boss.hidden) {
      const [bx, by] = P(F.boss); const x0 = 34; const y0 = 170; const x1 = W - 34; const y1 = H - 250;
      if (bx < -10 || bx > W + 10 || by < 110 || by > H - 60) {
        const x = clamp(bx, x0, x1); const y = clamp(by, y0, y1); const a = Math.atan2(by - y, bx - x);
        g.fillStyle = 'rgba(30,12,8,.8)'; g.beginPath(); g.arc(x, y, 20, 0, TAU); g.fill(); g.strokeStyle = '#ff7a4a'; g.lineWidth = 2; g.stroke();
        const e = emoji(F.m.icon, 21); g.drawImage(e, x - e.size / 2, y - e.size / 2, e.size, e.size);
        g.fillStyle = '#ff7a4a'; g.beginPath(); g.moveTo(x + Math.cos(a) * 31, y + Math.sin(a) * 31); g.lineTo(x + Math.cos(a + 0.42) * 22, y + Math.sin(a + 0.42) * 22); g.lineTo(x + Math.cos(a - 0.42) * 22, y + Math.sin(a - 0.42) * 22); g.closePath(); g.fill();
      }
    }
  }

  // ── Anzeige oben und Knöpfe ──
  const cache = new Map();
  const set = (key, value, fn) => { if (cache.get(key) !== value) { cache.set(key, value); fn(value); } };
  function hud(dt) {
    const b = F.boss; const pct = clamp(F.hp / F.maxHp, 0, 1);
    V.trail = V.trail > pct ? Math.max(pct, V.trail - dt * (V.trail - pct > 0.12 ? 0.5 : 0.16)) : pct;
    set('hp', Math.round(pct * 1000), (n) => { hpCur.style.width = `${n / 10}%`; hpText.textContent = F.raid ? fmt(F.hp) : `${Math.ceil(n / 10)} %`; });
    set('trail', Math.round(V.trail * 1000), (n) => { hpTrail.style.width = `${n / 10}%`; });
    set('poise', b.state === 'down' ? 100 : Math.round((b.poise / b.poiseMax) * 100), (n) => { poiseBar.style.width = `${n}%`; });
    set('time', Math.max(0, Math.ceil(F.timeLimit - F.t)), (n) => { timer.textContent = fmtTime(n); timer.classList.toggle('low', n <= 20); });
    set('lives', F.faints, (n) => { lives.textContent = Array.from({ length: CONFIG.hunt.faintLimit }, (_, i) => (i < CONFIG.hunt.faintLimit - n ? '❤️' : '🖤')).join(''); });
    for (const [id, el] of Object.entries(partEls)) set(id, b.parts[id].broken ? -1 : Math.min(100, Math.round((b.parts[id].d / (F.startHp * CONFIG.field.partShare)) * 100)), (n) => { el.classList.toggle('broken', n < 0); el.firstChild.style.width = n < 0 ? '100%' : `${n}%`; });
    for (const x of members) {
      const f = x.f;
      set(`m${f.i}`, Math.round((f.hp / f.maxHp) * 100), (n) => { x.hp.style.width = `${n}%`; x.hp.classList.toggle('low', n < 35); });
      set(`c${f.i}`, f.out > 0 ? Math.ceil(f.out) : 0, (n) => { x.cd.textContent = n || ''; x.el.classList.toggle('out', n > 0); });
    }
    set('lead', F.lead, (n) => { members.forEach((x) => x.el.classList.toggle('lead', x.f.i === n)); leadIcon(); });
    set('gauge', Math.floor(F.gauge), (n) => { bSpecial.style.setProperty('--p', `${n}%`); bSpecial.classList.toggle('ready', n >= 100); });
    set('pot', F.potions - F.potionsUsed, (n) => { bPotion.lastChild.textContent = n; bPotion.classList.toggle('empty', n <= 0); });
    set('stam', leadOf(F).stam < CONFIG.field.rollCost, (n) => { bDodge.classList.toggle('empty', n); });
    if (V.moveT > 0) { V.moveT -= dt; if (V.moveT <= 0) moveEl.classList.remove('in'); }
    if (V.callT > 0) { V.callT -= dt; if (V.callT <= 0) call.replaceChildren(); }
    if (V.comboT > 0) { V.comboT -= dt; if (V.comboT <= 0) V.combo = 0; }
    set('combo', V.combo >= 3 ? V.combo : 0, (n) => { combo.replaceChildren(...(n ? [h('b', {}, String(n)), h('span', {}, 'Treffer')] : [])); });
  }

  function follow(dt, snap = false) {
    const l = leadOf(F); const b = F.boss;
    const top = Math.min(158, H * 0.21); const bot = H - Math.min(96, H * 0.13); // frei sichtbarer Streifen unter der Anzeige
    const both = !b.hidden && intro <= 0 && F.over !== 'success';
    // Weiter weg vom Monster: herauszoomen, damit beide in diesem Streifen Platz haben
    const fit = both ? clamp(Math.min((bot - top) / (Math.abs(b.y - l.y) + b.r * 1.4 + 40), (W - 30) / (Math.abs(b.x - l.x) + b.r + 40)) / baseZ, 0.66, 1) : 1;
    const want = F.over === 'success' ? 1.22 : intro > 0 ? 1.1 : F.special ? 1.13 : fit * (F.slow > 0 ? 1.06 : 1);
    cam.k += (want - cam.k) * Math.min(1, dt * 4);
    const z = baseZ * cam.k; const vw = W / z; const vh = H / z;
    let x0 = b.x - vw / 2; let y0 = b.y - vh * 0.45;
    if (intro <= 0 && F.over !== 'success') {
      const q = b.hidden ? 0.1 : 0.4;
      x0 = l.x + clamp((b.x - l.x) * q, -vw * 0.3, vw * 0.3) - vw / 2;
      y0 = l.y + clamp((b.y - l.y) * q, -vh * 0.2, vh * 0.2) - vh * 0.5;
      if (both) y0 = Math.max(Math.min(y0, b.y - b.r * 1.5 - top / z), b.y + b.r - (H - 60) / z); // Monster ganz im Bild …
      y0 = clamp(y0, l.y - bot / z, l.y - (top + 50) / z);                                        // … dein Jäger geht aber vor
    }
    const cx = clamp(x0, -M * 0.5, F.W + M * 0.5 - vw); const cy = clamp(y0, -M * 0.85, F.H + M - vh);
    const x = vw > F.W + M ? (F.W - vw) / 2 : cx; const k = snap ? 1 : 1 - Math.exp(-dt * 5.5);
    const ox = cam.x; const oy = cam.y;
    cam.x += (x - cam.x) * k; cam.y += (cy - cam.y) * k;
    weather.update(dt, (cam.x - ox) * z * 0.8, (cam.y - oy) * z * 0.8);
  }

  // ── Schleife ──
  let last = performance.now(); let raf = 0; let slowFrames = 0;
  function advance(dt) {
    V.time += dt;
    if (!paused) {
      if (intro > 0) intro -= dt;
      const kd = keyDir();
      const auto = pref('fieldAuto', false) && Math.hypot(inp.x, inp.y) < 0.15 && !kd && intro <= 0;
      tapT = Math.max(0, tapT - dt);
      const l = leadOf(F); const near = Math.hypot(l.x - F.boss.x, l.y - F.boss.y) - F.boss.r < (WEAPON_CLASSES[l.cls]?.range || 40) + 24;
      const n = dt > 0.021 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const q = { x: kd ? kd[0] / Math.hypot(...kd) : inp.x, y: kd ? kd[1] / Math.hypot(...kd) : inp.y, attack: held || tapT > 0 || inp.attack || (auto && near), heavy: inp.heavy, dodge: inp.dodge, special: inp.special, potion: inp.potion, swap: inp.swap };
        inp.heavy = inp.dodge = inp.special = inp.potion = false; inp.swap = null;
        stepField(F, dt / n, q);
        if (F.events.length) for (const ev of F.events.splice(0)) onEvent(ev);
      }
      if (F.over === 'success') V.dead = Math.min(1, V.dead + dt * 0.8);
      keepT -= dt; if (keepT <= 0) { keepT = 5; opts.keep?.(); }
    }
    fx.update(dt);
    V.flash = Math.max(0, V.flash - dt * 11); V.red = Math.max(0, V.red - dt * 2.4); V.white = Math.max(0, V.white - dt * 2.6); V.perf = Math.max(0, V.perf - dt); V.breath = Math.max(0, V.breath - dt);
    for (const f of F.fighters) {
      const x = vis.get(f.uid); x.flash = Math.max(0, x.flash - dt * 5);
      if (f.pet) { const tx = f.x - Math.cos(f.face) * 24; const ty = f.y - Math.sin(f.face) * 14 + 9; const k = 1 - Math.exp(-dt * 6); x.pmove = Math.hypot(tx - x.px, ty - x.py) > 7; x.px += (tx - x.px) * k; x.py += (ty - x.py) * k; }
      if (f.dot && Math.random() < dt * 14) fx.flame(f.x, f.y - 14, glowOf(f.dot.elem || 'feuer'), 1, { r: 8, size: 16, up: 40 });
    }
    if (F.boss.enraged && !F.over && Math.random() < dt * 16) fx.puff(F.boss.x, F.boss.y - F.boss.r, '#ffb090', 1, { size: 13, up: 50, alpha: 0.35 });
    follow(dt); hud(dt);
  }
  function frame(now) {
    if (closed) return;
    raf = requestAnimationFrame(frame);
    const real = (now - last) / 1000; last = now;
    const dt = Math.min(0.05, Math.max(0.001, real));
    // Zu langsam? Auflösung senken, damit es flüssig bleibt
    if (!paused && real > 0.026 && real < 0.2) { slowFrames += 1; if (slowFrames > 50 && quality > 1) { quality = quality > 1.5 ? 1.5 : 1; slowFrames = 0; resize(); } } else if (slowFrames > 0) slowFrames -= 0.5;
    advance(dt); draw();
  }
  active.advance = (dt) => { advance(dt); draw(); }; // Handantrieb für Tests (tools/)
  active.input = inp; active.view = { cam, V, fx };

  // ── Pause, Hilfe, Ende ──
  const toggle = (key, label, sub, fallback = false, after) => { const on = pref(key, fallback); return h('button', { class: `f-opt ${on ? 'on' : ''}`, onClick: () => { setPref(key, !on); after?.(!on); showPause(); } }, h('span', {}, h('b', {}, label), h('em', {}, sub)), h('i', { class: `switch ${on ? 'on' : ''}` })); };
  function showPause() {
    pauseBox.replaceChildren(h('div', { class: 'f-card' },
      h('h2', {}, 'Pause'),
      h('button', { class: 'btn block', onClick: () => resume() }, '▶️ Weiterkämpfen'),
      toggle('fieldAuto', 'Automatisch zuschlagen', 'Greift an, sobald du nah stehst und nicht läufst'),
      toggle('fieldLeft', 'Linkshänder', 'Knöpfe links, Steuerkreuz rechts', false, (on) => root.classList.toggle('lefty', on)),
      toggle('fieldCalm', 'Ruhiges Bild', 'Kein Wackeln, weniger Funken (ab dem nächsten Kampf)'),
      h('button', { class: 'btn block secondary', onClick: () => showHelp(showPause) }, '❓ Steuerung'),
      h('button', { class: 'btn block secondary', onClick: () => { if (confirm(opts.quitText || 'Kampf verlassen?')) { close(); opts.onQuit?.(); } } }, '🏳️ Kampf verlassen')));
    pauseBox.classList.remove('hidden');
  }
  function showHelp(then) {
    const line = (icon, title, text) => h('div', { class: 'f-line' }, h('span', { class: 'ic' }, icon), h('div', {}, h('b', {}, title), h('div', { class: 'small' }, text)));
    pauseBox.replaceChildren(h('div', { class: 'f-card' },
      h('h2', {}, 'So jagst du'),
      line('🕹️', 'Laufen', 'Finger links aufs Bild legen und ziehen.'),
      line('⚔️', 'Angriff gedrückt halten', 'Schlägt eine Kombo. Du zielst automatisch.'),
      line('🟥', 'Rote Flächen verlassen', 'Dort schlägt es gleich ein. Weglaufen – oder 🌀 Rolle kurz vor dem Treffer.'),
      line('💪', 'Schwerer Schlag', 'Braucht Schwung, wirft Monster um und bricht Panzer.'),
      line('💥', 'Spezial', 'Lädt sich durch Treffer auf. Danach gemeinsam zuschlagen.'),
      line('👥', 'Jäger wechseln', 'Oben auf ein Trupp-Bild tippen, z. B. wenn einer angeschlagen ist.'),
      h('button', { class: 'btn block', onClick: () => { setPref('fieldSeen', true); then(); } }, 'Verstanden')));
    pauseBox.classList.remove('hidden');
  }
  function pause() { if (closed || shown || F.over || !ready) return; paused = true; held = false; keys.clear(); showPause(); }
  function resume() { pauseBox.classList.add('hidden'); paused = false; last = performance.now(); }

  function finish() {
    battleMusic(null);
    root.classList.add('ending');
    if (F.over === 'success') { play('boom'); setTimeout(() => play('success'), 350); fx.shake(12); V.white = 0.7; fx.ring(F.boss.x, F.boss.y, 20, 260, '#ffe08a', { dur: 0.8, w: 14 }); callout('🏆 ERLEGT!', '', 'gold'); V.callT = 2.2; } else { play('fail'); callout(F.over === 'timeout' ? (F.raid ? '⌛ Zeit um!' : '⌛ Es zieht ab …') : '💫 Rückzug!', '', 'bad'); V.callT = 2.2; }
    setTimeout(showResult, F.over === 'success' ? 1700 : 1300);
  }
  function showResult() {
    if (closed || shown) return;
    shown = true;
    const win = F.over === 'success'; const score = fieldScore(F); const st = F.stat;
    const raidOk = F.raid && !win && F.dealt > 0;
    const chip = (icon, text) => h('span', { class: 'tag' }, `${icon} ${text}`);
    let extra;
    try { extra = opts.result ? opts.result(F, close) : [h('button', { class: 'btn block', onClick: () => close() }, 'Weiter')]; } catch (e) { extra = [h('p', { class: 'small' }, `Fehler: ${e.message}`), h('button', { class: 'btn block', onClick: () => close() }, 'Weiter')]; }
    resultBox.replaceChildren(...[
      h('div', { class: 'res-icon' }, win ? '🏆' : raidOk ? '🌍' : F.over === 'timeout' ? '⌛' : '💫'),
      h('h2', {}, win ? 'Sieg!' : raidOk ? 'Guter Angriff!' : F.over === 'timeout' ? 'Entkommen' : 'Niederlage'),
      win && h('div', { class: `grade g-${gradeOf(score)}` }, gradeOf(score)),
      win && h('div', { class: 'small muted' }, `Wertung ${score}/100${score < 85 ? ' · S ab 85: weniger Treffer einstecken' : ' – großartig!'}`),
      h('div', { class: 'row wrap small center-row' }, chip('⏱', fmtTime(F.t)), chip('🌀', `${st.dodged} ausgewichen${st.perfect ? `, ${st.perfect} perfekt` : ''}`), chip('🩸', `${st.taken} Treffer`), st.parts > 0 && chip('🔨', `${st.parts} ${st.parts === 1 ? 'Teil' : 'Teile'} gebrochen`), st.best >= 1 && chip('💥', `Bester Hieb ${fmt(st.best)}`)),
      !win && !raidOk && h('p', { class: 'small' }, `💡 ${TIPS[Math.floor(Math.random() * TIPS.length)]}`),
      ...[extra].flat(Infinity)].filter(Boolean));
    resultBox.classList.remove('hidden');
    const all = [...resultBox.querySelectorAll('button')];
    all.forEach((q) => { q.disabled = true; }); resultBox.classList.add('arming');
    setTimeout(() => { all.forEach((q) => { q.disabled = false; }); resultBox.classList.remove('arming'); }, RESULT_LOCK_MS);
    if (win) confetti(window.innerWidth / 2, window.innerHeight * 0.3, 44);
  }
  function close() {
    if (closed) return;
    closed = true; cancelAnimationFrame(raf); battleMusic(null);
    for (const fn of cleanup) fn();
    root.classList.remove('in');
    setTimeout(() => root.remove(), 260);
    active = null;
  }
  active.close = close;

  // ── Laden ──
  const t0 = performance.now();
  try {
    art = await loadSprites(F, (uid) => getHunter(s, uid), s);
    ground = paintGround(theme, F.W, F.H, M, 1.2);
    rocks = new Map(F.rocks.map((r) => [`${r.v}|${Math.round(r.r)}`, rockSprite(theme, r.r, r.v, 2)]));
  } catch (e) {
    close(); opts.onQuit?.();
    throw e;
  }
  if (closed) return;
  follow(1, true); hud(0);
  battleMusic(v || (F.m.tier || 1) >= 10 ? 'boss' : 'battle');
  raf = requestAnimationFrame(frame);
  setTimeout(() => {
    if (closed) return;
    cover.classList.add('out'); setTimeout(() => cover.remove(), 400);
    ready = true;
    const go = () => { resume(); play('roarBig'); fx.shake(8); callout(opts.title || F.m.name, opts.sub || theme.name, 'title'); };
    if (pref('fieldSeen', false)) go(); else showHelp(go);
  }, Math.max(0, 1100 - (performance.now() - t0)));
}

// Für Tests und Werkzeuge
export const fieldDebug = () => active;
