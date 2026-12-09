// Fahrender Händler: Tagesangebote, Kaufen, neue Ware.
import { game } from '../../game.js';
import { TRADER_NAME, TRADER_LINES } from '../../data/trader.js';
import { traderAvailable, traderState, buyOffer, buyStatus, refreshOffers, refreshCost, offerInfo, costLabel } from '../../systems/trader.js';
import { currentSeason } from '../../systems/bonuses.js';
import { nextMidnight } from '../../systems/daily.js';
import { h, btn, fmt } from '../dom.js';
import { openSheet, toast } from '../overlays.js';
import { confetti } from '../fx.js';
import { play } from '../sound.js';

const line = (s) => TRADER_LINES[(traderState(s).refreshes + new Date(s.time).getDate()) % TRADER_LINES.length];

export function traderTab(s) {
  if (!traderAvailable(s)) {
    return h('div', { class: 'card center' },
      h('div', { class: 'big-icon' }, '🛒'),
      h('p', { class: 'small' }, 'Fahrende Händler halten nur in Dörfern mit Handelsposten. Baue einen ⚖️ Handelsposten, dann kommt jeden Tag neue Ware.'));
  }
  const t = traderState(s);
  t.seen = true;
  return h('div', {},
    h('div', { class: 'card trader-hero' },
      h('div', { class: 'trader-face' }, '🧕'),
      h('div', { class: 'grow' },
        h('b', {}, TRADER_NAME),
        h('div', { class: 'speech small' }, `„${line(s)}“`),
        h('div', { class: 'small muted', style: { marginTop: '4px' } }, 'Neue Ware in ', h('b', { dataset: { countdown: nextMidnight(s.time) } }, '')))),
    currentSeason(s)?.id === 'haendlerfest' && h('div', { class: 'card season-note small' }, '🎪 Händlerfest: mehr Waren und alles 25 % günstiger!'),
    t.offers.map((o, i) => {
      const info = offerInfo(o);
      const st = buyStatus(s, i);
      return h('div', { class: `card offer ${o.sold ? 'sold' : ''} ${o.swap ? 'swap' : ''}` },
        h('div', { class: 'row' },
          h('span', { class: 'offer-icon' }, info.icon),
          h('div', { class: 'grow' },
            h('b', { class: info.rarity ? `rar-${info.rarity}` : '' }, info.name),
            h('div', { class: 'small muted' }, info.text)),
          o.sold
            ? h('span', { class: 'tag good' }, 'gekauft')
            : btn(costLabel(o), (e) => {
              const r = buyOffer(s, i);
              if (!r.ok) { toast(r.reason, 'warn'); return; }
              play('coin');
              confetti(e.clientX, e.clientY, 14);
            }, { cls: 'small', disabled: !st.ok, title: st.reason })),
        !o.sold && !st.ok && !['Zu wenig Münzen', 'Zu wenig Vorräte', 'Material fehlt'].includes(st.reason) && h('div', { class: 'small muted', style: { marginTop: '4px' } }, st.reason));
    }),
    h('div', { class: 'btn-row' }, btn(`🔄 Neue Ware holen (${fmt(refreshCost(s))} 🪙)`, () => {
      const r = refreshOffers(s);
      if (!r.ok) toast(r.reason, 'warn');
    }, { cls: 'secondary', disabled: s.resources.coins < refreshCost(s) })));
}

export function openTraderSheet() {
  openSheet({ id: 'trader', title: '🛒 Fahrender Händler', render: () => traderTab(game.state) });
}
