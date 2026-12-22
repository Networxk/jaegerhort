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

// Kosten, die über die Lagergrenze gehen (nie bezahlbar ohne mehr Lager): Ressource oder null
export const overCap = (state, cost = {}) => Object.keys(cost).find((res) => cost[res] > capOf(state, res)) || null;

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
  if (added < amount) sellOverflow(state, res, amount - added);
  return added;
}

// Überlauf: Was nicht ins Lager passt, verkauft der Handelsposten automatisch zu einem Bruchteil des Werts –
// höchstens bis zum Tageslimit (wächst mit Größe × Stufe der Handelsposten).
export function overflowLimit(state) {
  const size = state.rooms.filter((r) => r.type === 'trade').reduce((n, r) => n + r.width * r.level, 0);
  return size ? CONFIG.overflow.dailyBase + CONFIG.overflow.dailyPerModule * size : 0;
}

export function overflowToday(state) {
  const day = Math.floor(state.time / 864e5);
  if (state.overflowDay?.day !== day) state.overflowDay = { day, coins: 0 };
  return state.overflowDay;
}

export function sellOverflow(state, res, amount) {
  const value = CONFIG.overflow.value[res];
  const limit = overflowLimit(state);
  if (!value || !limit) return 0;
  const today = overflowToday(state);
  const coins = Math.min(amount * value * CONFIG.overflow.rate, limit - today.coins);
  if (coins <= 0) return 0;
  today.coins += coins;
  state.resources.coins = (state.resources.coins || 0) + coins;
  state.stats.overflowCoins = (state.stats.overflowCoins || 0) + coins;
  return coins;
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

// Helden wohnen im Jagdtor und brauchen kein Bett
export const population = (state) => state.hunters.reduce((n, h) => n + (h.hero ? 0 : 1), 0);

export function populationCap(state) {
  let cap = CONFIG.basePopCap;
  for (const room of state.rooms) {
    const def = ROOMS[room.type];
    if (def.popCap) cap += def.popCap * room.width * room.level;
  }
  return cap;
}

export const freePop = (state) => populationCap(state) - population(state);
