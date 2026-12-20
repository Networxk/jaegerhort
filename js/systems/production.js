// Produktion, Training und Ernten der Räume.
import { CONFIG } from '../config.js';
import { ROOMS } from '../data/rooms.js';
import { STATS } from '../data/resources.js';
import { getHunter, getRoom, roomCapacity } from '../core/state.js';
import { addResource, canAfford, pay, scaleCost, population, populationCap } from './economy.js';
import { workPower, moraleFactor, addXp, recruitHunter, assignHunter, unassignHunter, autoAssignOne } from './hunters.js';
import { tickCraft, collectCraft } from './crafting.js';
import { emit } from '../core/bus.js';
import { bonus, isDamaged } from './bonuses.js';
import { ELIXIRS } from '../data/elixirs.js';
import { addElixirs } from './elixirs.js';
import { neighborBonus } from './neighbors.js';

export function roomWorkPower(state, room) {
  const stat = ROOMS[room.type].stat;
  if (!stat) return 0;
  return room.workers.reduce((sum, hid) => sum + workPower(state, getHunter(state, hid), stat), 0);
}

// Volle Besetzung mit Wert CONFIG.standardStat = genau cycleSec.
export const standardPower = (room) => CONFIG.standardStat * roomCapacity(room);

export function cycleDuration(state, room) {
  const power = roomWorkPower(state, room);
  if (power <= 0) return Infinity;
  return ROOMS[room.type].cycleSec * standardPower(room) / power / (1 + neighborBonus(state, room)) * (isDamaged(state, room) ? 2 : 1);
}

export function cycleOutput(room) {
  const def = ROOMS[room.type];
  const factor = CONFIG.levelOutput[room.level - 1] ?? 1;
  const out = {};
  for (const [res, v] of Object.entries(def.produces || {})) {
    out[res] = res === 'recruit' ? 1 : res === 'elixir' ? v * room.level : Math.round(v * room.width * factor);
  }
  return out;
}

export const cycleConsumption = (room) => (ROOMS[room.type].consumes ? scaleCost(ROOMS[room.type].consumes, room.width) : null);

export function cycleRemaining(state, room) {
  if (room.ready) return 0;
  const dur = cycleDuration(state, room);
  return Number.isFinite(dur) ? (1 - room.progress) * dur : Infinity;
}

// Jeder Punkt dauert länger: Grundzeit × aktueller Wert ^ trainCurve (Wert 5 → 6 ≈ 1 h auf Stufe 1).
export function trainDuration(state, room, h) {
  const def = ROOMS[room.type];
  const speed = (CONFIG.levelOutput[room.level - 1] ?? 1) * (1 + bonus(state, 'trainSpeed')) * (1 + neighborBonus(state, room));
  return def.trainSec * Math.pow(Math.max(1, h.stats[def.stat]), CONFIG.trainCurve) / speed / moraleFactor(h) * (isDamaged(state, room) ? 2 : 1);
}

// Fortschritt eines Raums für die Anzeige (0–1).
export function roomProgress(state, room) {
  const def = ROOMS[room.type];
  if (room.ready) return 1;
  if (def.kind === 'crafting') return room.craft ? room.craft.progress : 0;
  if (def.kind === 'production') return room.progress;
  return 0;
}

export function tickRooms(state, dt) {
  for (const room of state.rooms) {
    const kind = ROOMS[room.type].kind;
    if (kind === 'production') tickProduction(state, room, dt);
    else if (kind === 'training') tickTraining(state, room, dt);
    else if (kind === 'crafting') tickCraft(state, room, dt);
  }
}

// Ertrag mit Boni aus Forschung und Ereignissen (Anwerben bleibt 1 Jäger).
function boostedOutput(state, room) {
  const out = cycleOutput(room);
  const mult = 1 + bonus(state, 'production');
  for (const res of Object.keys(out)) if (res !== 'recruit' && res !== 'elixir') out[res] = Math.round(out[res] * mult);
  return out;
}

// Liefert der Raum von selbst ins Lager? autoCollect: true = immer, Zahl = ab dieser Ausbaustufe (Erzmine ab 4)
export function autoCollects(room) {
  const a = ROOMS[room.type]?.autoCollect;
  return a === true || (typeof a === 'number' && room.level >= a);
}

