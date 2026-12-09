// Produktion, Training und Ernten der Räume.
import { CONFIG } from '../config.js';
import { ROOMS } from '../data/rooms.js';
import { STATS } from '../data/resources.js';
import { getHunter, roomCapacity } from '../core/state.js';
import { addResource, canAfford, pay, scaleCost, population, populationCap } from './economy.js';
import { workPower, moraleFactor, addXp, recruitHunter } from './hunters.js';
import { tickCraft, collectCraft } from './crafting.js';
import { emit } from '../core/bus.js';
import { bonus } from './bonuses.js';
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
  return ROOMS[room.type].cycleSec * standardPower(room) / power / (1 + neighborBonus(state, room));
}

export function cycleOutput(room) {
  const def = ROOMS[room.type];
  const factor = CONFIG.levelOutput[room.level - 1] ?? 1;
  const out = {};
  for (const [res, v] of Object.entries(def.produces || {})) {
    out[res] = res === 'recruit' ? 1 : Math.round(v * room.width * factor);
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
  return def.trainSec * Math.pow(Math.max(1, h.stats[def.stat]), CONFIG.trainCurve) / speed / moraleFactor(h);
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
  for (const res of Object.keys(out)) if (res !== 'recruit') out[res] = Math.round(out[res] * mult);
  return out;
}

function tickProduction(state, room, dt) {
  const def = ROOMS[room.type];
  if (room.ready && def.autoCollect) collectRoom(state, room, { silent: true }); // ältere Spielstände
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
  if (ROOMS[room.type].autoCollect) {
    const got = collectRoom(state, room, { silent: true });
    if (got) emit('autoCollect', { roomUid: room.uid, got });
  }
}

function tickTraining(state, room, dt) {
  const def = ROOMS[room.type];
  for (const hid of room.workers) {
    const h = getHunter(state, hid);
    if (!h || h.down || h.stats[def.stat] >= CONFIG.statMax) continue;
    h.train += dt;
    if (h.train >= trainDuration(state, room, h)) {
      h.train = 0;
      h.stats[def.stat] += 1;
      state.stats.trained += 1;
      emit('toast', { text: `${h.avatar} ${h.name}: ${STATS[def.stat].name} +1 (jetzt ${h.stats[def.stat]})` });
      emit('structure');
    }
  }
}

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
