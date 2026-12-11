// Erfolge: Fortschritt messen, neu erreichte melden, Belohnungen abholen. Inhalte in data/achievements.js.
import { ACHIEVEMENTS } from '../data/achievements.js';
import { MONSTERS } from '../data/monsters.js';
import { QUEST_TYPES } from './quests.js';
import { applyEffects } from './effects.js';
import { emit } from '../core/bus.js';
import { trophyCount } from './trophies.js';
import { rankOf } from './rank.js';
import { activeSet } from './gear.js';
import { bestiaryTotal } from './bestiary.js';
import { GEAR } from '../data/items.js';

// Zusätzliche Zähler, die es nur für Erfolge gibt (sonst gelten die Auftragstypen).
export const ACHIEVEMENT_TYPES = {
  species: (s) => Object.keys(MONSTERS).filter((id) => (s.stats.hunts[id] || 0) > 0).length,
  vetHunts: (s) => s.stats.vetHuntsTotal || 0,
  petLevel: (s) => Math.max(0, ...(s.companions || []).map((c) => c.level)),
  maxLevel: (s) => Math.max(0, ...s.hunters.map((h) => h.level)),
  chestsOpened: (s) => s.stats.chestsOpened || 0,
  bestStreak: (s) => Math.max(s.stats.bestStreak || 0, s.daily?.streak || 0),
  traderBought: (s) => s.stats.traderBought || 0,
  maxPlus: (s) => Math.max(0, ...s.inventory.gear.map((g) => g.plus || 0)),
  researched: (s) => s.stats.researched || 0,
  trophies: (s) => trophyCount(s),
  bossWins: (s) => s.stats.bossWins || 0,
  specs: (s) => s.hunters.filter((h) => h.spec).length,
  // v0.16
  caravans: (s) => s.stats.caravans || 0,
  rank: (s) => rankOf(s),
  masterHunts: (s) => Object.values(s.stats.masterHunts || {}).reduce((a, b) => a + b, 0),
  decor: (s) => (s.decor || []).length,
  sets: (s) => s.hunters.filter((h) => activeSet(s, h)).length,
  depthBest: (s) => s.depth?.best || 0,
  siegesWon: (s) => s.stats.siegesWon || 0,
  alphaKills: (s) => s.stats.alphaKills || 0,
  bestiary: (s) => bestiaryTotal(s),
  nightHunts: (s) => s.stats.nightHunts || 0,
  squadRuns: (s) => s.stats.squadRuns || 0,
  chapters: (s) => s.chapters?.done?.length || 0,
  runesSocketed: (s) => s.stats.runesSocketed || 0,
  // v0.19
  petMerges: (s) => s.stats.petMerges || 0,
  salvaged: (s) => s.stats.salvaged || 0,
  depthRare: (s) => s.stats.depthRareFinds || 0,
  ultimate: (s) => s.inventory.gear.filter((g) => GEAR[g.id]?.ultimate).length,
};

export function achievementProgress(state, a) {
  const fn = ACHIEVEMENT_TYPES[a.type] || QUEST_TYPES[a.type];
  return fn ? Math.min(a.amount, Math.floor(fn(state, a))) : 0;
}

export const isAchieved = (state, a) => achievementProgress(state, a) >= a.amount;
export const isClaimed = (state, a) => state.achievements.claimed.includes(a.id);
export const claimableAchievements = (state) => ACHIEVEMENTS.filter((a) => !isClaimed(state, a) && isAchieved(state, a)).length;
export const achievedCount = (state) => ACHIEVEMENTS.filter((a) => isAchieved(state, a)).length;

export function claimAchievement(state, id) {
  const a = ACHIEVEMENTS.find((x) => x.id === id);
  if (!a || isClaimed(state, a) || !isAchieved(state, a)) return { ok: false, reason: 'Noch nicht erreicht' };
  state.achievements.claimed.push(id);
  const log = applyEffects(state, a.reward);
  emit('toast', { text: `${a.icon} Erfolg „${a.title}“: ${log.join(', ')}` });
  emit('structure');
  return { ok: true, log };
}

// Neu erreichte Erfolge melden (Pop-up). Beim allerersten Aufruf werden bereits erreichte
// still vermerkt, damit ein älterer Spielstand nicht mit Meldungen überflutet wird.
export function checkAchievements(state) {
  const A = state.achievements;
  state.stats.bestStreak = Math.max(state.stats.bestStreak || 0, state.daily?.streak || 0);
  const fresh = [];
  for (const a of ACHIEVEMENTS) {
    if (A.notified.includes(a.id) || !isAchieved(state, a)) continue;
    A.notified.push(a.id);
    if (A.ready) fresh.push(a);
  }
  A.ready = true;
  for (const a of fresh) emit('achievement', a);
  return fresh;
}
