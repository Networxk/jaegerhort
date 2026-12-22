// Jahresfest: Geschenke öffnen, Vorschau auf den Festbegleiter, Schnee und Blüten über dem Dorf.
import { game } from '../../game.js';
import { COMPANIONS } from '../../data/companions.js';
import { DECOR } from '../../data/decor.js';
import { FESTIVALS, nextFestival } from '../../data/festivals.js';
import { festivalInfo, openGift } from '../../systems/festival.js';
import { bonusLines } from '../../systems/companions.js';
import { h, btn } from '../dom.js';
import { openSheet, pushView, refreshSheet, showModal, toast } from '../overlays.js';
import { confetti } from '../fx.js';
import { play } from '../sound.js';
import { rewardLabel } from './daily.js';
import { registerTile, registerRun } from '../hubparts.js';

export function festivalView() {
  return {
    id: 'festival',
    title: () => { const x = festivalInfo(game.state); return x ? `${x.def.icon} ${x.def.name}` : '🎉 Jahresfeste'; },
    render: () => {
      const s = game.state;
      const x = festivalInfo(s);
      const next = nextFestival(s.time);
      const pet = x && COMPANIONS[x.def.companion]; const deco = x && DECOR[x.def.decor];
      return h('div', {},
        x && h('div', { class: `card fest-hero fest-${x.id}` },
          h('div', { class: 'fest-spot-big' }, x.def.spot),
          h('p', { class: 'small', style: { margin: '4px 0' } }, x.def.desc),
          h('div', { class: 'row small' }, h('span', { class: 'tag gold' }, x.def.bonusText), h('span', { class: 'right muted' }, 'endet in ', h('b', { dataset: { countdown: x.endsAt } }, '')))),
        x && h('div', { class: 'section-title' }, x.complete ? 'Alle Geschenke geöffnet!' : `Geschenke (${x.opened}/${x.total})`),
        x && h('div', { class: 'fest-grid' }, x.def.gifts.map((g, i) => {
          const state = i < x.opened ? 'done' : i === x.opened && x.ready ? 'ready' : '';
          const grand = i === x.total - 1;
          return h('button', { class: `fest-gift ${state} ${grand ? 'grand' : ''}`, onClick: () => { if (state === 'ready') unwrap(); else toast(i < x.opened ? 'Schon ausgepackt.' : `Geschenk ${i + 1}: ${rewardLabel(s, g)}`); } },
            h('span', { class: 'n' }, i + 1), h('span', { class: 'i' }, i < x.opened ? '✔️' : grand ? pet.icon : '🎁'));
        })),
        x && h('div', { class: 'btn-row' }, x.ready
          ? btn(x.complete ? '🎁 Heutige Kleinigkeit abholen' : `🎁 Geschenk ${x.opened + 1} öffnen`, () => unwrap(), { cls: 'block' })
          : h('div', { class: 'card small center muted', style: { flex: 1, margin: 0 } }, 'Das nächste Geschenk liegt in ', h('b', { dataset: { countdown: x.nextAt } }, ''), ' bereit.')),
        x && h('div', { class: 'card fest-pet' },
          h('div', { class: 'row' }, h('span', { class: 'season-icon' }, pet.icon),
            h('div', { class: 'grow' }, h('b', {}, `Geschenk ${x.total}: ${pet.name}`), h('div', { class: 'small muted' }, pet.desc))),
          h('div', { class: 'row wrap small', style: { marginTop: '6px' } }, bonusLines(x.def.companion, 1).map((l) => h('span', { class: 'tag good' }, l)), h('span', { class: 'tag gold' }, `dazu ${deco.icon} ${deco.name}`))),
        next && h('div', { class: 'section-title' }, 'Als Nächstes'),
        next && h('div', { class: 'card row' }, h('span', { class: 'big-icon' }, next.def.icon),
          h('div', { class: 'grow' }, h('b', {}, next.def.name), h('div', { class: 'small muted' }, `${COMPANIONS[next.def.companion].icon} ${COMPANIONS[next.def.companion].name} · ${DECOR[next.def.decor].icon} ${DECOR[next.def.decor].name}`)),
          h('div', { class: 'small center' }, h('div', { class: 'muted' }, 'in'), h('b', {}, `${Math.ceil((next.startsAt - s.time) / 864e5)} Tagen`))),
        h('div', { class: 'small muted center', style: { marginTop: '8px' } }, `Vier Feste im Jahr: ${Object.values(FESTIVALS).map((f) => `${f.icon} ${f.name}`).join(' · ')}`));
    },
  };
}

