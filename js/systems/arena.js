// Bestienarena: Bosskämpfe am Stück (selbst gesteuert, systems/bossfight.js), jede Runde härter.
// Tickets pro Tag, Leben wird zwischen den Runden nur teilweise geheilt, Tränke sind knapp.
// Lohn je geschaffter Runde (Münzen, Jagdmarken, Kisten, ab Runde 12 Legendensplitter), Rekord und Wochenrekord.
// Die Jäger tragen nichts davon (keine Ohnmacht im Dorf) – nur Ruhm und Beute.
import { CONFIG } from '../config.js';
import { MONSTERS } from '../data/monsters.js';
import { getHunter } from '../core/state.js';
import { isUnlocked, maxDefeatedTier, huntPartyMax } from './expeditions.js';
import { createFight, fightResult } from './bossfight.js';
import { createField, fieldResult, countField } from './field.js';
import { rankPerk } from './rank.js';
import { dayKey } from './daily.js';
import { weekNumber } from './depth.js';
import { applyEffects } from './effects.js';
import { bountyOnArena } from './bounties.js';
import { emit } from '../core/bus.js';

const A = () => CONFIG.arena;

// Modifikatoren ab Runde 3 (einer je Runde)
export const ARENA_MODS = {
  riese: { icon: '🦣', name: 'Riesig', text: '+35 % Leben', hp: 1.35 },
  rasend: { icon: '⚡', name: 'Rasend', text: 'greift 25 % schneller an', speed: 0.75 },
  gepanzert: { icon: '🛡️', name: 'Gepanzert', text: '+60 % Rüstung, +10 % Leben', def: 1.6, hp: 1.1 },
  wuetend: { icon: '💢', name: 'Wütend', text: '+25 % Angriff', atk: 1.25 },
};

export const arenaOpen = (state) => maxDefeatedTier(state) >= 4;
export const arenaState = (state) => (state.arena ||= { day: null, used: 0, best: 0, week: null, weekBest: 0, runs: 0, run: null });
export const arenaTickets = (state) => A().tickets + rankPerk(state, 'arenaTickets');
export function ticketsLeft(state) {
  const a = arenaState(state);
  return a.day !== dayKey(state.time) ? arenaTickets(state) : Math.max(0, arenaTickets(state) - a.used);
}
export const weekBest = (state) => { const a = arenaState(state); return a.week === weekNumber(state.time) ? a.weekBest : 0; };

// Gegner der Runde r: anfangs 5 Stufen unter deinem stärksten, alle 2 Runden eine Stufe höher;
// ab Runde 12 werden Leben und Angriff je Runde um CONFIG.arena.growth gesteigert.
export function roundSpec(state, round, rng = Math.random) {
  const top = maxDefeatedTier(state);
  const pool = Object.keys(MONSTERS).filter((id) => isUnlocked(state, id) && (state.stats.hunts[id] || 0) > 0 && !MONSTERS[id].raid);
  const want = Math.min(top, Math.max(1, top - 5 + Math.floor((round - 1) / 2)));
  let cands = pool.filter((id) => MONSTERS[id].tier === want);
  for (let d = 1; !cands.length && d < 20; d++) cands = pool.filter((id) => Math.abs(MONSTERS[id].tier - want) <= d);
  const monsterId = cands[Math.floor(rng() * cands.length)] || pool[0];
  const mult = Math.pow(1 + A().growth, Math.max(0, round - 11));
  const keys = Object.keys(ARENA_MODS);
  const mod = round >= 3 ? keys[Math.floor(rng() * keys.length)] : null;
  return { monsterId, mult, mod };
}

export function arenaStatus(state, party, potions = 0) {
  if (!arenaOpen(state)) return { ok: false, reason: 'Die Arena öffnet nach dem ersten Monster der Stufe 4' };
  if (arenaState(state).run) return { ok: false, reason: 'Ein Lauf ist noch offen' };
  if (ticketsLeft(state) < 1) return { ok: false, reason: 'Heute keine Tickets mehr – morgen geht es weiter' };
  if (!party.length) return { ok: false, reason: 'Wähle mindestens einen Jäger' };
  if (party.length > huntPartyMax(state)) return { ok: false, reason: `Höchstens ${huntPartyMax(state)} Jäger` };
  for (const uid of party) {
    const h = getHunter(state, uid);
    if (!h) return { ok: false, reason: 'Jäger nicht gefunden' };
    if (h.expUid) return { ok: false, reason: `${h.name} ist unterwegs` };
    if (h.down) return { ok: false, reason: `${h.name} ist ohnmächtig` };
  }
  if (potions > Math.min(A().maxPotions, Math.floor(state.resources.potions))) return { ok: false, reason: 'Nicht genug Heiltränke' };
  return { ok: true };
}

export function startArena(state, party, potions = 0) {
  const st = arenaStatus(state, party, potions);
  if (!st.ok) return st;
  const a = arenaState(state);
  const today = dayKey(state.time);
  if (a.day !== today) { a.day = today; a.used = 0; }
  a.used += 1;
  state.resources.potions -= potions;
  a.run = { party: [...party], potions, potionsUsed: 0, round: 1, cleared: 0, hp: {}, spec: null, loot: { coins: 0, marks: 0, chests: {}, mats: {} } };
  emit('structure');
  return { ok: true, run: a.run };
}

