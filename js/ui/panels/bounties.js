// Kopfgeldbrett: Reiter im Aufträge-Menü (Verträge, Wochen-Kopfgeld, Marken-Laden). Logik in systems/bounties.js.
import { game } from '../../game.js';
import { CONFIG } from '../../config.js';
import { MONSTERS } from '../../data/monsters.js';
import { CHESTS } from '../../data/chests.js';
import { BOUNTY_KINDS, WEEKLY_KINDS, BOUNTY_SHOP } from '../../data/bounties.js';
import {
  bountiesOpen, bountyState, bountySlots, marksOf, contractProgress, contractDone, contractText, claimContract, rerollContract, rerollCost,
  weeklyText, weeklyReward, claimWeekly, shopStatus, buyShop,
} from '../../systems/bounties.js';
import { weekEndsAt } from '../../systems/depth.js';
import { h, btn, bar, fmt } from '../dom.js';
import { pushView, toast } from '../overlays.js';
import { portraitEl } from '../portraits.js';
import { monsterPlanView } from './hunt.js';
import { rewardLabel } from './daily.js';
import { confetti } from '../fx.js';

const VARIANT_OF = { vet: true, master: 'master', legend: 'legend' };

function contractCard(s, c) {
  const m = MONSTERS[c.monsterId];
  const kind = BOUNTY_KINDS[c.kind];
  const p = contractProgress(s, c);
  const done = contractDone(s, c);
  return h('div', { class: `card bounty-card ${done ? 'card-ready' : ''}` },
    h('div', { class: 'row', style: { alignItems: 'flex-start' } },
      m ? portraitEl(c.monsterId, { veteran: VARIANT_OF[c.variant] || false, cls: 'bounty-portrait' }) : h('div', { class: 'bounty-icon' }, kind.icon),
      h('div', { class: 'grow' },
        h('div', { class: 'row' }, h('b', { class: 'grow' }, `${kind.icon} Steckbrief`),
          !done && h('span', { class: 'tiny muted' }, 'noch ', h('b', { dataset: { countdown: c.expiresAt } }, ''))),
        h('div', { class: 'small', style: { margin: '3px 0' } }, contractText(c)),
        h('div', { class: 'row wrap small' },
          h('span', { class: 'tag gold' }, `${fmt(c.coins)} 🪙`), h('span', { class: 'tag gold' }, `${c.marks} 🎖️`),
          c.chest && h('span', { class: 'tag gold' }, `${CHESTS[c.chest].icon} ${CHESTS[c.chest].name}`)))),
    h('div', { class: 'row small', style: { marginTop: '6px' } }, h('div', { class: 'grow' }, bar(p / c.n, done ? 'hp' : '')), h('span', {}, `${p}/${c.n}`)),
    h('div', { class: 'btn-row' },
      done
        ? btn('🎯 Kopfgeld kassieren', (e) => { const r = claimContract(s, c.uid); if (r.ok) confetti(e.clientX, e.clientY); else toast(r.reason, 'warn'); })
        : [
          m && btn('🏹 Jagd planen', () => pushView(monsterPlanView(c.monsterId, VARIANT_OF[c.variant] || null)), { cls: 'small' }),
          btn(`🔄 Tauschen (${fmt(rerollCost(s).coins)} 🪙)`, () => { const r = rerollContract(s, c.uid); if (!r.ok) toast(r.reason, 'warn'); }, { cls: 'secondary small' }),
        ]));
}

