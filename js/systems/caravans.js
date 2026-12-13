// Karawanen: Vorräte einsetzen, nach einigen Stunden kommt Ware zurück (auch offline).
// Braucht einen Handelsposten. Wie viele gleichzeitig unterwegs sein dürfen, hängt vom Jägerrang ab.
import { CONFIG } from '../config.js';
import { CARAVANS } from '../data/caravans.js';
import { MONSTERS } from '../data/monsters.js';
import { MATERIALS } from '../data/items.js';
import { CHESTS } from '../data/chests.js';
import { COMPANIONS } from '../data/companions.js';
import { nextUid, randInt, pick, weightedPick } from '../core/state.js';
import { ELIXIRS } from '../data/elixirs.js';
import { addElixirs, elixirsOpen } from './elixirs.js';
import { canAfford, pay, addResource } from './economy.js';
import { addMat } from './inventory.js';
import { addChest } from './chests.js';
import { addCompanion, randomCompanionId } from './companions.js';
import { isUnlocked, maxDefeatedTier } from './expeditions.js';
import { rankPerk } from './rank.js';
import { bonus } from './bonuses.js';
import { emit } from '../core/bus.js';

export const caravanSlots = (state) => CONFIG.caravans.slots + rankPerk(state, 'caravanSlots');
export const caravanOpen = (state, id) => maxDefeatedTier(state) >= (CARAVANS[id].minTier || 0);

// Lohn wächst mit dem Fortschritt – im Spätspiel deutlich stärker als Kisten und Tagesmissionen
export function caravanScale(state) {
  const t = maxDefeatedTier(state);
  return (1 + CONFIG.daily.rewardScalePerTier * t + CONFIG.caravans.tierSq * t * t) * (1 + bonus(state, 'caravanReward'));
}
export const caravanMatScale = (state) => (1 + CONFIG.caravans.matsPerTier * maxDefeatedTier(state)) * (1 + bonus(state, 'caravanReward'));

export function caravanStatus(state, id) {
  const c = CARAVANS[id];
  if (!c) return { ok: false, reason: 'Unbekannte Route' };
  if (!state.rooms.some((r) => r.type === 'trade')) return { ok: false, reason: 'Erst einen Handelsposten bauen' };
  if (!caravanOpen(state, id)) return { ok: false, reason: `Ab Monsterstufe ${c.minTier}` };
  if (state.caravans.length >= caravanSlots(state)) return { ok: false, reason: 'Alle Karawanen sind unterwegs' };
  if (!canAfford(state, c.cost)) return { ok: false, reason: 'Zu wenig Vorräte' };
  return { ok: true };
}

export function sendCaravan(state, id) {
  const st = caravanStatus(state, id);
  if (!st.ok) return st;
  const c = CARAVANS[id];
  pay(state, c.cost);
  const car = { uid: nextUid(state), id, startedAt: state.time, endsAt: state.time + c.hours * 3600e3 };
  state.caravans.push(car);
  emit('depart', { avatars: ['🐫'] });
  emit('structure');
  emit('toast', { text: `${c.icon} Karawane „${c.name}“ bricht auf – zurück in ${c.hours} h.` });
  return { ok: true, caravan: car };
}

function deliver(state, c) {
  const scale = caravanScale(state);
  const open = Object.keys(MONSTERS).filter((id) => isUnlocked(state, id));
  const lines = [];
  for (const r of c.rewards) {
    switch (r.kind) {
      case 'coins': { const n = Math.round(randInt(r.min, r.max) * scale); addResource(state, 'coins', n); lines.push(`+${n} 🪙`); break; }
      case 'potions': { const n = addResource(state, 'potions', r.n); lines.push(`+${n || r.n} 🧪`); break; }
      case 'chest': addChest(state, r.id, r.n); lines.push(`${r.n}× ${CHESTS[r.id].icon} ${CHESTS[r.id].name}`); break;
      case 'mats': {
        const n = Math.round(randInt(r.min, r.max) * caravanMatScale(state));
        for (let i = 0; i < n; i++) {
          const drops = MONSTERS[pick(open)].drops.filter((d) => MATERIALS[d.item].rarity < 3);
          addMat(state, pick(drops).item, 1);
        }
        lines.push(`${n}× Monster-Material`);
        break;
      }
      case 'rare': {
        const rares = open.flatMap((id) => MONSTERS[id].drops.map((d) => d.item)).filter((i) => MATERIALS[i].rarity >= 3);
        for (let i = 0; i < r.n && rares.length; i++) { const item = pick(rares); addMat(state, item, 1); lines.push(`${MATERIALS[item].icon} ${MATERIALS[item].name}`); }
        break;
      }
      case 'urmats': {
        const ur = open.filter((id) => MONSTERS[id].chapter);
        if (!ur.length) break;
        const n = Math.round(randInt(r.min, r.max) * caravanMatScale(state));
        const got = {};
        for (let i = 0; i < n; i++) { const item = weightedPick(MONSTERS[pick(ur)].drops).item; addMat(state, item, 1); got[item] = (got[item] || 0) + 1; }
        lines.push(...Object.entries(got).map(([id, k]) => `${k}× ${MATERIALS[id].icon} ${MATERIALS[id].name}`));
        break;
      }
      case 'elixir': {
        if (!elixirsOpen(state)) break;
        const ids = Object.keys(ELIXIRS);
        const got = {};
        for (let i = 0; i < r.n; i++) { const id = pick(ids); got[id] = (got[id] || 0) + 1; }
        lines.push(...addElixirs(state, got));
        break;
      }
      case 'companion': {
        const tier = maxDefeatedTier(state);
        const pet = addCompanion(state, randomCompanionId(tier >= 5 ? 3 : tier >= 3 ? 2 : 1));
        if (pet) lines.push(`🐾 ${COMPANIONS[pet.id].icon} ${COMPANIONS[pet.id].name}`);
        break;
      }
      default: break;
    }
  }
  return lines;
}

export function tickCaravans(state) {
  for (const car of [...(state.caravans || [])]) {
    if (state.time < car.endsAt) continue;
    const c = CARAVANS[car.id];
    const lines = c ? deliver(state, c) : [];
    state.caravans = state.caravans.filter((x) => x !== car);
    state.stats.caravans = (state.stats.caravans || 0) + 1;
    emit('arrive', { avatars: ['🐫'] });
    emit('caravanBack', { id: car.id, lines });
    emit('structure'); // Meldung: Banner in ui/app.js bzw. Willkommen-Dialog nach Offline-Zeit
  }
}
