// Spezialisierung: ab Stufe CONFIG.specs.unlockLevel wählt ein Jäger eine Richtung (data/specs.js).
// Die Boni wirken über specBonus() in systems/bonuses.js.
import { CONFIG } from '../config.js';
import { SPECS } from '../data/specs.js';
import { getHunter } from '../core/state.js';
import { canAfford, pay } from './economy.js';
import { emit } from '../core/bus.js';

export const specUnlocked = (h) => !!h && h.level >= CONFIG.specs.unlockLevel;
export const canChooseSpec = (h) => specUnlocked(h) && !h.spec;
export const respecCost = (h) => ({ coins: CONFIG.specs.respecPerLevel * h.level });
export const openSpecCount = (state) => state.hunters.filter(canChooseSpec).length;

export function chooseSpec(state, hunterUid, specId) {
  const h = getHunter(state, hunterUid);
  if (!h) return { ok: false, reason: 'Nicht gefunden' };
  if (!SPECS[specId]) return { ok: false, reason: 'Unbekannte Spezialisierung' };
  if (!specUnlocked(h)) return { ok: false, reason: `Ab Stufe ${CONFIG.specs.unlockLevel}` };
  if (h.expUid) return { ok: false, reason: `${h.name} ist unterwegs.` };
  if (h.spec === specId) return { ok: false, reason: 'Bereits gewählt' };
  if (h.spec) {
    const cost = respecCost(h);
    if (!canAfford(state, cost)) return { ok: false, reason: 'Zu wenig Münzen' };
    pay(state, cost);
  }
  h.spec = specId;
  emit('structure');
  emit('toast', { text: `${SPECS[specId].icon} ${h.name} ist jetzt ${SPECS[specId].name}!` });
  return { ok: true };
}
