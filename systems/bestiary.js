// Bestiarium: Wissen über jedes Monster wächst mit den Erlegungen (Schwellen in CONFIG.bestiary.kills).
// Jede Wissensstufe gibt gegen dieses Monster mehr Erfahrung und öfter Extrabeute.
import { CONFIG } from '../config.js';
import { MONSTERS } from '../data/monsters.js';

const B = () => CONFIG.bestiary;

// Veteranen-, Meister- und Alpha-Erlegungen zählen in stats.hunts mit.
export const bestiaryKills = (state, id) => state.stats.hunts?.[id] || 0;
export const bestiaryMax = () => B().kills.length;

export function bestiaryLevel(state, id) {
  const k = state.stats.hunts?.[id] || 0;
  return B().kills.filter((n) => k >= n).length;
}

// Nächste Schwelle (oder null bei voller Kenntnis).
export function bestiaryNext(state, id) {
  const lvl = bestiaryLevel(state, id);
  return lvl >= bestiaryMax() ? null : B().kills[lvl];
}

export const bestiaryBonus = (state, id, key) => bestiaryLevel(state, id) * (B()[key] || 0);

// Summe aller Wissensstufen (für Erfolge).
export const bestiaryTotal = (state) => Object.keys(MONSTERS).reduce((n, id) => n + bestiaryLevel(state, id), 0);

export const BESTIARY_TEXT = ['Unbekannt', 'Gesichtet', 'Bekannt', 'Erforscht', 'Durchschaut', 'Gemeistert'];
