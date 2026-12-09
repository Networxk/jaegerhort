// Bauen, Verschmelzen, Ausbauen, Abreißen und neue Ebenen graben.
import { CONFIG } from '../config.js';
import { ROOMS } from '../data/rooms.js';
import { nextUid, getHunter, roomAt } from '../core/state.js';
import { canAfford, pay, population, scaleCost, addResource } from './economy.js';
import { unassignHunter } from './hunters.js';
import { emit } from '../core/bus.js';
import { rankPerk } from './rank.js';

export function moduleCount(state, type) {
  return state.rooms.filter((r) => r.type === type).reduce((n, r) => n + r.width, 0);
}

export function buildCost(state, type) {
  return scaleCost(ROOMS[type].cost, Math.pow(CONFIG.roomCostGrowth, moduleCount(state, type)));
}

export function buildStatus(state, type) {
  const def = ROOMS[type];
  if (!def?.buildable) return { ok: false, reason: 'Nicht baubar' };
  const cost = buildCost(state, type);
  if (population(state) < (def.unlockPop || 0)) return { ok: false, reason: `Ab ${def.unlockPop} Einwohnern`, cost, locked: true };
  if (def.unique && moduleCount(state, type)) return { ok: false, reason: 'Nur einmal baubar', cost, locked: true };
  if (!canAfford(state, cost)) return { ok: false, reason: 'Zu wenig Ressourcen', cost };
  return { ok: true, cost };
}

export function isSlotFree(state, floor, slot) {
  return floor >= 0 && floor < state.floors && slot >= 0 && slot < CONFIG.slotsPerFloor && !roomAt(state, floor, slot);
}

function makeRoom(state, type, floor, slot) {
  return { uid: nextUid(state), type, floor, slot, width: 1, level: 1, workers: [], progress: 0, ready: null, blocked: null, craft: null };
}

// Für den Spielstart: Raum ohne Kosten setzen.
export function placeRoom(state, type, floor, slot) {
  const room = makeRoom(state, type, floor, slot);
  state.rooms.push(room);
  return room;
}

export function buildRoom(state, type, floor, slot) {
  const status = buildStatus(state, type);
  if (!status.ok) return status;
  if (!isSlotFree(state, floor, slot)) return { ok: false, reason: 'Platz belegt' };
  pay(state, status.cost);
  const room = placeRoom(state, type, floor, slot);
  state.stats.built += 1;
  const merged = tryMerge(state, room);
  const def = ROOMS[type];
  emit('structure');
  emit('built', { type });
  emit('toast', { text: `${def.icon} ${def.name} ${merged ? 'erweitert' : 'gebaut'}.` });
  return { ok: true, room: merged || room };
}

// Gleiche Räume derselben Stufe nebeneinander verschmelzen (bis CONFIG.maxMergeWidth).
export function tryMerge(state, room) {
  if (!ROOMS[room.type].mergeable) return null;
  let target = room;
  let changed = false;
  for (const dir of [-1, 1]) {
    const neighborSlot = dir < 0 ? target.slot - 1 : target.slot + target.width;
    const n = roomAt(state, target.floor, neighborSlot);
    if (!n || n === target || n.type !== target.type || n.level !== target.level) continue;
    if (n.width + target.width > CONFIG.maxMergeWidth) continue;
    if (n.craft || target.craft) continue;
    const left = dir < 0 ? n : target;
    const right = dir < 0 ? target : n;
    left.width += right.width;
    for (const hid of right.workers) {
      left.workers.push(hid);
      const h = getHunter(state, hid);
      if (h) h.roomUid = left.uid;
    }
    left.progress = Math.max(left.progress, right.progress);
    if (right.ready && !left.ready) left.ready = right.ready;
    state.rooms = state.rooms.filter((r) => r !== right);
    target = left;
    changed = true;
  }
  return changed ? target : null;
}

// Verschieben: Ein Raum zieht auf freie Plätze (bei breiten Räumen nebeneinander). Kostenlos.
export function canMoveTo(state, room, floor, slot) {
  if (!room || !ROOMS[room.type].buildable) return false;
  if (floor < 0 || floor >= state.floors || slot < 0 || slot + room.width > CONFIG.slotsPerFloor) return false;
  if (floor === room.floor && slot === room.slot) return false;
  for (let x = slot; x < slot + room.width; x++) {
    const other = roomAt(state, floor, x);
    if (other && other !== room) return false;
  }
  return true;
}

