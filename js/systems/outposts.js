// Außenposten: eroberte Gebiete liefern rund um die Uhr Münzen, einen Rohstoff und Monstermaterial.
// Gerechnet wird erst beim Nachsehen (settle): h = Stunden im Lager, v = dieselben Stunden mal Ertragsfaktor.
// Ab und zu belagert das Monster des Gebiets einen Posten („Plage“) – bis es gejagt wird, ruht der Nachschub.
// Zahlen in CONFIG.outposts, Oberfläche in ui/panels/outposts.js. Darf expeditions.js nicht importieren (Kreis).
import { CONFIG } from '../config.js';
import { REGIONS } from '../data/regions.js';
import { MONSTERS } from '../data/monsters.js';
import { RESOURCES } from '../data/resources.js';
import { addResource, canAfford, pay, overCap } from './economy.js';
import { addMat } from './inventory.js';
import { addChest } from './chests.js';
import { addXp, unassignHunter } from './hunters.js';
import { regionOfMonster, regionOrder } from './worldmap.js';
import { rankOf } from './rank.js';
import { emit } from '../core/bus.js';

const C = () => CONFIG.outposts;
const HOUR = 36e5;
const EMPTY = {};
// list: { gebiet: { level, at, h, v, warden, boostUntil } }, plague: { id, since } | null, plagueAt: nächste Plage
export const outpostState = (state) => (state.outposts ||= { list: {}, plague: null, plagueAt: 0 });
const listOf = (state) => state.outposts?.list || EMPTY;
export const outpostCount = (state) => Object.keys(listOf(state)).length;
export const getOutpost = (state, id) => listOf(state)[id] || null;

export const postTier = (id) => MONSTERS[REGIONS[id].monster].tier;
export const isPlagued = (state, id) => state.outposts?.plague?.id === id;
export const outpostSlots = (state) => Math.min(Object.keys(REGIONS).length, C().slotsBase + Math.floor(rankOf(state) / C().ranksPerSlot));

// Welchen Rohstoff liefert ein Gebiet? (nach dem, was Erkunder dort am häufigsten finden)
export function postResource(id) {
  const f = REGIONS[id].finds || EMPTY;
  const score = { ore: f.ore || 0, herbs: f.forage || 0, food: f.food || 0 };
  const best = Object.keys(score).sort((a, b) => score[b] - score[a])[0];
  return score[best] > 0 ? best : ['herbs', 'ore', 'food'][postTier(id) % 3];
}

// ── Ertrag ───────────────────────────────────────────────
// Grundertrag je Stunde ohne Faktor
export function baseRates(id) {
  const t = postTier(id);
  const res = postResource(id);
  const drops = [...MONSTERS[REGIONS[id].monster].drops].sort((a, b) => b.w - a.w);
  return { coins: C().coins * t ** C().coinsExp, res, amount: C().res[res] + C().resPerTier * t, mats: drops.slice(0, 3).map((d, i) => [d.item, C().mats[i]]) };
}
export function wardenBonus(state, o) {
  const h = o?.warden && state.hunters.find((x) => x.uid === o.warden);
  return h ? C().warden + C().wardenPerLevel * h.level + (h.hero ? C().wardenHero : 0) : 0;
}
export const postFactor = (state, o) => C().output[o.level - 1] * (1 + wardenBonus(state, o));

// Stand jetzt, ohne etwas zu verändern: { h, v }
function accrued(state, id, o) {
  const dt = Math.max(0, state.time - o.at) / HOUR;
  if (!dt || isPlagued(state, id)) return { h: o.h, v: o.v };
  const f = postFactor(state, o);
  const room = Math.max(0, C().capHours - o.h);
  const boosted = Math.min(Math.max(0, Math.min(dt, ((o.boostUntil || 0) - o.at) / HOUR)), room); // Zeit mit doppeltem Ertrag
  const plain = Math.min(Math.max(0, dt - boosted), room - boosted);
  return { h: o.h + boosted + plain, v: o.v + (boosted * (1 + C().boost) + plain) * f };
}
// Bis jetzt abrechnen – vor jeder Änderung an Stufe, Kommandant oder Plage
function settle(state, id) {
  const o = getOutpost(state, id);
  Object.assign(o, accrued(state, id, o));
  o.at = state.time;
  return o;
}