function tickProduction(state, room, dt) {
  const def = ROOMS[room.type];
  if (room.ready && autoCollects(room)) collectRoom(state, room, { silent: true }); // ältere Spielstände
  // Quartiere: Ohne freies Bett wartet niemand an der Tür – es geht weiter, sobald Platz ist.
  if (def.produces?.recruit && population(state) >= populationCap(state)) {
    if (room.ready?.recruit) { room.ready = null; room.progress = 1; }
    room.blocked = 'beds';
    return;
  }
  if (room.blocked === 'beds') room.blocked = null;
  if (room.ready) return;
  const dur = cycleDuration(state, room);
  if (!Number.isFinite(dur)) return;
  room.progress = Math.min(1, room.progress + dt / dur);
  if (room.progress < 1) return;
  const cons = cycleConsumption(room);
  if (cons && !canAfford(state, cons)) {
    room.blocked = Object.keys(cons).find((res) => (state.resources[res] || 0) < cons[res]);
    return;
  }
  if (cons) pay(state, cons);
  room.blocked = null;
  room.progress = 0;
  room.ready = boostedOutput(state, room);
  if (autoCollects(room)) {
    const got = collectRoom(state, room, { silent: true });
    if (got) emit('autoCollect', { roomUid: room.uid, got });
  }
}

// Höchster Wert, den ein Trainingsraum auf seiner Stufe trainiert (Stufe 4: 12, Stufe 5: 15).
export const trainCap = (room) => CONFIG.trainCap[room.level - 1] ?? CONFIG.statMax;
export const isTrainedOut = (room, h) => h.stats[ROOMS[room.type].stat] >= trainCap(room);

function tickTraining(state, room, dt) {
  const def = ROOMS[room.type];
  const cap = trainCap(room);
  for (const hid of [...room.workers]) {
    const h = getHunter(state, hid);
    if (!h || h.down) continue;
    if (h.stats[def.stat] >= cap) { if (room.autoTrain) swapTrainee(state, room, h); continue; }
    h.train += dt;
    if (h.train >= trainDuration(state, room, h)) {
      h.train = 0;
      h.stats[def.stat] += 1;
      state.stats.trained += 1;
      emit('toast', { text: `${h.avatar} ${h.name}: ${STATS[def.stat].name} +1 (jetzt ${h.stats[def.stat]})` });
      if (h.stats[def.stat] >= cap && room.autoTrain) swapTrainee(state, room, h);
      emit('structure');
    }
  }
}

// ── Auto-Training ──
// Kandidaten für einen Trainingsraum: wer den Wert noch nicht ausgereizt hat. Untätige zuerst,
// danach (nur zum Tauschen) Arbeiter aus Produktionsräumen; jeweils der niedrigste Wert zuerst (trainiert am schnellsten).
function trainCandidates(state, room, { fromWork = false } = {}) {
  const stat = ROOMS[room.type].stat;
  const cap = trainCap(room);
  return state.hunters
    .filter((h) => !h.expUid && !h.down && h.stats[stat] < cap && h.roomUid !== room.uid)
    .filter((h) => !h.roomUid || (fromWork && ROOMS[getRoom(state, h.roomUid)?.type]?.kind === 'production'))
    .sort((a, b) => (a.roomUid ? 1 : 0) - (b.roomUid ? 1 : 0) || a.stats[stat] - b.stats[stat]);
}

// Ausgelernter Jäger raus, ein anderer rein. Kommt der Neue aus der Produktion, übernimmt der Ausgelernte seinen Platz.
function swapTrainee(state, room, done) {
  const next = trainCandidates(state, room, { fromWork: true })[0];
  const freeSeat = next?.roomUid || null;
  unassignHunter(state, done.uid, { silent: true });
  if (next) {
    unassignHunter(state, next.uid, { silent: true });
    assignHunter(state, next.uid, room.uid, { silent: true });
    emit('toast', { text: `🎓 ${done.name} hat ${STATS[ROOMS[room.type].stat].name} ${done.stats[ROOMS[room.type].stat]} erreicht – ${next.name} trainiert jetzt.` });
  }
  if (freeSeat) assignHunter(state, done.uid, freeSeat, { silent: true });
  else autoAssignOne(state, done);
  emit('structure');
}

