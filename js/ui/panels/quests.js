// Aufträge-Menü: Reiter „Täglich“ (Login-Bonus, Tagesmissionen) und „Aufträge“ (Geschichte).
import { game } from '../../game.js';
import { QUESTS } from '../../data/quests.js';
import { activeQuests, questProgress, isComplete, claimQuest, claimableCount } from '../../systems/quests.js';
import { claimableDailyCount } from '../../systems/daily.js';
import { h, btn, bar } from '../dom.js';
import { openSheet, refreshSheet, toast } from '../overlays.js';
import { dailyTab, rewardLabel } from './daily.js';
import { confetti } from '../fx.js';
import { achievementsTab } from './achievements.js';
import { claimableAchievements } from '../../systems/achievements.js';
import { huntSeasonTab } from './huntseason.js';
import { chronicleBlock } from './chronicle.js';
import { chapterClaimable } from '../../systems/chapters.js';
import { seasonClaimable } from '../../systems/huntseason.js';
import { bountiesTab } from './bounties.js';
import { bountyClaimable } from '../../systems/bounties.js';

// Von außen einen Reiter öffnen (z. B. aus dem Erfolgs-Pop-up).
export function openQuestsTab(name) { tab = name; openQuestsSheet(); }

let tab = 'daily';

function questsTab(s) {
  const list = activeQuests(s);
  return h('div', {},
    chronicleBlock(s),
    h('div', { class: 'section-title' }, '📜 Aufträge'),
    h('div', { class: 'small muted', style: { marginBottom: '8px' } }, `${s.quests.claimed.length} von ${QUESTS.length} erledigt`),
    !list.length && h('div', { class: 'card center' }, '🏆 Alle Aufträge erledigt! Du bist eine Legende.'),
    list.map((q) => {
      const p = questProgress(s, q);
      const done = isComplete(s, q);
      return h('div', { class: `card ${done ? 'card-ready' : ''}` },
        h('div', { class: 'row' }, h('h3', { class: 'grow' }, q.title), h('span', { class: 'tag gold' }, rewardLabel(s, q.reward, false))),
        h('div', { class: 'small muted' }, q.text),
        h('div', { class: 'row small', style: { marginTop: '6px' } }, h('div', { class: 'grow' }, bar(p / q.amount, done ? 'hp' : '')), h('span', {}, `${p}/${q.amount}`)),
        done && h('div', { class: 'btn-row' }, btn('Belohnung abholen', (e) => {
          const r = claimQuest(s, q.id);
          if (!r.ok) toast(r.reason, 'warn'); else confetti(e.clientX, e.clientY);
        })));
    }));
}

export function openQuestsSheet() {
  openSheet({
    id: 'quests',
    title: '📜 Aufträge',
    render: () => {
      const s = game.state;
      const daily = claimableDailyCount(s);
      const story = claimableCount(s) + chapterClaimable(s);
      const ach = claimableAchievements(s);
      const season = seasonClaimable(s);
      const bounty = bountyClaimable(s);
      const seg = h('div', { class: 'seg seg4 seg5' },
        h('button', { class: tab === 'daily' ? 'active' : '', onClick: () => { tab = 'daily'; refreshSheet(); } }, `Täglich${daily ? ` (${daily})` : ''}`),
        h('button', { class: tab === 'bounty' ? 'active' : '', onClick: () => { tab = 'bounty'; refreshSheet(); } }, `🎯 Kopfgeld${bounty ? ` (${bounty})` : ''}`),
        h('button', { class: tab === 'season' ? 'active' : '', onClick: () => { tab = 'season'; refreshSheet(); } }, `🏅 Saison${season ? ` (${season})` : ''}`),
        h('button', { class: tab === 'story' ? 'active' : '', onClick: () => { tab = 'story'; refreshSheet(); } }, `📖 Chronik${story ? ` (${story})` : ''}`),
        h('button', { class: tab === 'ach' ? 'active' : '', onClick: () => { tab = 'ach'; refreshSheet(); } }, `Erfolge${ach ? ` (${ach})` : ''}`));
      return h('div', {}, seg, tab === 'daily' ? dailyTab(s) : tab === 'bounty' ? bountiesTab(s) : tab === 'season' ? huntSeasonTab(s) : tab === 'story' ? questsTab(s) : achievementsTab(s));
    },
  });
}
