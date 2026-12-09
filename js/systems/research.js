// Forschung im Archiv: ein Projekt zur Zeit, läuft in Echtzeit (auch offline). Ein höheres Archiv
// forscht schneller und schaltet höhere Stufen frei. Projekte in data/research.js, Boni über systems/bonuses.js.
import { CONFIG } from '../config.js';
import { RESEARCH } from '../data/research.js';
import { canAfford, pay, scaleCost, addResource } from './economy.js';
import { researchLevel } from './bonuses.js';
import { emit } from '../core/bus.js';

export const archiveLevel = (state) => Math.max(0, ...state.rooms.filter((r) => r.type === 'archive').map((r) => r.level));
export const researchSpeed = (state) => (archiveLevel(state) ? CONFIG.levelOutput[archiveLevel(state) - 1] ?? 1 : 0);
export const researchMax = (id) => RESEARCH[id].maxLevel ?? CONFIG.research.maxLevel;
export const researchCost = (id, level) => scaleCost(RESEARCH[id].cost, Math.pow(RESEARCH[id].costGrowth ?? CONFIG.research.costGrowth, level - 1));
// Dauer in ms bei Archiv-Stufe 1
export const researchDuration = (id, level) => RESEARCH[id].hours * 3600e3 * Math.pow(RESEARCH[id].timeGrowth ?? CONFIG.research.timeGrowth, level - 1);
// Nötige Archiv-Stufe: Grundlagen Stufe n → Archiv n; Fortgeschrittene feste Mindeststufe.
export const archiveNeeded = (id, level) => RESEARCH[id].minArchive ?? level;

const R = (state) => (state.research ||= { levels: {}, active: null });

export function researchStatus(state, id) {
  const next = researchLevel(state, id) + 1;
  if (next > researchMax(id)) return { ok: false, reason: 'Vollständig erforscht', max: true };
  const cost = researchCost(id, next);
  if (!archiveLevel(state)) return { ok: false, reason: 'Erst ein Archiv bauen', cost, next };
  if (R(state).active) return { ok: false, reason: 'Es wird schon geforscht', cost, next };
  if (archiveLevel(state) < archiveNeeded(id, next)) return { ok: false, reason: `Archiv Stufe ${archiveNeeded(id, next)} nötig`, cost, next };
  if (!canAfford(state, cost)) return { ok: false, reason: 'Zu wenig Ressourcen', cost, next };
  return { ok: true, cost, next };
}

export function startResearch(state, id) {
  const st = researchStatus(state, id);
  if (!st.ok) return st;
  pay(state, st.cost);
  R(state).active = { id, level: st.next, done: 0, total: researchDuration(id, st.next), cost: st.cost };
  emit('structure');
  emit('toast', { text: `📚 Forschung begonnen: ${RESEARCH[id].name} ${st.next}` });
  return { ok: true };
}

// Abbrechen: die Hälfte der Kosten kommt zurück.
export function cancelResearch(state) {
  const a = R(state).active;
  if (!a) return { ok: false, reason: 'Keine Forschung aktiv' };
  for (const [res, v] of Object.entries(a.cost || {})) addResource(state, res, Math.floor(v / 2));
  R(state).active = null;
  emit('structure');
  return { ok: true };
}

// Restzeit in Sekunden (oder Infinity ohne Archiv).
export function researchRemaining(state) {
  const a = R(state).active;
  if (!a) return 0;
  const sp = researchSpeed(state);
  return sp ? (a.total - a.done) / 1000 / sp : Infinity;
}

export function tickResearch(state, dt) {
  const a = state.research?.active;
  if (!a) return;
  const sp = researchSpeed(state);
  if (!sp) return;
  a.done += dt * 1000 * sp;
  if (a.done < a.total) return;
  state.research.levels[a.id] = a.level;
  state.research.active = null;
  state.stats.researched = (state.stats.researched || 0) + 1;
  emit('researchDone', { id: a.id, level: a.level });
  emit('structure');
  emit('toast', { text: `📚 ${RESEARCH[a.id].icon} ${RESEARCH[a.id].name} Stufe ${a.level} erforscht!` });
}

const LABELS = {
  storage: 'Lagerplatz', production: 'Ertrag', trainSpeed: 'Trainingstempo', huntCoins: 'Jagd-Münzen',
  huntLoot: 'Chance auf Extrabeute', heal: 'Heilung', exploreFinds: 'Funde', petPower: 'Begleiter-Boni',
  petFind: 'Jungtier-Chance', upgradeDiscount: 'weniger Verbesserungskosten', defense: 'Schaden gegen Überfälle',
  huntAtk: 'Angriff im Kampf', huntDef: 'Schutz im Kampf', siegeGate: 'Torstärke', depthCrystals: 'Tiefenkristalle',
  caravanReward: 'Karawanen-Ertrag', bossDmg: 'Bosskampf-Schaden',
};

// Bonus als Text für eine Stufe, z. B. "+20 % Lagerplatz".
export function researchBonusText(id, level) {
  return Object.entries(RESEARCH[id].bonus).map(([k, v]) => `${k === 'upgradeDiscount' ? '−' : '+'}${Math.round(v * level * 100)} % ${LABELS[k] || k}`).join(' · ');
}
