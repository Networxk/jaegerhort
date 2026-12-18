// Jägerrang: Fortschritt, Titel, woher die Punkte kommen, Freischaltungen (Legendenränge bis 50).
import { game } from '../../game.js';
import { CONFIG } from '../../config.js';
import { RANK_PERKS, RANK_POINTS as P, RANK_TITLES } from '../../data/ranks.js';
import { rankInfo, rankUpReward } from '../../systems/rank.js';
import { trophyCount } from '../../systems/trophies.js';
import { h, bar, fmt } from '../dom.js';
import { rewardLabel } from './daily.js';

export function rankView() {
  return {
    id: 'rank',
    title: '🎖️ Jägerrang',
    render: () => {
      const s = game.state;
      const r = rankInfo(s);
      const st = s.stats;
      const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
      const rows = [
        ['🏹 Jagden', sum(st.hunts)],
        ['★ / ★★ / ★★★', `${sum(st.vetHunts)} / ${sum(st.masterHunts)} / ${sum(st.legendHunts)}`],
        ['⚔️ Bosskämpfe', st.bossWins || 0],
        ['🎯 Kopfgelder', st.bounties || 0],
        ['🏟️ Arena-Runden', st.arenaRounds || 0],
        ['🧭 Erkundungen', st.explorations || 0],
        ['🐫 Karawanen', st.caravans || 0],
        ['🏆 Trophäen', trophyCount(s)],
        ['📚 Forschungen', st.researched || 0],
        ['🏗️ Gebaut / ausgebaut', `${st.built || 0} / ${st.upgrades || 0}`],
        ['🏅 Erfolge abgeholt', s.achievements?.claimed?.length || 0],
      ];
      const nextReward = !r.max && rankUpReward(r.rank + 1);
      const nextTitle = RANK_TITLES.find((t) => t.from > r.rank);
      return h('div', {},
        h('div', { class: `card rank-hero ${r.title.cls}` },
          h('div', { class: `rank-badge ${r.title.cls}` }, h('span', {}, 'Rang'), h('b', {}, r.rank)),
          h('div', { class: 'grow' },
            h('b', { class: 'rank-title' }, r.title.name),
            h('div', { class: 'small' }, `${fmt(r.points)} Punkte`),
            r.max ? h('div', { class: 'small gold-text' }, '👑 Höchster Rang erreicht – du bist eine lebende Legende!')
              : h('div', { class: 'small muted' }, `Rang ${r.rank + 1} bei ${fmt(r.next)} Punkten (noch ${fmt(r.next - r.points)})`),
            bar(r.progress, 'xp thick'),
            h('div', { class: 'small', style: { marginTop: '6px', color: 'var(--good)' } }, `Jeder Rang: +${Math.round(CONFIG.rank.productionPerRank * 100)} % Ertrag (jetzt +${r.rank - 1} %)`),
            nextReward && h('div', { class: 'small gold-text' }, `Nächster Aufstieg: ${rewardLabel(s, nextReward, false)}`),
            nextTitle && h('div', { class: 'tiny muted' }, `Nächster Titel ab Rang ${nextTitle.from}: ${nextTitle.name}`))),
        h('div', { class: 'section-title' }, 'Freischaltungen'),
        RANK_PERKS.map((p) => h('div', { class: `list-item ${p.rank <= r.rank ? 'perk-on' : 'disabled'} ${p.rank > CONFIG.rank.legendFrom ? 'perk-legend' : ''}` },
          h('div', { class: 'avatar', style: { fontSize: '20px' } }, p.icon),
          h('div', { class: 'grow' }, h('b', {}, p.text), h('div', { class: 'small muted' }, `Rang ${p.rank}`)),
          p.rank <= r.rank ? h('span', { class: 'tag good' }, '✓') : h('span', { class: 'tag' }, `🔒 ${p.rank}`))),
        h('div', { class: 'card small muted' }, `Ab Rang ${CONFIG.rank.chestFrom}: jeder Aufstieg bringt eine 💎 Ältestenkiste, jeder 5. Rang 3 Kisten und 5 🌠 Legendensplitter.`),
        h('div', { class: 'section-title' }, 'Punkte bekommst du für'),
        h('div', { class: 'card' }, h('table', { class: 'stat-table' }, rows.map(([k, v]) => h('tr', {}, h('td', {}, k), h('td', {}, v))))),
        h('div', { class: 'small muted', style: { margin: '6px 2px' } }, `Je Jagd ${P.hunt} × Monsterstufe, Veteran ${P.vetHunt} ×, Meister ${P.masterHunt} ×, Legende ${P.legendHunt} ×, Kopfgeld ${P.bounty}, Arena-Runde ${P.arenaRound}, Bosskampf ${P.bossWin}, Trophäe ${P.trophy}, Karawane ${P.caravan}.`));
    },
  };
}
