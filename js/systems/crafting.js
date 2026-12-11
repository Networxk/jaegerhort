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

export function craftStatus(state, room, gearId) {
  const r = GEAR[gearId]?.recipe;
  if (!r) return { ok: false, reason: 'Kein Rezept' };
  if (room.craft || room.ready) return { ok: false, reason: 'Die Schmiede ist beschäftigt' };
  if (r.forgeLevel > room.level) return { ok: false, reason: `Schmiede Stufe ${r.forgeLevel} nötig`, locked: true };
  if (!room.workers.length) return { ok: false, reason: 'Kein Schmied zugewiesen' };
  if (!canAfford(state, r.cost)) return { ok: false, reason: 'Zu wenig Ressourcen' };
  if (!hasMats(state, r.mats)) return { ok: false, reason: 'Materialien fehlen' };
  return { ok: true };
}

export function startCraft(state, room, gearId) {
  const status = craftStatus(state, room, gearId);
  if (!status.ok) return status;
  const r = GEAR[gearId].recipe;
  pay(state, r.cost);
  removeMats(state, r.mats);
  room.craft = { gearId, progress: 0 };
  emit('structure');
  emit('toast', { text: `🔨 Die Arbeit an ${GEAR[gearId].name} beginnt.` });
  return { ok: true };
}

export function tickCraft(state, room, dt) {
  if (!room.craft || room.ready) return;
  const dur = craftDuration(state, room, room.craft.gearId);
  if (!Number.isFinite(dur)) return;
  room.craft.progress = Math.min(1, room.craft.progress + dt / dur);
  if (room.craft.progress >= 1) {
    room.ready = { gear: room.craft.gearId };
    room.craft = null;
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
