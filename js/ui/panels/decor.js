// Dekorationen kaufen (stehen danach auf der Dorf-Oberfläche).
import { game } from '../../game.js';
import { DECOR } from '../../data/decor.js';
import { MATERIALS } from '../../data/items.js';
import { decorStatus, buyDecor, ownsDecor, decorBonusText } from '../../systems/decor.js';
import { h, btn, costView } from '../dom.js';
import { toast } from '../overlays.js';
import { confetti } from '../fx.js';

export function decorView() {
  return {
    id: 'decor',
    title: '🎨 Dorf schmücken',
    render: () => {
      const s = game.state;
      const owned = Object.keys(DECOR).filter((id) => ownsDecor(s, id)).length;
      return h('div', {},
        h('div', { class: 'small muted', style: { margin: '0 2px 10px' } },
          `Dekorationen stehen sichtbar auf der Oberfläche über dem Dorf und geben je einen kleinen Dauerbonus. Aufgestellt: ${owned}/${Object.keys(DECOR).length}.`),
        Object.entries(DECOR).map(([id, d]) => {
          const st = decorStatus(s, id);
          return h('div', { class: `card decor-card ${st.owned ? 'owned' : ''} ${st.locked ? 'locked-card' : ''}` },
            h('div', { class: 'row' },
              h('span', { class: 'decor-icon' }, d.icon),
              h('div', { class: 'grow' }, h('b', {}, d.name), h('div', { class: 'small muted' }, d.desc),
                h('div', { class: 'small', style: { color: 'var(--good)' } }, decorBonusText(id))),
              st.owned && h('span', { class: 'tag good' }, '✓ steht')),
            !st.owned && h('div', { class: 'small', style: { marginTop: '6px' } }, costView(s, d.cost),
              d.mats && h('span', { class: 'muted' }, ` + ${Object.entries(d.mats).map(([m, n]) => `${n}× ${MATERIALS[m].icon} ${MATERIALS[m].name}`).join(', ')}`)),
            !st.owned && h('div', { class: 'btn-row' }, btn(st.ok ? '🎨 Aufstellen' : st.reason, (e) => {
              const r = buyDecor(s, id);
              if (!r.ok) toast(r.reason, 'warn'); else confetti(e.clientX, e.clientY, 20);
            }, { disabled: !st.ok, cls: 'small' })));
        }));
    },
  };
}
