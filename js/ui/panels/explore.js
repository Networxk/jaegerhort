// Erkundungen: laufende Erkundungen mit Tagebuch, Gebiete, Trupp-Auswahl, Rückkehrberichte.
import { game } from '../../game.js';
import { CONFIG } from '../../config.js';
import { REGIONS } from '../../data/regions.js';
import { MONSTERS } from '../../data/monsters.js';
import { MATERIALS } from '../../data/items.js';
import { RESOURCES } from '../../data/resources.js';
import { CHESTS } from '../../data/chests.js';
import { COMPANIONS } from '../../data/companions.js';
import { withPet } from '../../systems/companions.js';
import { ELEMENTS } from '../../data/elements.js';
import { getHunter } from '../../core/state.js';
import {
  regionList, regionUnlocked, explorePreview, exploreStatus, startExploration,
  recallExploration, getExploration, partyOf, lootSummary, unseenExploreReports, markExploreReportsSeen, exploreMax,
} from '../../systems/explore.js';
import { canWork, maxHp, attackPower } from '../../systems/hunters.js';
import { h, btn, fmtDuration, fmtTime } from '../dom.js';
import { pushView, popView, toast, refreshSheet, showModal } from '../overlays.js';
import { registerLive } from '../live.js';
import { bump, confetti } from '../fx.js';
import { hunterRow, trail } from './common.js';

const sel = { regionId: null, party: [], duration: 3600, potions: 0 };
const DANGER_CLS = ['good', 'mid', 'bad', 'bad'];
const durLabel = (d) => (d < 3600 ? `${d / 60} min` : `${d / 3600} h`);
const lastText = (exp) => exp.log[exp.log.length - 1]?.text || '';

// ── Live-Werte: neue Tagebucheinträge erscheinen, ohne die Ansicht neu aufzubauen ──
registerLive('[data-exp-last]', (el, s) => {
  const exp = getExploration(s, Number(el.dataset.expLast));
  if (!exp) return;
  const text = lastText(exp);
  if (el.textContent !== text) { el.textContent = text; bump(el, 'fresh'); }
});
registerLive('[data-exp-finds]', (el, s) => {
  const exp = getExploration(s, Number(el.dataset.expFinds));
  if (exp && el.textContent !== String(exp.finds)) { el.textContent = exp.finds; bump(el, 'bump'); }
});
registerLive('[data-journal]', (el, s) => {
  const exp = getExploration(s, Number(el.dataset.journal));
  if (!exp || Number(el.dataset.count) === exp.log.length) return;
  const known = Number(el.dataset.count);
  el.replaceChildren(...journalEntries(exp.log, exp.startedAt, known));
  el.dataset.count = exp.log.length;
});
registerLive('[data-exp-loot]', (el, s) => {
  const exp = getExploration(s, Number(el.dataset.expLoot));
  const sig = exp && lootSummary(exp.loot);
  if (exp && el.dataset.sig !== sig) { el.replaceChildren(...lootTags(exp.loot)); el.dataset.sig = sig; }
});

function journalEntries(log, start, freshFrom = Infinity) {
  return log.map((e, i) => h('div', { class: `jl ${i >= freshFrom ? 'fresh' : ''}` },
    h('span', { class: 'jt' }, `+${fmtTime((e.t - start) / 1000)}`),
    h('span', {}, e.text))).reverse();
}

function lootTags(loot) {
  const tags = [];
  for (const [k, v] of Object.entries(loot.resources || {})) if (v > 0) tags.push(h('span', { class: 'tag gold' }, `${RESOURCES[k].icon} ${Math.round(v)}`));
  for (const [id, n] of Object.entries(loot.mats || {})) tags.push(h('span', { class: `tag rar-${MATERIALS[id].rarity}` }, `${MATERIALS[id].icon} ${MATERIALS[id].name} ×${n}`));
  for (const [id, n] of Object.entries(loot.chests || {})) tags.push(h('span', { class: 'tag gold' }, `${CHESTS[id].icon} ${CHESTS[id].name}${n > 1 ? ` ×${n}` : ''}`));
  for (const id of loot.companions || []) tags.push(h('span', { class: 'tag good' }, `🐾 ${COMPANIONS[id].icon} ${COMPANIONS[id].name}`));
  return tags.length ? tags : [h('span', { class: 'muted' }, 'Noch nichts')];
}

function lockText(r) {
  const req = MONSTERS[MONSTERS[r.monster].requires];
  return req ? `Erst ${req.name} erlegen` : 'Noch unentdeckt';
}

