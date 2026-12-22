// Jagd zum Selbersteuern: Echtzeit-Kampf im Revier. Du führst einen Jäger (Wechsel jederzeit), der Rest des
// Trupps kämpft selbstständig mit. Rein berechnet (kein DOM), damit Test-Spieler ihn vermessen können
// (tools/fieldbot.js). Darstellung und Steuerung in ui/field.js.
//
// Ablauf eines Monsterangriffs: Warnfläche (zone) erscheint → nach `warn` Sekunden schlägt sie zu.
// Neuer Angriff = neuer Eintrag in MOVES; welches Monster ihn nutzt, steht in data/weapons.js → FIELD_STYLE.sig
// bzw. folgt aus seinen Kampfmustern (systems/bossfight.js → BOSS_MOVES).
import { CONFIG } from '../config.js';
import { MONSTERS } from '../data/monsters.js';
import { MATERIALS } from '../data/items.js';
import { COMPANIONS } from '../data/companions.js';
import { WEAPON_CLASSES, weaponClass, FIELD_STYLE } from '../data/weapons.js';
import { getHunter } from '../core/state.js';
import { monsterStats, huntFighters, resolveHunt, maxDefeatedTier } from './expeditions.js';
import { elementMult, armorMult } from './elements.js';
import { companionOf } from './companions.js';
import { gearOf } from './hunters.js';
import { movesFor } from './bossfight.js';
import { raidState } from './raid.js';
import { heroStars } from './heroaura.js';
import { bonus } from './bonuses.js';

