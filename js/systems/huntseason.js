// Jagdsaisons (Langzeit-Motor): Jeder Kalendermonat ist eine Saison mit Thema und 30 Stufen voller Belohnungen.
// Saisonpunkte entstehen aus allem, was du ohnehin tust (Differenz der Statistik seit Saisonbeginn).
// Jede erreichte Stufe gibt dauerhaft Ruhm; Ruhmesstufen bringen kleine Dauerboni und bleiben für immer.
// Nichts wird zurückgesetzt. Daten in data/huntseasons.js.
import { CONFIG } from '../config.js';
import { MONSTERS } from '../data/monsters.js';
import { DECOR } from '../data/decor.js';
import { HUNT_SEASONS, SEASON_ROTATION, POINTS } from '../data/huntseasons.js';
import { applyEffects } from './effects.js';
import { rewardScale } from './chests.js';
import { emit } from '../core/bus.js';

const C = () => CONFIG.huntSeason;
const SCALARS = ['alphaKills', 'depthFloors', 'siegeWaves', 'incidentsWon', 'caravans', 'explorations', 'researched', 'crafted', 'gearUpgrades', 'bossWins'];
const PER_MONSTER = ['hunts', 'vetHunts', 'masterHunts'];

export const seasonIdFor = (ms) => { const d = new Date(ms); return d.getFullYear() * 12 + d.getMonth(); };
export const seasonTheme = (id) => HUNT_SEASONS[SEASON_ROTATION[((id % SEASON_ROTATION.length) + SEASON_ROTATION.length) % SEASON_ROTATION.length]];
export const seasonThemeId = (id) => SEASON_ROTATION[((id % SEASON_ROTATION.length) + SEASON_ROTATION.length) % SEASON_ROTATION.length];
export const seasonEndsAt = (id) => new Date(Math.floor((id + 1) / 12), (id + 1) % 12, 1).getTime();
const maxTier = (state) => Math.max(1, ...Object.entries(MONSTERS).filter(([k]) => (state.stats.hunts[k] || 0) > 0).map(([, m]) => m.tier));

function snapshot(state) {
  const st = state.stats;
  const snap = {};
  for (const k of PER_MONSTER) snap[k] = { ...(st[k] || {}) };
  for (const k of SCALARS) snap[k] = st[k] || 0;
  return snap;
}

const fameState = (state) => (state.fame ||= { past: 0, history: [] });

function start(state, id) {
  state.huntSeason = { id, theme: seasonThemeId(id), snap: snapshot(state), tier: maxTier(state), claimed: [] };
  return state.huntSeason;
}

// Saisonpunkte seit Saisonbeginn, aufgeschlüsselt
export function seasonPoints(state) {
  const hs = state.huntSeason;
  if (!hs) return { total: 0, parts: {} };
  const theme = HUNT_SEASONS[hs.theme];
  const dbl = theme.double || {};
  const st = state.stats;
  const parts = {};
  for (const k of PER_MONSTER) {
    let p = 0;
    for (const [id, n] of Object.entries(st[k] || {})) {
      const diff = n - (hs.snap[k]?.[id] || 0);
      if (diff <= 0) continue;
      const m = MONSTERS[id];
      const mult = (dbl.elements?.includes(m?.element) ? 2 : 1) * (dbl.kinds?.includes(k) ? 2 : 1);
      p += diff * POINTS[k] * (m?.tier || 1) * mult;
    }
    parts[k] = p;
  }
  for (const k of SCALARS) {
    const diff = Math.max(0, (st[k] || 0) - (hs.snap[k] || 0));
    parts[k] = diff * POINTS[k] * (dbl.kinds?.includes(k) ? 2 : 1);
  }
  return { total: Math.round(Object.values(parts).reduce((a, b) => a + b, 0)), parts };
}

// Punkte bis Stufe L (Summe): wächst mit der Stufe und mit dem Fortschritt bei Saisonbeginn
export const pointsForLevel = (hs, L) => Math.round(C().base * (1 + C().tierFactor * (hs?.tier || 1)) * (L * (L + 1)) / 2);

export function seasonInfo(state) {
  const hs = state.huntSeason;
  if (!hs) return null;
  const pts = seasonPoints(state).total;
  let level = 0;
  while (level < C().levels && pts >= pointsForLevel(hs, level + 1)) level += 1;
  const cur = pointsForLevel(hs, level);
  const next = level < C().levels ? pointsForLevel(hs, level + 1) : cur;
  return { ...hs, def: HUNT_SEASONS[hs.theme], points: pts, level, cur, next, progress: level >= C().levels ? 1 : (pts - cur) / Math.max(1, next - cur), endsAt: seasonEndsAt(hs.id) };
}

