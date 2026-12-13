// Überfälle: Ein Monster dringt durchs Jagdtor ein und zieht von Raum zu Raum.
// Jäger im betroffenen Raum (und herbeigerufene Verstärkung) kämpfen automatisch.
import { CONFIG } from '../config.js';
import { MONSTERS } from '../data/monsters.js';
import { ROOMS } from '../data/rooms.js';
import { getHunter, getRoom, sortedRooms, pick, randInt, weightedPick } from '../core/state.js';
import { attackPower, defensePower, addXp, canWork } from './hunters.js';
import { addResource, population } from './economy.js';
import { addMat } from './inventory.js';
import { maxDefeatedTier } from './expeditions.js';
import { emit } from '../core/bus.js';
import { weaponElement, armorElement, elementMult, armorMult } from './elements.js';
import { bonus } from './bonuses.js';

export function startIncident(state, monsterId) {
  if (state.incident) return null;
  const gate = state.rooms.find((r) => r.type === 'gate');
  if (!gate) return null;
  if (!monsterId) {
    const top = Math.max(1, maxDefeatedTier(state));
    const pool = Object.entries(MONSTERS).filter(([, m]) => m.tier <= top && m.tier >= top - 1).map(([id]) => id);
    monsterId = pick(pool);
  }
  const m = MONSTERS[monsterId];
  const hp = Math.round(m.hp * CONFIG.incidents.hpFactor);
  state.incident = { monsterId, roomUid: gate.uid, hp, maxHp: hp, inRoom: 0, total: 0, hitTimer: 0, helpers: [], stolen: {} };
  emit('structure');
  emit('incident', state.incident);
  emit('toast', { text: `⚠️ ${m.icon} ${m.name} greift das Dorf an!`, type: 'danger' });
  return state.incident;
}

export function defenders(state) {
  const inc = state.incident;
  if (!inc) return [];
  const room = getRoom(state, inc.roomUid);
  const ids = new Set([...(room?.workers || []), ...inc.helpers]);
  return [...ids].map((uid) => getHunter(state, uid)).filter((h) => h && canWork(h));
}

// Bis zu drei starke, verfügbare Jäger zur Verstärkung schicken.
export function sendHelpers(state, count = 3) {
  const inc = state.incident;
  if (!inc) return 0;
  const current = new Set(defenders(state).map((h) => h.uid));
  const candidates = state.hunters
    .filter((h) => canWork(h) && !current.has(h.uid))
    .sort((a, b) => attackPower(state, b) - attackPower(state, a))
    .slice(0, count);
  for (const h of candidates) inc.helpers.push(h.uid);
  if (candidates.length) emit('structure');
  return candidates.length;
}

export function tickIncident(state, dt) {
  const inc = state.incident;
  if (!inc) return;
  const m = MONSTERS[inc.monsterId];
  const C = CONFIG.incidents;
  inc.total += dt;
  const room = getRoom(state, inc.roomUid);
  const defs = defenders(state);

  if (defs.length) {
    inc.inRoom = 0;
    let dps = defs.reduce((sum, h) => sum + Math.max(1, attackPower(state, h) * elementMult(weaponElement(state, h), m) - m.def), 0) * C.dpsFactor * (1 + bonus(state, 'defense'));
    if (room?.type === 'gate') dps += ROOMS.gate.defense?.[room.level - 1] || 0;
    inc.hp -= dps * dt;
    if (inc.hp <= 0) { winIncident(state, defs); return; }

    inc.hitTimer += dt;
    while (inc.hitTimer >= 1) {
      inc.hitTimer -= 1;
      const alive = defs.filter((h) => !h.down);
      if (!alive.length) break;
      const target = alive[Math.floor(Math.random() * alive.length)];
      const def = defensePower(state, target);
      target.hp -= m.atk * (m.hits || 1) * C.dpsFactor * (1 - def / (def + 50)) * armorMult(armorElement(state, target), m);
      if (target.hp <= 0) {
        target.hp = 0;
        target.down = true;
        emit('toast', { text: `💫 ${target.name} geht zu Boden!`, type: 'warn' });
        emit('structure');
      }
    }
    return;
  }

  // Niemand wehrt sich: Das Monster plündert und zieht weiter.
  plunder(state, inc, m, room, dt);
  inc.inRoom += dt;

  if (inc.total >= C.leaveAfterSec) {
    const loot = stolenText(inc);
    emit('toast', { text: `${m.icon} ${m.name} zieht ab${loot ? ` – geraubt: ${loot}` : ''}.`, type: 'warn' });
    state.incident = null;
    emit('structure');
    return;
  }
  if (inc.inRoom >= C.moveAfterSec) {
    const order = sortedRooms(state);
    const idx = order.findIndex((r) => r.uid === inc.roomUid);
    const next = order[(idx + 1) % order.length];
    inc.roomUid = next.uid;
    inc.inRoom = 0;
    emit('structure');
  }
}

// Je Sekunde ein Anteil aller Vorräte (mindestens stealMin × Monsterstufe), Münzen etwas weniger.
// Im Raum, in dem das Monster gerade steht, raubt es dessen Ware doppelt.
const LOOTABLE = ['food', 'herbs', 'ore', 'potions', 'coins'];
function plunder(state, inc, m, room, dt) {
  const S = CONFIG.incidents.steal;
  const roomRes = Object.keys(ROOMS[room?.type]?.produces || {});
  if (typeof inc.stolen !== 'object') inc.stolen = { food: inc.stolen || 0 }; // ältere Spielstände
  for (const res of LOOTABLE) {
    const have = state.resources[res] || 0;
    if (have <= 0) continue;
    const pct = res === 'coins' ? S.coinPct : S.pct;
    let n = Math.max(have * pct, res === 'potions' ? 0 : S.min * m.tier) * dt;
    if (roomRes.includes(res)) n *= S.roomExtra;
    n = Math.min(have, n);
    state.resources[res] = have - n;
    inc.stolen[res] = (inc.stolen[res] || 0) + n;
  }
}

export function stolenText(inc) {
  if (!inc?.stolen || typeof inc.stolen !== 'object') return inc?.stolen ? `${Math.round(inc.stolen)} 🍖` : '';
  const icons = { food: '🍖', herbs: '🌿', ore: '🪨', potions: '🧪', coins: '🪙' };
  return Object.entries(inc.stolen).filter(([, n]) => n >= 1).map(([k, n]) => `${Math.round(n)} ${icons[k] || k}`).join(', ');
}

function winIncident(state, defs) {
  const inc = state.incident;
  const m = MONSTERS[inc.monsterId];
  const coins = Math.round(randInt(m.coins[0], m.coins[1]) * 0.6);
  addResource(state, 'coins', coins);
  const item = weightedPick(m.drops).item;
  addMat(state, item, 1);
  for (const h of defs) addXp(state, h, Math.round(m.xp * 0.5));
  state.stats.incidentsWon += 1;
  state.incident = null;
  emit('incidentWon', { monsterId: inc.monsterId, coins });
  emit('toast', { text: `🏆 ${m.name} vertrieben! +${coins} 🪙 und Beute.` });
  emit('structure');
}

export function maybeStartIncident(state, dt) {
  if (state.incident || state.siege) return;
  if (population(state) < CONFIG.incidents.minPop) return;
  state.timers.incident -= dt * (1 + bonus(state, 'incidentRate')); // Blutmond: häufiger
  if (state.timers.incident > 0) return;
  state.timers.incident = randInt(CONFIG.incidents.minGapSec, CONFIG.incidents.maxGapSec);
  startIncident(state);
}