// ── Reiter „Erkunden“ im Jagd-Menü ───────────────────────
export function exploreTab(s) {
  return [
    s.explorations.length > 0 && h('div', { class: 'section-title' }, 'Unterwegs'),
    s.explorations.map((exp) => exploreCard(s, exp)),
    s.exploreReports.length > 0 && h('div', { class: 'row', style: { margin: '14px 2px 6px' } },
      h('span', { class: 'section-title grow', style: { margin: 0 } }, 'Heimgekehrt'),
      unseenExploreReports(s) > 0 && btn(`✓ Alle gelesen (${unseenExploreReports(s)})`, () => markExploreReportsSeen(s), { cls: 'secondary small' })),
    s.exploreReports.filter((r, i) => i < 5 || !r.seen).map((r) => h('button', {
      class: `list-item ${r.seen ? '' : 'selected'}`, onClick: () => pushView(exploreReportView(r.uid)),
    },
    h('div', { class: 'avatar' }, REGIONS[r.regionId]?.icon),
    h('div', { class: 'grow' }, h('b', {}, REGIONS[r.regionId]?.name),
      h('div', { class: 'small muted ellipsis' }, `${r.party.map((p) => p.avatar).join('')} · ${r.finds} Funde · ${lootSummary(r.loot) || 'nichts'}`)),
    !r.seen && h('span', { class: 'tag gold' }, 'neu'))),
    h('div', { class: 'section-title' }, 'Gebiete'),
    h('div', { class: 'small muted', style: { margin: '-2px 2px 8px' } },
      'Schicke 1–2 Jäger für längere Zeit los. Unterwegs sammeln sie Funde und erleben Abenteuer – alles kommt mit ihnen heim.'),
    regionList(s).map((r) => h('button', {
      class: `list-item ${r.unlocked ? '' : 'disabled'}`,
      onClick: () => {
        if (!r.unlocked) { toast(lockText(r)); return; }
        if (sel.regionId !== r.id) { sel.regionId = r.id; sel.party = []; sel.potions = 0; }
        pushView(regionView(r.id));
      },
    },
    h('div', { class: 'avatar' }, r.unlocked ? r.icon : '❔'),
    h('div', { class: 'grow' },
      h('div', { class: 'row' }, h('b', {}, r.unlocked ? r.name : '???'), h('span', { class: 'tag' }, `Stufe ${r.tier}`)),
      h('div', { class: 'small muted' }, r.unlocked ? r.desc : lockText(r))))),
  ];
}

function exploreCard(s, exp, { inDetail = false } = {}) {
  const region = REGIONS[exp.regionId];
  const party = partyOf(s, exp);
  const back = exp.returning;
  return h('div', { class: 'card explore-card', onClick: inDetail ? null : () => pushView(exploreDetailView(exp.uid)) },
    h('div', { class: 'row' },
      h('span', { class: 'big-icon' }, region.icon),
      h('div', { class: 'grow' }, h('b', {}, region.name),
        h('div', { class: 'small muted' }, `${party.map((p) => p.name).join(', ')} · `, h('b', { dataset: { expFinds: exp.uid } }, exp.finds), ' Funde')),
      h('div', { class: 'center' }, h('div', { class: 'small muted' }, back ? 'Heimweg' : 'zurück in'),
        h('b', { dataset: { countdown: back ? exp.returnAt : exp.endsAt } }, ''))),
    trail(s.time, party.map((p) => withPet(s, p)).join(''), region.icon,
      back ? exp.returnFrom : exp.startedAt, back ? exp.returnAt : exp.endsAt, { back }),
    !inDetail && h('div', { class: 'exp-last small', dataset: { expLast: exp.uid } }, lastText(exp)),
    h('div', { class: 'btn-row' },
      !inDetail && btn('📖 Tagebuch', () => pushView(exploreDetailView(exp.uid)), { cls: 'secondary small' }),
      btn(back ? '🏡 Auf dem Heimweg' : '↩️ Zurückrufen', () => {
        const r = recallExploration(game.state, exp.uid);
        if (!r.ok) toast(r.reason, 'warn');
      }, { cls: 'secondary small', disabled: back })));
}

function exploreDetailView(uid) {
  return {
    id: 'explore-detail',
    title: () => { const e = getExploration(game.state, uid); return e ? `📖 ${REGIONS[e.regionId].name}` : '📖 Tagebuch'; },
    render: () => {
      const s = game.state;
      const exp = getExploration(s, uid);
      if (!exp) return null;
      return h('div', {},
        exploreCard(s, exp, { inDetail: true }),
        h('div', { class: 'card' }, h('b', {}, 'Bisher gefunden'),
          h('div', { class: 'row wrap small', style: { marginTop: '6px' }, dataset: { expLoot: uid, sig: lootSummary(exp.loot) } }, lootTags(exp.loot)),
          h('div', { class: 'small muted', style: { marginTop: '6px' } }, `🧪 ${exp.potions} Heiltränke im Gepäck`)),
        partyOf(s, exp).map((x) => hunterRow(s, x, { showStatus: false })),
        h('div', { class: 'section-title' }, 'Tagebuch'),
        h('div', { class: 'journal', dataset: { journal: uid, count: exp.log.length } }, journalEntries(exp.log, exp.startedAt)));
    },
  };
}

