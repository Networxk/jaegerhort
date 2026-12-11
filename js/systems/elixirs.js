// Elixiere: brauen (Kräuter, Münzen, Teile der Faulblüte), lagern, bei Jagd/Bosskampf/Tiefe einsetzen.
import { ELIXIRS, ELIXIR_CHAPTER } from '../data/elixirs.js';
import { MATERIALS } from '../data/items.js';
import { canAfford, pay } from './economy.js';
import { chapterOpen } from './chapteropen.js';
import { emit } from '../core/bus.js';

const store = (state) => (state.elixirs ||= {});
export const elixirCount = (state, id) => store(state)[id] || 0;
export const elixirsOpen = (state) => chapterOpen(state, ELIXIR_CHAPTER);
export const elixirEffect = (id) => ELIXIRS[id]?.effect || {};

export function brewStatus(state, id) {
  const e = ELIXIRS[id];
  if (!e) return { ok: false, reason: 'Unbekannt' };
  if (!elixirsOpen(state)) return { ok: false, reason: `Ab Chronik-Kapitel ${ELIXIR_CHAPTER}` };
  if (!canAfford(state, e.cost)) return { ok: false, reason: 'Zu wenig Ressourcen' };
  const miss = Object.entries(e.mats).find(([m, n]) => (state.inventory.mats[m] || 0) < n);
  if (miss) return { ok: false, reason: `${MATERIALS[miss[0]]?.name} fehlt` };
  return { ok: true };
}

export function brewElixir(state, id) {
  const st = brewStatus(state, id);
  if (!st.ok) return st;
  const e = ELIXIRS[id];
  pay(state, e.cost);
  for (const [m, n] of Object.entries(e.mats)) { state.inventory.mats[m] -= n; if (state.inventory.mats[m] <= 0) delete state.inventory.mats[m]; }
  store(state)[id] = elixirCount(state, id) + 1;
  state.stats.elixirsBrewed = (state.stats.elixirsBrewed || 0) + 1;
  emit('toast', { text: `⚗️ ${e.icon} ${e.name} gebraut.` });
  emit('structure');
  return { ok: true };
}

export function addElixirs(state, map = {}) {
  const log = [];
  for (const [id, n] of Object.entries(map)) {
    if (!ELIXIRS[id]) continue;
    store(state)[id] = elixirCount(state, id) + n;
    log.push(`${n}× ${ELIXIRS[id].icon} ${ELIXIRS[id].name}`);
  }
  return log;
}

// Ein Elixier verbrauchen (true, wenn vorhanden)
export function useElixir(state, id) {
  if (!id || elixirCount(state, id) < 1) return false;
  store(state)[id] -= 1;
  return true;
}

// Kämpfer mit Elixier verstärken
export function applyElixir(fighters, id) {
  const fx = elixirEffect(id);
  if (!fx.atk && !fx.def) return fighters;
  return fighters.map((f) => ({ ...f, atk: f.atk * (1 + (fx.atk || 0)), def: f.def * (1 + (fx.def || 0)) }));
}
