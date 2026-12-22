// Lager: Kisten, Ausrüstung (Waffen/Rüstungen getrennt, sortieren, filtern, mehrere auf einmal zerlegen),
// Materialien und Vorräte.
import { game } from '../../game.js';
import { RESOURCES, RESOURCE_ORDER } from '../../data/resources.js';
import { GEAR, MATERIALS } from '../../data/items.js';
import { MONSTERS } from '../../data/monsters.js';
import { ELEMENTS } from '../../data/elements.js';
import { resourceCaps } from '../../systems/economy.js';
import { equippedBy, sellMat, surplusValue, sellSurplus, gearValue } from '../../systems/inventory.js';
import { play } from '../sound.js';
import { h, btn, fmt } from '../dom.js';
import { openSheet, refreshSheet, toast, pushView, showModal } from '../overlays.js';
import { gearStatsText } from './common.js';
import { CHESTS } from '../../data/chests.js';
import { chestCount, totalChests } from '../../systems/chests.js';
import { openChestUI, openAllChestsUI } from './daily.js';
import { gearView } from './gear.js';
import { traderTab } from './trader.js';
import { gearName, gearPower, gearPlus, gearSet, setLabel, salvagePreview } from '../../systems/gear.js';
import { equipAll, salvageMany, sellMany, matsText } from '../../systems/loadout.js';
import { showMatSources } from '../matsource.js';
import { chipRow, segRow, pref } from '../listtools.js';
import { openRecipes } from './forge.js';
import { confetti } from '../fx.js';

const KEEP = 10; // so viele Stück je Material behält „Überschuss verkaufen“
let tab = 'gear';
let selecting = false;        // Mehrfachauswahl an?
const picked = new Set();     // gewählte Teile (uid)

export function openInventorySheet(startTab) {
  if (startTab) tab = startTab; else if (totalChests(game.state)) tab = 'chests';
  selecting = false; picked.clear();
  openSheet({
    id: 'inventory',
    title: '🎒 Lager',
    render: () => {
      const s = game.state;
      const seg = h('div', { class: 'seg' },
        [['chests', `Kisten${totalChests(s) ? ` (${totalChests(s)})` : ''}`], ['gear', 'Ausrüstung'], ['mats', 'Material'], ['res', 'Vorräte'], ['trader', '🛒']].map(([id, label]) =>
          h('button', { class: tab === id ? 'active' : '', onClick: () => { tab = id; selecting = false; picked.clear(); refreshSheet(); } }, label)));
      const content = tab === 'trader' ? traderTab(s) : tab === 'chests' ? chestsTab(s) : tab === 'res' ? resTab(s) : tab === 'mats' ? matsTab(s) : gearTab(s);
      return h('div', {}, seg, content);
    },
  });
}

// ── Kisten ───────────────────────────────────────────────
function chestsTab(s) {
  const n = totalChests(s);
  return h('div', {},
    n > 1 && h('div', { class: 'btn-row', style: { marginTop: 0, marginBottom: '10px' } }, btn(`🎁 Alle ${n} öffnen`, () => openAllChestsUI(), { cls: 'block' })),
    Object.entries(CHESTS).map(([id, c]) => {
      const k = chestCount(s, id);
      return h('div', { class: `list-item ${k ? '' : 'disabled'}` },
        h('div', { class: 'avatar' }, c.icon),
        h('div', { class: 'grow' }, h('b', {}, `${c.name} ×${k}`), h('div', { class: 'small muted' }, c.desc)),
        btn('Öffnen', () => openChestUI(id), { disabled: !k, cls: 'small' }));
    }),
    h('div', { class: 'small muted', style: { marginTop: '8px' } }, 'Kisten gibt es für Missionen, Aufträge, Rangaufstiege, Bosskämpfe, Kopfgelder und mehr.'));
}

// ── Vorräte ──────────────────────────────────────────────
function resTab(s) {
  const caps = resourceCaps(s);
  return RESOURCE_ORDER.map((res) => h('div', { class: 'list-item' },
    h('div', { class: 'avatar' }, RESOURCES[res].icon),
    h('b', { class: 'grow' }, RESOURCES[res].name),
    h('span', {}, `${fmt(s.resources[res])}${caps[res] ? ` / ${fmt(caps[res])}` : ''}`)));
}

