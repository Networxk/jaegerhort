// Ausrüstungsteil im Detail: Werte, Verbessern (+1 … +5), Verkaufen.
import { game } from '../../game.js';
import { CONFIG } from '../../config.js';
import { GEAR, SLOT_NAMES } from '../../data/items.js';
import { equippedBy, gearValue, sellGear } from '../../systems/inventory.js';
import { upgradeCost, upgradeGearStatus, upgradeGear, gearAtk, gearDef, gearName, gearPlus, bestForgeLevel } from '../../systems/gear.js';
import { h, btn, costView } from '../dom.js';
import { popView, toast } from '../overlays.js';
import { bump, confetti } from '../fx.js';
import { play } from '../sound.js';
import { gearStatsText, matsView } from './common.js';

const stars = (plus) => '★'.repeat(plus) + '☆'.repeat(CONFIG.gearUpgrade.maxPlus - plus);

export function gearView(uid) {
  return {
    id: 'gear',
    title: () => { const g = game.state.inventory.gear.find((x) => x.uid === uid); return g ? `${GEAR[g.id].icon} ${gearName(g)}` : ''; },
    render: () => {
      const s = game.state;
      const g = s.inventory.gear.find((x) => x.uid === uid);
      if (!g) return null;
      const def = GEAR[g.id];
      const owner = equippedBy(s, g.uid);
      const plus = gearPlus(g);
      const next = upgradeCost(g, s);
      const status = upgradeGearStatus(s, g);
      const isWeapon = def.slot === 'weapon';
      const now = isWeapon ? gearAtk(g) : gearDef(g);
      const after = next && (isWeapon ? gearAtk(g, next.target) : gearDef(g, next.target));
      const icon = h('div', { class: 'gear-big' }, def.icon);

      return h('div', {},
        h('div', { class: `card gear-hero plus-${plus}` },
          icon,
          h('div', { class: 'gear-stars' }, stars(plus)),
          h('div', { class: 'center small muted' }, `${SLOT_NAMES[def.slot]} · ${gearStatsText(g)}`),
          owner && h('div', { class: 'center', style: { marginTop: '6px' } }, h('span', { class: 'tag good' }, `getragen von ${owner.avatar} ${owner.name}`))),

        h('div', { class: 'section-title' }, '🔨 Verbessern'),
        next
          ? h('div', { class: 'card' },
            h('div', { class: 'row' },
              h('b', { class: 'grow' }, `Stufe +${next.target}`),
              h('span', { class: 'upgrade-arrow' }, `${isWeapon ? '⚔️' : '🛡️'} ${now} → `, h('b', { class: 'up' }, after))),
            h('div', { class: 'small muted', style: { marginTop: '6px' } }, 'Kosten'),
            costView(s, next.cost),
            matsView(s, next.mats),
            h('div', { class: 'small muted', style: { marginTop: '6px' } },
              `Braucht Schmiede Stufe ${next.forgeLevel}${bestForgeLevel(s) ? ` (deine: Stufe ${bestForgeLevel(s)})` : ' – noch keine gebaut'}`),
            h('div', { class: 'btn-row' }, btn(status.ok ? `🔨 Auf +${next.target} verbessern` : status.reason, () => {
              const r = upgradeGear(s, uid);
              if (!r.ok) { toast(r.reason, 'warn'); return; }
              play('forge');
              const rect = icon.getBoundingClientRect();
              confetti(rect.left + rect.width / 2, rect.top + rect.height / 2, 22);
              setTimeout(() => bump(document.querySelector('.gear-big'), 'forged'), 20);
            }, { disabled: !status.ok })))
          : h('div', { class: 'card center' }, '✨ Höchste Stufe erreicht – ein Meisterstück!'),

        h('div', { class: 'small muted', style: { margin: '6px 2px 0' } },
          `Jede Stufe bringt +${Math.round(CONFIG.gearUpgrade.statPerPlus * 100)} % ${isWeapon ? 'Angriff' : 'Schutz'}. Ab +${CONFIG.gearUpgrade.rareFrom} braucht es ein seltenes Material.`),

        !owner && h('div', { class: 'btn-row', style: { marginTop: '14px' } }, btn(`Verkaufen (${gearValue(g.id, plus)} 🪙)`, () => {
          if (!confirm(`${gearName(g)} für ${gearValue(g.id, plus)} Münzen verkaufen?`)) return;
          const r = sellGear(s, uid);
          if (r.ok) popView(); else toast(r.reason, 'warn');
        }, { cls: 'secondary' })));
    },
  };
}
