// Elemente im Kampf: Schwächen und Widerstände (Daten in data/elements.js).
import { CONFIG } from '../config.js';
import { GEAR } from '../data/items.js';

const gearItem = (state, uid) => (uid ? state.inventory.gear.find((g) => g.uid === uid) : null);
export const weaponElement = (state, h) => GEAR[gearItem(state, h.weapon)?.id]?.element || null;
export const armorElement = (state, h) => GEAR[gearItem(state, h.armor)?.id]?.element || null;

// Schadensfaktor einer Waffe mit Element elem gegen ein Monster.
export function elementMult(elem, monster) {
  if (!elem || !monster) return 1;
  if (monster.weak === elem) return CONFIG.elements.weakMult;
  if (monster.element === elem) return CONFIG.elements.resistMult;
  return 1;
}

// Faktor auf erlittenen Schaden: Rüstung im Element des Monsters schützt besser.
export const armorMult = (elem, monster) => (elem && monster?.element === elem ? 1 - CONFIG.elements.armorReduce : 1);

// 'weak' | 'resist' | null – für Hinweise in der Oberfläche.
export function matchup(elem, monster) {
  if (!elem || !monster) return null;
  if (monster.weak === elem) return 'weak';
  if (monster.element === elem) return 'resist';
  return null;
}