// ── Materialien ──────────────────────────────────────────
const matTier = (id) => Math.max(0, ...Object.values(MONSTERS).filter((m) => m.drops.some((d) => d.item === id)).map((m) => m.tier));
const MAT_SORT = {
  tier: ['Monsterstufe', (a, b) => matTier(b[0]) - matTier(a[0]) || MATERIALS[b[0]].rarity - MATERIALS[a[0]].rarity],
  rarity: ['Seltenheit', (a, b) => MATERIALS[b[0]].rarity - MATERIALS[a[0]].rarity || matTier(b[0]) - matTier(a[0])],
  count: ['Menge', (a, b) => b[1] - a[1]],
  value: ['Wert', (a, b) => MATERIALS[b[0]].value * b[1] - MATERIALS[a[0]].value * a[1]],
};
const MAT_FILTER = {
  all: ['Alle', () => true], r1: ['Häufig', (m) => m.rarity === 1], r2: ['Ungewöhnlich', (m) => m.rarity === 2],
  r3: ['Selten', (m) => m.rarity >= 3 && !m.special], special: ['Besondere', (m) => !!m.special],
};

function matsTab(s) {
  const all = Object.entries(s.inventory.mats).filter(([id]) => MATERIALS[id]);
  if (!all.length) return h('div', { class: 'card muted' }, 'Noch keine Materialien. Geh auf die Jagd!');
  const sold = (r) => { if (r.ok) { play('coin'); toast(`+${r.value} 🪙`); } else toast(r.reason, 'warn'); };
  const surplus = surplusValue(s, KEEP);
  const sort = MAT_SORT[pref('matSort', 'tier')] || MAT_SORT.tier;
  const filter = MAT_FILTER[pref('matFilter', 'all')] || MAT_FILTER.all;
  const mats = all.filter(([id]) => filter[1](MATERIALS[id])).sort(sort[1]);
  return h('div', {},
    h('div', { class: 'card row' },
      h('div', { class: 'grow' }, h('b', {}, '💰 Überschuss verkaufen'),
        h('div', { class: 'small muted' }, `Behält je ${KEEP} Stück für Schmiede und Verbessern. Seltenes wird nie verkauft.`)),
      btn(surplus ? `+${fmt(surplus)} 🪙` : 'Nichts', () => {
        if (confirm(`Überschüssige Materialien für ${surplus} Münzen verkaufen? Je ${KEEP} Stück bleiben im Lager.`)) sold(sellSurplus(s, KEEP));
      }, { cls: 'small', disabled: !surplus })),
    chipRow('matSort', Object.entries(MAT_SORT).map(([id, [n]]) => [id, n]), 'tier', { label: 'Sortieren' }),
    chipRow('matFilter', Object.entries(MAT_FILTER).map(([id, [n, fn]]) => [id, `${n} (${all.filter(([m]) => fn(MATERIALS[m])).length})`]), 'all', { label: 'Zeigen' }),
    h('div', { class: 'tiny muted', style: { margin: '2px 2px 6px' } }, 'Tippe ein Material an: Wo gibt es das?'),
    mats.map(([id, n]) => {
      const m = MATERIALS[id];
      return h('div', { class: 'list-item' },
        h('button', { class: 'mat-info grow', onClick: () => showMatSources(id) },
          h('div', { class: 'avatar' }, m.icon),
          h('div', { class: 'grow' }, h('b', { class: `rar-${m.rarity}` }, m.name), h('div', { class: 'small muted' }, `${n}× · je ${m.value} 🪙`))),
        h('div', { class: 'row', style: { gap: '4px' } },
          btn('1', () => sold(sellMat(s, id, 1)), { cls: 'secondary small' }),
          n > 1 && btn('Alle', () => { if (confirm(`${n}× ${m.name} für ${n * m.value} Münzen verkaufen?`)) sold(sellMat(s, id, n)); }, { cls: 'secondary small' })));
    }));
}

