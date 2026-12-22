// Automatik gegen Klickarbeit: beste Ausrüstung anlegen (ein Jäger, ganzes Dorf, gegen ein bestimmtes Monster),
// besten oder passenden Trupp zusammenstellen, mehrere Teile auf einmal zerlegen oder verkaufen.
import { GEAR, MATERIALS } from '../data/items.js';
import { getHunter } from '../core/state.js';
import { attackPower, defensePower, maxHp, canWork } from './hunters.js';
import { gearPower, gearSet, salvageGear } from './gear.js';
import { equippedBy, sellGear } from './inventory.js';
import { elementMult } from './elements.js';
import { monsterStats, huntPartyMax, huntPreview } from './expeditions.js';
import { emit, quietly } from '../core/bus.js';

const elementOf = (g) => (g ? GEAR[g.id]?.element || null : null);

// Bewertung eines Jägers mit seiner aktuellen Ausrüstung; vs = Monsterwerte (Schwäche, Element) oder null
function score(state, h, vs, byUid) {
  let atk = attackPower(state, h);
  let def = defensePower(state, h);
  if (vs) {
    atk *= elementMult(elementOf(byUid.get(h.weapon)), vs);
    if (vs.element && elementOf(byUid.get(h.armor)) === vs.element) def *= 1.45; // fängt 30 % der Treffer ab
  }
  return atk + def * 1.05 + maxHp(state, h) * 0.03;
}

// Beste Kombination aus Waffe und Rüstung für einen Jäger aus einem Vorrat (Set-Boni werden mitgerechnet).
function bestCombo(state, h, pool, vs, byUid) {
  const old = { weapon: h.weapon, armor: h.armor };
  const by = (slot) => pool.filter((g) => GEAR[g.id].slot === slot).sort((a, b) => gearPower(b) - gearPower(a));
  const W = by('weapon'); const A = by('armor');
  // Kandidaten: die stärksten Teile, dazu je Element das beste (gegen Schwächen)
  const top = (list) => {
    const out = new Set(list.slice(0, 7));
    if (vs) for (const el of [vs.weak, vs.element]) { const g = el && list.find((x) => elementOf(x) === el); if (g) out.add(g); }
    return [...out];
  };
  const wTop = top(W);
  let best = null;
  for (const w of wTop.length ? wTop : [null]) {
    const set = w && gearSet(w.id);
    const aTop = new Set(top(A));
    const mate = set && A.find((a) => gearSet(a.id) === set);
    if (mate) aTop.add(mate);
    for (const a of aTop.size ? aTop : [null]) {
      h.weapon = w?.uid ?? null; h.armor = a?.uid ?? null;
      const v = score(state, h, vs, byUid);
      if (!best || v > best.v + 1e-9) best = { v, weapon: h.weapon, armor: h.armor };
    }
  }
  Object.assign(h, old);
  return best;
}

const gearIndex = (state) => new Map(state.inventory.gear.map((g) => [g.uid, g]));

// Beste freie Ausrüstung für einen Jäger. vsId = Monster, gegen das es gehen soll (optional).
export function equipBest(state, hunterUid, { vsId = null, silent = false } = {}) {
  const h = getHunter(state, hunterUid);
  if (!h) return { ok: false, reason: 'Nicht gefunden' };
  if (h.expUid) return { ok: false, reason: `${h.name} ist unterwegs.` };
  const byUid = gearIndex(state);
  const vs = vsId ? monsterStats(vsId) : null;
  const taken = new Set(state.hunters.filter((x) => x !== h).flatMap((x) => [x.weapon, x.armor]));
  const pool = state.inventory.gear.filter((g) => !taken.has(g.uid));
  const before = score(state, h, vs, byUid);
  const best = bestCombo(state, h, pool, vs, byUid);
  if (!best || best.v <= before + 0.5) return { ok: true, changed: false, gain: 0 };
  h.weapon = best.weapon; h.armor = best.armor;
  h.hp = Math.min(h.hp, maxHp(state, h));
  if (!silent) emit('structure');
  return { ok: true, changed: true, gain: Math.round(best.v - before) };
}

