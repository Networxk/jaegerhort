// Wiederverwendbare Bausteine für die Panels.
import { STATS, STAT_ORDER } from '../../data/resources.js';
import { GEAR, MATERIALS } from '../../data/items.js';
import { maxHp, statValue, hunterStatus, gearOf } from '../../systems/hunters.js';
import { matCount } from '../../systems/inventory.js';
import { h, bar } from '../dom.js';
import { COMPANIONS } from '../../data/companions.js';
import { companionOf } from '../../systems/companions.js';
import { gearAtk, gearDef, gearName } from '../../systems/gear.js';
import { ELEMENTS } from '../../data/elements.js';
import { SPECS } from '../../data/specs.js';
import { canChooseSpec } from '../../systems/specs.js';
import { figureEl } from '../figures.js';
import { matChip } from '../matsource.js';

export function statsMini(state, hunter, highlight) {
  return h('div', { class: 'stats-mini' }, STAT_ORDER.map((s) =>
    h('span', { class: s === highlight ? 'hi' : '' }, `${STATS[s].short} `, h('b', {}, statValue(state, hunter, s)))));
}

// Zeile für einen Jäger. opts: { onClick, right, highlight, selected, extra, showStatus }
export function hunterRow(state, hunter, opts = {}) {
  const status = hunterStatus(state, hunter);
  const tag = opts.showStatus !== false && h('span', {
    class: `tag ${status.key === 'down' ? 'bad' : ['hunting', 'exploring'].includes(status.key) ? 'gold' : status.key === 'idle' ? '' : 'good'}`,
  }, status.text);
  const pet = companionOf(state, hunter);
  const inner = [
    h('div', { class: 'avatar' }, figureEl(hunter, state), pet && h('i', { class: 'pet-badge' }, COMPANIONS[pet.id].icon)),
    h('div', { class: 'grow' },
      h('div', { class: 'row' }, h('b', { class: 'ellipsis' }, hunter.name),
        h('span', { class: 'muted small' }, `Stf. ${hunter.level}`),
        hunter.hero && h('span', { class: 'tag gold tiny-tag' }, '🌟 Held'),
        hunter.spec && h('span', { class: 'spec-icon', title: SPECS[hunter.spec]?.name }, SPECS[hunter.spec]?.icon),
        canChooseSpec(hunter) && h('span', { class: 'tag gold tiny-tag' }, '✨ Spez.'),
        tag),
      statsMini(state, hunter, opts.highlight),
      h('div', { class: 'bar hp', dataset: { hp: hunter.uid }, style: { marginTop: '4px' } },
        h('i', { style: { width: `${Math.round((hunter.hp / maxHp(state, hunter)) * 100)}%` } })),
      opts.extra || null),
    opts.right || null,
  ];
  const cls = `list-item ${opts.selected ? 'selected' : ''} ${opts.disabled ? 'disabled' : ''}`;
  return opts.onClick
    ? h('button', { class: cls, onClick: opts.onClick }, inner)
    : h('div', { class: cls }, inner);
}

// Werte eines Ausrüstungsteils. Nimmt eine Rezept-ID (Grundwerte) oder ein Teil aus dem Lager (mit +n).
export function gearStatsText(idOrGear) {
  const item = typeof idOrGear === 'string' ? { id: idOrGear } : idOrGear;
  const g = GEAR[item.id];
  const elem = g.element ? ` ${ELEMENTS[g.element].icon} ${ELEMENTS[g.element].name}` : '';
  const main = (g.slot === 'weapon' ? `⚔️ ${gearAtk(item)}` : `🛡️ ${gearDef(item)}`) + elem;
  const bonus = Object.entries(g.bonus || {}).map(([s, v]) => `${STATS[s].short} +${v}`).join(' · ');
  return bonus ? `${main} · ${bonus}` : main;
}

export function gearLine(state, hunter, slot) {
  const g = gearOf(state, hunter[slot]);
  return g ? `${GEAR[g.id].icon} ${gearName(g)}` : '—';
}

export function matsView(state, mats = {}) {
  const entries = Object.entries(mats);
  if (!entries.length) return null;
  // Antippen zeigt, welches Monster das Material liefert (Legende)
  return h('div', { class: 'row wrap small', style: { marginTop: '4px' } }, entries.map(([id, n]) => matChip(state, id, n)));
}

// Wegleiste: Jäger laufen von zu Hause zum Ziel (back = auf dem Heimweg). Wird live über data-span bewegt.
export function trail(now, walkers, goal, start, end, { back = false } = {}) {
  const p = Math.max(0, Math.min(1, (now - start) / Math.max(1, end - start)));
  return h('div', { class: `trail ${back ? 'back' : ''}`, dataset: { span: `${start},${end}` }, style: { '--p': p.toFixed(4) } },
    h('span', { class: 'trail-home' }, '🏡'),
    h('i', { class: 'trail-line' }, h('i', { class: 'trail-fill' })),
    h('span', { class: 'trail-goal' }, goal),
    h('span', { class: 'trail-walker' }, h('span', { class: 'trail-step' }, walkers)));
}

export function progressBlock(label, pct, attrs = {}) {
  return h('div', { style: { margin: '6px 0' } },
    h('div', { class: 'row small muted' }, label),
    bar(pct, 'thick', attrs));
}
