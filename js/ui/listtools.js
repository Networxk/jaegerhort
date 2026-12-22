// Bausteine für lange Listen: Sortier- und Filterleisten, Reiter. Die Wahl merkt sich das Gerät
// (localStorage), nicht der Spielstand.
import { h } from './dom.js';
import { refreshSheet } from './overlays.js';

const KEY = 'jaegerhort-prefs';
let prefs = {};
try { prefs = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { prefs = {}; }

export const pref = (key, fallback) => prefs[key] ?? fallback;
export function setPref(key, value) {
  prefs[key] = value;
  try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* privater Modus */ }
}

// Waagerecht scrollbare Auswahl. options: [[id, Text], …]; key = Name der gemerkten Einstellung.
export function chipRow(key, options, fallback, { label = null, onPick } = {}) {
  let active = pref(key, fallback);
  if (!options.some(([id]) => id === active)) active = fallback;
  const row = h('div', { class: 'chips' }, options.map(([id, text]) => h('button', {
    class: `chip ${id === active ? 'active' : ''}`,
    onClick: () => { setPref(key, id); onPick?.(id); refreshSheet(); },
  }, text)));
  setTimeout(() => { const a = row.querySelector('.active'); if (a) row.scrollLeft = a.offsetLeft - row.clientWidth / 2 + a.offsetWidth / 2; }, 0);
  return label ? h('div', { class: 'chip-line' }, h('span', { class: 'chip-label' }, label), row) : row;
}

// Umschalter mit zwei bis vier Reitern
export function segRow(key, options, fallback, { cls = '' } = {}) {
  const active = pref(key, fallback);
  return h('div', { class: `seg ${cls}` }, options.map(([id, text]) => h('button', {
    class: id === active ? 'active' : '', onClick: () => { setPref(key, id); refreshSheet(); },
  }, text)));
}