// Kampf für die aktuelle Runde aufbauen (Leben aus der Vorrunde, Gegner skaliert, Modifikator)
export function arenaFight(state, rng = Math.random) {
  const run = arenaState(state).run;
  if (!run) return null;
  if (!run.spec || run.spec.round !== run.round) run.spec = { round: run.round, ...roundSpec(state, run.round, rng) };
  const { monsterId, mult, mod } = run.spec;
  const M = ARENA_MODS[mod] || {};
  const f = createFight(state, { monsterId, veteran: false, party: run.party, potions: run.potions - run.potionsUsed, elixir: null, night: false });
  f.m = { ...f.m, hp: Math.round(f.m.hp * mult * (M.hp || 1)), atk: Math.round(f.m.atk * mult * (M.atk || 1)), def: Math.round(f.m.def * (M.def || 1)) };
  f.maxHp = Math.round(f.m.hp * CONFIG.boss.hpFactor);
  f.hp = f.maxHp;
  f.speed = M.speed || 1;
  f.timeLimit = A().timeLimit;
  f.arena = { round: run.round, mod, mult };
  for (const p of f.party) p.hp = run.hp[p.uid] ?? p.maxHp; // Lauf beginnt mit vollem Leben
  return f;
}

// Dieselbe Runde zum Selbersteuern (systems/field.js)
export function arenaField(state, rng = Math.random) {
  const run = arenaState(state).run;
  if (!run) return null;
  if (!run.spec || run.spec.round !== run.round) run.spec = { round: run.round, ...roundSpec(state, run.round, rng) };
  const { monsterId, mult, mod } = run.spec;
  const M = ARENA_MODS[mod] || {};
  const full = Object.fromEntries(run.party.map((uid) => [uid, run.hp[uid] ?? Infinity])); // Lauf beginnt mit vollem Leben
  const F = createField(state, { monsterId, veteran: false, party: run.party, potions: run.potions - run.potionsUsed, elixir: null, night: false }, {
    scale: { hp: mult * (M.hp || 1), atk: mult * (M.atk || 1), def: M.def || 1 }, partyHp: full, timeLimit: CONFIG.field.arenaTime, speed: M.speed || 1, noHerbs: true,
  }, rng);
  F.arena = { round: run.round, mod, mult };
  return F;
}

// Lohn für eine geschaffte Runde
export function roundReward(state, round, tier) {
  const R = A();
  const fx = { resources: { coins: Math.round((R.coinsPerTier * Math.max(1, tier) * (1 + 0.1 * round)) / 10) * 10 } };
  if (round % R.marksEvery === 0) fx.marks = 1;
  if (R.chests[round]) fx.chests = { [R.chests[round]]: 1 };
  if (round >= R.shardsFrom) fx.mats = { legendensplitter: 1 };
  return fx;
}

// Runde auswerten: Sieg → Lohn, Leben teilweise auffüllen, nächste Runde; sonst Lauf beenden
export function finishRound(state, f) {
  const a = arenaState(state);
  const run = a.run;
  if (!run) return null;
  const r = f.field ? fieldResult(state, f) : fightResult(state, f);
  if (f.field) countField(state, f, true); else { state.stats.dodges = (state.stats.dodges || 0) + f.dodges; if (r.success) state.stats.selfWins = (state.stats.selfWins || 0) + 1; }
  run.potionsUsed += f.potionsUsed;
  if (!r.success) return { won: false, summary: endArena(state) };
  const fx = roundReward(state, run.round, MONSTERS[run.spec.monsterId].tier);
  const log = applyEffects(state, fx);
  run.loot.coins += fx.resources.coins;
  run.loot.marks += fx.marks || 0;
  for (const [k, n] of Object.entries(fx.chests || {})) run.loot.chests[k] = (run.loot.chests[k] || 0) + n;
  for (const [k, n] of Object.entries(fx.mats || {})) run.loot.mats[k] = (run.loot.mats[k] || 0) + n;
  for (const p of f.field ? f.fighters.map((x) => ({ uid: x.uid, hp: x.out > 0 ? 0 : x.hp, maxHp: x.maxHp })) : f.party) {
    run.hp[p.uid] = p.hp <= 0 ? p.maxHp * A().revive : Math.min(p.maxHp, p.hp + p.maxHp * A().heal);
  }
  run.cleared = run.round;
  run.round += 1;
  run.spec = null;
  state.stats.arenaRounds = (state.stats.arenaRounds || 0) + 1;
  emit('structure');
  return { won: true, round: run.cleared, grade: r.grade, log };
}

// Lauf beenden (auch beim Aufgeben): Tränke zurück, Rekorde, Kopfgelder
export function endArena(state) {
  const a = arenaState(state);
  const run = a.run;
  if (!run) return null;
  state.resources.potions += Math.max(0, run.potions - run.potionsUsed);
  const week = weekNumber(state.time);
  if (a.week !== week) { a.week = week; a.weekBest = 0; }
  const record = run.cleared > a.best;
  a.best = Math.max(a.best, run.cleared);
  a.weekBest = Math.max(a.weekBest, run.cleared);
  a.runs = (a.runs || 0) + 1;
  state.stats.arenaRuns = (state.stats.arenaRuns || 0) + 1;
  bountyOnArena(state, run.cleared);
  a.run = null;
  a.last = { cleared: run.cleared, record, loot: run.loot, at: state.time };
  emit('structure');
  return a.last;
}