function unwrap() {
  const r = openGift(game.state);
  if (!r.ok) { toast(r.reason, 'warn'); return; }
  play('chest');
  const x = festivalInfo(game.state);
  showModal({
    icon: r.grand ? COMPANIONS[x.def.companion].icon : '🎁', iconClass: 'chest-open',
    title: r.grand ? 'Das große Festgeschenk!' : r.number > x.total ? 'Eine Kleinigkeit' : `Geschenk ${r.number}`,
    text: r.grand ? `${COMPANIONS[x.def.companion].name} gibt es nur zum ${x.def.name}.` : '',
    body: h('div', { class: 'loot-list' }, r.log.map((l) => h('div', { class: `loot ${r.grand ? 'loot-rare' : ''}` }, l))),
    onShow: () => setTimeout(() => confetti(window.innerWidth / 2, window.innerHeight * 0.3, r.grand ? 70 : 34), 350),
    actions: [{ label: r.grand ? 'Wunderbar!' : 'Danke!' }],
  });
  refreshSheet();
}

export function showFestivalStart({ id }) {
  const f = FESTIVALS[id];
  showModal({
    icon: f.spot, iconClass: 'arrive', title: `${f.name} im Jägerhort!`, text: f.desc,
    body: h('div', { class: 'loot-list' }, h('div', { class: 'loot' }, `🎁 Jeden Tag ein Geschenk`), h('div', { class: 'loot loot-rare' }, `${COMPANIONS[f.companion].icon} Zehntes Geschenk: ${COMPANIONS[f.companion].name}`), h('div', { class: 'loot' }, f.bonusText)),
    onShow: () => play('achievement'),
    actions: [{ label: '🎁 Erstes Geschenk ansehen', onClick: () => openSheet(festivalView()) }, { label: 'Später', cls: 'secondary' }],
  });
}

// Schneeflocken, Blüten, Glühwürmchen oder Laub über der Oberfläche (ui/village.js)
const LOOK = { snow: ['❄', 26], petals: ['🌸', 12], fireflies: ['', 16], leaves: ['🍂', 11] };
export function festivalSky(id) {
  const [glyph, n] = LOOK[FESTIVALS[id].particles];
  return h('div', { class: `fest-sky p-${FESTIVALS[id].particles}` }, Array.from({ length: n }, (_, i) => h('i', {
    style: { left: `${(i * 37 + 11) % 100}%`, '--d': `${-((i * 1.73) % 9).toFixed(2)}s`, '--t': `${(6 + ((i * 2.3) % 5)).toFixed(1)}s`, '--s': (0.6 + ((i * 0.37) % 0.8)).toFixed(2), '--x': `${((i * 29) % 40) - 20}px` },
  }, glyph)));
}

registerRun('festival', () => pushView(festivalView()));
registerTile((s) => {
  const x = festivalInfo(s);
  const next = !x && nextFestival(s.time);
  if (x) return { icon: x.def.icon, name: x.def.name, sub: x.ready ? 'Geschenk wartet!' : `${Math.min(x.opened, x.total)}/${x.total} Geschenke`, open: () => pushView(festivalView()), badge: x.ready ? '!' : 0 };
  return next && { icon: next.def.icon, name: 'Jahresfeste', sub: `in ${Math.ceil((next.startsAt - s.time) / 864e5)} Tagen`, open: () => pushView(festivalView()) };
});
