// Aufträge mit Fortschritt und Belohnung.
import { game } from '../../game.js';
import { QUESTS } from '../../data/quests.js';
import { activeQuests, questProgress, isComplete, claimQuest } from '../../systems/quests.js';
import { RESOURCES } from '../../data/resources.js';
import { h, btn, bar } from '../dom.js';
import { openSheet, toast } from '../overlays.js';

function rewardText(reward = {}) {
  return Object.entries(reward.resources || {}).map(([k, v]) => `${v} ${RESOURCES[k]?.icon || k}`).join('  ');
}

export function openQuestsSheet() {
  openSheet({
    id: 'quests',
    title: '📜 Aufträge',
    render: () => {
      const s = game.state;
      const list = activeQuests(s);
      return h('div', {},
        h('div', { class: 'small muted', style: { marginBottom: '8px' } }, `${s.quests.claimed.length} von ${QUESTS.length} erledigt`),
        !list.length && h('div', { class: 'card center' }, '🏆 Alle Aufträge erledigt! Du bist eine Legende.'),
        list.map((q) => {
          const p = questProgress(s, q);
          const done = isComplete(s, q);
          return h('div', { class: 'card' },
            h('div', { class: 'row' }, h('h3', { class: 'grow' }, q.title), h('span', { class: 'tag gold' }, rewardText(q.reward))),
            h('div', { class: 'small muted' }, q.text),
            h('div', { class: 'row small', style: { marginTop: '6px' } }, h('div', { class: 'grow' }, bar(p / q.amount, done ? 'hp' : '')), h('span', {}, `${p}/${q.amount}`)),
            done && h('div', { class: 'btn-row' }, btn('Belohnung abholen', () => { const r = claimQuest(s, q.id); if (!r.ok) toast(r.reason, 'warn'); })));
        }));
    },
  });
}