// Belohnung je Stufe (Format wie Ereignis-Effekte; decor = Saison-Dekoration)
export function seasonReward(state, L) {
  const theme = HUNT_SEASONS[state.huntSeason?.theme] || {};
  if (L === 15) return { decor: theme.decor };
  if (L === C().petLevel) return { companions: { [C().pet]: 1 }, chests: { aeltesten: 1 } }; // exklusiver Saison-Begleiter
  if (L === C().levels) return { chests: { aeltesten: 3 }, mats: { alphaklaue: 2, tiefenkristall: 10 } };
  if (L % 5 === 0) return { chests: { aeltesten: L >= 20 ? 2 : 1 } };
  switch (L % 5) {
    case 1: return { resources: { coins: 600 } };
    case 2: return { chests: { jagd: 1 } };
    case 3: return { resources: { potions: 4, coins: 300 } };
    default: return { mats: { tiefenkristall: 3 + Math.floor(L / 10) } };
  }
}

export function seasonClaimable(state) {
  const info = seasonInfo(state);
  if (!info) return 0;
  let n = 0;
  for (let L = 1; L <= info.level; L++) if (!info.claimed.includes(L)) n += 1;
  return n;
}

function grant(state, L) {
  const r = seasonReward(state, L);
  state.huntSeason.claimed.push(L);
  if (r.decor) {
    if (DECOR[r.decor] && !(state.decor ||= []).includes(r.decor)) state.decor.push(r.decor);
    return [`${DECOR[r.decor]?.icon || '🎨'} ${DECOR[r.decor]?.name || r.decor} (Saison-Dekoration)`];
  }
  return applyEffects(state, r, { scale: rewardScale(state) });
}

export function claimSeasonLevel(state, L) {
  const info = seasonInfo(state);
  if (!info || L > info.level || info.claimed.includes(L)) return { ok: false, reason: 'Noch nicht erreicht' };
  const log = grant(state, L);
  emit('toast', { text: `🏅 Saisonstufe ${L}: ${log.join(', ')}` });
  emit('structure');
  return { ok: true, log };
}

export function claimAllSeason(state) {
  const info = seasonInfo(state);
  if (!info) return { ok: false };
  const log = [];
  for (let L = 1; L <= info.level; L++) if (!state.huntSeason.claimed.includes(L)) log.push(...grant(state, L));
  if (log.length) { emit('toast', { text: `🏅 ${log.length} Belohnungen abgeholt.` }); emit('structure'); }
  return { ok: log.length > 0, log };
}

// ── Ruhm: dauerhaft, über alle Saisons ──
export const fameTotal = (state) => (state.fame?.past || 0) + (seasonInfo(state)?.level || 0);
export const fameRank = (state) => Math.min(C().fameMaxRank, Math.floor(fameTotal(state) / C().famePerRank));
export const FAME_TITLES = ['Unbekannt', 'Spurenleser', 'Jäger von Ruf', 'Wildnisläufer', 'Bestienkenner', 'Monsterschreck', 'Held des Tals', 'Drachenbann', 'Legende', 'Mythos', 'Sagengestalt', 'Weltenjäger', 'Ewiger Jäger', 'Sternenjäger', 'Urjäger', 'Jäger aller Zeiten'];

// Saisonwechsel: alte Saison abschließen (Belohnungen automatisch gutschreiben), neue beginnen.
export function checkHuntSeason(state, { silent = false } = {}) {
  const id = seasonIdFor(state.time);
  if (!state.huntSeason) { start(state, id); if (!silent) emit('structure'); return null; }
  if (state.huntSeason.id === id) {
    // Stufe zwischenspeichern (für Ruhm-Boni in bonuses.js) und Aufstiege melden
    const lvl = seasonInfo(state).level;
    if (lvl > (state.huntSeason.lvl || 0)) {
      state.huntSeason.lvl = lvl;
      if (!silent) emit('huntSeasonLevel', { level: lvl });
    }
    return null;
  }
  const info = seasonInfo(state);
  const unclaimed = [];
  for (let L = 1; L <= info.level; L++) if (!state.huntSeason.claimed.includes(L)) unclaimed.push(...grant(state, L));
  const fame = fameState(state);
  fame.past += info.level;
  fame.history.unshift({ id: info.id, theme: info.theme, level: info.level, points: info.points });
  fame.history.length = Math.min(fame.history.length, 24);
  start(state, id);
  const summary = { theme: info.theme, level: info.level, points: info.points, autoClaimed: unclaimed, next: state.huntSeason.theme };
  emit('huntSeasonEnd', summary);
  emit('structure');
  return summary;
}