// ── Ausrüstung ───────────────────────────────────────────
const el = (g) => GEAR[g.id].element || null;
const GEAR_SORT = {
  power: ['💪 Stärke', (s) => (a, b) => gearPower(b) - gearPower(a)],
  plus: ['🔨 Verbessert', (s) => (a, b) => gearPlus(b) - gearPlus(a) || gearPower(b) - gearPower(a)],
  element: ['🔥 Element', (s) => (a, b) => (el(b) || '').localeCompare(el(a) || '') || gearPower(b) - gearPower(a)],
  set: ['🧩 Set', (s) => (a, b) => (gearSet(b.id) || '').localeCompare(gearSet(a.id) || '') || gearPower(b) - gearPower(a)],
  fresh: ['🆕 Neueste', (s) => (a, b) => b.uid - a.uid],
};
const GEAR_FILTER = {
  all: ['Alle', () => true], free: ['Frei', (s, g) => !equippedBy(s, g.uid)], worn: ['Getragen', (s, g) => !!equippedBy(s, g.uid)],
  ...Object.fromEntries(Object.entries(ELEMENTS).map(([id, e]) => [id, [e.icon, (s, g) => el(g) === id]])),
  lock: ['🔒', (s, g) => !!g.lock],
};

function gearTab(s) {
  if (!s.inventory.gear.length) return h('div', { class: 'card muted' }, 'Keine Ausrüstung vorhanden. Baue eine Schmiede!');
  const slot = pref('gearSlot', 'weapon');
  const ofSlot = s.inventory.gear.filter((g) => GEAR[g.id].slot === slot);
  const count = (x) => s.inventory.gear.filter((g) => GEAR[g.id].slot === x).length;
  const sort = GEAR_SORT[pref('gearSort', 'power')] || GEAR_SORT.power;
  const filter = GEAR_FILTER[pref('gearFilter', 'all')] || GEAR_FILTER.all;
  const list = ofSlot.filter((g) => filter[1](s, g)).sort(sort[1](s));
  const canPick = (g) => !g.lock && !equippedBy(s, g.uid);
  for (const uid of [...picked]) { const g = s.inventory.gear.find((x) => x.uid === uid); if (!g || !canPick(g)) picked.delete(uid); }

  const row = (g) => {
    const owner = equippedBy(s, g.uid);
    const on = picked.has(g.uid);
    const set = gearSet(g.id);
    return h('button', {
      class: `list-item gear-row ${on ? 'selected' : ''} ${selecting && !canPick(g) ? 'disabled' : ''}`,
      onClick: () => {
        if (!selecting) { pushView(gearView(g.uid)); return; }
        if (!canPick(g)) { toast(g.lock ? '🔒 Dieses Teil ist geschützt.' : `${owner.name} trägt dieses Teil.`); return; }
        if (on) picked.delete(g.uid); else picked.add(g.uid);
        refreshSheet();
      },
    },
    selecting && h('span', { class: `check ${on ? 'on' : ''}` }, on ? '✓' : ''),
    h('div', { class: `avatar plus-${gearPlus(g)}` }, GEAR[g.id].icon),
    h('div', { class: 'grow' },
      h('div', { class: 'row' }, h('b', { class: 'ellipsis' }, gearName(g)), g.lock && h('span', { class: 'tiny' }, '🔒'), g.rune && h('span', { class: 'tiny' }, '🔯')),
      h('div', { class: 'small muted ellipsis' }, gearStatsText(g)),
      h('div', { class: `tiny ${owner ? 'good-text' : 'muted'}` }, owner ? `trägt ${owner.avatar} ${owner.name}` : `frei${set ? ` · ${setLabel(set).icon} ${setLabel(set).name}-Set` : ''}`)),
    h('span', { class: 'sort-val' }, `${slot === 'weapon' ? '⚔️' : '🛡️'} ${gearPower(g)}`));
  };

  return h('div', {},
    segRow('gearSlot', [['weapon', `⚔️ Waffen (${count('weapon')})`], ['armor', `🛡️ Rüstungen (${count('armor')})`]], 'weapon', { cls: 'seg-big' }),
    h('div', { class: 'btn-row tools' },
      btn('🔨 Schmieden', () => openRecipes(slot), { cls: 'secondary small' }),
      btn('⚡ Alle ausrüsten', () => askEquipAll(s), { cls: 'secondary small' }),
      btn(selecting ? '✕ Fertig' : '☑️ Auswählen', () => { selecting = !selecting; picked.clear(); refreshSheet(); }, { cls: `small ${selecting ? '' : 'secondary'}` })),
    chipRow('gearSort', Object.entries(GEAR_SORT).map(([id, [n]]) => [id, n]), 'power', { label: 'Sortieren' }),
    chipRow('gearFilter', Object.entries(GEAR_FILTER).map(([id, [n, fn]]) => [id, n, ofSlot.filter((g) => fn(s, g)).length]).filter(([id, , n]) => n || id === 'all' || id === 'free').map(([id, n, k]) => [id, `${n} (${k})`]), 'all', { label: 'Zeigen' }),
    selecting && selectBar(s, list.filter(canPick)),
    list.length ? list.map(row) : h('div', { class: 'card muted small' }, 'Hier ist gerade nichts.'));
}