function weeklyCard(s) {
  const w = bountyState(s).weekly;
  if (!w) return null;
  const done = w.got >= w.n;
  return h('div', { class: `card bounty-weekly ${done && !w.claimed ? 'card-ready' : ''}` },
    h('div', { class: 'row' }, h('span', { class: 'big-icon' }, '📜'),
      h('div', { class: 'grow' }, h('b', {}, `Wochen-Kopfgeld ${WEEKLY_KINDS[w.kind].icon}`), h('div', { class: 'small' }, weeklyText(w))),
      h('div', { class: 'center tiny muted' }, 'neu in', h('div', {}, h('b', { dataset: { countdown: weekEndsAt(s) } }, '')))),
    h('div', { class: 'row small', style: { marginTop: '6px' } }, h('div', { class: 'grow' }, bar(Math.min(1, w.got / w.n), done ? 'hp' : '')), h('span', {}, `${Math.min(w.got, w.n)}/${w.n}`)),
    h('div', { class: 'small', style: { marginTop: '4px' } }, `Lohn: ${rewardLabel(s, weeklyReward(s, w), false)}`),
    w.claimed ? h('div', { class: 'tag good', style: { marginTop: '6px' } }, '✓ Abgeholt – nächste Woche gibt es ein neues')
      : done && h('div', { class: 'btn-row' }, btn('🏆 Wochen-Kopfgeld abholen', (e) => { const r = claimWeekly(s); if (r.ok) confetti(e.clientX, e.clientY); else toast(r.reason, 'warn'); })));
}

export function shopView() {
  return {
    id: 'bountyShop',
    title: '🎖️ Marken-Laden',
    render: () => {
      const s = game.state;
      return h('div', {},
        h('div', { class: 'card row' }, h('span', { class: 'big-icon' }, '🎖️'),
          h('div', { class: 'grow' }, h('b', {}, `${marksOf(s)} Jagdmarken`), h('div', { class: 'small muted' }, 'Marken gibt es für Kopfgelder, die Arena und manche Aufträge und Erfolge.'))),
        BOUNTY_SHOP.map((it) => {
          const st = shopStatus(s, it.id);
          return h('div', { class: `list-item ${st.owned ? 'perk-on' : ''}` },
            h('div', { class: 'avatar', style: { fontSize: '22px' } }, it.icon),
            h('div', { class: 'grow' }, h('b', {}, it.name), it.sub && h('div', { class: 'small muted' }, it.sub), it.once && !st.owned && h('div', { class: 'tiny gold-text' }, 'Einmalig')),
            st.owned ? h('span', { class: 'tag good' }, '✓') : btn(`${it.price} 🎖️`, () => { const r = buyShop(s, it.id); if (!r.ok) toast(r.reason, 'warn'); }, { cls: 'small', disabled: !st.ok }));
        }));
    },
  };
}

export function bountiesTab(s) {
  if (!bountiesOpen(s)) {
    return h('div', { class: 'card center' }, h('div', { class: 'big-icon' }, '🎯'), h('b', {}, 'Das Kopfgeldbrett ist noch leer'),
      h('div', { class: 'small muted' }, 'Sobald dein Dorf ein Monster der Stufe 3 erlegt hat, hängen hier Steckbriefe.'));
  }
  const b = bountyState(s);
  const open = bountySlots(s) - b.list.length;
  return h('div', {},
    h('div', { class: 'card row' }, h('span', { class: 'big-icon' }, '🎯'),
      h('div', { class: 'grow' }, h('b', {}, 'Kopfgeldbrett'),
        h('div', { class: 'small muted' }, `Steckbriefe mit Bedingungen – Lohn in Münzen und 🎖️ Jagdmarken. Alle ${CONFIG.bounty.newEveryHours} h kommt ein neuer (bis ${bountySlots(s)}), offene verfallen nach ${CONFIG.bounty.lastHours} h.`)),
      h('div', { class: 'center' }, h('div', { class: 'tiny muted' }, 'Marken'), h('b', { class: 'marks-count' }, marksOf(s)))),
    h('div', { class: 'btn-row' }, btn(`🎖️ Marken-Laden (${marksOf(s)})`, () => pushView(shopView()), { cls: 'secondary' })),
    weeklyCard(s),
    h('div', { class: 'section-title' }, `Steckbriefe (${b.list.length}/${bountySlots(s)})`),
    b.list.map((c) => contractCard(s, c)),
    open > 0 && h('div', { class: 'card small muted center' }, '📌 Nächster Steckbrief in ', h('b', { dataset: { countdown: Math.max(s.time, b.nextAt) } }, '')),
    h('div', { class: 'small muted', style: { margin: '6px 2px' } }, `Bisher ${b.done || 0} Kopfgelder erfüllt.`));
}
