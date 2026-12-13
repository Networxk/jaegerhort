// Jagdsaison-Reiter (im Aufträge-Menü): Thema, Fortschritt, 30 Stufen mit Belohnungen, Ruhm.
import { CONFIG } from '../../config.js';
import { DECOR } from '../../data/decor.js';
import { MATERIALS } from '../../data/items.js';
import { CHESTS } from '../../data/chests.js';
import { COMPANIONS } from '../../data/companions.js';
import { HUNT_SEASONS, POINTS } from '../../data/huntseasons.js';
import {
  seasonInfo, seasonPoints, seasonReward, claimSeasonLevel, claimAllSeason, seasonClaimable,
  fameTotal, fameRank, FAME_TITLES,
} from '../../systems/huntseason.js';
import { rewardScale } from '../../systems/chests.js';
import { h, btn, bar, fmt } from '../dom.js';
import { showModal } from '../overlays.js';
import { confetti } from '../fx.js';

const PART_LABEL = {
  hunts: '🏹 Jagden', vetHunts: '★ Veteranen', masterHunts: '★★ Meister', alphaKills: '🐾 Bestien', depthFloors: '🕳️ Tiefe',
  siegeWaves: '🏯 Belagerung', incidentsWon: '🛡️ Überfälle', caravans: '🐫 Karawanen', explorations: '🧭 Erkundungen',
  researched: '📚 Forschung', crafted: '🔨 Schmieden', gearUpgrades: '✨ Verbessern', bossWins: '⚔️ Bosskämpfe',
};

export function rewardText(state, r) {
  if (r.decor) return `${DECOR[r.decor]?.icon || '🎨'} ${DECOR[r.decor]?.name || 'Saison-Deko'}`;
  const sc = rewardScale(state);
  const parts = [];
  for (const [k, v] of Object.entries(r.resources || {})) parts.push(`${Math.round(v * sc)} ${{ coins: '🪙', potions: '🧪' }[k] || k}`);
  for (const [k, v] of Object.entries(r.chests || {})) parts.push(`${v}× ${CHESTS[k].icon}`);
  for (const [k, v] of Object.entries(r.mats || {})) parts.push(`${v} ${MATERIALS[k].icon}`);
  for (const k of Object.keys(r.companions || {})) parts.unshift(`${COMPANIONS[k].icon} ${COMPANIONS[k].name} (mythisch)`);
  return parts.join(' · ');
}

