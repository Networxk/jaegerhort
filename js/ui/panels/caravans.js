// Karawanen: unterwegs, Routen, losschicken.
import { game } from '../../game.js';
import { CARAVANS } from '../../data/caravans.js';
import { CHESTS } from '../../data/chests.js';
import { caravanSlots, caravanStatus, caravanOpen, sendCaravan, caravanScale, caravanMatScale } from '../../systems/caravans.js';
import { h, btn, costView, fmt } from '../dom.js';
import { toast } from '../overlays.js';
import { confetti } from '../fx.js';
import { trail } from './common.js';

function rewardText(s, r) {
  const ms = caravanMatScale(s);
  switch (r.kind) {
    case 'coins': { const k = caravanScale(s); return `🪙 ${fmt(Math.round(r.min * k))}–${fmt(Math.round(r.max * k))}`; }
    case 'potions': return `🧪 ${r.n}`;
    case 'chest': return `${r.n}× ${CHESTS[r.id].icon} ${CHESTS[r.id].name}`;
    case 'mats': return `${Math.round(r.min * ms)}–${Math.round(r.max * ms)} Monster-Teile`;
    case 'urmats': return `${Math.round(r.min * ms)}–${Math.round(r.max * ms)} Urwesen-Teile`;
    case 'elixir': return `⚗️ ${r.n} Elixiere`;
    case 'rare': return `${r.n}× seltenes Teil`;
    case 'companion': return '🐾 Jungtier';
    default: return '';
  }
}

export function caravansView() {
  return {
    id: 'caravans',
    title: '🐫 Karawanen',
    render: () => {
      const s = game.state;
      const slots = caravanSlots(s);
      return h('div', {},
        h('div', { class: 'small muted', style: { margin: '0 2px 10px' } },
          `Gib Vorräte mit – nach einigen Stunden kommt Ware zurück, auch wenn die App zu ist. Ideal, bevor du länger weg bist. Gleichzeitig unterwegs: ${s.caravans.length}/${slots} (mehr über den Jägerrang).`),
        s.caravans.length > 0 && h('div', { class: 'section-title' }, 'Unterwegs'),
        s.caravans.map((car) => {
          const c = CARAVANS[car.id];
          return h('div', { class: 'card' },
            h('div', { class: 'row' }, h('span', { class: 'big-icon' }, c.icon),
              h('div', { class: 'grow' }, h('b', {}, c.name), h('div', { class: 'small muted' }, c.rewards.map((r) => rewardText(s, r)).join(' · '))),
              h('div', { class: 'center small' }, h('div', { class: 'muted' }, 'zurück in'), h('b', { dataset: { countdown: car.endsAt } }, ''))),
            trail(s.time, '🐫', c.icon, car.startedAt, car.endsAt));
        }),
        h('div', { class: 'section-title' }, 'Routen'),
        Object.entries(CARAVANS).map(([id, c]) => {
          const st = caravanStatus(s, id);
          const open = caravanOpen(s, id);
          return h('div', { class: `card ${open ? '' : 'locked-card'}` },
            h('div', { class: 'row' },
              h('span', { class: 'big-icon', style: { fontSize: '28px' } }, c.icon),
              h('div', { class: 'grow' }, h('b', {}, c.name), h('div', { class: 'small muted' }, c.desc)),
              h('span', { class: 'tag' }, `⏱ ${c.hours} h`)),
            h('div', { class: 'small', style: { marginTop: '6px' } }, h('span', { class: 'muted' }, 'Mitgeben: '), costView(s, c.cost)),
            h('div', { class: 'small', style: { marginTop: '2px' } }, h('span', { class: 'muted' }, 'Bringt: '), c.rewards.map((r) => rewardText(s, r)).join(' · ')),
            h('div', { class: 'btn-row' }, btn(st.ok ? `${c.icon} Losschicken` : st.reason, (e) => {
              const r = sendCaravan(s, id);
              if (!r.ok) toast(r.reason, 'warn'); else confetti(e.clientX, e.clientY, 12);
            }, { disabled: !st.ok, cls: 'small' })));
        }));
    },
  };
}
