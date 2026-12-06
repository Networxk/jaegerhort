// Ressourcen, Lagerlimits, Kosten und Bevölkerung.
import { CONFIG } from '../config.js';
import { ROOMS } from '../data/rooms.js';
import { researchBonus } from './bonuses.js';

export function resourceCaps(state) {
  const caps = { ...CONFIG.baseCaps };
  for (const room of state.rooms) {
    const def = ROOMS[room.type];
    if (!def.caps) continue;
    for (const [res, v] of Object.entries(def.caps)) caps[res] = (caps[res] || 0) + v * room.width * room.level;
  }
  const extra = 1 + researchBonus(state, 'storage'); // Forschung „Vorratshaltung“
  if (extra > 1) for (const res of Object.keys(caps)) caps[res] = Math.round(caps[res] * extra);
  return caps;
}

export function capOf(state, res) {
  return resourceCaps(state)[res] ?? Infinity;
}

// Fügt hinzu (bis zum Limit) und gibt zurück, wie viel tatsächlich angekommen ist.
export function addResource(state, res, amount) {
  const cur = state.resources[res] || 0;
  if (amount < 0) {
    state.resources[res] = Math.max(0, cur + amount);
    return state.resources[res] - cur;
  }
  const cap = capOf(state, res);
  const next = Math.min(cap, cur + amount);
  const added = Math.max(0, next - cur);
  state.resources[res] = cur + added;
  return added;
}

export function canAfford(state, cost = {}) {
  return Object.entries(cost).every(([res, v]) => (state.resources[res] || 0) >= v);
}

export function pay(state, cost = {}) {
  if (!canAfford(state, cost)) return false;
  for (const [res, v] of Object.entries(cost)) state.resources[res] -= v;
  return true;
}

export function scaleCost(cost = {}, factor = 1) {
  const out = {};
  for (const [res, v] of Object.entries(cost)) out[res] = Math.round(v * factor);
  return out;
}

export const population = (state) => state.hunters.length;

export function populationCap(state) {
  let cap = CONFIG.basePopCap;
  for (const room of state.rooms) {
    const def = ROOMS[room.type];
    if (def.popCap) cap += def.popCap * room.width * room.level;
  }
  return cap;
}

export const freePop = (state) => populationCap(state) - population(state);