// Freie Plätze eines Trainingsraums mit Untätigen füllen und Ausgelernte tauschen.
export function fillTraining(state, room) {
  let n = 0;
  for (const hid of [...room.workers]) {
    const h = getHunter(state, hid);
    if (h && isTrainedOut(room, h)) { swapTrainee(state, room, h); n += 1; }
  }
  while (room.workers.length < roomCapacity(room)) {
    const h = trainCandidates(state, room)[0];
    if (!h || !assignHunter(state, h.uid, room.uid, { silent: true }).ok) break;
    n += 1;
  }
  if (n) emit('structure');
  return n;
}

export function setAutoTrain(state, room, on) {
  room.autoTrain = !!on;
  const n = on ? fillTraining(state, room) : 0;
  emit('structure');
  return n;
}

// Alle Trainingsräume mit Untätigen auffüllen (Knopf im Jäger-Menü).
export function fillAllTraining(state) {
  let n = 0;
  for (const room of state.rooms) if (ROOMS[room.type].kind === 'training') n += fillTraining(state, room);
  return n;
}

export const trainableIdle = (state) => state.hunters.filter((h) => !h.roomUid && canWorkH(h)
  && state.rooms.some((r) => ROOMS[r.type].kind === 'training' && h.stats[ROOMS[r.type].stat] < trainCap(r) && r.workers.length < roomCapacity(r))).length;
const canWorkH = (h) => !h.expUid && !h.down;

// Gibt die erhaltenen Mengen zurück oder null, wenn nichts zu ernten war.
export function collectRoom(state, room, { silent = false } = {}) {
  const def = ROOMS[room.type];
  if (def.kind === 'crafting') return collectCraft(state, room);
  if (!room.ready) return null;
  if (room.ready.recruit && population(state) >= populationCap(state)) {
    if (!silent) emit('toast', { text: '🛏️ Kein Platz für neue Jäger – baue oder vergrößere Quartiere.', type: 'warn' });
    return null;
  }
  const gained = {};
  for (const [res, v] of Object.entries(room.ready)) {
    if (res === 'recruit') {
      if (recruitHunter(state)) gained.recruit = 1;
      continue;
    }
    if (res === 'elixir') {
      // Alchemielabor: zufällige Elixiere
      const ids = Object.keys(ELIXIRS);
      const got = {};
      for (let i = 0; i < v; i++) { const id = ids[Math.floor(Math.random() * ids.length)]; got[id] = (got[id] || 0) + 1; }
      addElixirs(state, got);
      state.stats.elixirsBrewed = (state.stats.elixirsBrewed || 0) + v;
      gained.elixir = v;
      if (!silent) emit('toast', { text: `⚗️ ${Object.entries(got).map(([id, n]) => `${n}× ${ELIXIRS[id].icon} ${ELIXIRS[id].name}`).join(', ')}` });
      continue;
    }
    const added = addResource(state, res, v);
    gained[res] = added;
    state.stats.collected[res] = (state.stats.collected[res] || 0) + added;
    if (added < v && !silent) {
      const sold = state.rooms.some((r) => r.type === 'trade');
      emit('toast', { text: sold ? 'Lager voll – der Handelsposten verkauft den Überschuss.' : 'Lager voll – baue ein Vorratslager oder einen Handelsposten.', type: 'warn' });
    }
  }
  room.ready = null;
  for (const hid of room.workers) {
    const h = getHunter(state, hid);
    if (!h) continue;
    addXp(state, h, CONFIG.workXpPerCollect);
    h.morale = Math.min(100, h.morale + CONFIG.morale.collectBonus);
  }
  return gained;
}

export function collectAll(state) {
  const total = {};
  for (const room of [...state.rooms]) {
    if (!room.ready) continue;
    const got = collectRoom(state, room, { silent: true });
    if (!got) continue;
    for (const [k, v] of Object.entries(got)) total[k] = (total[k] || 0) + (typeof v === 'number' ? v : 1);
  }
  return total;
}

export const readyCount = (state) => state.rooms.filter((r) => r.ready).length;