export function exploreReportView(uid) {
  return {
    id: 'explore-report',
    title: '📖 Erkundungsbericht',
    render: () => {
      const s = game.state;
      const r = s.exploreReports.find((x) => x.uid === uid);
      if (!r) return null;
      r.seen = true;
      const region = REGIONS[r.regionId];
      return h('div', {},
        h('div', { class: 'card center' },
          h('div', { class: 'big-icon' }, region.icon),
          h('h3', {}, region.name),
          h('div', { class: 'small muted' }, `${fmtDuration((r.time - r.startedAt) / 1000)} unterwegs · ${r.finds} Funde`),
          r.reason && h('div', { class: 'tag', style: { marginTop: '6px' } }, r.reason)),
        h('div', { class: 'card' }, h('b', {}, 'Beute'),
          h('div', { class: 'row wrap small', style: { marginTop: '6px' } }, lootTags(r.loot)),
          r.lost && h('div', { class: 'small muted', style: { marginTop: '6px' } }, '⚠ Das Lager war voll – ein Teil ging verloren.')),
        h('div', { class: 'card' }, h('b', {}, `Trupp (+${r.xp} EP)`),
          r.party.map((p) => h('div', { class: 'row small', style: { marginTop: '4px' } },
            h('span', {}, `${p.avatar} ${p.name}`),
            p.levelUps > 0 && h('span', { class: 'tag good' }, `+${p.levelUps} Stufe`),
            h('span', { class: 'right muted' }, `❤️ ${Math.round(p.hpPct * 100)} %`)))),
        h('div', { class: 'section-title' }, 'Tagebuch'),
        h('div', { class: 'journal' }, journalEntries(r.log, r.startedAt)));
    },
  };
}

// Von außen (Weltkarte): Erkundung für ein Gebiet planen.
export function regionPlanView(id) {
  if (sel.regionId !== id) { sel.regionId = id; sel.party = []; sel.potions = 0; }
  return regionView(id);
}