const C = () => CONFIG.field;
const TAU = Math.PI * 2;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const wrap = (a) => { let x = a % TAU; if (x > Math.PI) x -= TAU; if (x < -Math.PI) x += TAU; return x; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const push = (F, type, data = {}) => { F.events.push({ type, ...data }); };
const rand = (rng, a, b) => a + rng() * (b - a);

export const leadOf = (F) => F.fighters[F.lead];
export const aliveFighters = (F) => F.fighters.filter((f) => f.out <= 0);

// ── Aufbau ───────────────────────────────────────────────
// opts: scale { hp, atk, def }, partyHp { uid: Leben }, timeLimit, lead (uid), speed (Tempo-Faktor), noHerbs
export function createField(state, exp, opts = {}, rng = Math.random) {
  const raid = exp.veteran === 'raid';
  let m = monsterStats(exp.monsterId, exp.veteran, { night: !!exp.night });
  const X = opts.scale;
  if (X) m = { ...m, hp: Math.round(m.hp * (X.hp || 1)), atk: Math.round(m.atk * (X.atk || 1)), def: Math.round(m.def * (X.def || 1)) };
  const base = huntFighters(state, exp.party, exp.monsterId, exp.elixir);
  // Schaden einer automatischen Kampfrunde je Jäger – daran hängt alles, damit Ausrüstung hier genauso zählt
  const rounds = base.map((f) => Math.max(1, f.atk * elementMult(f.wElem, m) - m.def) * f.mf);
  const style = FIELD_STYLE[exp.monsterId] || { size: 40 + (m.tier || 1) * 2, speed: 90 };
  const W = C().w; const H = C().h;
  const hp = raid ? Math.max(1, raidState(state).hp) : Math.round(m.hp * C().hp);
  const fighters = base.map((f, i) => {
    const h = getHunter(state, f.uid);
    const weapon = h && gearOf(state, h.weapon);
    const pet = h && companionOf(state, h);
    const col = (i % 4) - (Math.min(base.length, 4) - 1) / 2;
    return {
      i, uid: f.uid, name: f.name, hero: h?.hero || null, stars: h?.hero ? heroStars(state, h.hero) : 0, cls: weapon ? weaponClass(weapon.id) : 'blade', pet: pet ? COMPANIONS[pet.id].icon : null,
      elem: f.wElem, aElem: f.aElem, def: f.def, heal: f.heal || 0, round: rounds[i],
      maxHp: f.maxHp, hp: clamp(opts.partyHp?.[f.uid] ?? f.hp, 1, f.maxHp),
      x: W / 2 + col * 52, y: H * 0.78 + Math.floor(i / 4) * 44, face: -Math.PI / 2, moving: 0,
      state: 'move', st: 0, dur: 0, atk: null, combo: 0, comboT: 0, inv: 1.2, stam: 100, stamWait: 0, rollT: 9, rollUsed: true, dir: 0,
      nextCrit: false, critT: 0, dot: null, slowT: 0, buff: 0, out: 0, faints: 0, kos: 0, ai: { cd: 0.8 + i * 0.35, seen: new Map() },
    };
  });
  let lead = fighters.findIndex((f) => f.uid === opts.lead);
  if (lead < 0) { // ein Held führt an, wenn er halbwegs mithält – sonst der Stärkste
    const best = Math.max(...rounds);
    const heroes = fighters.filter((f) => f.hero && f.round >= best * 0.6).sort((a, b) => b.round - a.round);
    lead = heroes[0]?.i ?? rounds.indexOf(best);
  }
  const rocks = [];
  for (let k = 0; k < 40 && rocks.length < 7; k++) {
    const r = { x: rand(rng, 70, W - 70), y: rand(rng, 90, H - 120), r: rand(rng, 20, 32), hp: 1, v: Math.floor(rng() * 4) };
    if (Math.hypot(r.x - W / 2, r.y - H * 0.4) < 190 || Math.hypot(r.x - W / 2, r.y - H * 0.8) < 130) continue;
    if (rocks.some((o) => dist(o, r) < o.r + r.r + 80)) continue;
    rocks.push(r);
  }
  const kinds = movesFor(m, exp.monsterId);
  const vs = (C().variantSpeed[exp.veteran] ?? 1) * (opts.speed || 1);
  return {
    field: true, monsterId: exp.monsterId, veteran: exp.veteran || false, night: !!exp.night, raid, m, maxHp: raid ? raidState(state).maxHp : hp, hp, startHp: hp,
    // timeLimit: zu zweit oder allein gibt es mehr Zeit
    t: 0, timeLimit: opts.timeLimit || (raid ? C().raidTime : C().timeLimit + Math.max(0, 3 - base.length) * C().soloTime), over: null, overT: 0, stop: 0, slow: 0,
    W, H, fighters, lead, rounds, sum: rounds.reduce((a, b) => a + b, 0), dmgMult: 1 + bonus(state, 'bossDmg'),
    // So viele Runden bräuchte die automatische Jagd: Maß dafür, ob der Gegner eine Herausforderung ist
    challenge: m.hp / Math.max(1, rounds.reduce((a, b) => a + b, 0)),
    boss: {
      x: W / 2, y: H * 0.36, r: style.size, face: Math.PI / 2, speed: style.speed, agile: !!style.agile, kinds, sig: style.sig || [],
      state: 'intro', st: 0, dur: 1.5, cool: 0.6, script: [], zone: null, dash: null, air: null, hidden: false, channel: null, lunge: 0,
      poise: 0, poiseMax: C().poise * (1 + (m.tier || 1) * 0.02), enraged: false, last: null, lastAt: {}, target: null, retarget: 0, behind: 0, sinceHurt: 0, pace: vs, haste: 0, slowT: 0,
      parts: { kopf: { d: 0, broken: false }, schwanz: { d: 0, broken: false } }, armor: m.trait === 'panzer', revived: false, broodAt: 9,
    },
    zones: [], shots: [], hazards: [], adds: [], rocks, pull: null,
    herbs: opts.noHerbs ? [] : [0, 1].map(() => ({ x: rand(rng, 90, W - 90), y: rand(rng, H * 0.3, H - 120) })),
    potions: exp.potions || 0, potionsUsed: 0, faints: 0, gauge: 0, special: null, later: [], buf: {}, partLoot: {}, dealt: 0,
    stat: { taken: 0, dodged: 0, perfect: 0, parts: 0, downs: 0, hits: 0, best: 0 }, log: [], events: [], nid: 1, swapCd: 0,
  };
}

const unitOf = (F, f) => C().lead * (0.5 * F.sum + 0.5 * F.fighters.length * f.round) * F.dmgMult;
const W_OF = (f) => WEAPON_CLASSES[f.cls] || WEAPON_CLASSES.blade;
const haste = (F) => {
  const b = F.boss;
  let k = b.pace * (b.enraged ? 0.74 : 1) * (b.haste > 0 ? 0.85 : 1);
  if (F.m.trait === 'raserei') k *= 1 - Math.min(0.35, F.t / 300);
  if (F.m.trait === 'blutrausch' && F.fighters.some((f) => f.out <= 0 && f.hp < f.maxHp * 0.5)) k *= 0.84;
  return k;
};
const warnTime = (F, s) => Math.max(0.36, s * (0.55 + 0.45 * F.boss.pace) * (F.boss.enraged ? 0.92 : 1));

function end(F, outcome) {
  if (F.over) return;
  F.over = outcome;
  const n = F.m.name;
  F.log.push(outcome === 'success' ? `🏆 ${n} selbst erlegt!` : outcome === 'fainted' ? '❌ Zu viele Ohnmachten – Rückzug!' : `⌛ ${n} zieht sich zurück.`);
  push(F, 'over', { outcome });
}

// ── Warnflächen ──────────────────────────────────────────
export function inZone(z, p, pad = 9) {
  const dx = p.x - z.x; const dy = p.y - z.y;
  if (z.shape === 'line') {
    const c = Math.cos(z.a); const s = Math.sin(z.a);
    const along = dx * c + dy * s;
    return along >= -pad && along <= z.len + pad && Math.abs(-dx * s + dy * c) <= z.w / 2 + pad;
  }
  const d = Math.hypot(dx, dy);
  if (z.shape === 'cone') return d <= z.r + pad && (d < 24 || Math.abs(wrap(Math.atan2(dy, dx) - z.a)) <= z.arc / 2 + pad / Math.max(40, d));
  if (z.shape === 'ring') return d <= z.r + pad && d >= z.r0 - pad;
  return d <= z.r + pad;
}

function zone(F, o) {
  const z = { id: F.nid++, shape: 'circle', x: F.boss.x, y: F.boss.y, a: 0, r: 80, r0: 0, arc: 1, len: 0, w: 0, t: 0, warn: 0.8, dmg: 1, elem: F.m.element || null, done: false, ...o };
  if (o.delay) z.t = -o.delay;
  F.zones.push(z);
  push(F, 'zone', { id: z.id });
  return z;
}

function strikeZone(F, z) {
  z.done = true;
  if (z.onStrike) z.onStrike();
  push(F, 'strike', { zone: z, big: z.dmg >= 1.2 });
  if (z.ghost) return;
  for (const f of F.fighters) {
    if (f.out > 0 || !inZone(z, f)) continue;
    const hit = hurt(F, f, z.dmg, z);
    if (hit && z.push) { const a = angTo(z.shape === 'line' ? F.boss : z, f); f.kx = Math.cos(a) * z.push * 5; f.ky = Math.sin(a) * z.push * 5; }
  }
  for (const s of z.spawn || []) F.hazards.push({ id: F.nid++, t: 0, dps: 0.05, r: 40, dur: 4, elem: z.elem, ...s });
}

// ── Schaden am Trupp ─────────────────────────────────────
// power 1 = ein normaler Hieb. Liefert true, wenn der Treffer saß.
function hurt(F, f, power, o = {}) {
  if (f.out > 0 || F.over) return false;
  const lead = f.i === F.lead;
  if (f.inv > 0) {
    if (lead && f.state === 'roll' && !f.rollUsed) {
      f.rollUsed = true;
      F.stat.dodged += 1;
      if (f.rollT <= C().perfect) {
        F.stat.perfect += 1; f.nextCrit = true; F.slow = Math.max(F.slow, 0.5); F.gauge = Math.min(100, F.gauge + 16);
        push(F, 'perfect', { f });
      } else { F.gauge = Math.min(100, F.gauge + 6); push(F, 'dodge', { f }); }
    }
    return false;
  }
  if (o.stun) { if (lead) { f.state = 'stun'; f.st = 0; f.dur = o.stun; f.atk = null; push(F, 'stun', { f }); } }
  if (!power) return true;
  const part = F.boss.parts.kopf.broken ? 0.9 : 1; // gebrochener Kopf: schwächere Angriffe
  const dmg = F.m.atk * (F.m.hits || 1) * C().hit * power * part * (0.9 + Math.random() * 0.2) * (1 - f.def / (f.def + 50)) * armorMult(f.aElem, F.m)
    * (lead ? 1 : C().allyHurt) * (F.guard > 0 ? 0.15 : 1);
  f.hp -= dmg;
  if (lead) { F.stat.taken += 1; f.inv = Math.max(f.inv, 0.7); f.state = f.state === 'stun' ? 'stun' : 'hurt'; if (f.state === 'hurt') { f.st = 0; f.dur = 0.28; f.atk = null; } F.stop = Math.max(F.stop, 0.05); }
  if (o.dot && f.hp > 0) f.dot = { t: 3.5, dps: f.maxHp * 0.026, elem: o.elem || F.m.element };
  if (o.slowT) f.slowT = Math.max(f.slowT, o.slowT);
  push(F, 'hurt', { f, dmg, lead });
  if (f.hp <= 0) knockOut(F, f);
  return true;
}

function knockOut(F, f) {
  f.hp = 0; f.dot = null; f.atk = null; f.kos += 1; f.state = 'move'; f.out = C().returnSec;
  if (f.i !== F.lead) { push(F, 'ko', { f }); return; }
  F.faints += 1; f.faints += 1;
  F.log.push(`💫 ${f.name} geht zu Boden (${F.faints}/${CONFIG.hunt.faintLimit}).`);
  push(F, 'faint', { f, n: F.faints });
  if (F.faints >= CONFIG.hunt.faintLimit) { end(F, 'fainted'); return; }
  const next = aliveFighters(F).sort((a, b) => b.hp / b.maxHp - a.hp / a.maxHp)[0];
  if (next) { F.lead = next.i; next.inv = 1.4; next.state = 'move'; next.atk = null; push(F, 'swap', { f: next, forced: true }); } else f.out = 2; // allein: kurz durchatmen, dann weiter
}

// ── Schaden am Monster ───────────────────────────────────
function hitBoss(F, f, mult, { poise = 1, unit = unitOf(F, f), from = f, heavy = false, lead = f.i === F.lead, sure = false } = {}) {
  const b = F.boss;
  if (F.over || b.hidden) return 0;
  const crit = sure || f.nextCrit || f.critT > 0 || Math.random() < C().crit;
  if (f.nextCrit && lead) f.nextCrit = false;
  const rel = Math.abs(wrap(angTo(b, from) - b.face));
  const zoneName = rel < 0.8 ? 'kopf' : rel > 2.15 ? 'schwanz' : 'leib';
  let dmg = unit * mult * (0.92 + Math.random() * 0.16) * (crit ? C().critMult : 1) * (zoneName === 'leib' ? 1 : 1.12) * (b.state === 'down' ? C().downDmg : 1) * (f.buff > 0 ? 1.35 : 1);
  let note = null;
  if (b.channel?.type === 'shield') { dmg *= 0.25; note = 'block'; if (heavy) breakChannel(F, 'shieldBreak'); }
  if (b.armor) { if (zoneName !== 'schwanz' && b.state !== 'down') { dmg *= 0.5; note = 'block'; } }
  dmg = Math.min(dmg, F.hp + 1);
  F.hp -= dmg; F.dealt += dmg; b.sinceHurt = 0;
  if (lead) { F.stat.hits += 1; F.stat.best = Math.max(F.stat.best, dmg); F.gauge = Math.min(100, F.gauge + mult * 2.1); } else F.gauge = Math.min(100, F.gauge + mult * 0.5);
  if (b.armor && F.hp < F.maxHp * 0.5) { b.armor = false; push(F, 'armorBreak', {}); F.log.push(`💥 Der Panzer von ${F.m.name} bricht!`); }
  if (b.channel?.type === 'heal') { b.channel.dmg += dmg; if (b.channel.dmg >= F.maxHp * 0.05) breakChannel(F, 'interrupt'); }
  push(F, 'hit', { dmg, crit, x: from === f ? (f.x + b.x * 2) / 3 : from.x, y: from === f ? (f.y + b.y * 2) / 3 : from.y, elem: f.elem, heavy, lead, note, part: zoneName });
  if (lead) F.stop = Math.max(F.stop, heavy ? 0.085 : crit ? 0.05 : 0.022);
  // Körperteile
  const part = b.parts[zoneName];
  if (part && !part.broken && !F.raid) {
    part.d += dmg;
    if (part.d >= F.startHp * C().partShare) breakPart(F, zoneName);
  }
  // Umwerfen
  if (b.state !== 'down' && !b.air && !b.dash) {
    b.poise += mult * poise * (lead ? 1.9 : 0.8) * (heavy ? 1.35 : 1);
    if (b.poise >= b.poiseMax) toppleBoss(F);
  }
  if (!b.enraged && F.hp < F.maxHp * 0.4 && !F.raid) { b.enraged = true; b.next = b.kinds.includes('roar') ? 'roar' : null; push(F, 'enrage'); F.log.push(`💢 ${F.m.name} gerät in Raserei!`); }
  if (F.hp <= 0) {
    F.hp = 0;
    if (F.m.trait === 'wiedergeburt' && !b.revived) { b.revived = true; F.hp = F.maxHp * 0.4; b.parts.kopf.d = 0; stopBoss(F); b.state = 'cast'; b.st = 0; b.dur = 1.4; b.script = []; push(F, 'revive'); F.log.push(`💀 ${F.m.name} erhebt sich noch einmal!`); } else end(F, 'success');
  }
  return dmg;
}

function stopBoss(F) {
  const b = F.boss;
  b.script = []; b.dash = null; b.air = null; b.hidden = false; b.channel = null; b.zone = null; F.pull = null;
  F.zones = F.zones.filter((z) => z.done || !z.attach); // angesetzte Angriffe brechen ab
}
function toppleBoss(F) {
  const b = F.boss;
  stopBoss(F);
  b.state = 'down'; b.st = 0; b.dur = C().downTime; b.poise = 0; b.poiseMax *= C().poiseGrow;
  F.stat.downs += 1;
  push(F, 'topple');
}
function breakChannel(F, type) { F.boss.channel = null; F.boss.state = 'idle'; F.boss.cool = 1; push(F, type); F.gauge = Math.min(100, F.gauge + 10); }
function breakPart(F, name) {
  const b = F.boss;
  b.parts[name].broken = true;
  F.stat.parts += 1;
  const drops = F.m.drops || [];
  const pick = (rar) => drops.find((d) => (MATERIALS[d.item]?.rarity || 1) === rar)?.item || drops[0]?.item;
  const item = name === 'kopf' ? pick(2) : pick(1);
  if (item) F.partLoot[item] = (F.partLoot[item] || 0) + (name === 'kopf' ? 1 : 2);
  if (Math.random() < 0.14 && pick(3)) F.partLoot[pick(3)] = (F.partLoot[pick(3)] || 0) + 1;
  b.poise += 35;
  F.log.push(`🔨 ${name === 'kopf' ? 'Kopf' : 'Schwanz'} gebrochen – Extrabeute!`);
  push(F, 'partBreak', { part: name });
}

// ── Angriffe des Monsters ────────────────────────────────
function cast(F, dur, steps = []) {
  const b = F.boss;
  b.state = 'cast'; b.st = 0; b.dur = dur; b.script = steps.map(([at, fn]) => ({ at, fn })).sort((x, y) => x.at - y.at);
}
const inside = (F, p, m = 60) => ({ x: clamp(p.x, m, F.W - m), y: clamp(p.y, m, F.H - m) });

export const MOVES = {
  // Hieb nach vorn
  claw(F, b, t, rng, { warn = 0.76, dmg = 1 } = {}) {
    const w = warnTime(F, warn);
    b.zone = zone(F, { shape: 'cone', attach: true, a: angTo(b, t), r: b.r + 92, arc: 1.55, warn: w, dmg, track: { t, until: w * 0.55 } });
    cast(F, w + 0.55, [[w - 0.06, () => { b.lunge = 1; push(F, 'swing'); }]]);
  },
  // Zwei Hiebe schnell nacheinander
  double(F, b, t) {
    const w = warnTime(F, 0.68); const w2 = warnTime(F, 0.46);
    b.zone = zone(F, { shape: 'cone', attach: true, a: angTo(b, t), r: b.r + 88, arc: 1.4, warn: w, dmg: 0.8, track: { t, until: w * 0.55 } });
    cast(F, w + w2 + 0.65, [[w - 0.05, () => { b.lunge = 1; push(F, 'swing'); }], [w + 0.08, () => {
      b.zone = zone(F, { shape: 'cone', attach: true, a: angTo(b, t), r: b.r + 98, arc: 1.7, warn: w2, dmg: 0.9, track: { t, until: w2 * 0.4 } });
    }], [w + 0.08 + w2 - 0.05, () => { b.lunge = 1; push(F, 'swing'); }]]);
  },
  // Schwanzschlag nach hinten
  tail(F, b) {
    const w = warnTime(F, 0.62);
    zone(F, { shape: 'cone', attach: true, a: wrap(b.face + Math.PI), r: b.r + (b.parts.schwanz.broken ? 62 : 104), arc: 3.5, warn: w, dmg: 0.9, push: 60 });
    cast(F, w + 0.5, [[w - 0.05, () => push(F, 'swing')]]);
  },
  // Stampfer rundum
  slam(F, b) {
    const w = warnTime(F, 1);
    zone(F, { attach: true, r: b.r + 128, warn: w, dmg: 1.2, push: 90 });
    cast(F, w + 0.75, [[w - 0.12, () => { b.lunge = 1; }]]);
  },
  // Feueratem: Kegel, danach brennt der Boden
  breath(F, b, t) {
    const w = warnTime(F, 1.02); const a = angTo(b, t);
    b.zone = zone(F, { shape: 'cone', attach: true, a, r: 320, arc: 0.8, warn: w, dmg: 0.85, dot: true, track: { t, until: w * 0.5 } });
    const z = b.zone;
    z.onStrike = () => { z.spawn = [130, 200, 270, 320].map((d, i) => ({ x: b.x + Math.cos(z.a + (i % 2 ? 0.16 : -0.16)) * d, y: b.y + Math.sin(z.a + (i % 2 ? 0.16 : -0.16)) * d, r: 36, dur: 3, dps: 0.035 })); push(F, 'breath', { a: z.a }); };
    cast(F, w + 0.85);
  },
  // Eisdornen: laufen auf das Ziel zu
  spikes(F, b, t) {
    const w = warnTime(F, 0.74); const a = angTo(b, t);
    for (let k = 0; k < 8; k++) zone(F, { x: b.x + Math.cos(a) * (b.r + 34 + k * 50), y: b.y + Math.sin(a) * (b.r + 34 + k * 50), r: 40, warn: w, delay: k * 0.085, dmg: 0.95, slowT: 2.2 });
    cast(F, w + 0.9);
    b.face = a;
  },
  // Giftsporen: Flächen, aus denen Wolken aufsteigen
  spores(F, b, t, rng) {
    const w = warnTime(F, 1);
    for (let k = 0; k < 6; k++) {
      const p = inside(F, k ? { x: t.x + rand(rng, -190, 190), y: t.y + rand(rng, -190, 190) } : t);
      zone(F, { ...p, r: 62, warn: w + k * 0.08, dmg: 0.75, dot: true, spawn: [{ x: p.x, y: p.y, r: 58, dur: 3.6, dps: 0.045 }] });
    }
    cast(F, w * 0.8 + 0.6);
  },
  // Blitze: schlagen nacheinander dort ein, wo das Ziel gerade steht
  bolts(F, b, t, rng) {
    const w = warnTime(F, 0.82);
    cast(F, 5 * 0.4 + 0.5, [0, 1, 2, 3, 4].map((k) => [k * 0.4, () => { const p = inside(F, { x: t.x + rand(rng, -20, 20), y: t.y + rand(rng, -20, 20) }, 40); zone(F, { ...p, r: 58, warn: w, dmg: 0.8 }); }]));
  },
  // Sturmangriff: Bahn räumen! Prallt es gegen einen Felsen, ist es benommen
  charge(F, b, t) {
    const w = warnTime(F, 0.98); const len = 480;
    b.zone = zone(F, { shape: 'line', attach: true, a: angTo(b, t), len, w: b.r * 1.7, warn: w, ghost: true, dmg: 1.55, track: { t, until: w * 0.6 } });
    const z = b.zone;
    cast(F, w + 0.55 + 1, [[w, () => { b.dash = { a: z.a, left: len, v: 900, hit: new Set(), dmg: 1.5 }; push(F, 'dash'); }]]);
  },
  // Sprung auf das Ziel
  leap(F, b, t) {
    const w = warnTime(F, 1.02);
    const z = zone(F, { x: t.x, y: t.y, r: b.r + 46, warn: w, dmg: 1.3, push: 70, track: { t, until: w * 0.5, move: true } });
    cast(F, w + 0.7, [[w * 0.42, () => { b.air = { x0: b.x, y0: b.y, z, t0: w * 0.42, t1: w }; push(F, 'jump'); }], [w + 0.01, () => { b.air = null; b.lunge = 1; }]]);
  },
  // Finte: der erste Hieb kommt nicht, der zweite sofort
  feint(F, b, t) {
    const w = warnTime(F, 0.74);
    const z = zone(F, { shape: 'cone', attach: true, a: angTo(b, t), r: b.r + 90, arc: 1.5, warn: 9, dmg: 0, ghost: true, fake: w });
    b.zone = z;
    cast(F, w * 0.55 + warnTime(F, 0.5) + 0.65, [[w * 0.55, () => { F.zones = F.zones.filter((x) => x !== z); push(F, 'feint'); b.zone = zone(F, { shape: 'cone', attach: true, a: angTo(b, t), r: b.r + 96, arc: 1.7, warn: warnTime(F, 0.5), dmg: 1.05, track: { t, until: 0.2 } }); }],
      [w * 0.55 + warnTime(F, 0.5) - 0.05, () => { b.lunge = 1; push(F, 'swing'); }]]);
  },
  // Brüllen: lähmt, wer in Hörweite nicht ausweicht
  roar(F, b) {
    const w = warnTime(F, 1.08);
    zone(F, { attach: true, r: 235, warn: w, dmg: 0, stun: 1.05, elem: null, roar: true });
    cast(F, w + 0.7, [[w, () => { b.haste = 6; push(F, 'roar'); }]]);
  },
  // Geschosse
  spit(F, b, t) {
    const w = warnTime(F, 0.55); const n = b.enraged ? 5 : 3;
    b.zone = zone(F, { shape: 'cone', attach: true, a: angTo(b, t), r: b.r + 46, arc: 0.3 * n, warn: w, dmg: 0, ghost: true, track: { t, until: w * 0.8 } });
    const z = b.zone;
    cast(F, w + 0.6, [[w, () => { for (let k = 0; k < n; k++) { const a = z.a + (k - (n - 1) / 2) * 0.26; F.shots.push({ id: F.nid++, x: b.x + Math.cos(a) * b.r, y: b.y + Math.sin(a) * b.r, vx: Math.cos(a) * 285, vy: Math.sin(a) * 285, r: 13, life: 2.3, dmg: 0.6, elem: F.m.element }); } push(F, 'spit'); }]]);
  },
  heal(F, b) { b.channel = { type: 'heal', t: 0, dur: 4, dmg: 0 }; b.lastAt.heal = F.t; cast(F, 4.2); push(F, 'channel', { kind: 'heal' }); },
  shield(F, b) { b.channel = { type: 'shield', t: 0, dur: 4.6, dmg: 0 }; b.lastAt.shield = F.t; cast(F, 4.8); push(F, 'channel', { kind: 'shield' }); },
  // ── Eigene Attacken einzelner Monster ──
  quake(F, b) { // drei Wellen: erst innen, dann der Ring darum, dann der äußere – in die Lücken laufen
    const w = warnTime(F, 0.9); const r1 = b.r + 74;
    zone(F, { attach: true, r: r1, warn: w, dmg: 1.05 });
    zone(F, { shape: 'ring', attach: true, r0: r1, r: r1 + 92, warn: w, delay: 0.5, dmg: 1 });
    zone(F, { shape: 'ring', attach: true, r0: r1 + 92, r: r1 + 190, warn: w, delay: 1, dmg: 0.95 });
    cast(F, w + 1.55, [[w - 0.1, () => { b.lunge = 1; }]]);
  },
  meteors(F, b, t, rng) {
    const w = warnTime(F, 1.15); const n = b.enraged ? 12 : 9;
    for (let k = 0; k < n; k++) {
      const p = inside(F, k % 3 === 0 ? { x: t.x + rand(rng, -30, 30), y: t.y + rand(rng, -30, 30) } : { x: t.x + rand(rng, -280, 280), y: t.y + rand(rng, -280, 280) }, 50);
      zone(F, { ...p, r: 56, warn: w, delay: k * 0.17, dmg: 0.85, meteor: true, spawn: [{ x: p.x, y: p.y, r: 32, dur: 2, dps: 0.035 }] });
    }
    cast(F, 1.5); push(F, 'roar', { quiet: true });
  },
  dive(F, b, t) { // taucht ab, der Schatten folgt dem Ziel, dann bricht es hervor
    const w = warnTime(F, 1.7);
    const z = zone(F, { x: b.x, y: b.y, r: b.r + 56, warn: w, dmg: 1.5, push: 80, shadow: true, track: { t, until: w * 0.72, move: true, v: 330 } });
    cast(F, w + 0.9, [[0.28, () => { b.hidden = true; push(F, 'dive'); }], [w, () => { b.x = z.x; b.y = z.y; b.hidden = false; b.lunge = 1; push(F, 'surface'); }]]);
  },
  vortex(F, b) { // zieht alles an sich, dann der Schlag – nach außen laufen und rollen
    const w = warnTime(F, 2.1);
    F.pull = { v: 88, until: F.t + w };
    zone(F, { attach: true, r: b.r + 135, warn: w, dmg: 1.3, vortex: true });
    cast(F, w + 0.8, [[0, () => push(F, 'vortex')]]);
  },
  roots(F, b, t, rng) { // Ranken/Fangarme quer durchs Revier
    const w = warnTime(F, 1); const n = b.enraged ? 6 : 4;
    cast(F, n * 0.3 + 0.9, Array.from({ length: n }, (_, k) => [k * 0.3, () => {
      const a = rng() * TAU; const len = 640; const ox = t.x + rand(rng, -26, 26); const oy = t.y + rand(rng, -26, 26);
      zone(F, { shape: 'line', x: ox - Math.cos(a) * len / 2, y: oy - Math.sin(a) * len / 2, a, len, w: 46, warn: w, dmg: 0.95, root: true });
    }]));
  },
  web(F, b, t, rng) { // klebrige Flächen: wenig Schaden, aber langsam
    const w = warnTime(F, 0.86);
    for (let k = 0; k < 4; k++) { const p = inside(F, k ? { x: t.x + rand(rng, -150, 150), y: t.y + rand(rng, -150, 150) } : t); zone(F, { ...p, r: 60, warn: w + k * 0.1, dmg: 0.4, slowT: 2.6, web: true, spawn: [{ x: p.x, y: p.y, r: 58, dur: 5, dps: 0, slow: true }] }); }
    cast(F, w + 0.5);
  },
  swarmstorm(F, b) { // je Jäger ein Funkenschwarm, zweimal
    const w = warnTime(F, 0.95);
    const wave = () => { for (const f of aliveFighters(F)) zone(F, { x: f.x, y: f.y, r: 46, warn: w, dmg: 0.75, track: { t: f, until: w * 0.45, move: true } }); };
    cast(F, w + 1.5, [[0, wave], [0.75, wave]]);
  },
  sidestep(F, b, t, rng) { // Krebsgang: seitlich huschen, dann zuschlagen
    const a = angTo(b, t) + (rng() < 0.5 ? 1.5 : -1.5);
    b.dash = { a, left: 170, v: 560, hit: new Set(), dmg: 0, soft: true };
    cast(F, 1.75, [[0.34, () => { MOVES.claw(F, b, t, rng, { warn: 0.6, dmg: 1.1 }); }]]);
  },
  gust(F, b, t) { // Windstoß: schleudert weit weg
    const w = warnTime(F, 0.85);
    b.zone = zone(F, { shape: 'cone', attach: true, a: angTo(b, t), r: 320, arc: 1.7, warn: w, dmg: 0.4, push: 190, gust: true, track: { t, until: w * 0.5 } });
    cast(F, w + 0.5);
  },
};

const AREA = { feuer: 'breath', eis: 'spikes', gift: 'spores', donner: 'bolts' };
const NEAR = new Set(['claw', 'double', 'feint', 'slam', 'roar', 'quake', 'vortex']);
const FAR = new Set(['charge', 'leap', 'spit', 'bolts', 'spores', 'spikes', 'meteors', 'dive', 'gust', 'breath', 'roots', 'web', 'sidestep']);

function chooseMove(F, rng) {
  const b = F.boss; const t = b.target;
  const d = dist(b, t) - b.r;
  if (b.next) { const n = b.next; b.next = null; return n; }
  const pool = [];
  const add = (id, w) => { if (w > 0 && MOVES[id]) pool.push([id, w * (b.last === id ? 0.22 : 1)]); };
  for (const k of b.kinds) {
    if (k === 'single') add('claw', 2.4); else if (k === 'double') add('double', 2.2); else if (k === 'area') add(AREA[F.m.element] || 'slam', 2);
    else if (k === 'charge') add('charge', 2.2); else if (k === 'feint') add('feint', 1.8); else if (k === 'roar') add('roar', F.t - (b.lastAt.roar ?? -99) > 14 ? 1.5 : 0);
    else if (k === 'dot') add('spit', 1.8); else if (k === 'heal') add('heal', F.hp < F.maxHp * 0.72 && F.t - (b.lastAt.heal ?? -99) > 24 ? 1.6 : 0);
    else if (k === 'shield') add('shield', F.t - (b.lastAt.shield ?? -99) > 22 ? 1.3 : 0);
  }
  for (const s of b.sig) add(s, 2);
  if (b.agile) add('leap', 1.8);
  if (b.r > 55) add('slam', 1.2);
  if (b.behind > 0.9) add('tail', 6);
  const weighted = pool.map(([id, w]) => [id, w * (d < 105 ? (NEAR.has(id) ? 1.8 : FAR.has(id) ? 0.7 : 1) : d > 210 ? (NEAR.has(id) ? 0.08 : 1.6) : 1)]);
  let r = rng() * weighted.reduce((a, x) => a + x[1], 0);
  return (weighted.find((x) => (r -= x[1]) <= 0) || weighted[0] || ['claw'])[0];
}

function updateBoss(F, dt, rng) {
  const b = F.boss;
  b.lunge = Math.max(0, b.lunge - dt * 4); b.haste = Math.max(0, b.haste - dt); b.slowT = Math.max(0, b.slowT - dt); b.sinceHurt += dt; b.st += dt; b.moving = 0;
  // Ziel: meist du, manchmal ein Mitjäger
  b.retarget -= dt;
  if (!b.target || b.target.out > 0 || b.retarget <= 0) {
    const alive = aliveFighters(F); const lead = leadOf(F);
    b.target = lead.out <= 0 && (alive.length < 2 || rng() < 0.66) ? lead : alive[Math.floor(rng() * alive.length)] || lead;
    b.retarget = rand(rng, 2.6, 4.6);
  }
  const t = b.target;
  b.behind = Math.abs(wrap(angTo(b, leadOf(F)) - b.face)) > 2 && dist(b, leadOf(F)) < b.r + 110 ? b.behind + dt : 0;

  // Eigenschaften
  if (F.m.trait === 'regeneration' && b.sinceHurt > 2.5 && F.hp > 0) F.hp = Math.min(F.maxHp, F.hp + F.maxHp * 0.011 * dt);
  if (F.m.trait === 'brut' && F.t > b.broodAt && F.adds.length < 5) {
    b.broodAt = F.t + 15;
    for (let k = 0; k < 2; k++) F.adds.push({ id: F.nid++, x: b.x + rand(rng, -40, 40), y: b.y + b.r + rand(rng, 0, 30), r: 15, hp: unitOf(F, leadOf(F)) * 2, v: 98, cd: 1, st: 0 });
    push(F, 'brood');
  }

  if (b.state === 'down') { if (b.st >= b.dur) { b.state = 'idle'; b.cool = 0.7; push(F, 'getUp'); } return; }
  if (b.channel) {
    b.channel.t += dt;
    if (b.channel.type === 'heal') F.hp = Math.min(F.maxHp, F.hp + F.maxHp * 0.028 * dt);
    if (b.channel.t >= b.channel.dur) { push(F, 'channelEnd', { kind: b.channel.type }); b.channel = null; }
  }
  // Sturmangriff läuft
  if (b.dash) {
    const step = Math.min(b.dash.left, b.dash.v * dt);
    b.x += Math.cos(b.dash.a) * step; b.y += Math.sin(b.dash.a) * step; b.dash.left -= step; b.moving = 1;
    if (!b.dash.soft) b.face = b.dash.a;
    if (b.dash.dmg) for (const f of aliveFighters(F)) if (!b.dash.hit.has(f.i) && dist(b, f) < b.r + 14) { b.dash.hit.add(f.i); if (hurt(F, f, b.dash.dmg, {})) { const a = angTo(b, f); f.kx = Math.cos(a) * 520; f.ky = Math.sin(a) * 520; } }
    const rock = !b.dash.soft && F.rocks.find((r) => dist(b, r) < b.r * 0.8 + r.r);
    const wall = b.x < b.r || b.y < b.r || b.x > F.W - b.r || b.y > F.H - b.r;
    b.x = clamp(b.x, b.r, F.W - b.r); b.y = clamp(b.y, b.r, F.H - b.r);
    if (rock) { F.rocks = F.rocks.filter((r) => r !== rock); push(F, 'bonk', { x: rock.x, y: rock.y }); b.dash = null; b.poise += 45; if (b.poise >= b.poiseMax) toppleBoss(F); else { b.state = 'down'; b.st = 0; b.dur = 2.1; } return; }
    if (b.dash.left <= 0 || (wall && !b.dash.soft)) { b.dash = null; push(F, 'skid'); }
  }
  // Sprung
  if (b.air) { const k = clamp((b.st - b.air.t0) / (b.air.t1 - b.air.t0), 0, 1); b.x = b.air.x0 + (b.air.z.x - b.air.x0) * k; b.y = b.air.y0 + (b.air.z.y - b.air.y0) * k; b.air.k = k; }

  if (b.state === 'cast' || b.state === 'intro') {
    if (b.zone && !b.zone.done && b.zone.shape !== 'circle') b.face = b.zone.a;
    while (b.script.length && b.st >= b.script[0].at) b.script.shift().fn();
    if (b.state !== 'down' && b.st >= b.dur) { b.state = 'idle'; b.zone = null; b.cool = rand(rng, ...C().cool) * haste(F); if (b.introDone !== true) { b.introDone = true; b.cool = 0.5; } }
    return;
  }
  // Umhergehen: zum Ziel drehen und nachrücken
  b.cool -= dt;
  const a = angTo(b, t); const diff = wrap(a - b.face);
  b.face = wrap(b.face + clamp(diff, -3.4 * dt, 3.4 * dt));
  const d = dist(b, t) - b.r;
  if (d > 58) {
    const v = b.speed * (b.enraged ? 1.25 : 1) * (b.slowT > 0 ? 0.6 : 1) * dt / Math.max(0.6, b.pace);
    b.x += Math.cos(b.face) * v; b.y += Math.sin(b.face) * v; b.moving = 1;
  }
  for (const r of F.rocks) { const o = b.r * 0.7 + r.r - dist(b, r); if (o > 0) { const q = angTo(r, b); b.x += Math.cos(q) * o; b.y += Math.sin(q) * o; } }
  b.x = clamp(b.x, b.r, F.W - b.r); b.y = clamp(b.y, b.r, F.H - b.r);
  if (b.cool <= 0 && Math.abs(diff) < 1.3) {
    const id = chooseMove(F, rng);
    b.last = id; b.lastAt[id] = F.t; b.zone = null;
    MOVES[id](F, b, t, rng);
    push(F, 'cast', { id });
    if (F.m.trait === 'schwarm' && NEAR.has(id)) for (const f of aliveFighters(F).slice(0, 3)) zone(F, { x: f.x, y: f.y, r: 38, warn: warnTime(F, 0.95), dmg: 0.5, delay: 0.25 });
  }
}

// ── Jäger ────────────────────────────────────────────────
function solid(F, f) {
  for (const r of F.rocks) { const o = r.r + 10 - dist(f, r); if (o > 0) { const a = angTo(r, f); f.x += Math.cos(a) * o; f.y += Math.sin(a) * o; } }
  const b = F.boss;
  if (!b.hidden && !b.air && f.state !== 'roll') { const o = b.r * 0.86 + 9 - dist(f, b); if (o > 0) { const a = angTo(b, f); f.x += Math.cos(a) * o; f.y += Math.sin(a) * o; } }
  f.x = clamp(f.x, 18, F.W - 18); f.y = clamp(f.y, 26, F.H - 16);
}

function timers(F, f, dt) {
  f.inv = Math.max(0, f.inv - dt); f.comboT = Math.max(0, f.comboT - dt); f.slowT = Math.max(0, f.slowT - dt); f.buff = Math.max(0, f.buff - dt); f.critT = Math.max(0, f.critT - dt);
  f.st += dt; f.rollT += dt;
  if (f.stamWait > 0) f.stamWait -= dt; else f.stam = Math.min(100, f.stam + C().staminaRegen * dt);
  if (f.kx || f.ky) { f.x += f.kx * dt; f.y += f.ky * dt; const k = Math.pow(0.0008, dt); f.kx *= k; f.ky *= k; if (Math.abs(f.kx) + Math.abs(f.ky) < 8) { f.kx = 0; f.ky = 0; } }
  if (F.pull && F.t < F.pull.until && f.state !== 'roll') { const a = angTo(f, F.boss); f.x += Math.cos(a) * F.pull.v * dt; f.y += Math.sin(a) * F.pull.v * dt; }
  if (f.dot) { f.dot.t -= dt; f.hp -= f.dot.dps * dt * (f.i === F.lead ? 1 : C().allyHurt); if (f.dot.t <= 0) f.dot = null; if (f.hp <= 0) { knockOut(F, f); return false; } }
  return true;
}

// Nächstes Ziel in Reichweite (Monster oder Brut)
function aimAt(F, f, reach) {
  const b = F.boss; let best = null; let bd = Infinity;
  if (!b.hidden) { const d = dist(f, b) - b.r; if (d < reach) { best = b; bd = d; } }
  for (const a of F.adds) { const d = dist(f, a) - a.r; if (d < reach && d < bd - 20) { best = a; bd = d; } }
  return best;
}

function beginAttack(F, f, heavy = false) {
  const W = W_OF(f);
  const tgt = aimAt(F, f, W.range + (W.shot ? 160 : 130));
  if (tgt) f.face = angTo(f, tgt);
  if (heavy) { const q = W.heavy; f.atk = { ...q, kind: 'heavy', done: 0, times: q.times || 1 }; } else {
    f.combo = f.comboT > 0 ? (f.combo + 1) % W.combo.length : 0;
    const [dur, hitAt, mult, step] = W.combo[f.combo];
    f.atk = { kind: 'light', dur, hitAt, mult, step, range: W.range, arc: W.arc, done: 0, times: 1, n: f.combo };
  }
  f.state = 'atk'; f.st = 0; f.dur = f.atk.dur;
  push(F, 'swing2', { f, heavy, n: f.combo, elem: f.elem });
  // Flink: das Monster tänzelt manchmal zur Seite
  const b = F.boss;
  if (F.m.trait === 'flink' && f.i === F.lead && b.state === 'idle' && dist(f, b) < b.r + 120 && Math.random() < 0.2) { b.dash = { a: b.face + (Math.random() < 0.5 ? 1.6 : -1.6), left: 120, v: 640, hit: new Set(), dmg: 0, soft: true }; push(F, 'evade'); }
}

// Treffer eines Schlags auswerten
function landAttack(F, f, unit, lead) {
  const W = W_OF(f); const A = f.atk; const b = F.boss; const heavy = A.kind === 'heavy';
  if (W.shot) {
    const n = A.fan || 1;
    for (let k = 0; k < n; k++) { const a = f.face + (k - (n - 1) / 2) * 0.13; F.shots.push({ id: F.nid++, mine: true, f, x: f.x + Math.cos(a) * 16, y: f.y + Math.sin(a) * 16, vx: Math.cos(a) * 640, vy: Math.sin(a) * 640, r: 8, life: 0.95, mult: A.mult, unit, heavy, lead, elem: f.elem }); }
    return;
  }
  const hits = (t) => dist(f, t) <= t.r + A.range && (A.arc > 6 || dist(f, t) < t.r + 12 || Math.abs(wrap(angTo(f, t) - f.face)) <= A.arc / 2 + t.r / Math.max(60, dist(f, t)));
  let any = false;
  if (!b.hidden && hits(b)) { hitBoss(F, f, A.mult, { poise: W.poise, unit, heavy, lead }); any = true; }
  for (const a of [...F.adds]) if (hits(a)) { hitAdd(F, a, unit * A.mult); any = true; }
  if (!any && lead) push(F, 'whiff', { f });
}
function hitAdd(F, a, dmg) {
  a.hp -= dmg;
  push(F, 'hit', { dmg, x: a.x, y: a.y, crit: false, add: true, lead: true });
  if (a.hp <= 0) { F.adds = F.adds.filter((x) => x !== a); F.gauge = Math.min(100, F.gauge + 4); push(F, 'addDown', { x: a.x, y: a.y }); }
}

function attackStep(F, f, dt, unit, lead) {
  const A = f.atk; const W = W_OF(f);
  if (f.st < A.hitAt + 0.05) { const v = (A.step || 0) / (A.hitAt + 0.05); f.x += Math.cos(f.face) * v * dt; f.y += Math.sin(f.face) * v * dt; }
  if (A.dash && f.st < 0.24) { const v = A.dash / 0.24; const b = F.boss; if (dist(f, b) > b.r + 16) { f.x += Math.cos(f.face) * v * dt; f.y += Math.sin(f.face) * v * dt; } f.inv = Math.max(f.inv, 0.05); }
  const gap = A.times > 1 ? (A.dur - A.hitAt - 0.06) / A.times : 0;
  while (A.done < A.times && f.st >= A.hitAt + A.done * gap) { A.done += 1; landAttack(F, f, unit, lead); if (!f.atk) return; }
  if (f.st >= f.dur) { f.state = 'move'; f.atk = null; f.comboT = 0.45 / (W.speed || 1); }
}

export function startRoll(F, f, dirX, dirY) {
  const free = dirX || dirY;
  f.dir = free ? Math.atan2(dirY, dirX) : angTo(F.boss, f);
  f.state = 'roll'; f.st = 0; f.dur = 0.4; f.rollT = 0; f.rollUsed = false; f.inv = Math.max(f.inv, C().rollInv); f.atk = null; f.slowT = 0;
  f.stam -= C().rollCost; f.stamWait = 0.35;
  push(F, 'roll', { f });
}

function updateLead(F, f, dt, inp, rng) {
  const mag = Math.min(1, Math.hypot(inp.x || 0, inp.y || 0));
  const want = F.buf;
  f.moving = 0;
  if (f.state === 'stun' || f.state === 'hurt') { if (f.st >= f.dur) f.state = 'move'; else return; }
  if (f.state === 'roll') {
    const v = 330 * (1 - 0.45 * f.st / f.dur);
    f.x += Math.cos(f.dir) * v * dt; f.y += Math.sin(f.dir) * v * dt;
    if (f.st >= f.dur) f.state = 'move'; else return;
  }
  if (f.state === 'special') { if (f.st >= f.dur) f.state = 'move'; else return; }
  // Rolle bricht alles ab (auch Ausholen und Trinken)
  if (want.dodge > 0 && f.stam >= C().rollCost) { want.dodge = 0; startRoll(F, f, inp.x || 0, inp.y || 0); return; }
  if (f.state === 'drink') {
    if (f.st >= f.dur) { f.hp = Math.min(f.maxHp, f.hp + f.maxHp * CONFIG.hunt.potionHeal * (1 + f.heal)); f.dot = null; f.state = 'move'; push(F, 'healed', { f }); }
  } else if (f.state === 'wind') {
    const tgt = aimAt(F, f, 260); if (tgt) f.face = angTo(f, tgt);
    if (f.st >= f.dur) beginAttack(F, f, true);
  } else if (f.state === 'atk') attackStep(F, f, dt, unitOf(F, f), true);
  if (F.over) return;
  if (f.state === 'move') {
    if (want.special > 0 && F.gauge >= 100) { want.special = 0; startSpecial(F, f); return; }
    if (want.potion > 0 && F.potions - F.potionsUsed > 0 && (f.hp < f.maxHp - 1 || f.dot)) { want.potion = 0; F.potionsUsed += 1; f.state = 'drink'; f.st = 0; f.dur = 0.72; push(F, 'drink', { f }); } else if (want.heavy > 0 && f.stam >= 18) {
      want.heavy = 0; f.stam -= 18; f.stamWait = 0.4; f.state = 'wind'; f.st = 0; f.dur = W_OF(f).heavy.wind; push(F, 'wind', { f });
    } else if (inp.attack || want.attack > 0) { want.attack = 0; beginAttack(F, f); }
  }
  // Laufen (beim Schlagen, Ausholen, Trinken langsamer)
  if (mag > 0.12) {
    const k = f.state === 'atk' ? 0.18 : f.state === 'wind' ? 0.42 : f.state === 'drink' ? 0.4 : 1;
    const v = C().speed * W_OF(f).speed * k * mag * (f.slowT > 0 ? 0.55 : 1);
    f.x += (inp.x / Math.max(mag, Math.hypot(inp.x, inp.y))) * v * dt; f.y += (inp.y / Math.max(mag, Math.hypot(inp.x, inp.y))) * v * dt;
    if (f.state === 'move') { f.face = Math.atan2(inp.y, inp.x); f.moving = mag; }
  }
}

// Rudelangriff: alle springen gemeinsam zu; Helden haben eine eigene Variante (systems/heropowers.js)
export const SPECIAL_HOOK = { run: null };
function startSpecial(F, f) {
  F.gauge = 0;
  for (const x of aliveFighters(F)) x.inv = Math.max(x.inv, 1.35);
  f.state = 'special'; f.st = 0; f.dur = 1.05; f.atk = null;
  F.special = { t: 0, f, done: false };
  push(F, 'special', { f });
}
function updateSpecial(F, dt) {
  const S = F.special;
  if (!S) return;
  S.t += dt;
  if (!S.done && S.t >= 0.62) {
    S.done = true;
    const b = F.boss;
    if (b.channel) breakChannel(F, b.channel.type === 'shield' ? 'shieldBreak' : 'interrupt');
    const custom = S.f.hero && SPECIAL_HOOK.run?.(F, S.f, {
      hit: (mult, o) => hitBoss(F, S.f, mult, { poise: 2.6, heavy: true, sure: true, lead: true, ...o }),
      later: (t, fn) => F.later.push({ t, fn }),
      topple: () => { if (!F.over && b.state !== 'down') toppleBoss(F); },
      stun: (sec) => { if (F.over || b.state === 'down') return; stopBoss(F); b.state = 'down'; b.st = 0; b.dur = sec; },
      push: (type, d) => push(F, type, d),
    });
    if (F.over) return;
    if (!custom) hitBoss(F, S.f, C().special, { poise: 2.6, heavy: true, sure: true, lead: true });
    for (const a of [...F.adds]) hitAdd(F, a, unitOf(F, S.f) * 6);
    F.log.push(`💥 ${custom?.name || 'Rudelangriff'}!`);
    push(F, 'specialHit', { name: custom?.name || 'Rudelangriff', f: S.f });
  }
  if (S.t > 1.1) F.special = null;
}

function updateAlly(F, f, dt, rng) {
  const b = F.boss; const W = W_OF(f);
  f.moving = 0; f.ai.cd -= dt;
  if (f.state === 'stun' || f.state === 'hurt' || f.state === 'wind' || f.state === 'drink' || f.state === 'special') { if (f.st >= 0.3) f.state = 'move'; return; }
  if (f.state === 'roll') { f.x += Math.cos(f.dir) * 260 * dt; f.y += Math.sin(f.dir) * 260 * dt; if (f.st >= f.dur) f.state = 'move'; return; }
  if (f.state === 'atk') { attackStep(F, f, dt, C().ally * f.round * F.dmgMult * 1.35, false); return; }
  const go = (tx, ty, k) => { const d = Math.hypot(tx - f.x, ty - f.y); if (d < 7) return; const v = C().speed * 0.96 * W.speed * k * (f.slowT > 0 ? 0.55 : 1) * dt; const s = Math.min(1, v / d); f.x += (tx - f.x) * s; f.y += (ty - f.y) * s; f.face = Math.atan2(ty - f.y, tx - f.x); f.moving = 1; };
  // Gefahr erkennen und (meistens) ausweichen
  const z = F.zones.find((q) => !q.done && q.t >= 0 && !q.fake && (q.dmg > 0 || q.stun) && inZone(q, f, 16)) || F.hazards.find((q) => dist(q, f) < q.r + 8);
  if (z) {
    if (!f.ai.seen.has(z.id)) f.ai.seen.set(z.id, rng() < 0.76 ? 0.16 + rng() * 0.3 : 99);
    if ((z.t ?? 1) >= f.ai.seen.get(z.id)) {
      const a = z.shape === 'line' ? z.a + (Math.sin(wrap(angTo(z, f) - z.a)) >= 0 ? Math.PI / 2 : -Math.PI / 2) : z.shape === 'cone' ? z.a + (wrap(angTo(z, f) - z.a) >= 0 ? 1.7 : -1.7) : z === undefined ? 0 : angTo(z, f);
      const left = z.warn != null ? z.warn - z.t : 1;
      if (left < 0.26 && f.stam > 30) { f.dir = a; f.state = 'roll'; f.st = 0; f.dur = 0.36; f.inv = 0.3; f.stam -= 30; return; }
      go(f.x + Math.cos(a) * 60, f.y + Math.sin(a) * 60, 1.18);
      return;
    }
  }
  if (f.ai.seen.size > 40) f.ai.seen.clear();
  // Brut zuerst, sonst einen Platz rund ums Monster einnehmen
  const add = F.adds.find((a) => dist(a, f) < 130);
  const tgt = add || b;
  if (b.hidden && !add) return;
  const d = dist(f, tgt) - tgt.r;
  const reach = W.shot ? 250 : W.range * 0.8;
  if (d <= reach + 6 && f.ai.cd <= 0) { f.ai.cd = rand(rng, 1.15, 1.9) / (W.speed || 1); beginAttack(F, f); return; }
  const slot = (f.i / Math.max(1, F.fighters.length)) * TAU + F.t * 0.13 + 0.6;
  const R = tgt.r + reach * 0.82;
  if (add) go(add.x, add.y, 1); else if (d > reach || F.fighters.some((o) => o !== f && o.out <= 0 && dist(o, f) < 24)) go(b.x + Math.cos(slot) * R, b.y + Math.sin(slot) * R, 1); else f.face = angTo(f, b);
}

// ── Schritt ──────────────────────────────────────────────
// inp: { x, y (−1…1), attack (gehalten), heavy, dodge, special, potion (Tastendruck), swap: uid }
export function stepField(F, dt, inp = {}, rng = Math.random) {
  if (F.over) { F.overT += dt; return; }
  // Tastendrücke kurz merken, damit nichts verloren geht
  for (const k of ['dodge', 'heavy', 'special', 'potion', 'attack']) { if (inp[k] && (k !== 'attack')) F.buf[k] = 0.24; else if (F.buf[k] > 0) F.buf[k] -= dt; }
  if (F.stop > 0) { F.stop -= dt; return; } // Trefferpause: ein Wimpernschlag Stillstand
  const slow = F.slow > 0;
  if (slow) F.slow -= dt;
  const d = slow ? dt * 0.34 : dt;       // Welt
  const me = slow ? dt * 0.8 : dt;       // du bleibst flink
  F.t += d;
  F.swapCd = Math.max(0, F.swapCd - dt); F.guard = Math.max(0, (F.guard || 0) - d);
  if (inp.swap != null) swapLead(F, inp.swap);
  for (const f of F.fighters) {
    const lead = f.i === F.lead;
    if (f.out > 0) {
      f.out -= d;
      if (f.out <= 0) { f.out = 0; f.hp = f.maxHp * 0.45; f.inv = 1.6; f.state = 'move'; f.dot = null; f.x = clamp(f.x, 40, F.W - 40); f.y = Math.min(F.H - 40, Math.max(f.y, 60)); push(F, 'back', { f }); }
      continue;
    }
    if (!timers(F, f, lead ? me : d)) { if (F.over) return; continue; }
    if (lead) updateLead(F, f, me, inp, rng); else updateAlly(F, f, d, rng);
    if (F.over) return;
    solid(F, f);
  }
  updateSpecial(F, me);
  if (F.over) return;
  if (F.later.length) { for (const q of F.later) q.t -= me; const due = F.later.filter((q) => q.t <= 0); F.later = F.later.filter((q) => q.t > 0); for (const q of due) { q.fn(); if (F.over) return; } }
  updateBoss(F, d, rng);
  // Warnflächen
  for (const z of F.zones) {
    z.t += d;
    if (z.attach) { z.x = F.boss.x; z.y = F.boss.y; }
    if (z.track && z.t < z.track.until && z.t >= 0) {
      const t = z.track.t;
      if (z.track.move) { const v = (z.track.v || 420) * d; const q = Math.hypot(t.x - z.x, t.y - z.y); if (q > 1) { const s = Math.min(1, v / q); z.x += (t.x - z.x) * s; z.y += (t.y - z.y) * s; } } else z.a = wrap(z.a + clamp(wrap(angTo(z, t) - z.a), -4.2 * d, 4.2 * d));
    }
    if (!z.done && z.t >= z.warn) { strikeZone(F, z); if (F.over) return; }
  }
  F.zones = F.zones.filter((z) => z.t < z.warn + 0.3);
  // Geschosse
  for (const s of F.shots) {
    s.life -= d; s.x += s.vx * d; s.y += s.vy * d;
    if (s.mine) {
      const b = F.boss;
      if (!b.hidden && dist(s, b) < b.r + s.r) { s.life = 0; hitBoss(F, s.f, s.mult, { poise: 0.7, unit: s.unit, from: s, heavy: false, lead: s.lead }); if (F.over) return; } else { const a = F.adds.find((q) => dist(q, s) < q.r + s.r + 4); if (a) { s.life = 0; hitAdd(F, a, s.unit * s.mult); } }
    } else for (const f of aliveFighters(F)) if (dist(s, f) < s.r + 11) { if (f.inv <= 0) s.life = 0; hurt(F, f, s.dmg, { dot: true, elem: s.elem }); if (F.over) return; }
    if (F.rocks.some((r) => dist(r, s) < r.r)) s.life = 0;
  }
  F.shots = F.shots.filter((s) => s.life > 0 && s.x > -30 && s.y > -30 && s.x < F.W + 30 && s.y < F.H + 30);
  // Bodenflächen (Feuer, Giftwolken, Netze)
  for (const q of F.hazards) {
    q.t += d;
    for (const f of aliveFighters(F)) {
      if (dist(q, f) > q.r) continue;
      if (q.slow) f.slowT = Math.max(f.slowT, 0.25);
      if (q.dps && f.inv <= 0) { f.hp -= f.maxHp * q.dps * d * (f.i === F.lead ? 1 : C().allyHurt); if (f.hp <= 0) { knockOut(F, f); if (F.over) return; } }
    }
  }
  F.hazards = F.hazards.filter((q) => q.t < q.dur);
  // Brut
  for (const a of F.adds) {
    a.st += d; a.cd -= d;
    const t = aliveFighters(F).sort((x, y) => dist(x, a) - dist(y, a))[0];
    if (!t) continue;
    const q = dist(a, t);
    if (q > a.r + 12) { a.x += (t.x - a.x) / q * a.v * d; a.y += (t.y - a.y) / q * a.v * d; } else if (a.cd <= 0) { a.cd = 1.3; hurt(F, t, 0.2, {}); if (F.over) return; }
  }
  // Heilkraut einsammeln
  const lead = leadOf(F);
  for (const h of [...F.herbs]) if (lead.out <= 0 && dist(h, lead) < 28 && lead.hp < lead.maxHp * 0.98) { F.herbs = F.herbs.filter((x) => x !== h); lead.hp = Math.min(lead.maxHp, lead.hp + lead.maxHp * 0.22); lead.dot = null; push(F, 'herb', { f: lead }); }
  if (F.t >= F.timeLimit) end(F, 'timeout');
}

export function swapLead(F, uid) {
  const f = F.fighters.find((x) => x.uid === uid);
  if (!f || f.i === F.lead || f.out > 0 || F.swapCd > 0 || F.special) return false;
  const old = leadOf(F);
  if (old.state !== 'roll') { old.state = 'move'; old.atk = null; }
  F.lead = f.i; F.swapCd = 0.7; f.inv = Math.max(f.inv, 0.45); f.state = 'move'; f.atk = null; f.comboT = 0;
  push(F, 'swap', { f });
  return true;
}

// ── Ergebnis ─────────────────────────────────────────────
// Wertung 0–100: Treffer eingesteckt, Ohnmachten und Zeit kosten, perfekte Rollen und Körperteile bringen etwas.
export function fieldScore(F) {
  const s = F.stat;
  return clamp(Math.round(100 - s.taken * 7 - F.faints * 20 - Math.max(0, F.t - 80) / 4 + s.perfect * 4 + s.parts * 6), 0, 100);
}
// Extrabeute für die Wertung – nur gegen Gegner, die Mühe machen (sonst lohnte es sich, Schwächlinge abzufarmen)
const BONUS = [{ S: 1 }, { S: 2, A: 1, B: 1 }, { S: 4, A: 3, B: 2, C: 1 }];
export const hardness = (F) => (F.challenge >= 4 ? 2 : F.challenge >= 1.6 ? 1 : 0);
export const gradeOf = (score) => (score >= 85 ? 'S' : score >= 65 ? 'A' : score >= 40 ? 'B' : 'C');

export function fieldResult(state, F) {
  const success = F.over === 'success';
  const score = fieldScore(F);
  const grade = success ? gradeOf(score) : '–';
  const s = F.stat;
  return {
    success, outcome: F.over || 'timeout', rounds: Math.round(F.t), faints: F.faints, potionsUsed: F.potionsUsed, dealt: Math.round(F.dealt),
    party: F.fighters.map((f) => ({ uid: f.uid, name: f.name, hp: Math.max(0, f.out > 0 ? f.maxHp * 0.25 : f.hp), maxHp: f.maxHp, faints: f.faints })),
    log: [`🎮 Selbst gejagt – ${s.dodged} Angriffen ausgewichen (${s.perfect}× perfekt), ${s.taken} Treffer eingesteckt.`, ...F.log],
    bonusRolls: success ? BONUS[hardness(F)][grade] || 0 : 0,
    bonusChest: success && grade === 'S' && hardness(F) === 2 ? (maxDefeatedTier(state) >= 5 ? 'aeltesten' : 'jagd') : null,
    grade, score, extraLoot: success ? { ...F.partLoot } : {}, mode: 'field',
  };
}

// Fortlaufende Zähler (Aufträge, Erfolge, Heldensagen) – Jagd und Arena
export function countField(state, F, arena = false) {
  const st = state.stats; const add = (k, n) => { if (n) st[k] = (st[k] || 0) + n; };
  if (F.over === 'success') { add('selfWins', 1); add('fieldWins', 1); if (!arena && hardness(F)) add('bossWins', 1); } // bossWins zählt für Rang und Saison – nur echte Gegner
  add('partsBroken', F.stat.parts); add('perfectDodges', F.stat.perfect); add('dodges', F.stat.dodged);
}

// Jagd mit diesem Ergebnis sofort auflösen (Beute, Erfahrung, Bericht)
export function finishField(state, expUid, F) {
  const exp = state.expeditions.find((e) => e.uid === expUid);
  if (!exp) return null;
  const r = fieldResult(state, F);
  countField(state, F);
  exp.endsAt = state.time;
  return resolveHunt(state, exp, r);
}

export const fieldName = (id) => MONSTERS[id]?.name || id;
