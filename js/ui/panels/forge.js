// Schmiede: Rezepte (Waffen und Rüstungen getrennt, sortieren, filtern) und Warteschlange.
import { game } from '../../game.js';
import { GEAR } from '../../data/items.js';
import { MONSTERS } from '../../data/monsters.js';
import { ELEMENTS } from '../../data/elements.js';
import { getRoom } from '../../core/state.js';
import { recipeList, craftStatus, craftDuration, startCraft, cancelQueued, forgeQueue, mainForge } from '../../systems/crafting.js';
import { collectRoom } from '../../systems/production.js';
import { gearSet, setLabel, gearPower } from '../../systems/gear.js';
import { h, btn, costView, fmtTime, fmtDuration } from '../dom.js';
import { pushView, toast, refreshSheet } from '../overlays.js';
import { gearStatsText, matsView, progressBlock } from './common.js';
import { chipRow, segRow, pref, setPref } from '../listtools.js';
import { CONFIG } from '../../config.js';


// Von überall die Rezepte öffnen (z. B. aus dem Lager)
export function openRecipes(slot = null) {
  const room = mainForge(game.state);
  if (!room) { toast('Baue zuerst eine Schmiede (auf ein + im Dorf tippen).', 'warn'); return; }
  if (slot) setPref('recipeSlot', slot);
  pushView(recipesView(room.uid));
}

// Welches Monster liefert welches Material?
const MONSTER_OF = {};
for (const [id, m] of Object.entries(MONSTERS)) for (const d of m.drops) MONSTER_OF[d.item] ??= id;
const power = (r) => gearPower({ id: r.id });
const crafted = (s, id) => s.stats.craftedIds?.[id] || 0;

const SORTS = {
  strong: ['💪 Stärkste', () => (a, b) => power(b) - power(a)],
  weak: ['Schwächste', () => (a, b) => power(a) - power(b)],
  ready: ['✅ Machbar zuerst', (s, room) => (a, b) => share(s, b) - share(s, a) || power(b) - power(a)],
  element: ['🔥 Element', () => (a, b) => (b.element || '').localeCompare(a.element || '') || power(b) - power(a)],
};
const FILTERS = {
  all: ['Alle', () => true],
  ready: ['✅ Machbar', (s, r) => share(s, r) >= 1],
  fresh: ['🆕 Noch nie', (s, r) => !crafted(s, r.id)],
  ...Object.fromEntries(Object.entries(ELEMENTS).map(([id, e]) => [id, [e.icon, (s, r) => r.element === id]])),
};
// Anteil der Zutaten (Materialien und Rohstoffe), die schon da sind: 0–1
function share(s, r) {
  const parts = [...Object.entries(r.recipe.mats).map(([id, n]) => Math.min(1, (s.inventory.mats[id] || 0) / n)),
    ...Object.entries(r.recipe.cost).map(([res, n]) => Math.min(1, (s.resources[res] || 0) / n))];
  return parts.length ? parts.reduce((a, b) => a + b, 0) / parts.length : 1;
}
// Sichtbar ist ein Rezept, sobald man eine seiner Zutaten besitzt oder ihr Monster schon erlegt hat.
const known = (s, r) => {
  const mats = Object.keys(r.recipe.mats || {});
  return !mats.length || crafted(s, r.id) > 0 || mats.some((id) => s.inventory.mats[id] || (s.stats.hunts[MONSTER_OF[id]] || 0) > 0);
};

let openId = null; // aufgeklapptes Rezept

// Laufende Arbeit und Vormerkungen
export function forgeStatus(s, room) {
  const q = forgeQueue(room);
  const parts = [];
  if (room.ready?.gear) {
    const g = GEAR[room.ready.gear];
    parts.push(h('div', { class: 'row' }, h('span', { class: 'big-icon' }, g.icon), h('div', { class: 'grow' }, h('b', {}, g.name), h('div', { class: 'small good-text' }, 'Fertig!')),
      btn('Abholen', () => collectRoom(s, room), { cls: 'small' })));
  }
  if (room.craft) {
    const g = GEAR[room.craft.gearId];
    const dur = craftDuration(s, room, room.craft.gearId);
    parts.push(h('div', { class: 'row' }, h('span', { class: 'big-icon' }, g.icon), h('div', { class: 'grow' }, h('b', {}, g.name),
      h('div', { class: 'small muted' }, Number.isFinite(dur) ? `noch ca. ${fmtTime((1 - room.craft.progress) * dur)}` : 'pausiert – kein Schmied'))),
    progressBlock('Fortschritt', room.craft.progress, { dataset: { roomProgress: room.uid } }));
  }
  if (q.length) {
    parts.push(h('div', { class: 'small muted', style: { marginTop: '6px' } }, `📋 Warteschlange (${q.length}/${CONFIG.forge.queue})`),
      h('div', { class: 'row wrap' }, q.map((id, i) => h('button', {
        class: 'tag queue-tag', title: 'Streichen (volle Rückerstattung)',
        onClick: () => { if (confirm(`${GEAR[id].name} aus der Warteschlange nehmen? Du bekommst alles zurück.`)) { cancelQueued(s, room, i); refreshSheet(); } },
      }, `${i + 1}. ${GEAR[id].icon} ${GEAR[id].name} ✕`))));
  }
  return parts;
}

