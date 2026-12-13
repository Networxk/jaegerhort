// Runen einsetzen und ihre Boni berechnen. Eine neue Rune ersetzt die alte (die alte zerfällt).
// Bewusst ohne Abhängigkeit zu hunters.js (die nutzt runeBonus).
import { RUNES, RUNE_GRADES, RUNE_CHAPTER, runeCost } from '../data/runes.js';
import { MATERIALS, GEAR } from '../data/items.js';
import { canAfford, pay } from './economy.js';
import { chapterOpen } from './chapteropen.js';
import { emit } from '../core/bus.js';
import { bonus } from './bonuses.js';

export const runesOpen = (state) => chapterOpen(state, RUNE_CHAPTER);
// Runenschmiede: billiger, ab Stufe 3 Grad IV
export const maxRuneGrade = (state) => RUNE_GRADES + Math.floor(bonus(state, 'runeGrade'));
export function runeCostFor(state, grade) {
  const c = runeCost(grade);
  const d = Math.min(0.6, bonus(state, 'runeDiscount'));
  if (!d) return c;
  return {
    cost: Object.fromEntries(Object.entries(c.cost).map(([k, v]) => [k, Math.round(v * (1 - d))])),
    mats: Object.fromEntries(Object.entries(c.mats).map(([k, v]) => [k, Math.max(1, Math.ceil(v * (1 - d)))])),
  };
}
export const parseRune = (r) => { if (!r) return null; const [type, g] = r.split('_'); return RUNES[type] ? { type, grade: Number(g) || 1, def: RUNES[type] } : null; };
export const gradeLabel = (g) => ['', 'I', 'II', 'III', 'IV'][g] || String(g);
export const runeLabel = (r) => { const p = parseRune(r); return p ? `${p.def.icon} ${p.def.name} ${gradeLabel(p.grade)}` : ''; };
export const runeValue = (r) => { const p = parseRune(r); return p ? p.def.per * p.grade : 0; };

// Bonus eines Jägers aus den Runen seiner Waffe und Rüstung für einen Wert (atk, def, hp, loot)
export function runeBonus(state, h, key) {
  let sum = 0;
  for (const slot of ['weapon', 'armor']) {
    const g = h?.[slot] && state.inventory.gear.find((x) => x.uid === h[slot]);
    const p = g && parseRune(g.rune);
    if (p && p.def.key === key) sum += p.def.per * p.grade;
  }
  return sum;
}

export function runeStatus(state, g, type, grade) {
  if (!runesOpen(state)) return { ok: false, reason: `Ab Chronik-Kapitel ${RUNE_CHAPTER}` };
  if (!g || !GEAR[g.id]) return { ok: false, reason: 'Nicht gefunden' };
  if (!RUNES[type] || grade < 1 || grade > RUNE_GRADES + 1) return { ok: false, reason: 'Unbekannte Rune' };
  if (grade > maxRuneGrade(state)) return { ok: false, reason: 'Grad IV: Runenschmiede Stufe 3' };
  if (g.rune === `${type}_${grade}`) return { ok: false, reason: 'Schon eingesetzt' };
  const c = runeCostFor(state, grade);
  if (!canAfford(state, c.cost)) return { ok: false, reason: 'Zu wenig Münzen' };
  const miss = Object.entries(c.mats).find(([m, n]) => (state.inventory.mats[m] || 0) < n);
  if (miss) return { ok: false, reason: `${MATERIALS[miss[0]]?.name} fehlt` };
  return { ok: true, cost: c };
}

export function socketRune(state, gearUid, type, grade) {
  const g = state.inventory.gear.find((x) => x.uid === gearUid);
  const st = runeStatus(state, g, type, grade);
  if (!st.ok) return st;
  pay(state, st.cost.cost);
  for (const [m, n] of Object.entries(st.cost.mats)) { state.inventory.mats[m] -= n; if (state.inventory.mats[m] <= 0) delete state.inventory.mats[m]; }
  g.rune = `${type}_${grade}`;
  state.stats.runesSocketed = (state.stats.runesSocketed || 0) + 1;
  emit('toast', { text: `✨ ${runeLabel(g.rune)} eingesetzt.` });
  emit('structure');
  return { ok: true };
}
