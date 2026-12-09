// Zeitlich begrenzte Ereignisse: Fortschritt beim Ereignis-Ziel und Belohnung. Kalender und Boni in
// systems/bonuses.js, Inhalte in data/seasonal.js.
import { QUEST_TYPES } from './quests.js';
import { ACHIEVEMENT_TYPES } from './achievements.js';
import { applyEffects } from './effects.js';
import { currentSeason } from './bonuses.js';
import { emit } from '../core/bus.js';

const counter = (state, goal) => (ACHIEVEMENT_TYPES[goal.type] || QUEST_TYPES[goal.type])?.(state, goal) || 0;

// Laufendes Ereignis mit Fortschritt – oder null. Ein neues Ereignis setzt den Zählerstand als Startwert.
export function seasonInfo(state) {
  const cur = currentSeason(state);
  if (!cur) return null;
  const key = `${cur.id}@${cur.startDay}`;
  if (state.season?.key !== key) state.season = { key, baseline: counter(state, cur.def.goal), claimed: false, seen: false };
  const goal = cur.def.goal;
  const progress = Math.max(0, Math.min(goal.amount, Math.floor(counter(state, goal) - state.season.baseline)));
  return { ...cur, goal, progress, done: progress >= goal.amount, claimed: state.season.claimed, seen: state.season.seen };
}

export const seasonClaimable = (state) => { const s = seasonInfo(state); return s && s.done && !s.claimed ? 1 : 0; };

export function claimSeasonGoal(state) {
  const s = seasonInfo(state);
  if (!s) return { ok: false, reason: 'Kein Ereignis' };
  if (s.claimed) return { ok: false, reason: 'Schon abgeholt' };
  if (!s.done) return { ok: false, reason: 'Noch nicht erfüllt' };
  state.season.claimed = true;
  const log = applyEffects(state, s.goal.reward);
  emit('toast', { text: `${s.def.icon} ${s.def.name}: ${log.join(', ')}` });
  emit('structure');
  return { ok: true, log };
}

// Einmal pro Ereignis melden (Dialog beim ersten Öffnen während des Ereignisses).
export function checkSeason(state) {
  const s = seasonInfo(state);
  if (!s || s.seen) return null;
  state.season.seen = true;
  emit('season', s);
  return s;
}
