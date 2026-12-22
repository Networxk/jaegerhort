// Zentrale Boni aus Forschung und zeitlich begrenzten Ereignissen. Ohne weitere System-Abhängigkeiten,
// damit jedes System sie nutzen kann. Schlüssel (Auswahl):
//   storage, production, trainSpeed, huntCoins, huntLoot (Chance), huntLootRolls (fest), heal,
//   exploreFinds, petPower, petFind, upgradeDiscount, defense, traderExtra, traderDiscount,
//   vetChest, vetXp, incidentRate
import { CONFIG } from '../config.js';
import { RESEARCH } from '../data/research.js';
import { SEASONAL, SEASON_CYCLE, BLOOD_MOON_EVERY } from '../data/seasonal.js';
import { SPECS } from '../data/specs.js';
import { DECOR } from '../data/decor.js';
import { ROOMS } from '../data/rooms.js';
import { WONDERS } from '../data/wonders.js';
import { rankProduction } from './rank.js';
import { festivalOn } from '../data/festivals.js';

export const researchLevel = (state, id) => state.research?.levels?.[id] || 0;

export function researchBonus(state, key) {
  let sum = 0;
  for (const [id, def] of Object.entries(RESEARCH)) {
    const lvl = researchLevel(state, id);
    if (lvl && def.bonus[key]) sum += def.bonus[key] * lvl;
  }
  return sum;
}

// ── Kalender-Ereignisse ──────────────────────────────────
const DAY = 864e5;
export function dayNumber(ms) {
  const d = new Date(ms);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
}
const midnightAfter = (ms, days = 1) => { const d = new Date(ms); d.setHours(24 * days, 0, 0, 0); return d.getTime(); };

export function seasonIdForDay(n) {
  if (n % BLOOD_MOON_EVERY === 0) return 'blutmond';
  return SEASON_CYCLE[((n % SEASON_CYCLE.length) + SEASON_CYCLE.length) % SEASON_CYCLE.length];
}

// Laufendes Ereignis: { id, def, startDay, endsAt } oder null.
export function currentSeason(state) {
  const today = dayNumber(state.time);
  const id = seasonIdForDay(today);
  if (!id || !SEASONAL[id]) return null;
  let start = today;
  while (seasonIdForDay(start - 1) === id) start -= 1;
  let extra = 1;
  while (seasonIdForDay(today + extra) === id) extra += 1;
  return { id, def: SEASONAL[id], startDay: start, endsAt: midnightAfter(state.time, extra) };
}

// Nächstes Ereignis nach dem laufenden (für die Vorschau).
export function nextSeason(state) {
  const today = dayNumber(state.time);
  const cur = seasonIdForDay(today);
  for (let i = 1; i < 30; i++) {
    const id = seasonIdForDay(today + i);
    if (id && id !== cur && SEASONAL[id]) return { id, def: SEASONAL[id], startsAt: midnightAfter(state.time, i) };
  }
  return null;
}

export function seasonBonus(state, key) {
  return currentSeason(state)?.def.bonus?.[key] || 0;
}

// Forschung + Ereignis zusammen (+ Jägerrang und Dekorationen beim Ertrag, + Ruhm aus den Jagdsaisons).
export const bonus = (state, key) => researchBonus(state, key) + seasonBonus(state, key) + fameBonus(state, key)
  + (key === 'production' ? rankProduction(state) + decorBonus(state, 'production') : decorBonus(state, key))
  + roomBonus(state, key) + wonderBonus(state, key) + legendBonus(state, key) + outpostBonus(state, key) + festivalBonus(state, key);

// Netz der Außenposten (systems/outposts.js): je CONFIG.outposts.bonusEvery Posten etwas mehr
export function outpostBonus(state, key) {
  const v = CONFIG.outposts.bonus[key];
  return v && state.outposts ? v * Math.floor(Object.keys(state.outposts.list).length / CONFIG.outposts.bonusEvery) : 0;
}
// Jahresfeste (data/festivals.js) – je Kalendertag nur einmal nachgesehen
let festCache = { day: -1, def: null };
export function festivalBonus(state, key) {
  const day = dayNumber(state.time);
  if (festCache.day !== day) festCache = { day, def: festivalOn(state.time)?.def || null };
  return festCache.def?.bonus?.[key] || 0;
}

// Jägerrang 50 „Lebende Legende“: +10 % Jagd-Münzen und Ertrag (nutzt den gemeldeten Rang – günstig)
const LEGEND_BONUS = { production: 0.1, huntCoins: 0.1 };
export const legendBonus = (state, key) => ((state.rankSeen || 0) >= CONFIG.rank.max ? LEGEND_BONUS[key] || 0 : 0);

// Werkstätten (data/rooms.js → bonus je Stufe); beschädigte Räume wirken nur halb
export const isDamaged = (state, room) => (room?.damagedUntil || 0) > state.time;
export function roomBonus(state, key) {
  let sum = 0;
  for (const r of state.rooms || []) {
    const list = ROOMS[r.type]?.bonus;
    if (!list) continue;
    const v = list[Math.min(r.level, list.length) - 1]?.[key] || 0;
    if (v) sum += isDamaged(state, r) ? v / 2 : v;
  }
  return sum;
}

// Dorfwunder (data/wonders.js): fertig gebaute Wunder
export function wonderBonus(state, key) {
  let sum = 0;
  for (const id of state.wonders?.built || []) sum += WONDERS[id]?.bonus?.[key] || 0;
  return sum;
}

// Ruhm (systems/huntseason.js): abgeschlossene Saisons + zwischengespeicherte Stufe der laufenden
export function fameBonus(state, key) {
  const H = CONFIG.huntSeason;
  const per = H.fameBonus[key];
  if (!per) return 0;
  const fame = (state.fame?.past || 0) + (state.huntSeason?.lvl || 0);
  return Math.min(H.fameMaxRank, Math.floor(fame / H.famePerRank)) * per;
}

// Dekorationen (data/decor.js): kleine Dauerboni je gekauftem Stück.
export function decorBonus(state, key) {
  let sum = 0;
  for (const id of state.decor || []) sum += DECOR[id]?.bonus?.[key] || 0;
  return sum;
}

// ── Spezialisierung eines Jägers ─────────────────────────
export const specBonus = (h, key) => (h?.spec ? SPECS[h.spec]?.bonus?.[key] || 0 : 0);