export function postInfo(state, id) {
  const o = getOutpost(state, id);
  if (!o) return null;
  const { h, v } = accrued(state, id, o);
  const plagued = isPlagued(state, id);
  const boosted = !plagued && (o.boostUntil || 0) > state.time;
  const f = plagued ? 0 : postFactor(state, o) * (boosted ? 1 + C().boost : 1);
  const base = baseRates(id);
  const scale = (k) => ({ coins: base.coins * k, res: base.res, amount: base.amount * k, mats: base.mats.map(([item, n]) => [item, n * k]) });
  return {
    id, o, level: o.level, tier: postTier(id), hours: h, fill: h / C().capHours, full: h >= C().capHours - 1e-6, ready: h >= C().readyHours,
    plagued, boosted, boostUntil: o.boostUntil, warden: state.hunters.find((x) => x.uid === o.warden) || null, perHour: scale(f), stock: scale(v),
  };
}
export const readyOutposts = (state) => Object.keys(listOf(state)).filter((id) => accrued(state, id, getOutpost(state, id)).h >= C().readyHours).length;

const roll = (x) => Math.floor(x) + (Math.random() < x % 1 ? 1 : 0); // Bruchteile werden zur Chance

// Einen Posten leeren. Liefert { coins, res, amount, mats: { id: n } } oder null, wenn noch nichts da ist.
export function collectOutpost(state, id, { silent = false } = {}) {
  if (!getOutpost(state, id)) return null;
  const o = settle(state, id);
  if (o.v <= 0) return null;
  const base = baseRates(id);
  const got = { coins: roll(base.coins * o.v), res: base.res, amount: roll(base.amount * o.v), mats: {} };
  addResource(state, 'coins', got.coins);
  addResource(state, got.res, got.amount);
  for (const [item, n] of base.mats) { const k = roll(n * o.v); if (k) { addMat(state, item, k); got.mats[item] = k; } }
  const h = o.warden && state.hunters.find((x) => x.uid === o.warden);
  if (h) addXp(state, h, Math.round(o.h * postTier(id) * C().wardenXp));
  state.stats.outpostHauls = (state.stats.outpostHauls || 0) + 1;
  o.h = 0; o.v = 0;
  if (!silent) emit('structure');
  return got;
}
export function collectOutposts(state) {
  const sum = { coins: 0, res: {}, mats: {}, n: 0 };
  for (const id of Object.keys(listOf(state))) {
    const got = collectOutpost(state, id, { silent: true });
    if (!got) continue;
    sum.n += 1; sum.coins += got.coins;
    sum.res[got.res] = (sum.res[got.res] || 0) + got.amount;
    for (const [k, n] of Object.entries(got.mats)) sum.mats[k] = (sum.mats[k] || 0) + n;
  }
  if (sum.n) emit('structure');
  return sum;
}

// ── Gründen und ausbauen ─────────────────────────────────
export function outpostCost(id, level) {
  const t = postTier(id);
  const drops = [...MONSTERS[REGIONS[id].monster].drops].sort((a, b) => b.w - a.w).slice(0, 3);
  const [common, mid, rare] = C().costMats;
  const n = [common * level, level >= 2 ? mid * level : 0, level >= 3 ? rare * (level - 2) : 0];
  return {
    res: { coins: Math.round((C().costCoins * t * level ** C().costGrowth) / 100) * 100, ore: Math.round((C().costOre * t ** 0.85 * level) / 10) * 10 },
    mats: Object.fromEntries(drops.map((d, i) => [d.item, n[i]]).filter(([, k]) => k > 0)),
  };
}
export const postKills = (state, id) => [REGIONS[id].monster, ...(REGIONS[id].rivals || [])].reduce((n, m) => n + (state.stats.hunts[m] || 0), 0);