export function moveStatus(state, room) {
  if (!room) return { ok: false, reason: 'Nicht gefunden' };
  if (!ROOMS[room.type].buildable) return { ok: false, reason: 'Dieser Raum lässt sich nicht verschieben' };
  if (state.incident?.roomUid === room.uid) return { ok: false, reason: 'Hier tobt gerade ein Kampf' };
  return { ok: true };
}

export function moveRoom(state, roomUid, floor, slot) {
  const room = state.rooms.find((r) => r.uid === roomUid);
  const st = moveStatus(state, room);
  if (!st.ok) return st;
  if (!canMoveTo(state, room, floor, slot)) return { ok: false, reason: 'Dort ist kein Platz' };
  room.floor = floor;
  room.slot = slot;
  const merged = tryMerge(state, room);
  emit('structure');
  emit('toast', { text: `${ROOMS[room.type].icon} ${ROOMS[room.type].name} ist umgezogen${merged ? ' und verschmolzen' : ''}.` });
  return { ok: true, room: merged || room };
}

// Höchste Ausbaustufe: Räume bis Stufe 3 bekommen über den Jägerrang Stufe 4 und 5 (nicht das Tor).
export function roomMaxLevel(state, room) {
  const def = ROOMS[room.type];
  const base = def.maxLevel || 1;
  return base >= 3 && def.kind !== 'gate' ? base + rankPerk(state, 'roomLevels') : base;
}

export function upgradeCost(room) {
  const list = ROOMS[room.type].upgradeCost || [];
  let c = list[room.level - 1];
  // Stufe 4/5: letzter Preis × 2,6 je weiterer Stufe, dazu Erz
  if (!c && list.length) {
    const last = list[list.length - 1];
    const f = Math.pow(2.6, room.level - list.length);
    c = { coins: Math.round((last.coins || 0) * f), ore: Math.round(((last.ore || 60) + 40) * f) };
  }
  return c ? scaleCost(c, room.width) : null;
}

export function upgradeStatus(state, room) {
  if (room.level >= roomMaxLevel(state, room)) return { ok: false, reason: 'Höchste Stufe erreicht', max: true };
  const cost = upgradeCost(room);
  if (!cost) return { ok: false, reason: 'Kein Ausbau möglich', max: true };
  if (!canAfford(state, cost)) return { ok: false, reason: 'Zu wenig Ressourcen', cost };
  return { ok: true, cost };
}

export function upgradeRoom(state, room) {
  const status = upgradeStatus(state, room);
  if (!status.ok) return status;
  pay(state, status.cost);
  room.level += 1;
  state.stats.upgrades += 1;
  tryMerge(state, room);
  emit('structure');
  emit('roomUpgraded', { type: room.type });
  emit('toast', { text: `${ROOMS[room.type].icon} ${ROOMS[room.type].name} auf Stufe ${room.level} ausgebaut.` });
  return { ok: true };
}

export function demolishRoom(state, room) {
  const def = ROOMS[room.type];
  if (!def.buildable) return { ok: false, reason: 'Kann nicht abgerissen werden' };
  if (room.craft) return { ok: false, reason: 'Die Schmiede arbeitet gerade' };
  if (state.incident?.roomUid === room.uid) return { ok: false, reason: 'Hier tobt gerade ein Kampf' };
  for (const hid of [...room.workers]) unassignHunter(state, hid, { silent: true });
  const refund = Math.round((def.cost.coins || 0) * CONFIG.demolishRefund * room.width);
  addResource(state, 'coins', refund);
  state.rooms = state.rooms.filter((r) => r !== room);
  emit('structure');
  emit('toast', { text: `${def.name} abgerissen (+${refund} 🪙).` });
  return { ok: true, refund };
}

export function digCost(state) {
  return { coins: Math.round(CONFIG.digCostBase * Math.pow(CONFIG.digCostGrowth, state.floors - CONFIG.startFloors)) };
}

export function digStatus(state) {
  if (state.floors >= CONFIG.maxFloors) return { ok: false, reason: 'Tiefer geht es nicht', max: true };
  const cost = digCost(state);
  if (!canAfford(state, cost)) return { ok: false, reason: 'Zu wenig Münzen', cost };
  return { ok: true, cost };
}

export function digFloor(state) {
  const status = digStatus(state);
  if (!status.ok) return status;
  pay(state, status.cost);
  state.floors += 1;
  emit('structure');
  emit('toast', { text: `⛏️ Ebene ${state.floors - 1} freigelegt.` });
  return { ok: true };
}
