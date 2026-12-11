// Wandernde Bestie: Ab und zu taucht ein Alpha-Monster für einige Stunden auf der Weltkarte auf.
// Es kann einmal gejagt werden (auch im Bosskampf) und bringt viel Beute und eine Kiste.
// Läuft über Zeitstempel und damit auch offline. Werte in CONFIG.alpha, Varianten in expeditions.monsterStats.
import { CONFIG } from '../config.js';
import { MONSTERS } from '../data/monsters.js';
import { pick, randInt } from '../core/state.js';
import { emit } from '../core/bus.js';

const A = () => CONFIG.alpha;
const H = 3600e3;

// Aktiv = da, noch nicht erlegt und nicht weitergezogen.
export function alphaActive(state, monsterId = null) {
  const a = state.alpha;
  if (!a || a.done || state.time >= a.endsAt || state.time < a.startsAt) return false;
  return monsterId ? a.monsterId === monsterId : true;
}

// Kandidaten: schon erlegte Monster 1–3 Stufen unter dem stärksten erlegten (die Bestie ist ein verstärkter
// Veteran – das stärkste Monster als Bestie wäre kaum zu schaffen). Ganz am Anfang notfalls das stärkste.
function candidates(state) {
  const kills = Object.entries(MONSTERS).filter(([id]) => (state.stats.hunts[id] || 0) > 0);
  const top = Math.max(0, ...kills.map(([, m]) => m.tier));
  const [lo, hi] = A().tierBelowTop;
  const pool = kills.filter(([, m]) => m.tier >= Math.max(A().minTier, top - hi) && m.tier <= top - lo).map(([id]) => id);
  return pool.length ? pool : kills.filter(([, m]) => m.tier >= A().minTier && m.tier === top).map(([id]) => id);
}

export function spawnAlpha(state, monsterId = null) {
  const pool = candidates(state);
  const id = monsterId || (pool.length ? pick(pool) : null);
  if (!id) return null;
  state.alpha = { monsterId: id, startsAt: state.time, endsAt: state.time + A().stayHours * H, done: false, nextAt: null };
  emit('alpha', { monsterId: id });
  emit('structure');
  return state.alpha;
}

export function tickAlpha(state) {
  const a = state.alpha;
  if (a && (a.done || state.time >= a.endsAt) && a.nextAt == null) {
    // Weitergezogen oder erlegt: nächste Sichtung planen
    a.nextAt = state.time + randInt(A().gapHours[0], A().gapHours[1]) * H;
    if (!a.done) emit('structure');
  }
  if (!a) {
    // Erste Sichtung erst, wenn es passende Monster gibt
    if (candidates(state).length) state.alpha = { monsterId: null, startsAt: 0, endsAt: 0, done: true, nextAt: state.time + randInt(4, 10) * H };
    return;
  }
  if (a.nextAt != null && state.time >= a.nextAt) spawnAlpha(state);
}

export const alphaRemaining = (state) => (alphaActive(state) ? (state.alpha.endsAt - state.time) / 1000 : 0);
