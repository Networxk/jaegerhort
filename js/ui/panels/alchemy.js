// Alchemie (ab Chronik-Kapitel 2): Elixiere brauen. Einsetzen in der Jagdplanung und beim Abstieg in die Tiefe.
import { game } from '../../game.js';
import { ELIXIRS, ELIXIR_CHAPTER } from '../../data/elixirs.js';
import { MATERIALS } from '../../data/items.js';
import { brewStatus, brewElixir, elixirCount, elixirsOpen } from '../../systems/elixirs.js';
import { h, btn, costView } from '../dom.js';
import { toast, refreshSheet } from '../overlays.js';
import { confetti } from '../fx.js';
import { matChip } from '../matsource.js';

export function alchemyView() {
  return {
    id: 'alchemy',
    title: '⚗️ Alchemie',
    render: () => {
      const s = game.state;
      if (!elixirsOpen(s)) return h('div', { class: 'card muted' }, `🔒 Die Alchemie öffnet mit Chronik-Kapitel ${ELIXIR_CHAPTER}.`);
      return h('div', {},
        h('div', { class: 'small muted', style: { margin: '0 2px 10px' } }, 'Elixiere wirken für eine Jagd, einen Bosskampf oder einen ganzen Abstieg in die Tiefe. Auswählen in der Jagdplanung bzw. im Tiefe-Reiter.'),
        Object.entries(ELIXIRS).map(([id, e]) => {
          const st = brewStatus(s, id);
          return h('div', { class: 'card elixir-card' },
            h('div', { class: 'row' },
              h('span', { class: 'big-icon' }, e.icon),
              h('div', { class: 'grow' }, h('b', {}, e.name), h('div', { class: 'small muted' }, e.desc)),
              h('span', { class: 'tag' }, `${elixirCount(s, id)}× im Lager`)),
            h('div', { class: 'small', style: { marginTop: '6px' } }, costView(s, e.cost)),
            h('div', { class: 'row wrap small', style: { marginTop: '4px' } }, Object.entries(e.mats).map(([m, n]) => matChip(s, m, n))),
            h('div', { class: 'btn-row' }, btn(st.ok ? '⚗️ Brauen' : st.reason, (ev) => {
              const r = brewElixir(s, id);
              if (!r.ok) toast(r.reason, 'warn'); else { confetti(ev.clientX, ev.clientY, 12); refreshSheet(); }
            }, { disabled: !st.ok, cls: 'small' })));
        }));
    },
  };
}

// Auswahl-Leiste für Elixiere (Jagdplanung, Tiefe). selected/onPick vom Aufrufer.
export function elixirPicker(s, selected, onPick) {
  if (!elixirsOpen(s)) return null;
  const have = Object.keys(ELIXIRS).filter((id) => elixirCount(s, id) > 0);
  if (!have.length && !selected) return h('div', { class: 'tiny muted', style: { marginTop: '4px' } }, '⚗️ Keine Elixiere – brauen unter 🏰 Zentrale → Dorf → Alchemie.');
  return h('div', { class: 'elixir-pick' },
    h('span', { class: 'small muted' }, '⚗️ Elixier:'),
    h('button', { class: `chip ${!selected ? 'active' : ''}`, onClick: () => onPick(null) }, 'keins'),
    have.map((id) => h('button', { class: `chip ${selected === id ? 'active' : ''}`, onClick: () => onPick(id) }, `${ELIXIRS[id].icon} ${elixirCount(s, id)}`)));
}