// Kann hier gegründet bzw. ausgebaut werden?
export function outpostStatus(state, id) {
  const o = getOutpost(state, id);
  const level = (o?.level || 0) + 1;
  if (level > C().maxLevel) return { ok: false, max: true, reason: 'Voll ausgebaut' };
  const cost = outpostCost(id, level);
  const kills = postKills(state, id);
  if (!o && kills < C().kills) return { ok: false, cost, locked: true, kills, reason: `Erst ${C().kills} Erlegungen in diesem Gebiet (${kills}/${C().kills})` };
  if (!o && outpostCount(state) >= outpostSlots(state)) return { ok: false, cost, slots: true, reason: `Mehr Außenposten ab Jägerrang ${(outpostCount(state) + 1 - C().slotsBase) * C().ranksPerSlot}` };
  const over = overCap(state, cost.res);
  if (over) return { ok: false, cost, reason: `Dein Lager fasst nicht genug ${RESOURCES[over].name}` };
  if (!canAfford(state, cost.res)) return { ok: false, cost, reason: 'Zu wenig Rohstoffe' };
  if (Object.entries(cost.mats).some(([k, n]) => (state.inventory.mats[k] || 0) < n)) return { ok: false, cost, reason: 'Zu wenig Material' };
  return { ok: true, cost, level };
}
const plagueDelay = () => (C().plagueHours[0] + Math.random() * (C().plagueHours[1] - C().plagueHours[0])) * HOUR;

export function buildOutpost(state, id) {
  const st = outpostStatus(state, id);
  if (!st.ok) return st;
  const S = outpostState(state);
  pay(state, st.cost.res);
  for (const [k, n] of Object.entries(st.cost.mats)) state.inventory.mats[k] -= n;
  if (S.list[id]) { settle(state, id); S.list[id].level += 1; } else {
    if (!outpostCount(state) || !S.plagueAt) S.plagueAt = state.time + plagueDelay();
    S.list[id] = { level: 1, at: state.time, h: 0, v: 0, warden: null, boostUntil: 0 };
  }
  emit('structure');
  return { ok: true, level: S.list[id].level };
}

// ── Kommandant ───────────────────────────────────────────
export function setWarden(state, id, hunterUid) {
  const o = getOutpost(state, id);
  if (!o) return { ok: false, reason: 'Hier steht kein Außenposten' };
  const h = hunterUid ? state.hunters.find((x) => x.uid === hunterUid) : null;
  if (hunterUid && (!h || h.expUid)) return { ok: false, reason: 'Gerade unterwegs' };
  if (h?.down) return { ok: false, reason: `${h.name} ist ohnmächtig` };
  settle(state, id);
  const old = state.hunters.find((x) => x.uid === o.warden);
  if (old?.expUid === 'post') old.expUid = null;
  o.warden = null;
  if (h) { unassignHunter(state, h.uid, { silent: true }); h.expUid = 'post'; o.warden = h.uid; }
  emit('structure');
  return { ok: true };
}
export const wardenPost = (state, hunterUid) => Object.keys(listOf(state)).find((id) => listOf(state)[id].warden === hunterUid) || null;

// ── Plagen ───────────────────────────────────────────────
export function startPlague(state, id) {
  settle(state, id);
  state.outposts.plague = { id, since: state.time };
  emit('plague', { id });
  emit('structure');
}
// Nach jeder erfolgreichen Jagd (expeditions.js): befreit den Posten, wenn dort ein Tier des Gebiets erlegt wurde
export function outpostOnHunt(state, monsterId) {
  const S = state.outposts;
  if (!S?.plague || regionOfMonster(monsterId) !== S.plague.id) return null;
  const id = S.plague.id;
  const o = getOutpost(state, id);
  S.plague = null;
  S.plagueAt = state.time + plagueDelay();
  if (!o) return null;
  o.at = state.time;
  o.boostUntil = state.time + C().boostHours * HOUR;
  const chest = postTier(id) >= 5 ? 'aeltesten' : 'jagd';
  addChest(state, chest, 1);
  const marks = 2;
  if (state.bounties) state.bounties.marks = (state.bounties.marks || 0) + marks;
  state.stats.plagues = (state.stats.plagues || 0) + 1;
  emit('outpostFreed', { id, chest, marks });
  return { id, chest, marks };
}

export function tickOutposts(state) {
  const S = state.outposts;
  if (!S?.plagueAt || S.plague || state.time < S.plagueAt) return;
  const ids = regionOrder().filter((id) => S.list[id]);
  if (!ids.length) { S.plagueAt = 0; return; }
  startPlague(state, ids[Math.floor(Math.random() * ids.length)]);
}