export function recipesView(uid) {
  return {
    id: 'recipes',
    title: '🔨 Schmiede',
    render: () => {
      const s = game.state;
      const room = getRoom(s, uid);
      if (!room) return null;
      const slot = pref('recipeSlot', 'weapon');
      const all = recipeList().filter((r) => r.slot === slot);
      const shown = all.filter((r) => known(s, r));
      const sort = SORTS[pref('recipeSort', 'strong')] || SORTS.strong;
      const filter = FILTERS[pref('recipeFilter', 'all')] || FILTERS.all;
      const list = shown.filter((r) => filter[1](s, r)).sort(sort[1](s, room));
      const own = (id) => s.inventory.gear.filter((g) => g.id === id).length;
      const best = Math.max(0, ...s.inventory.gear.filter((g) => GEAR[g.id].slot === slot).map(gearPower));
      const icon = slot === 'weapon' ? '⚔️' : '🛡️';
      const status = forgeStatus(s, room);

      const card = (r) => {
        const st = craftStatus(s, room, r.id);
        const dur = craftDuration(s, room, r.id);
        const pct = share(s, r);
        const open = openId === r.id;
        const set = gearSet(r.id);
        const mine = own(r.id);
        return h('div', { class: `card recipe ${pct >= 1 && !st.locked ? 'recipe-ready' : ''} ${st.locked ? 'recipe-locked' : ''} ${open ? 'open' : ''}` },
          h('button', { class: 'recipe-head', onClick: () => { openId = open ? null : r.id; refreshSheet(); } },
            h('span', { class: 'recipe-icon' }, r.icon),
            h('div', { class: 'grow' },
              h('div', { class: 'row' }, h('b', { class: 'ellipsis' }, r.name), mine > 0 && h('span', { class: 'tag tiny-tag' }, `${mine}×`), !crafted(s, r.id) && h('span', { class: 'tag gold tiny-tag' }, 'neu')),
              h('div', { class: 'small muted ellipsis' }, gearStatsText(r.id)),
              h('div', { class: 'recipe-bar' }, h('i', { style: { width: `${Math.round(pct * 100)}%` } }))),
            h('span', { class: `small ${pct >= 1 ? 'good-text' : 'muted'}` }, pct >= 1 ? '✅' : `${Math.floor(pct * 100)} %`)),
          open && h('div', { class: 'recipe-body' },
            r.ultimate && h('div', { class: 'tag ultimate-tag' }, '✦ Ultimative Ausrüstung'),
            h('div', { class: 'row small', style: { marginTop: '4px' } }, costView(s, r.recipe.cost), h('span', { class: 'right muted' }, `Schmiede ${r.recipe.forgeLevel}${Number.isFinite(dur) ? ` · ⏱ ${fmtDuration(dur)}` : ''}`)),
            matsView(s, r.recipe.mats),
            set && h('div', { class: 'tiny muted', style: { marginTop: '4px' } }, `🧩 ${setLabel(set).name}-Set: Waffe und Rüstung zusammen tragen gibt den Set-Bonus.`),
            best > 0 && h('div', { class: 'tiny muted' }, `Dein stärkstes Teil: ${icon} ${best}. Neu geschmiedet: ${icon} ${power(r)} (verbesserbar).`),
            h('div', { class: 'btn-row' }, btn(st.ok ? (st.queued ? '📋 Vormerken' : '🔨 Schmieden') : st.reason, () => {
              const res = startCraft(s, room, r.id);
              if (!res.ok) toast(res.reason, 'warn');
              refreshSheet();
            }, { disabled: !st.ok }))));
      };

      return h('div', {},
        status.length > 0 && h('div', { class: 'card forge-status' }, status),
        !room.workers.length && h('div', { class: 'card small', style: { color: 'var(--warn)' } }, '⚠ Kein Schmied zugewiesen – ohne ihn ruht die Arbeit (Raum antippen → Jäger zuweisen).'),
        segRow('recipeSlot', [['weapon', `⚔️ Waffen (${recipeList().filter((r) => r.slot === 'weapon' && known(s, r)).length})`], ['armor', `🛡️ Rüstungen (${recipeList().filter((r) => r.slot === 'armor' && known(s, r)).length})`]], 'weapon', { cls: 'seg-big' }),
        chipRow('recipeSort', Object.entries(SORTS).map(([id, [n]]) => [id, n]), 'strong', { label: 'Sortieren' }),
        chipRow('recipeFilter', Object.entries(FILTERS).map(([id, [n, fn]]) => [id, `${n} (${shown.filter((r) => fn(s, r)).length})`]), 'all', { label: 'Zeigen' }),
        list.length ? list.map(card) : h('div', { class: 'card muted small' }, 'Kein Rezept passt zu dieser Auswahl.'),
        shown.length < all.length && h('div', { class: 'small muted center', style: { marginTop: '8px' } }, `🔒 ${all.length - shown.length} weitere Rezepte entdeckst du mit neuen Monstern.`));
    },
  };
}


