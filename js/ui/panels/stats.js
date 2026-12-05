// Statistik-Seite im Menü.
import { game } from '../../game.js';
import { MONSTERS } from '../../data/monsters.js';
import { RESOURCES, RESOURCE_ORDER } from '../../data/resources.js';
import { COMPANIONS } from '../../data/companions.js';
import { ACHIEVEMENTS } from '../../data/achievements.js';
import { attackPower } from '../../systems/hunters.js';
import { achievedCount } from '../../systems/achievements.js';
import { h, fmt, fmtDuration } from '../dom.js';

const table = (rows) => h('table', { class: 'stat-table' }, rows.filter(Boolean).map(([k, v]) => h('tr', {}, h('td', {}, k), h('td', {}, v))));

export function statsView() {
  return {
    id: 'stats',
    title: '📊 Statistik',
    render: () => {
      const s = game.state;
      const st = s.stats;
      const strongest = [...s.hunters].sort((a, b) => attackPower(s, b) - attackPower(s, a))[0];
      const highest = [...s.hunters].sort((a, b) => b.level - a.level)[0];
      const pet = [...(s.companions || [])].sort((a, b) => b.level - a.level)[0];
      return h('div', {},
        h('div', { class: 'card' }, h('h3', {}, '🏡 Dorf'),
          table([
            ['Gespielt seit', fmtDuration((s.time - s.createdAt) / 1000)],
            ['Einwohner', s.hunters.length],
            ['Ebenen', s.floors],
            ['Räume gebaut / ausgebaut', `${st.built || 0} / ${st.upgrades || 0}`],
            ['Überfälle abgewehrt', st.incidentsWon || 0],
            ['Längste Login-Serie', `${Math.max(st.bestStreak || 0, s.daily?.streak || 0)} Tage`],
            ['Erfolge', `${achievedCount(s)} / ${ACHIEVEMENTS.length}`],
          ])),
        h('div', { class: 'card' }, h('h3', {}, '🏹 Jagd'),
          table([
            ['Erfolgreiche Jagden', st.huntsTotal || 0],
            ['Davon Veteranen ★', st.vetHuntsTotal || 0],
            ['Erkundungen', st.explorations || 0],
            ...Object.entries(MONSTERS).filter(([id]) => st.hunts[id]).map(([id, m]) =>
              [`${m.icon} ${m.name}`, `${st.hunts[id]}×${st.vetHunts?.[id] ? ` (★ ${st.vetHunts[id]})` : ''}`]),
          ])),
        h('div', { class: 'card' }, h('h3', {}, '🧺 Gesammelt'),
          table(RESOURCE_ORDER.map((r) => [`${RESOURCES[r].icon} ${RESOURCES[r].name}`, fmt(st.collected[r] || 0)]))),
        h('div', { class: 'card' }, h('h3', {}, '🔨 Werkstatt & Handel'),
          table([
            ['Geschmiedet', st.crafted || 0],
            ['Verbesserungen', st.gearUpgrades || 0],
            ['Wertpunkte trainiert', st.trained || 0],
            ['Kisten geöffnet', st.chestsOpened || 0],
            ['Einkäufe beim Händler', st.traderBought || 0],
          ])),
        h('div', { class: 'card' }, h('h3', {}, '⭐ Bestenliste'),
          table([
            strongest && ['Stärkster Jäger', `${strongest.avatar} ${strongest.name} (⚔️ ${Math.round(attackPower(s, strongest))})`],
            highest && ['Höchste Stufe', `${highest.avatar} ${highest.name} (Stf. ${highest.level})`],
            pet && ['Bester Begleiter', `${COMPANIONS[pet.id].icon} ${pet.name} (Stf. ${pet.level})`],
          ])));
    },
  };
}
