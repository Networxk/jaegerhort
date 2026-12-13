// Bau-Auswahl für einen leeren Bauplatz.
import { game } from '../../game.js';
import { ROOMS, BUILDABLE } from '../../data/rooms.js';
import { STATS } from '../../data/resources.js';
import { buildStatus, buildRoom } from '../../systems/rooms.js';
import { roomAt } from '../../core/state.js';
import { h, costView } from '../dom.js';
import { matsView } from './common.js';
import { openSheet, closeSheet, toast } from '../overlays.js';

export function openBuildSheet(floor, slot) {
  openSheet({
    id: 'build',
    title: `🏗️ Bauen – Ebene ${floor}`,
    render: () => {
      const s = game.state;
      const left = roomAt(s, floor, slot - 1);
      const right = roomAt(s, floor, slot + 1);
      const items = BUILDABLE.map((type) => {
        const def = ROOMS[type];
        const st = buildStatus(s, type);
        const mergesWith = [left, right].some((n) => n && n.type === type && n.level === 1 && def.mergeable);
        return h('button', {
          class: `list-item ${st.ok ? '' : 'disabled'}`,
          onClick: () => {
            const r = buildRoom(game.state, type, floor, slot);
            if (r.ok) closeSheet(); else toast(r.reason, 'warn');
          },
        },
        h('div', { class: 'avatar' }, def.icon),
        h('div', { class: 'grow' },
          h('div', { class: 'row' }, h('b', {}, def.name),
            def.stat && h('span', { class: 'tag' }, `${STATS[def.stat].icon} ${STATS[def.stat].short}`),
            mergesWith && h('span', { class: 'tag good' }, 'verschmilzt')),
          h('div', { class: 'small muted' }, def.desc),
          h('div', { style: { marginTop: '4px' } }, st.locked ? h('span', { class: 'tag bad' }, `🔒 ${st.reason}`) : costView(s, st.cost)),
          !st.locked && def.matCost && matsView(s, def.matCost)));
      });
      return h('div', {},
        h('div', { class: 'small muted', style: { marginBottom: '8px' } }, 'Gleiche Räume nebeneinander verschmelzen zu einem größeren Raum mit mehr Plätzen.'),
        items);
    },
  });
}
