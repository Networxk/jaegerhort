// Materialien und Ausrüstung: besitzen, anlegen, verkaufen.
import { MATERIALS, GEAR } from '../data/items.js';
import { nextUid, getHunter } from '../core/state.js';
import { addResource } from './economy.js';
import { maxHp } from './hunters.js';
import { emit } from '../core/bus.js';

export const matCount = (state, id) => state.inventory.mats[id] || 0;

export function addMat(state, id, n = 1) {
  state.inventory.mats[id] = matCount(state, id) + n;
}

export function hasMats(state, mats = {}) {
  return Object.entries(mats).every(([id, n]) => matCount(state, id) >= n);
}

export function removeMats(state, mats = {}) {
  if (!hasMats(state, mats)) return false;
  for (const [id, n] of Object.entries(mats)) {
    state.inventory.mats[id] -= n;
    if (state.inventory.mats[id] <= 0) delete state.inventory.mats[id];
  }
  return true;
}

export function addGear(state, id) {
  const gear = { uid: nextUid(state), id };
  state.inventory.gear.push(gear);
  return gear;
}

export const findGear = (state, uid) => state.inventory.gear.find((g) => g.uid === uid) || null;

export function equippedBy(state, gearUid) {
  return state.hunters.find((h) => h.weapon === gearUid || h.armor === gearUid) || null;
}

export function equip(state, hunterUid, gearUid) {
  const h = getHunter(state, hunterUid);
  const gear = findGear(state, gearUid);
  if (!h || !gear) return { ok: false, reason: 'Nicht gefunden' };
  if (h.expUid) return { ok: false, reason: `${h.name} ist unterwegs.` };
  const slot = GEAR[gear.id].slot;
  const other = equippedBy(state, gearUid);
  if (other) other[slot] = null;
  h[slot] = gearUid;
  h.hp = Math.min(h.hp, maxHp(state, h));
  emit('structure');
  return { ok: true };
}

export function unequip(state, hunterUid, slot) {
  const h = getHunter(state, hunterUid);
  if (!h || h.expUid) return { ok: false, reason: 'Gerade nicht möglich' };
  h[slot] = null;
  h.hp = Math.min(h.hp, maxHp(state, h));
  emit('structure');
  return { ok: true };
}

// Verkaufswert; verbesserte Teile (+n) sind mehr wert.
export function gearValue(id, plus = 0) {
  const r = GEAR[id]?.recipe;
  if (!r) return 10;
  let v = (r.cost.coins || 0) * 0.4 + (r.cost.ore || 0);
  for (const [m, n] of Object.entries(r.mats)) v += (MATERIALS[m]?.value || 0) * n * 0.5;
  return Math.max(5, Math.round(v * (1 + 0.5 * plus)));
}

export function sellGear(state, gearUid) {
  const gear = findGear(state, gearUid);
  if (!gear) return { ok: false, reason: 'Nicht gefunden' };
  if (equippedBy(state, gearUid)) return { ok: false, reason: 'Erst ablegen' };
  state.inventory.gear = state.inventory.gear.filter((g) => g !== gear);
  const value = gearValue(gear.id, gear.plus || 0);
  addResource(state, 'coins', value);
  if (gear.oreIn) state.resources.ore = (state.resources.ore || 0) + gear.oreIn; // eingezahltes Erz zurück
  emit('structure');
  return { ok: true, value };
}

// Überschuss: von häufigen und ungewöhnlichen Materialien alles über „keep“ Stück. Seltenes bleibt.
export function surplusMats(state, keep = 10) {
  const out = {};
  for (const [id, n] of Object.entries(state.inventory.mats)) if ((MATERIALS[id]?.rarity || 3) < 3 && n > keep) out[id] = n - keep;
  return out;
}

export const surplusValue = (state, keep = 10) =>
  Object.entries(surplusMats(state, keep)).reduce((sum, [id, n]) => sum + (MATERIALS[id]?.value || 1) * n, 0);

export function sellSurplus(state, keep = 10) {
  let value = 0;
  let count = 0;
  for (const [id, n] of Object.entries(surplusMats(state, keep))) {
    const r = sellMat(state, id, n);
    if (r.ok) { value += r.value; count += n; }
  }
  return value ? { ok: true, value, count } : { ok: false, reason: 'Kein Überschuss' };
}

export function sellMat(state, id, n = 1) {
  if (matCount(state, id) < n) return { ok: false, reason: 'Nicht genug' };
  removeMats(state, { [id]: n });
  const value = (MATERIALS[id]?.value || 1) * n;
  addResource(state, 'coins', value);
  emit('structure');
  return { ok: true, value };
}
