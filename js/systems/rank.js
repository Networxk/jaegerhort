// Jägerrang des Dorfs: Punkte aus den Statistiken (nichts muss extra gespeichert werden),
// Rang aus einer wachsenden Punkteschwelle, Freischaltungen aus data/ranks.js.
// Ab Rang 20 („Legendenränge“) wird die Schwelle steiler; jeder Aufstieg ab Rang 21 bringt eine Kiste.
import { CONFIG } from '../config.js';
import { MONSTERS } from '../data/monsters.js';
import { RANK_PERKS, RANK_POINTS as P, RANK_TITLES } from '../data/ranks.js';
import { trophyCount } from './trophies.js';
import { applyEffects } from './effects.js';
import { emit } from '../core/bus.js';

const tier = (id) => MONSTERS[id]?.tier || 1;
const sumTier = (obj = {}, per) => Object.entries(obj).reduce((n, [id, k]) => n + k * per * tier(id), 0);

export function rankPoints(state) {
  const s = state.stats || {};
  return Math.round(
    sumTier(s.hunts, P.hunt) + sumTier(s.vetHunts, P.vetHunt) + sumTier(s.masterHunts, P.masterHunt) + sumTier(s.legendHunts, P.legendHunt)
    + (s.explorations || 0) * P.exploration + (s.bossWins || 0) * P.bossWin + (s.built || 0) * P.built
    + (s.upgrades || 0) * P.upgrade + (s.researched || 0) * P.researched + (s.crafted || 0) * P.crafted
    + (s.gearUpgrades || 0) * P.gearUpgrade + (s.incidentsWon || 0) * P.incident + (s.traderBought || 0) * P.trader
    + (s.caravans || 0) * P.caravan + trophyCount(state) * P.trophy + (state.achievements?.claimed?.length || 0) * P.achievement
    + (s.depthFloors || 0) * P.depthFloor + (s.siegeWaves || 0) * P.siegeWave + (s.siegesWon || 0) * P.siegeWon + (s.alphaKills || 0) * P.alpha
    + (s.bounties || 0) * P.bounty + (s.arenaRounds || 0) * P.arenaRound,
  );
}

const R = () => CONFIG.rank;
const basePoints = (r) => (r <= 1 ? 0 : Math.round(R().base * Math.pow(r - 1, R().exp)));
export const pointsForRank = (r) => (r <= R().legendFrom ? basePoints(r)
  : basePoints(R().legendFrom) + Math.round(R().legendBase * Math.pow(r - R().legendFrom, R().legendExp)));

export function rankOf(state) {
  const pts = rankPoints(state);
  let r = 1;
  while (r < R().max && pointsForRank(r + 1) <= pts) r += 1;
  return r;
}

export function rankInfo(state) {
  const points = rankPoints(state);
  const rank = rankOf(state);
  const cur = pointsForRank(rank);
  const max = rank >= R().max;
  const next = max ? cur : pointsForRank(rank + 1);
  return { rank, points, cur, next, max, progress: max ? 1 : (points - cur) / Math.max(1, next - cur), title: rankTitle(rank) };
}

export const rankTitle = (r) => [...RANK_TITLES].reverse().find((t) => r >= t.from) || RANK_TITLES[0];

// Summe einer Freischaltung bis zum aktuellen Rang (z. B. zusätzliche Karawanen).
export function rankPerk(state, key) {
  const r = rankOf(state);
  return RANK_PERKS.filter((p) => p.key === key && p.rank <= r).reduce((n, p) => n + p.value, 0);
}
// Günstige Variante für häufige Aufrufe (z. B. Erfahrung): nutzt den zuletzt gemeldeten Rang.
export const seenPerk = (state, key) => RANK_PERKS.filter((p) => p.key === key && p.rank <= (state.rankSeen || 1)).reduce((n, p) => n + p.value, 0);

// Jeder Rang über 1 bringt +1 % Ertrag.
export const rankProduction = (state) => (rankOf(state) - 1) * R().productionPerRank;

// Belohnung für den Aufstieg auf Rang r (ab Rang 21): 1 Ältestenkiste, jeder 5. Rang 3 Kisten + 5 Legendensplitter
export function rankUpReward(r) {
  if (r < R().chestFrom) return null;
  return r % 5 === 0 ? { chests: { aeltesten: 3 }, mats: { legendensplitter: 5 } } : { chests: { aeltesten: 1 } };
}

// Rangaufstieg melden und belohnen; beim ersten Mal still übernehmen (älterer Spielstand).
export function checkRank(state) {
  const r = rankOf(state);
  if (state.rankSeen == null) { state.rankSeen = r; return null; }
  if (r <= state.rankSeen) return null;
  const from = state.rankSeen;
  const perks = RANK_PERKS.filter((p) => p.rank > from && p.rank <= r);
  state.rankSeen = r;
  // Alle Aufstiege zusammenfassen (mehrere Ränge auf einmal → eine Meldung)
  const total = { chests: {}, mats: {} };
  for (let k = from + 1; k <= r; k++) {
    const rw = rankUpReward(k);
    for (const [id, n] of Object.entries(rw?.chests || {})) total.chests[id] = (total.chests[id] || 0) + n;
    for (const [id, n] of Object.entries(rw?.mats || {})) total.mats[id] = (total.mats[id] || 0) + n;
  }
  const log = applyEffects(state, total);
  for (const p of perks) if (p.reward) log.push(...applyEffects(state, p.reward));
  emit('rankUp', { rank: r, perks, log, title: rankTitle(r).name });
  return r;
}
