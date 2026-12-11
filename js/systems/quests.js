// Aufträge: Fortschritt messen und Belohnungen abholen. Inhalte in data/quests.js.
// Neuer Auftragstyp = neue Funktion in QUEST_TYPES, die den aktuellen Zählerstand liefert.
import { CONFIG } from '../config.js';
import { QUESTS } from '../data/quests.js';
import { applyEffects } from './effects.js';
import { emit } from '../core/bus.js';

export const QUEST_TYPES = {
  collect: (s, q) => s.stats.collected[q.target] || 0,
  build: (s, q) => s.rooms.filter((r) => r.type === q.target).reduce((n, r) => n + r.width, 0),
  hunt: (s, q) => (q.target === 'any' ? s.stats.huntsTotal : s.stats.hunts[q.target] || 0),
  craft: (s) => s.stats.crafted,
  upgrade: (s) => s.stats.upgrades,
  train: (s) => s.stats.trained,
  population: (s) => s.hunters.length,
  floors: (s) => s.floors,
  equip: (s) => s.hunters.filter((h) => h.weapon).length,
  defend: (s) => s.stats.incidentsWon,
  recruit: (s) => s.stats.recruited,
  builds: (s) => s.stats.built,
  explore: (s) => s.stats.explorations || 0,
  companions: (s) => s.companions?.length || 0,
  petsAssigned: (s) => s.companions?.filter((c) => c.hunterUid).length || 0,
  // Chronik (data/chapters.js)
  vetHunt: (s, q) => s.stats.vetHunts?.[q.target] || 0,
  ownGear: (s, q) => ((s.stats.craftedIds?.[q.target] || 0) > 0 || s.inventory.gear.some((g) => g.id === q.target) ? 1 : 0),
  haveMat: (s, q) => s.inventory.mats[q.target] || 0,
  elixirs: (s) => s.stats.elixirsBrewed || 0,
  runes: (s) => s.inventory.gear.filter((g) => g.rune).length,
  depthBest: (s) => s.depth?.best || 0,
  raidKills: (s) => s.stats.raidKills || 0,
};

export function questProgress(state, q) {
  const fn = QUEST_TYPES[q.type];
  return fn ? Math.min(q.amount, Math.floor(fn(state, q))) : 0;
}

export const isComplete = (state, q) => questProgress(state, q) >= q.amount;

export function activeQuests(state) {
  return QUESTS.filter((q) => !state.quests.claimed.includes(q.id)).slice(0, CONFIG.quests.activeCount);
}

export const claimableCount = (state) => activeQuests(state).filter((q) => isComplete(state, q)).length;

export function claimQuest(state, id) {
  const q = activeQuests(state).find((x) => x.id === id);
  if (!q || !isComplete(state, q)) return { ok: false, reason: 'Noch nicht erfüllt' };
  state.quests.claimed.push(id);
  const log = applyEffects(state, q.reward);
  emit('toast', { text: `📜 Auftrag erfüllt: ${q.title} (${log.join(', ')})` });
  emit('structure');
  return { ok: true, log };
}
