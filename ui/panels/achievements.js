// Reiter „Erfolge“ im Aufträge-Menü.
import { ACHIEVEMENTS } from '../../data/achievements.js';
import { achievementProgress, isAchieved, isClaimed, claimAchievement, achievedCount } from '../../systems/achievements.js';
import { h, btn, bar } from '../dom.js';
import { toast } from '../overlays.js';
import { confetti } from '../fx.js';
import { rewardLabel } from './daily.js';

const TIER = ['', 'bronze', 'silver', 'gold'];

export function achievementsTab(s) {
  // Abholbar zuerst, dann begonnene, dann erledigte. Bei Stufen nur die nächste offene zeigen.
  const shown = [];
  const seenGroup = new Set();
  for (const a of ACHIEVEMENTS) {
    const group = a.id.replace(/_\d+$/, '');
    const claimed = isClaimed(s, a);
    if (claimed && ACHIEVEMENTS.some((b) => b.id !== a.id && b.id.startsWith(`${group}_`) && !isClaimed(s, b))) continue;
    if (!claimed && seenGroup.has(group)) continue;
    if (!claimed) seenGroup.add(group);
    shown.push(a);
  }
  const rank = (a) => (isClaimed(s, a) ? 2 : isAchieved(s, a) ? 0 : 1);
  shown.sort((a, b) => rank(a) - rank(b) || achievementProgress(s, b) / b.amount - achievementProgress(s, a) / a.amount);

  return h('div', {},
    h('div', { class: 'card row' },
      h('span', { class: 'big-icon', style: { fontSize: '30px' } }, '🏅'),
      h('div', { class: 'grow' }, h('b', {}, `${achievedCount(s)} von ${ACHIEVEMENTS.length} Erfolgen`),
        bar(achievedCount(s) / ACHIEVEMENTS.length, 'xp'))),
    shown.map((a) => {
      const p = achievementProgress(s, a);
      const done = isAchieved(s, a);
      const claimed = isClaimed(s, a);
      return h('div', { class: `card ach ${claimed ? 'claimed' : done ? 'card-ready' : ''}` },
        h('div', { class: 'row' },
          h('span', { class: `medal ${TIER[a.tier]} ${done ? '' : 'dim'}` }, a.icon),
          h('div', { class: 'grow' }, h('b', {}, a.title), h('div', { class: 'small muted' }, a.text)),
          claimed ? h('span', { class: 'tag good' }, '✔') : h('span', { class: 'tag gold' }, rewardLabel(s, a.reward, false))),
        !claimed && h('div', { class: 'row small', style: { marginTop: '6px' } },
          h('div', { class: 'grow' }, bar(p / a.amount, done ? 'hp' : '')), h('span', {}, `${p}/${a.amount}`)),
        done && !claimed && h('div', { class: 'btn-row' }, btn('Belohnung abholen', (e) => {
          const r = claimAchievement(s, a.id);
          if (!r.ok) toast(r.reason, 'warn'); else confetti(e.clientX, e.clientY);
        })));
    }));
}
