// Lager: Ressourcen, Ausrüstung und Materialien.
import { game } from '../../game.js';
import { RESOURCES, RESOURCE_ORDER } from '../../data/resources.js';
import { GEAR, MATERIALS, SLOT_NAMES } from '../../data/items.js';
import { resourceCaps } from '../../systems/economy.js';
import { equippedBy, sellMat, surplusValue, sellSurplus } from '../../systems/inventory.js';
import { play } from '../sound.js';

const KEEP = 10; // so viele Stück je Material behält „Überschuss verkaufen“
import { h, btn, fmt } from '../dom.js';
import { openSheet, refreshSheet, toast, pushView } from '../overlays.js';
import { gearStatsText } from './common.js';
import { CHESTS } from '../../data/chests.js';
import { chestCount, totalChests } from '../../systems/chests.js';
import { openChestUI } from './daily.js';
import { gearView } from './gear.js';
import { traderTab } from './trader.js';
import { gearName, gearPower, gearPlus } from '../../systems/gear.js';

let tab = 'gear';

export function openInventorySheet() {
  if (totalChests(game.state)) tab = 'chests';
  openSheet({
    id: 'inventory',
    title: '🎒 Lager',
    render: () => {
      const s = game.state;
      const caps = resourceCaps(s);
      const seg = h('div', { class: 'seg' },
        [['chests', `Kisten${totalChests(s) ? ` (${totalChests(s)})` : ''}`], ['gear', 'Ausrüstung'], ['mats', 'Material'], ['res', 'Vorräte'], ['trader', '🛒']].map(([id, label]) =>
          h('button', { class: tab === id ? 'active' : '', onClick: () => { tab = id; refreshSheet(); } }, label)));

      let content;
      if (tab === 'trader') {
        content = traderTab(s);
      } else if (tab === 'chests') {
        content = h('div', {},
          Object.entries(CHESTS).map(([id, c]) => {
            const n = chestCount(s, id);
            return h('div', { class: `list-item ${n ? '' : 'disabled'}` },
              h('div', { class: 'avatar' }, c.icon),
              h('div', { class: 'grow' }, h('b', {}, `${c.name} ×${n}`), h('div', { class: 'small muted' }, c.desc)),
              btn('Öffnen', () => openChestUI(id), { disabled: !n, cls: 'small' }));
          }),
          h('div', { class: 'small muted', style: { marginTop: '8px' } }, 'Kisten gibt es beim täglichen Login-Bonus und für erledigte Tagesmissionen.'));
      } else if (tab === 'res') {
        content = RESOURCE_ORDER.map((res) => h('div', { class: 'list-item' },
          h('div', { class: 'avatar' }, RESOURCES[res].icon),
          h('b', { class: 'grow' }, RESOURCES[res].name),
          h('span', {}, `${fmt(s.resources[res])}${caps[res] ? ` / ${fmt(caps[res])}` : ''}`)));
      } else if (tab === 'mats') {
        const mats = Object.entries(s.inventory.mats).sort((a, b) => MATERIALS[a[0]].rarity - MATERIALS[b[0]].rarity);
        const sold = (r) => { if (r.ok) { play('coin'); toast(`+${r.value} 🪙`); } else toast(r.reason, 'warn'); };
        const surplus = surplusValue(s, KEEP);
        content = mats.length ? [
          h('div', { class: 'card row' },
            h('div', { class: 'grow' }, h('b', {}, '💰 Überschuss verkaufen'),
              h('div', { class: 'small muted' }, `Behält je ${KEEP} Stück für Schmiede und Verbessern. Seltenes (gelb) wird nie verkauft.`)),
            btn(surplus ? `+${fmt(surplus)} 🪙` : 'Nichts', () => {
              if (confirm(`Überschüssige Materialien für ${surplus} Münzen verkaufen? Je ${KEEP} Stück bleiben im Lager.`)) sold(sellSurplus(s, KEEP));
            }, { cls: 'small', disabled: !surplus })),
          mats.map(([id, n]) => {
            const m = MATERIALS[id];
            return h('div', { class: 'list-item' },
              h('div', { class: 'avatar' }, m.icon),
              h('div', { class: 'grow' }, h('b', { class: `rar-${m.rarity}` }, m.name), h('div', { class: 'small muted' }, `${n}× · je ${m.value} 🪙`)),
              h('div', { class: 'row', style: { gap: '4px' } },
                btn('1', () => sold(sellMat(s, id, 1)), { cls: 'secondary small' }),
                n > 1 && btn(`Alle (${n})`, () => { if (confirm(`${n}× ${m.name} für ${n * m.value} Münzen verkaufen?`)) sold(sellMat(s, id, n)); }, { cls: 'secondary small' })));
          })] : h('div', { class: 'card muted' }, 'Noch keine Materialien. Geh auf die Jagd!');
      } else {
        const gear = [...s.inventory.gear].sort((a, b) => GEAR[a.id].slot.localeCompare(GEAR[b.id].slot) || gearPower(b) - gearPower(a));
        content = gear.length ? gear.map((g) => {
          const owner = equippedBy(s, g.uid);
          return h('button', { class: 'list-item', onClick: () => pushView(gearView(g.uid)) },
            h('div', { class: `avatar plus-${gearPlus(g)}` }, GEAR[g.id].icon),
            h('div', { class: 'grow' }, h('b', {}, gearName(g)),
              h('div', { class: 'small muted' }, `${SLOT_NAMES[GEAR[g.id].slot]} · ${gearStatsText(g)}`)),
            owner ? h('span', { class: 'tag good' }, `${owner.avatar} ${owner.name}`) : h('span', { class: 'muted' }, '🔨 ›'));
        }) : h('div', { class: 'card muted' }, 'Keine Ausrüstung vorhanden.');
        if (gear.length) content = [h('div', { class: 'small muted', style: { margin: '0 2px 8px' } }, 'Antippen zum Verbessern (+1 bis +5) oder Verkaufen.'), content];
      }
      return h('div', {}, seg, content);
    },
  });
}
