// Trupps: gespeicherte Jagdtrupps (Jäger, Ziel, Variante, Tränke). Per Knopf einzeln oder alle auf einmal
// losschicken; mit „Auto“ ziehen sie von selbst wieder los, sobald alle zurück und genug erholt sind
// (auch offline). Jede Auto-Jagd kostet etwas Proviant für unterwegs.
import { CONFIG } from '../config.js';
import { MONSTERS } from '../data/monsters.js';
import { nextUid, getHunter } from '../core/state.js';
import { maxHp } from './hunters.js';
import { huntStatus, startHunt, huntPartyMax, isNight } from './expeditions.js';
import { emit } from '../core/bus.js';
import { rankPerk } from './rank.js';

const S = () => CONFIG.squads;
const list = (state) => (state.squads ||= []);

// Höchstzahl gespeicherter Trupps: 4, mit Jägerrang 23/37 mehr
export const squadMax = (state) => S().max + rankPerk(state, 'squads');

export const squadFood = (state, sq) => Math.round(S().foodPerHunter * sq.members.length * (MONSTERS[sq.monsterId]?.tier || 1));

export function createSquad(state, { members, monsterId, veteran = false, potions = 0, name }) {
  if (list(state).length >= squadMax(state)) return { ok: false, reason: `Höchstens ${squadMax(state)} Trupps` };
  if (!members?.length) return { ok: false, reason: 'Wähle mindestens einen Jäger' };
  if (!MONSTERS[monsterId]) return { ok: false, reason: 'Kein Ziel' };
  if (veteran === 'alpha') return { ok: false, reason: 'Die Wandernde Bestie lässt sich nicht als Trupp-Ziel speichern' };
  const sq = {
    uid: nextUid(state), name: name || `Trupp ${list(state).length + 1}`,
    members: members.slice(0, huntPartyMax(state)), monsterId, veteran, potions, auto: false, runs: 0,
  };
  list(state).push(sq);
  emit('structure');
  return { ok: true, squad: sq };
}

export const getSquad = (state, uid) => list(state).find((q) => q.uid === uid) || null;

export function deleteSquad(state, uid) {
  state.squads = list(state).filter((q) => q.uid !== uid);
  emit('structure');
  return { ok: true };
}

export function updateSquad(state, uid, patch) {
  const sq = getSquad(state, uid);
  if (!sq) return { ok: false, reason: 'Nicht gefunden' };
  Object.assign(sq, patch);
  emit('structure');
  return { ok: true };
}

// Bereit, wenn alle (noch vorhandenen) Mitglieder im Dorf und gesund genug sind.
export function squadStatus(state, sq, { auto = false } = {}) {
  const members = sq.members.map((uid) => getHunter(state, uid)).filter(Boolean);
  if (!members.length) return { ok: false, reason: 'Trupp ist leer' };
  const away = members.filter((h) => h.expUid);
  if (away.length) return { ok: false, reason: away.length === members.length ? 'Unterwegs' : `${away[0].name} ist unterwegs`, away: true };
  const down = members.find((h) => h.down);
  if (down) return { ok: false, reason: `${down.name} ist ohnmächtig` };
  const minHp = auto ? S().autoMinHp : 0;
  const weak = members.find((h) => h.hp < maxHp(state, h) * minHp);
  if (weak) return { ok: false, reason: `${weak.name} erholt sich noch`, resting: true };
  const potions = Math.min(sq.potions, Math.floor(state.resources.potions));
  const st = huntStatus(state, sq.monsterId, members.map((h) => h.uid), potions, sq.veteran);
  if (!st.ok) return st;
  if (auto && state.resources.food < squadFood(state, sq)) return { ok: false, reason: 'Zu wenig Proviant' };
  return { ok: true, members, potions };
}

export function sendSquad(state, uid, { auto = false, silent = false } = {}) {
  const sq = getSquad(state, uid);
  if (!sq) return { ok: false, reason: 'Nicht gefunden' };
  const st = squadStatus(state, sq, { auto });
  if (!st.ok) return st;
  if (auto) state.resources.food -= squadFood(state, sq);
  const r = startHunt(state, sq.monsterId, st.members.map((h) => h.uid), st.potions, sq.veteran, { silent, squad: sq.uid });
  if (r.ok) { sq.runs = (sq.runs || 0) + 1; state.stats.squadRuns = (state.stats.squadRuns || 0) + 1; }
  return r;
}

// Alle bereiten Trupps losschicken. Liefert die Anzahl.
export function sendAllSquads(state) {
  let n = 0;
  for (const sq of list(state)) if (sendSquad(state, sq.uid, { silent: true }).ok) n += 1;
  if (n) emit('toast', { text: `🏹 ${n} Trupp${n > 1 ? 's' : ''} ziehen los!` });
  return n;
}

export const readySquads = (state) => list(state).filter((sq) => squadStatus(state, sq).ok).length;

// Auto-Trupps: losschicken, sobald bereit (auch während der Offline-Nachberechnung).
export function tickSquads(state) {
  for (const sq of list(state)) {
    if (!sq.auto) continue;
    sendSquad(state, sq.uid, { auto: true, silent: true });
  }
}

export const nightNow = (state) => isNight(state.time);