// Leiste der Mehrfachauswahl: schnell wählen, zerlegen, verkaufen
function selectBar(s, free) {
  const uids = [...picked];
  const finish = (r, text) => { picked.clear(); selecting = false; play(text.startsWith('♻️') ? 'forge' : 'coin'); toast(text); refreshSheet(); return r; };
  const salvage = () => {
    const sum = { mats: {}, ore: 0 };
    for (const uid of uids) {
      const p = salvagePreview(s, s.inventory.gear.find((g) => g.uid === uid));
      sum.ore += p.ore;
      for (const [id, n] of Object.entries(p.mats)) sum.mats[id] = (sum.mats[id] || 0) + n;
    }
    showModal({
      icon: '♻️', title: `${uids.length} Teil${uids.length > 1 ? 'e' : ''} zerlegen?`, text: 'Etwa die Hälfte der Materialien kommt zurück. Das lässt sich nicht rückgängig machen.',
      body: h('div', { class: 'loot-list' }, h('div', { class: 'loot' }, `+${fmt(sum.ore)} 🪨 Erz`), matsText(sum.mats).slice(0, 12).map(([id, n]) => h('div', { class: 'loot' }, `+${n} ${MATERIALS[id].icon} ${MATERIALS[id].name}`))),
      actions: [{ label: '♻️ Zerlegen', onClick: () => { const r = salvageMany(s, uids); finish(r, `♻️ ${r.n} Teile zerlegt: +${fmt(r.ore)} Erz und ${Object.values(r.mats).reduce((a, b) => a + b, 0)} Materialien.`); } }, { label: 'Abbrechen', cls: 'secondary' }],
    });
  };
  const value = uids.reduce((n, uid) => { const g = s.inventory.gear.find((x) => x.uid === uid); return n + (g ? gearValue(g.id, g.plus || 0) : 0); }, 0);
  return h('div', { class: 'card select-bar' },
    h('div', { class: 'row small' }, h('b', { class: 'grow' }, `${uids.length} gewählt`),
      btn(`Alle freien (${free.length})`, () => { free.forEach((g) => picked.add(g.uid)); refreshSheet(); }, { cls: 'secondary small' }),
      uids.length > 0 && btn('Keine', () => { picked.clear(); refreshSheet(); }, { cls: 'secondary small' })),
    h('div', { class: 'btn-row' },
      btn('♻️ Zerlegen', salvage, { cls: 'small', disabled: !uids.length }),
      btn(uids.length ? `💰 Verkaufen (+${fmt(value)})` : '💰 Verkaufen', () => {
        if (!confirm(`${uids.length} Teile für ${value} Münzen verkaufen?`)) return;
        const r = sellMany(s, uids);
        finish(r, `💰 ${r.n} Teile verkauft: +${fmt(r.coins)} 🪙`);
      }, { cls: 'secondary small', disabled: !uids.length })),
    h('div', { class: 'tiny muted' }, 'Getragenes und Geschütztes (🔒) lässt sich nicht wählen.'));
}

function askEquipAll(s) {
  showModal({
    icon: '⚡', title: 'Alle Jäger ausrüsten?',
    text: 'Verteilt Waffen und Rüstungen neu: Der stärkste Jäger bekommt das Beste, dann der nächste. Sets zählen mit. Wer unterwegs ist, behält seine Sachen.',
    actions: [
      { label: '⚡ Neu verteilen', onClick: () => { const r = equipAll(game.state); if (r.changed) { confetti(undefined, undefined, 26); toast(`⚡ ${r.changed} Jäger neu ausgerüstet – zusammen +${fmt(r.gain)} Kampfkraft.`); } else toast('Alle tragen schon das Beste.'); refreshSheet(); } },
      { label: 'Abbrechen', cls: 'secondary' },
    ],
  });
}
