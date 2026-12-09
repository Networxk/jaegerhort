// Jägerrang des Dorfs: Punkte aus den Statistiken (nichts muss extra gespeichert werden),
// Rang aus einer wachsenden Punkteschwelle, Freischaltungen aus data/ranks.js.
import { CONFIG } from '../config.js';
import { MONSTERS } from '../data/monsters.js';
import { RANK_PERKS, RANK_POINTS as P } from '../data/ranks.js';
import { trophyCount } from './trophies.js';
import { emit } from '../core/bus.js';

const tier = (id) => MONSTERS[id]?.tier || 1;
const sumTier = (obj = {}, per) => Object.entries(obj).reduce((n, [id, k]) => n + k * per * tier(id), 0);

export function rankPoints(state) {
  const s = state.stats || {};
  return Math.round(
    sumTier(s.hunts, P.hunt) + sumTier(s.vetHunts, P.vetHunt) + sumTier(s.masterHunts, P.masterHunt)
    + (s.explorations || 0) * P.exploration + (s.bossWins || 0) * P.bossWin + (s.built || 0) * P.built
    + (s.upgrades || 0) * P.upgrade + (s.researched || 0) * P.researched + (s.crafted || 0) * P.crafted
    + (s.gearUpgrades || 0) * P.gearUpgrade + (s.incidentsWon || 0) * P.incident + (s.traderBought || 0) * P.trader
    + (s.caravans || 0) * P.caravan + trophyCount(state) * P.trophy + (state.achievements?.claimed?.length || 0) * P.achievement
    + (s.depthFloors || 0) * P.depthFloor + (s.siegeWaves || 0) * P.siegeWave + (s.siegesWon || 0) * P.siegeWon + (s.alphaKills || 0) * P.alpha,
  );
}

export const pointsForRank = (r) => (r <= 1 ? 0 : Math.round(CONFIG.rank.base * Math.pow(r - 1, CONFIG.rank.exp)));

export function rankOf(state) {
  const pts = rankPoints(state);
  let r = 1;
  while (pointsForRank(r + 1) <= pts && r < 99) r += 1;
  return r;
}

export function rankInfo(state) {
  const points = rankPoints(state);
  const rank = rankOf(state);
  const cur = pointsForRank(rank);
  const next = pointsForRank(rank + 1);
  return { rank, points, cur, next, progress: (points - cur) / Math.max(1, next - cur) };
}

// Summe einer Freischaltung bis zum aktuellen Rang (z. B. zusätzliche Karawanen).
export function rankPerk(state, key) {
  const r = rankOf(state);
  return RANK_PERKS.filter((p) => p.key === key && p.rank <= r).reduce((n, p) => n + p.value, 0);
}

// Jeder Rang über 1 bringt +1 % Ertrag.
export const rankProduction = (state) => (rankOf(state) - 1) * CONFIG.rank.productionPerRank;

// Rangaufstieg melden; beim ersten Mal still übernehmen (älterer Spielstand).
export function checkRank(state) {
  const r = rankOf(state);
  if (state.rankSeen == null) { state.rankSeen = r; return null; }
  if (r <= state.rankSeen) return null;
  const perks = RANK_PERKS.filter((p) => p.rank > state.rankSeen && p.rank <= r);
  state.rankSeen = r;
  emit('rankUp', { rank: r, perks });
  return r;
}