function regionView(id) {
  return {
    id: 'region',
    title: () => `${REGIONS[id].icon} ${REGIONS[id].name}`,
    render: () => {
      const s = game.state;
      const region = REGIONS[id];
      if (!regionUnlocked(s, id)) return null;
      const E = CONFIG.explore;
      sel.party = sel.party.filter((uid) => { const x = getHunter(s, uid); return x && canWork(x); });
      sel.potions = Math.min(sel.potions, Math.floor(s.resources.potions), E.maxPotions);
      const preview = explorePreview(s, id, sel.party, sel.duration);
      const status = exploreStatus(s, id, sel.party, sel.potions);
      const monster = MONSTERS[region.monster];
      const candidates = s.hunters.filter((x) => canWork(x) || sel.party.includes(x.uid))
        .sort((a, b) => attackPower(s, b) - attackPower(s, a));

      return h('div', {},
        // Startleiste oben (bleibt beim Scrollen sichtbar)
        h('div', { class: 'card launch' },
          h('div', { class: 'row' },
            h('div', { class: 'grow' },
              h('div', { class: 'small muted' }, `Gefahr · Trupp ${sel.party.length}/${exploreMax(s)}${preview ? ` · ca. ${preview.events} Ereignisse` : ''}`),
              h('div', { class: 'launch-party' }, sel.party.length ? sel.party.map((uid) => getHunter(s, uid)?.avatar).join(' ') : 'Jäger unten antippen')),
            h('span', { class: `chance ${preview ? DANGER_CLS[preview.level] : ''}` }, preview ? preview.label : '–')),
          h('div', { class: 'seg dur', style: { margin: '8px 0 0' } }, E.durations.map((d) => h('button', {
            class: sel.duration === d ? 'active' : '', onClick: () => { sel.duration = d; refreshSheet(); },
          }, durLabel(d)))),
          h('div', { class: 'row', style: { marginTop: '6px' } },
            h('span', { class: 'small grow' }, `🧪 Tränke (Vorrat ${Math.floor(s.resources.potions)}, max. ${E.maxPotions})`),
            h('div', { class: 'stepper' },
              h('button', { onClick: () => { sel.potions = Math.max(0, sel.potions - 1); refreshSheet(); } }, '−'),
              h('span', { class: 'v' }, sel.potions),
              h('button', { onClick: () => { sel.potions = Math.min(Math.floor(s.resources.potions), E.maxPotions, sel.potions + 1); refreshSheet(); } }, '+'))),
          h('div', { class: 'btn-row' }, btn(status.ok ? `🧭 Aufbrechen (${durLabel(sel.duration)})` : status.reason, () => {
            const r = startExploration(s, id, sel.party, sel.duration, sel.potions);
            if (r.ok) { sel.party = []; sel.potions = 0; popView(); } else toast(r.reason, 'warn');
          }, { disabled: !status.ok }))),

        h('div', { class: 'card region-hero' },
          h('div', { class: 'region-icon' }, region.icon),
          h('p', { class: 'small', style: { margin: '0 0 8px' } }, region.desc),
          (monster.weak || monster.element) && h('div', { class: 'row wrap small elem-row' },
            monster.weak && h('span', { class: 'tag elem-weak' }, `Tiere hier: schwach gegen ${ELEMENTS[monster.weak].icon} ${ELEMENTS[monster.weak].name}`),
            monster.element && h('span', { class: 'tag elem-resist' }, `widerstehen ${ELEMENTS[monster.element].icon}`)),
          h('div', { class: 'small muted' }, 'Mögliche Funde'),
          h('div', { class: 'row wrap small' },
            ['herbs', 'food', 'ore', 'coins'].map((k) => h('span', { class: 'tag' }, `${RESOURCES[k].icon} ${RESOURCES[k].name}`)),
            monster.drops.map((d) => h('span', { class: `tag rar-${MATERIALS[d.item].rarity}` }, `${MATERIALS[d.item].icon} ${MATERIALS[d.item].name}`)),
            h('span', { class: 'tag gold' }, '🎁 Kisten'), h('span', { class: 'tag good' }, '🐾 Jungtiere'))),

        h('div', { class: 'section-title' }, `Trupp (${sel.party.length}/${exploreMax(s)})`),
        candidates.length === 0 && h('div', { class: 'card muted' }, 'Niemand ist einsatzbereit.'),
        candidates.map((x) => {
          const chosen = sel.party.includes(x.uid);
          const weak = x.hp < maxHp(s, x) * E.minHpPct;
          return hunterRow(s, x, {
            selected: chosen,
            disabled: weak && !chosen,
            right: h('span', { class: 'small muted' }, weak ? 'zu verletzt' : `⚔️ ${Math.round(attackPower(s, x))}`),
            onClick: () => {
              if (chosen) sel.party = sel.party.filter((u) => u !== x.uid);
              else if (weak) { toast(`${x.name} muss sich erst erholen.`); return; }
              else if (sel.party.length < exploreMax(s)) sel.party.push(x.uid);
              else { toast(`Höchstens ${exploreMax(s)} Jäger.`); return; }
              refreshSheet();
            },
          });
        }));
    },
  };
}

// Dialog bei der Rückkehr. onRead öffnet den Bericht (vom Aufrufer, um Modul-Kreise zu vermeiden).
export function showExploreReturn(report, onRead) {
  const region = REGIONS[report.regionId];
  const lines = [];
  for (const [k, v] of Object.entries(report.loot.resources || {})) if (v > 0) lines.push(`${RESOURCES[k].icon} +${Math.round(v)} ${RESOURCES[k].name}`);
  for (const [id, n] of Object.entries(report.loot.mats || {})) lines.push(`${MATERIALS[id].icon} ${n}× ${MATERIALS[id].name}`);
  for (const [id, n] of Object.entries(report.loot.chests || {})) lines.push(`${CHESTS[id].icon} ${n > 1 ? `${n}× ` : ''}${CHESTS[id].name}`);
  for (const id of report.loot.companions || []) lines.push(`🐾 Neuer Begleiter: ${COMPANIONS[id].icon} ${COMPANIONS[id].name}`);
  const ups = report.party.filter((p) => p.levelUps > 0);
  showModal({
    icon: region.icon,
    iconClass: 'arrive',
    title: `Zurück: ${region.name}`,
    text: `${report.party.map((p) => `${p.avatar} ${p.name}`).join(' und ')} ${report.party.length > 1 ? 'kehren' : 'kehrt'} mit ${report.finds} Funden heim.${report.reason ? ` (${report.reason})` : ''}`,
    body: h('div', {},
      h('div', { class: 'loot-list' }, lines.length ? lines.map((t) => h('div', { class: 'loot' }, t)) : h('div', { class: 'loot' }, 'Diesmal leider nichts.')),
      ups.length > 0 && h('p', { class: 'center small' }, ups.map((p) => `⭐ ${p.name} steigt auf Stufe ${getHunter(game.state, p.uid)?.level ?? '?'}!`).join(' '))),
    actions: [{ label: '📖 Tagebuch lesen', onClick: onRead }, { label: 'Super!', cls: 'secondary' }],
    onShow: () => confetti(),
  });
}
