// Bestiarium: Wissen über jedes Monster (aus Erlegungen) mit Boni, Werten, Beute und Kampfmustern.
import { game } from '../../game.js';
import { CONFIG } from '../../config.js';
import { MONSTERS } from '../../data/monsters.js';
import { MATERIALS } from '../../data/items.js';
import { ELEMENTS } from '../../data/elements.js';
import { isUnlocked } from '../../systems/expeditions.js';
import { bestiaryLevel, bestiaryNext, bestiaryMax, bestiaryTotal, bestiaryKills, BESTIARY_TEXT } from '../../systems/bestiary.js';
import { movesFor, MOVE_INFO } from '../../systems/bossfight.js';
import { h, bar } from '../dom.js';
import { pushView } from '../overlays.js';
import { portraitEl } from '../portraits.js';

const stars = (lvl) => '★'.repeat(lvl) + '☆'.repeat(bestiaryMax() - lvl);
const B = () => CONFIG.bestiary;

export function bestiaryView() {
  return {
    id: 'bestiary',
    title: '📖 Bestiarium',
    render: () => {
      const s = game.state;
      const total = bestiaryTotal(s);
      const max = Object.keys(MONSTERS).length * bestiaryMax();
      return h('div', {},
        h('div', { class: 'card' },
          h('b', {}, `Wissen: ${total}/${max}`),
          bar(total / max, 'xp thick'),
          h('div', { class: 'small muted', style: { marginTop: '6px' } },
            `Je öfter ihr ein Monster erlegt, desto besser kennt ihr es (Schwellen ${B().kills.join(' / ')}). Jede Wissensstufe: +${Math.round(B().xp * 100)} % EP und +${Math.round(B().loot * 100)} % Chance auf Extrabeute gegen dieses Monster.`)),
        Object.keys(MONSTERS).map((id) => {
          const m = MONSTERS[id];
          const open = isUnlocked(s, id);
          const lvl = bestiaryLevel(s, id);
          const next = bestiaryNext(s, id);
          return h('button', { class: `list-item bestiary-row ${open ? '' : 'disabled'}`, onClick: () => { if (lvl) pushView(entryView(id)); } },
            h('div', { class: 'avatar' }, lvl ? m.icon : '❔'),
            h('div', { class: 'grow' },
              h('div', { class: 'row' }, h('b', {}, lvl ? m.name : open ? m.name : '???'), h('span', { class: 'bestiary-stars' }, stars(lvl))),
              h('div', { class: 'small muted' }, `${BESTIARY_TEXT[lvl]} · ${bestiaryKills(s, id)} erlegt${next ? ` · nächste Stufe bei ${next}` : ' · voll erforscht'}`)),
            lvl > 0 && h('span', { class: 'muted' }, '›'));
        }));
    },
  };
}

function entryView(id) {
  return {
    id: 'bestiary-entry',
    title: () => `${MONSTERS[id].icon} ${MONSTERS[id].name}`,
    render: () => {
      const s = game.state;
      const m = MONSTERS[id];
      const lvl = bestiaryLevel(s, id);
      const total = m.drops.reduce((a, d) => a + d.w, 0);
      return h('div', {},
        h('div', { class: 'card' },
          h('div', { class: 'row', style: { alignItems: 'flex-start' } },
            portraitEl(id, { cls: 'monster-portrait' }),
            h('div', { class: 'grow' },
              h('b', {}, `${m.title} · Stufe ${m.tier}`),
              h('div', { class: 'small muted' }, m.region),
              h('div', { class: 'bestiary-stars big' }, stars(lvl)),
              h('div', { class: 'small', style: { color: 'var(--good)' } }, `+${Math.round(lvl * B().xp * 100)} % EP · +${Math.round(lvl * B().loot * 100)} % Extrabeute`))),
          h('p', { class: 'small' }, m.desc)),
        h('div', { class: 'card' },
          h('b', {}, 'Werte'),
          h('div', { class: 'row wrap small', style: { marginTop: '6px' } },
            h('span', { class: 'tag' }, `❤️ ${m.hp}`), h('span', { class: 'tag' }, `⚔️ ${m.atk}${m.hits > 1 ? ` ×${m.hits}` : ''}`), h('span', { class: 'tag' }, `🛡️ ${m.def}`),
            m.weak && h('span', { class: 'tag elem-weak' }, `Schwach: ${ELEMENTS[m.weak].icon} ${ELEMENTS[m.weak].name}`),
            m.element && h('span', { class: 'tag elem-resist' }, `Element: ${ELEMENTS[m.element].icon}`))),
        h('div', { class: 'card' },
          h('b', {}, 'Beute'),
          lvl >= 2
            ? h('div', { class: 'row wrap small', style: { marginTop: '6px' } }, m.drops.map((d) => h('span', { class: `tag rar-${MATERIALS[d.item].rarity}` }, `${MATERIALS[d.item].icon} ${MATERIALS[d.item].name} ${Math.round((d.w / total) * 100)} %`)))
            : h('div', { class: 'small muted' }, `Ab Wissensstufe 2 (${B().kills[1]} Erlegungen) bekannt.`)),
        h('div', { class: 'card' },
          h('b', {}, 'Kampfmuster im Bosskampf'),
          lvl >= 3
            ? h('div', { class: 'small', style: { marginTop: '6px' } }, [...new Set(movesFor(m, id))].map((k) => h('div', {}, MOVE_INFO[k])))
            : h('div', { class: 'small muted' }, `Ab Wissensstufe 3 (${B().kills[2]} Erlegungen) bekannt.`)));
    },
  };
}
