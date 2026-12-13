// Dorfwunder: Großprojekte mit Tagen Bauzeit (läuft offline weiter), eins gleichzeitig. Dauerhafte Boni über
// systems/bonuses.js (wonderBonus). Daten in data/wonders.js.
import { WONDERS } from '../data/wonders.js';
import { MATERIALS } from '../data/items.js';
import { canAfford, pay, overCap } from './economy.js';
import { RESOURCES } from '../data/resources.js';
import { contentOpen } from './chapteropen.js';
import { emit } from '../core/bus.js';

const W = (state) => (state.wonders ||= { built: [], current: null });
export const wonderBuilt = (state, id) => W(state).built.includes(id);
export const wonderCurrent = (state) => W(state).current;

export function wonderStatus(state, id) {
  const w = WONDERS[id];
  if (!w) return { ok: false, reason: 'Unbekannt' };
  if (wonderBuilt(state, id)) return { ok: false, reason: 'Steht schon', built: true };
  if (!contentOpen(state, w.chapter)) return { ok: false, reason: `Ab Chronik-Kapitel ${w.chapter}`, locked: true };
  const cur = wonderCurrent(state);
  if (cur) return { ok: false, reason: cur.id === id ? 'Wird gebaut' : `Erst ${WONDERS[cur.id].name} fertigstellen`, building: cur.id === id };
  if (overCap(state, w.cost)) return { ok: false, reason: `Lager zu klein (${RESOURCES[overCap(state, w.cost)]?.name})` };
  if (!canAfford(state, w.cost)) return { ok: false, reason: 'Zu wenig Ressourcen' };
  const miss = Object.entries(w.mats).find(([m, n]) => (state.inventory.mats[m] || 0) < n);
  if (miss) return { ok: false, reason: `${MATERIALS[miss[0]]?.name} fehlt` };
  return { ok: true };
}

export function startWonder(state, id) {
  const st = wonderStatus(state, id);
  if (!st.ok) return st;
  const w = WONDERS[id];
  pay(state, w.cost);
  for (const [m, n] of Object.entries(w.mats)) { state.inventory.mats[m] -= n; if (state.inventory.mats[m] <= 0) delete state.inventory.mats[m]; }
  W(state).current = { id, startedAt: state.time, endsAt: state.time + w.hours * 3600e3 };
  emit('toast', { text: `🏗️ Bau von ${w.icon} ${w.name} begonnen – fertig in ${w.hours} h.` });
  emit('structure');
  return { ok: true };
}

export function tickWonders(state) {
  const cur = state.wonders?.current;
  if (!cur || state.time < cur.endsAt) return;
  W(state).built.push(cur.id);
  W(state).current = null;
  state.stats.wonders = W(state).built.length;
  emit('wonderBuilt', { id: cur.id });
  emit('structure');
}

// Offene, baubare Wunder (für ein Abzeichen im Menü)
export const wondersAvailable = (state) => Object.keys(WONDERS).filter((id) => wonderStatus(state, id).ok).length;
