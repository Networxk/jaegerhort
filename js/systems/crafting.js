// Schmiede: Rezepte, Herstellung, Abholung.
import { CONFIG } from '../config.js';
import { GEAR } from '../data/items.js';
import { ROOMS } from '../data/rooms.js';
import { getHunter, roomCapacity } from '../core/state.js';
import { canAfford, pay } from './economy.js';
import { hasMats, removeMats, addGear } from './inventory.js';
import { workPower, addXp } from './hunters.js';
import { emit } from '../core/bus.js';
import { neighborBonus } from './neighbors.js';

export function recipeList() {
  return Object.entries(GEAR).filter(([, g]) => g.recipe).map(([id, g]) => ({ id, ...g }));
}

export function craftPower(state, room) {
  const stat = ROOMS[room.type].stat;
  return room.workers.reduce((sum, hid) => sum + workPower(state, getHunter(state, hid), stat), 0);
}

export function craftDuration(state, room, gearId) {
  const power = craftPower(state, room);
  if (power <= 0) return Infinity;
  return GEAR[gearId].recipe.craftSec * CONFIG.standardStat * roomCapacity(room) / power / (1 + neighborBonus(state, room));
}

// Beste Schmiede im Dorf: höchste Stufe, besetzte zuerst
export const mainForge = (state) => state.rooms.filter((r) => r.type === 'forge')
  .sort((a, b) => b.level - a.level || b.workers.length - a.workers.length)[0] || null;
export const isForgeIdle = (state) => { const r = mainForge(state); return !!r && r.workers.length > 0 && !r.craft && !r.ready; };

// Warteschlange: Solange die Schmiede arbeitet, lassen sich weitere Teile vormerken (bezahlt wird sofort).
export const forgeQueue = (room) => room.queue || [];
export const forgeBusy = (room) => !!room.craft;

export function craftStatus(state, room, gearId) {
  const r = GEAR[gearId]?.recipe;
  if (!r) return { ok: false, reason: 'Kein Rezept' };
  if (r.forgeLevel > room.level) return { ok: false, reason: `Schmiede Stufe ${r.forgeLevel} nötig`, locked: true };
  if (!room.workers.length) return { ok: false, reason: 'Kein Schmied zugewiesen' };
  if (!canAfford(state, r.cost)) return { ok: false, reason: 'Zu wenig Ressourcen' };
  if (!hasMats(state, r.mats)) return { ok: false, reason: 'Materialien fehlen' };
  if (forgeBusy(room) && forgeQueue(room).length >= CONFIG.forge.queue) return { ok: false, reason: 'Warteschlange voll' };
  return { ok: true, queued: forgeBusy(room) };
}

export function startCraft(state, room, gearId) {
  const status = craftStatus(state, room, gearId);
  if (!status.ok) return status;
  const r = GEAR[gearId].recipe;
  if (room.ready?.gear) collectCraft(state, room); // fertiges Teil erst ins Lager legen
  pay(state, r.cost);
  removeMats(state, r.mats);
  if (status.queued) (room.queue ||= []).push(gearId);
  else room.craft = { gearId, progress: 0 };
  emit('structure');
  emit('toast', { text: status.queued ? `📋 ${GEAR[gearId].name} vorgemerkt (Platz ${room.queue.length}).` : `🔨 Die Arbeit an ${GEAR[gearId].name} beginnt.` });
  return { ok: true, queued: status.queued };
}

const refund = (state, gearId) => {
  const r = GEAR[gearId]?.recipe;
  if (!r) return;
  for (const [res, v] of Object.entries(r.cost)) state.resources[res] = (state.resources[res] || 0) + v;
  for (const [id, n] of Object.entries(r.mats)) state.inventory.mats[id] = (state.inventory.mats[id] || 0) + n;
};

// Vorgemerktes Teil streichen (volle Rückerstattung)
export function cancelQueued(state, room, index) {
  const id = room.queue?.[index];
  if (!id) return { ok: false, reason: 'Nicht gefunden' };
  room.queue.splice(index, 1);
  refund(state, id);
  emit('structure');
  return { ok: true, gearId: id };
}
// Beim Abriss: alles Vorgemerkte und Angefangene zurückgeben
export function refundForge(state, room) {
  for (const id of forgeQueue(room)) refund(state, id);
  if (room.craft) refund(state, room.craft.gearId);
  if (room.ready?.gear) addGear(state, room.ready.gear);
  room.queue = []; room.craft = null; room.ready = null;
}

export function tickCraft(state, room, dt) {
  if (!room.craft) return;
  const dur = craftDuration(state, room, room.craft.gearId);
  if (!Number.isFinite(dur)) return;
  room.craft.progress = Math.min(1, room.craft.progress + dt / dur);
  if (room.craft.progress >= 1) {
    if (room.ready?.gear) collectCraft(state, room);
    room.ready = { gear: room.craft.gearId };
    room.craft = null;
    // Weiter mit der Warteschlange: das fertige Teil geht von selbst ins Lager
    if (forgeQueue(room).length) {
      collectCraft(state, room);
      room.craft = { gearId: room.queue.shift(), progress: 0 };
      emit('structure');
    }
  }
}
export function collectCraft(state, room) {
  if (!room.ready?.gear) return null;
  const gear = addGear(state, room.ready.gear);
  state.stats.crafted += 1;
  state.stats.craftedIds ||= {};
  state.stats.craftedIds[gear.id] = (state.stats.craftedIds[gear.id] || 0) + 1;
  room.ready = null;
  for (const hid of room.workers) {
    const h = getHunter(state, hid);
    if (h) addXp(state, h, 10);
  }
  emit('toast', { text: `${GEAR[gear.id].icon} ${GEAR[gear.id].name} ist fertig!` });
  emit('structure');
  return { gear: gear.id };
}
