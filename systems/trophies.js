// Trophäenhalle: Trophäen je Monster (Bronze/Silber/Gold nach Erlegungen, ★ nach Veteranen).
// Sie wirken nur, wenn die Halle steht: mehr Schaden gegen dieses Monster, mehr Münzen von ihm.
import { CONFIG } from '../config.js';
import { MONSTERS } from '../data/monsters.js';

const T = () => CONFIG.trophies;
export const hasHall = (state) => state.rooms.some((r) => r.type === 'trophy');

// Erreichte Trophäen eines Monsters (unabhängig von der Halle).
export function trophiesOf(state, monsterId) {
  const kills = state.stats.hunts[monsterId] || 0;
  const vet = state.stats.vetHunts?.[monsterId] || 0;
  return T().tiers.filter((t) => (t.kills ? kills >= t.kills : vet >= t.vetKills));
}

export const trophyCount = (state) => Object.keys(MONSTERS).reduce((n, id) => n + trophiesOf(state, id).length, 0);
export const trophyTotal = () => Object.keys(MONSTERS).length * T().tiers.length;

// Bonus gegen ein Monster: 'dmg' oder 'coins' (0 ohne Halle).
export function trophyBonus(state, monsterId, key) {
  if (!hasHall(state)) return 0;
  const n = trophiesOf(state, monsterId).length;
  return n * (key === 'dmg' ? T().dmgPer : T().coinsPer);
}

// Nächste Trophäe eines Monsters mit Fortschritt (für die Anzeige).
export function nextTrophy(state, monsterId) {
  const have = new Set(trophiesOf(state, monsterId).map((t) => t.id));
  const t = T().tiers.find((x) => !have.has(x.id));
  if (!t) return null;
  const cur = t.kills ? state.stats.hunts[monsterId] || 0 : state.stats.vetHunts?.[monsterId] || 0;
  return { ...t, current: cur, need: t.kills || t.vetKills };
}