// Ganzes Dorf neu ausrüsten: Der stärkste Jäger wählt zuerst. Wer unterwegs ist, behält seine Sachen.
export function equipAll(state) {
  const home = state.hunters.filter((h) => !h.expUid);
  const byUid = gearIndex(state);
  const old = new Map(home.map((h) => [h.uid, `${h.weapon}/${h.armor}`]));
  const total = () => home.reduce((n, h) => n + score(state, h, null, byUid), 0);
  const before = total();
  const saved = home.map((h) => ({ h, weapon: h.weapon, armor: h.armor }));
  for (const h of home) { h.weapon = null; h.armor = null; }
  const away = new Set(state.hunters.filter((h) => h.expUid).flatMap((h) => [h.weapon, h.armor]));
  let pool = state.inventory.gear.filter((g) => !away.has(g.uid));
  const order = [...home].sort((a, b) => score(state, b, null, byUid) - score(state, a, null, byUid));
  for (const h of order) {
    const best = bestCombo(state, h, pool, null, byUid);
    if (!best) continue;
    h.weapon = best.weapon; h.armor = best.armor;
    pool = pool.filter((g) => g.uid !== h.weapon && g.uid !== h.armor);
  }
  const after = total();
  if (after < before) { for (const x of saved) { x.h.weapon = x.weapon; x.h.armor = x.armor; } return { changed: 0, gain: 0 }; }
  let changed = 0;
  for (const h of home) { h.hp = Math.min(h.hp, maxHp(state, h)); if (old.get(h.uid) !== `${h.weapon}/${h.armor}`) changed += 1; }
  if (changed) emit('structure');
  return { changed, gain: Math.round(after - before) };
}

// ── Trupp zusammenstellen ──
// Verfügbare Jäger, bester zuerst (Schwäche, passende Rüstung und Gesundheit zählen mit)
export function rankedHunters(state, monsterId, veteran = false) {
  const vs = monsterStats(monsterId, veteran);
  const byUid = gearIndex(state);
  return state.hunters.filter(canWork)
    .map((h) => ({ h, v: score(state, h, vs, byUid) * (0.35 + 0.65 * Math.min(1, h.hp / Math.max(1, maxHp(state, h)))) }))
    .sort((a, b) => b.v - a.v).map((x) => x.h);
}

// Stärkster Trupp: die besten verfügbaren Jäger, so viele wie erlaubt.
export const strongestParty = (state, monsterId, veteran = false) =>
  rankedHunters(state, monsterId, veteran).slice(0, huntPartyMax(state)).map((h) => h.uid);

// Passender Trupp: so wenige Jäger wie nötig für mindestens `goal` Erfolgschance (die anderen bleiben frei).
export function fittingParty(state, monsterId, { veteran = false, potions = 0, goal = 0.92 } = {}) {
  const list = rankedHunters(state, monsterId, veteran).map((h) => h.uid);
  const max = Math.min(huntPartyMax(state), list.length);
  for (let n = 1; n <= max; n++) {
    const party = list.slice(0, n);
    if ((huntPreview(state, monsterId, party, potions, veteran) || 0) >= goal) return party;
  }
  return list.slice(0, max);
}

// ── Mehrere Teile auf einmal ──
export const freeGear = (state) => state.inventory.gear.filter((g) => !equippedBy(state, g.uid));
export function toggleLock(state, gearUid) {
  const g = state.inventory.gear.find((x) => x.uid === gearUid);
  if (!g) return false;
  g.lock = !g.lock;
  emit('structure');
  return g.lock;
}

function bulk(state, uids, one) {
  const out = { n: 0, mats: {}, ore: 0, coins: 0 };
  quietly(() => { // eine Meldung statt vieler
    for (const uid of uids) {
      const g = state.inventory.gear.find((x) => x.uid === uid);
      if (!g || g.lock || equippedBy(state, uid)) continue;
      const r = one(uid);
      if (!r.ok) continue;
      out.n += 1;
      out.ore += r.ore || 0;
      out.coins += r.value || 0;
      for (const [id, n] of Object.entries(r.mats || {})) out.mats[id] = (out.mats[id] || 0) + n;
    }
  });
  if (out.n) emit('structure');
  return out;
}
export const salvageMany = (state, uids) => bulk(state, uids, (uid) => salvageGear(state, uid));
export const sellMany = (state, uids) => bulk(state, uids, (uid) => sellGear(state, uid));
export const matsText = (mats) => Object.entries(mats).sort((a, b) => (MATERIALS[b[0]]?.rarity || 0) - (MATERIALS[a[0]]?.rarity || 0) || b[1] - a[1]);