export function huntSeasonTab(s) {
  const info = seasonInfo(s);
  if (!info) return h('div', { class: 'card muted' }, 'Die erste Jagdsaison beginnt gleich …');
  const parts = seasonPoints(s).parts;
  const open = seasonClaimable(s);
  const rank = fameRank(s);
  const fame = fameTotal(s);
  const H = CONFIG.huntSeason;
  return h('div', {},
    h('div', { class: 'card season-hero' },
      h('div', { class: 'row' },
        h('span', { class: 'season-icon' }, info.def.icon),
        h('div', { class: 'grow' }, h('div', { class: 'small muted' }, 'Jagdsaison'), h('b', {}, info.def.name), h('div', { class: 'small' }, info.def.desc)),
        h('div', { class: 'center small' }, h('div', { class: 'muted' }, 'endet in'), h('b', { dataset: { countdown: info.endsAt } }, ''))),
      h('div', { class: 'row', style: { marginTop: '8px' } },
        h('div', { class: 'season-level' }, h('span', {}, 'Stufe'), h('b', {}, info.level)),
        h('div', { class: 'grow' },
          h('div', { class: 'small' }, info.level >= H.levels ? `${fmt(info.points)} Punkte – Saison abgeschlossen!` : `${fmt(info.points)} / ${fmt(info.next)} Punkte bis Stufe ${info.level + 1}`),
          bar(info.progress, 'xp thick'))),
      open > 0 && h('div', { class: 'btn-row' }, btn(`🎁 ${open} Belohnung${open > 1 ? 'en' : ''} abholen`, (e) => { if (claimAllSeason(s).ok) confetti(e.clientX, e.clientY, 30); }))),
    h('div', { class: 'card fame-card' },
      h('div', { class: 'row' },
        h('div', { class: 'fame-badge' }, h('span', {}, 'Ruhm'), h('b', {}, fame)),
        h('div', { class: 'grow' },
          h('b', {}, FAME_TITLES[Math.min(rank, FAME_TITLES.length - 1)]),
          h('div', { class: 'small muted' }, `Ruhmesstufe ${rank}/${H.fameMaxRank} · jede Saisonstufe = 1 Ruhm, der für immer bleibt`),
          h('div', { class: 'small', style: { color: 'var(--good)' } }, `Dauerhaft: +${rank} % Ertrag · +${rank} % Jagd-Münzen`),
          rank < H.fameMaxRank && h('div', { class: 'tiny muted' }, `Nächste Ruhmesstufe bei ${(rank + 1) * H.famePerRank} Ruhm`)))),
    h('div', { class: 'section-title' }, 'Punkte diese Saison'),
    h('div', { class: 'card' },
      h('table', { class: 'stat-table' }, Object.entries(parts).filter(([, v]) => v > 0).map(([k, v]) => h('tr', {}, h('td', {}, PART_LABEL[k] || k), h('td', {}, fmt(v))))),
      !Object.values(parts).some((v) => v > 0) && h('div', { class: 'small muted' }, 'Noch keine Punkte – alles zählt: Jagden, Tiefe, Karawanen, Belagerungen, Forschung …'),
      h('div', { class: 'tiny muted', style: { marginTop: '6px' } }, `Je Jagd ${POINTS.hunts} × Monsterstufe, Veteran +${POINTS.vetHunts} ×, Meister +${POINTS.masterHunts} ×, Bestie ${POINTS.alphaKills}, Tiefen-Ebene ${POINTS.depthFloors}, Karawane ${POINTS.caravans}. Im Saisonthema doppelt.`)),
    h('div', { class: 'section-title' }, 'Belohnungen'),
    seasonPetCard(s),
    h('div', { class: 'season-track' }, Array.from({ length: H.levels }, (_, i) => {
      const L = i + 1;
      const r = seasonReward(s, L);
      const reached = L <= info.level;
      const claimed = info.claimed.includes(L);
      const big = L % 5 === 0 || L === 15;
      const pet = !!r.companions;
      return h('div', { class: `st-step ${reached ? 'reached' : ''} ${claimed ? 'claimed' : ''} ${big ? 'big' : ''} ${pet ? 'pet-step' : ''}` },
        h('b', {}, L), h('div', { class: 'small' }, rewardText(s, r)),
        claimed ? h('span', { class: 'tag good tiny-tag' }, '✓')
          : reached ? btn('Abholen', (e) => { if (claimSeasonLevel(s, L).ok) confetti(e.clientX, e.clientY, 14); }, { cls: 'small' })
            : h('span', { class: 'tiny muted' }, '🔒'));
    })),
    s.fame?.history?.length > 0 && h('div', { class: 'section-title' }, 'Frühere Saisons'),
    (s.fame?.history || []).slice(0, 6).map((x) => h('div', { class: 'row small history-row' },
      h('span', { class: 'grow' }, `${HUNT_SEASONS[x.theme]?.icon || ''} ${HUNT_SEASONS[x.theme]?.name || x.theme}`), h('b', {}, `Stufe ${x.level}`))));
}

// Hinweis auf den exklusiven Saison-Begleiter
function seasonPetCard(s) {
  const H = CONFIG.huntSeason;
  const d = COMPANIONS[H.pet];
  if (!d) return null;
  const owned = (s.companions || []).filter((c) => c.id === H.pet);
  const best = owned.reduce((m, c) => Math.max(m, c.stars || 0), 0);
  return h('div', { class: 'card season-pet' },
    h('div', { class: 'row' },
      h('span', { class: 'big-icon' }, d.icon),
      h('div', { class: 'grow' },
        h('b', {}, `${d.name} · ✦✦ mythisch`),
        h('div', { class: 'small' }, `Nur hier: Saisonstufe ${H.petLevel}. Wächst mit jedem Ruhm (+${Math.round(d.fameScale * 100)} % je Ruhmesstufe).`),
        h('div', { class: 'tiny muted' }, owned.length ? `Du hast ${owned.length}${best ? ` (bis ${'★'.repeat(best)})` : ''} – jede weitere Saison bringt einen zum Verschmelzen.` : 'Noch keiner im Dorf.'))));
}

export function showSeasonEnd(sum) {
  const old = HUNT_SEASONS[sum.theme]; const next = HUNT_SEASONS[sum.next];
  showModal({
    icon: '🏅', title: `${old?.name || 'Saison'} beendet`,
    text: `Erreicht: Stufe ${sum.level} (${fmt(sum.points)} Punkte) – das bringt ${sum.level} Ruhm, der für immer bleibt.${sum.autoClaimed.length ? ` ${sum.autoClaimed.length} offene Belohnungen wurden gutgeschrieben.` : ''} Jetzt beginnt: ${next?.icon || ''} ${next?.name || ''} – ${next?.desc || ''}`,
    actions: [{ label: 'Weiter' }],
  });
}
