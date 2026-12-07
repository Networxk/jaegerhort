// Jägerrang: Fortschritt, woher die Punkte kommen, Freischaltungen.
import { game } from '../../game.js';
import { CONFIG } from '../../config.js';
import { RANK_PERKS, RANK_POINTS as P } from '../../data/ranks.js';
import { rankInfo } from '../../systems/rank.js';
import { trophyCount } from '../../systems/trophies.js';
import { h, bar, fmt } from '../dom.js';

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
        ['★ Veteranen / ★★ Meister', `${sum(st.vetHunts)} / ${sum(st.masterHunts)}`],
        ['⚔️ Bosskämpfe', st.bossWins || 0],
        ['🧭 Erkundungen', st.explorations || 0],
        ['🐫 Karawanen', st.caravans || 0],
        ['🏆 Trophäen', trophyCount(s)],
        ['📚 Forschungen', st.researched || 0],
        ['🏗️ Gebaut / ausgebaut', `${st.built || 0} / ${st.upgrades || 0}`],
        ['🏅 Erfolge abgeholt', s.achievements?.claimed?.length || 0],
      ];
      return h('div', {},
        h('div', { class: 'card rank-hero' },
          h('div', { class: 'rank-badge' }, h('span', {}, 'Rang'), h('b', {}, r.rank)),
          h('div', { class: 'grow' },
            h('b', {}, `${fmt(r.points)} Punkte`),
            h('div', { class: 'small muted' }, `Nächster Rang bei ${fmt(r.next)} Punkten`),
            bar(r.progress, 'xp thick'),
            h('div', { class: 'small', style: { marginTop: '6px', color: 'var(--good)' } }, `Jeder Rang: +${Math.round(CONFIG.rank.productionPerRank * 100)} % Ertrag (jetzt +${r.rank - 1} %)`))),
        h('div', { class: 'section-title' }, 'Freischaltungen'),
        RANK_PERKS.map((p) => h('div', { class: `list-item ${p.rank <= r.rank ? 'perk-on' : 'disabled'}` },
          h('div', { class: 'avatar', style: { fontSize: '20px' } }, p.icon),
          h('div', { class: 'grow' }, h('b', {}, p.text), h('div', { class: 'small muted' }, `Rang ${p.rank}`)),
          p.rank <= r.rank ? h('span', { class: 'tag good' }, '✓') : h('span', { class: 'tag' }, `🔒 ${p.rank}`))),
        h('div', { class: 'section-title' }, 'Punkte bekommst du für'),
        h('div', { class: 'card' }, h('table', { class: 'stat-table' }, rows.map(([k, v]) => h('tr', {}, h('td', {}, k), h('td', {}, v))))),
        h('div', { class: 'small muted', style: { margin: '6px 2px' } }, `Je Jagd ${P.hunt} × Monsterstufe, Veteran ${P.vetHunt} ×, Meister ${P.masterHunt} ×, Bosskampf ${P.bossWin}, Trophäe ${P.trophy}, Karawane ${P.caravan}.`));
    },
  };
}
