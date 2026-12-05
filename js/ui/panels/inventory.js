// Lager: Ressourcen, Ausrüstung und Materialien.
import { game } from '../../game.js';
import { RESOURCES, RESOURCE_ORDER } from '../../data/resources.js';
import { GEAR, MATERIALS, SLOT_NAMES } from '../../data/items.js';
import { resourceCaps } from '../../systems/economy.js';
import { equippedBy, gearValue, sellGear, sellMat } from '../../systems/inventory.js';
import { h, btn, fmt } from '../dom.js';
import { openSheet, refreshSheet, toast } from '../overlays.js';
import { gearStatsText } from './common.js';

let tab = 'gear';

export function openInventorySheet() {
  openSheet({
    id: 'inventory',
    title: '🎒 Lager',
    render: () => {
      const s = game.state;
      const caps = resourceCaps(s);
      const seg = h('div', { class: 'seg' },
        [['gear', 'Ausrüstung'], ['mats', 'Materialien'], ['res', 'Vorräte']].map(([id, label]) =>
          h('button', { class: tab === id ? 'active' : '', onClick: () => { tab = id; refreshSheet(); } }, label)));

      let content;
      if (tab === 'res') {
        content = RESOURCE_ORDER.map((res) => h('div', { class: 'list-item' },
          h('div', { class: 'avatar' }, RESOURCES[res].icon),
          h('b', { class: 'grow' }, RESOURCES[res].name),
          h('span', {}, `${fmt(s.resources[res])}${caps[res] ? ` / ${fmt(caps[res])}` : ''}`)));
      } else if (tab === 'mats') {
        const mats = Object.entries(s.inventory.mats).sort((a, b) => MATERIALS[a[0]].rarity - MATERIALS[b[0]].rarity);
        content = mats.length ? mats.map(([id, n]) => {
          const m = MATERIALS[id];
          return h('div', { class: 'list-item' },
            h('div', { class: 'avatar' }, m.icon),
            h('div', { class: 'grow' }, h('b', { class: `rar-${m.rarity}` }, m.name), h('div', { class: 'small muted' }, `${n}× · je ${m.value} 🪙`)),
            btn('Verkaufen', () => { const r = sellMat(s, id, 1); if (r.ok) toast(`+${r.value} 🪙`); }, { cls: 'secondary small' }));
        }) : h('div', { class: 'card muted' }, 'Noch keine Materialien. Geh auf die Jagd!');
      } else {
        const gear = [...s.inventory.gear].sort((a, b) => GEAR[a.id].slot.localeCompare(GEAR[b.id].slot) || (GEAR[b.id].atk || GEAR[b.id].def) - (GEAR[a.id].atk || GEAR[a.id].def));
        content = gear.length ? gear.map((g) => {
          const owner = equippedBy(s, g.uid);
          return h('div', { class: 'list-item' },
            h('div', { class: 'avatar' }, GEAR[g.id].icon),
            h('div', { class: 'grow' }, h('b', {}, GEAR[g.id].name),
              h('div', { class: 'small muted' }, `${SLOT_NAMES[GEAR[g.id].slot]} · ${gearStatsText(g.id)}`)),
            owner
              ? h('span', { class: 'tag good' }, `${owner.avatar} ${owner.name}`)
              : btn(`${gearValue(g.id)} 🪙`, () => {
                if (confirm(`${GEAR[g.id].name} für ${gearValue(g.id)} Münzen verkaufen?`)) { const r = sellGear(s, g.uid); if (!r.ok) toast(r.reason, 'warn'); }
              }, { cls: 'secondary small' }));
        }) : h('div', { class: 'card muted' }, 'Keine Ausrüstung vorhanden.');
      }
      return h('div', {}, seg, content);
    },
  });
}
