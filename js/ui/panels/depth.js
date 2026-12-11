// Grollende Tiefe: Wochenregel, Wochenbelohnungen, laufender Abstieg und Planung (Teil des Jagd-Menüs).
import { game } from '../../game.js';
import { CONFIG } from '../../config.js';
import { MATERIALS } from '../../data/items.js';
import { DEPTH_RULES } from '../../data/depth.js';
import { getHunter } from '../../core/state.js';
import { canWork, maxHp, attackPower } from '../../systems/hunters.js';
import {
  depthState, weekRule, weekInfo, weekEndsAt, weeklyRewards, claimWeekly, checkpoints, depthPartyMax, depthStatus,
  startDepth, recallDepth, floorStats, floorReward, isBossFloor, estimateDepth, floorFoe, floorLabel, FLOOR_TYPES, AFFIXES,
} from '../../systems/depth.js';
import { ELEMENTS } from '../../data/elements.js';
import { GEAR } from '../../data/items.js';
import { h, btn, bar } from '../dom.js';
import { refreshSheet, toast, showModal } from '../overlays.js';
import { hunterRow } from './common.js';
import { elixirPicker } from './alchemy.js';
import { confetti } from '../fx.js';

const sel = { party: [], potions: 0, start: 1, elixir: null };
let estimate = null; // { key, value }

function effectText(fx) {
  const parts = [];
  for (const [k, v] of Object.entries(fx.resources || {})) parts.push(`${v} ${{ coins: '🪙', potions: '🧪', ore: '🪨', food: '🍖', herbs: '🌿' }[k] || k}`);
  for (const [k, v] of Object.entries(fx.chests || {})) parts.push(`${v}× ${k === 'aeltesten' ? '💎' : '🎁'}`);
  for (const [k, v] of Object.entries(fx.mats || {})) parts.push(`${v} ${MATERIALS[k].icon}`);
  return parts.join(' · ');
}

export function depthTab(s) {
  const d = depthState(s);
  const rule = weekRule(s);
  const wk = weekInfo(s);
  return h('div', {},
    h('div', { class: 'card depth-hero' },
      h('div', { class: 'row' },
        h('span', { class: 'depth-icon' }, '🕳️'),
        h('div', { class: 'grow' },
          h('b', {}, 'Die Grollende Tiefe'),
          h('div', { class: 'small muted' }, `Bestmarke: Ebene ${d.best} · ${(s.inventory.mats.tiefenkristall || 0)} 🔹 Tiefenkristalle`)),
        h('div', { class: 'center small' }, h('div', { class: 'muted' }, 'Rekord'), h('b', { class: 'depth-best' }, d.best))),
      h('div', { class: 'small muted', style: { marginTop: '6px' } },
        `Ebene für Ebene abwärts (je ${Math.round(CONFIG.depth.floorSec / 60)} Min.), Lebenspunkte und Tränke tragen sich weiter. Alle ${CONFIG.depth.bossEvery} Ebenen ein Wächter und ein Kontrollpunkt. Tiefenkristalle braucht die Schmiede für Verbesserungen über +5.`)),
    abyssCard(s),
    h('div', { class: 'card week-rule' },
      h('div', { class: 'row' }, h('span', { class: 'big-icon' }, rule.icon),
        h('div', { class: 'grow' }, h('div', { class: 'small muted' }, 'Regel dieser Woche'), h('b', {}, rule.name), h('div', { class: 'small' }, rule.desc)),
        h('div', { class: 'center small' }, h('div', { class: 'muted' }, 'neu in'), h('b', { dataset: { countdown: weekEndsAt(s) } }, ''))),
      h('div', { class: 'small muted', style: { marginTop: '6px' } }, `Wochenbestmarke: Ebene ${wk.best}`),
      h('div', { class: 'week-rewards' }, weeklyRewards(s).map((r) => h('div', { class: `wr ${r.claimed ? 'claimed' : r.reached ? 'ready' : ''}` },
        h('b', {}, `Ebene ${r.floor}`), h('div', { class: 'small' }, effectText(r.reward)),
        r.claimed ? h('span', { class: 'tag good' }, '✓') : r.reached
          ? btn('Abholen', (e) => { const x = claimWeekly(s, r.floor); if (x.ok) confetti(e.clientX, e.clientY, 18); }, { cls: 'small' })
          : h('span', { class: 'tag' }, '🔒'))))),
    d.run ? runCard(s, d.run) : planner(s),
    d.lastReport && !d.run && h('div', { class: 'btn-row' }, btn('📜 Letzter Abstieg', () => showDepthReport(d.lastReport), { cls: 'secondary small' })));
}

// Fortschritt zur ultimativen Abgrund-Ausrüstung (Rezepte in data/items.js, Funde in CONFIG.depth.finds)
function abyssCard(s) {
  const have = (id) => s.inventory.mats[id] || 0;
  const F = CONFIG.depth.finds;
  const rare = ['tiefenkristall', 'abgrundsplitter', 'leerenherz', 'sternenstahl'];
  return h('div', { class: 'card abyss-card' },
    h('b', {}, '✦ Abgrund-Schmiede'),
    h('div', { class: 'small muted' }, 'Die ultimative Ausrüstung entsteht nur aus Funden der Tiefe. Jede Ebene wird neu ausgewürfelt: Kampf, 💀 Elite, 👹 Horde, 💰 Schatzkammer, ⛲ Quelle oder 🪤 Falle. Elite, Horden, Schätze und Wächter bringen öfter Seltenes; seltene Funde bleiben auch bei einer Niederlage erhalten.'),
    h('div', { class: 'row wrap small', style: { marginTop: '6px' } }, rare.map((id) => h('span', { class: 'tag rare-find' }, `${MATERIALS[id].icon} ${MATERIALS[id].name} ${have(id)}`))),
    h('div', { class: 'tiny muted', style: { marginTop: '4px' } }, `🟣 ab Ebene ${F.abgrundsplitter.from} · 🖤 Wächter ab Ebene ${F.leerenherz.from} · ✴️ ab Ebene ${F.sternenstahl.from}`),
    ['abgrundklinge', 'abgrundpanzer'].map((gid) => {
      const r = GEAR[gid].recipe.mats;
      const ok = Object.entries(r).every(([m, n]) => have(m) >= n);
      return h('div', { class: `small abyss-recipe ${ok ? 'good-text' : ''}`, style: { marginTop: '4px' } },
        `${GEAR[gid].icon} ${GEAR[gid].name}: `, Object.entries(r).map(([m, n]) => `${MATERIALS[m].icon} ${Math.min(have(m), n)}/${n}`).join(' · '),
        ok ? ' → in der Schmiede herstellbar!' : '');
    }));
}

function runCard(s, run) {
  const fl = run.next || { floor: run.floor, type: isBossFloor(run.floor) ? 'boss' : 'fight', monsterId: floorStats(s, run.floor).id, affixes: [], variance: 1 };
  const foe = floorFoe(s, fl);
  const T = FLOOR_TYPES[fl.type];
  const rare = Object.entries(run.loot.mats).filter(([id]) => MATERIALS[id]?.special);
  const hunters = run.party.map((uid) => getHunter(s, uid)).filter(Boolean);
  return h('div', { class: 'card depth-run' },
    h('div', { class: 'row' },
      h('span', { class: 'big-icon' }, foe ? foe.icon : T.icon),
      h('div', { class: 'grow' },
        h('b', {}, `Ebene ${run.floor} · ${floorLabel(fl)}`),
        h('div', { class: 'small muted' }, foe ? `${foe.name} · ❤️ ${foe.hp} · ⚔️ ${foe.atk}${foe.hits > 1 ? ` ×${foe.hits}` : ''}${foe.weak ? ` · schwach: ${ELEMENTS[foe.weak].icon}` : ''}` : { treasure: 'Hier glänzt etwas im Fels …', spring: 'Klares Wasser plätschert – Zeit zum Ausruhen.', trap: 'Der Boden wirkt brüchig …' }[fl.type])),
      h('div', { class: 'center small' }, h('div', { class: 'muted' }, foe ? 'Kampf in' : 'erreicht in'), h('b', { dataset: { countdown: run.nextAt } }, ''))),
    h('div', { class: 'bar thick', dataset: { span: `${run.nextAt - CONFIG.depth.floorSec * 1000},${run.nextAt}` } }, h('i', { class: 'span-fill' })),
    h('div', { class: 'depth-party' }, hunters.map((x) => h('div', { class: 'dp' },
      h('span', {}, x.avatar), h('div', { class: 'small ellipsis' }, x.name),
      h('div', { class: 'bar hp', dataset: { hp: x.uid } }, h('i', { style: { width: `${Math.round((x.hp / maxHp(s, x)) * 100)}%` } }))))),
    h('div', { class: 'row wrap small', style: { marginTop: '6px' } },
      h('span', { class: 'tag' }, `🧪 ${run.potionsLeft}`),
      h('span', { class: 'tag good' }, `✅ ${run.cleared} Ebenen`),
      h('span', { class: 'tag gold' }, `🪙 ${run.loot.coins}`),
      h('span', { class: 'tag rar-3' }, `🔹 ${run.loot.crystals}`),
      h('span', { class: 'tag' }, `${Object.entries(run.loot.mats).filter(([id]) => !MATERIALS[id]?.special).reduce((a, [, b]) => a + b, 0)} Teile`),
      rare.map(([id, n]) => h('span', { class: 'tag rare-find' }, `${MATERIALS[id].icon} ${MATERIALS[id].name} ×${n}`)),
      Object.entries(run.loot.chests || {}).map(([id, n]) => h('span', { class: 'tag gold' }, `${id === 'aeltesten' ? '💎' : '🎁'} ×${n}`))),
    run.log.length > 0 && h('div', { class: 'log small', style: { marginTop: '6px' } }, run.log.slice(0, 6).map((l) => h('div', {}, l))),
    h('div', { class: 'btn-row' }, btn('📯 Zurückrufen (Beute behalten)', () => {
      if (confirm('Den Trupp zurückrufen? Alle Beute bisher bleibt erhalten.')) recallDepth(s);
    }, { cls: 'secondary' })),
    h('div', { class: 'small muted' }, 'Bei einer Niederlage gehen 30 % der Beute verloren. Erschöpft und ohne Tränke kehrt der Trupp von selbst um.'));
}

function planner(s) {
  const rule = weekRule(s);
  const max = depthPartyMax(s);
  const cps = checkpoints(s);
  if (!cps.includes(sel.start)) sel.start = cps[cps.length - 1];
  sel.party = sel.party.filter((uid) => { const x = getHunter(s, uid); return x && canWork(x); }).slice(0, max);
  if (rule.noPotions) sel.potions = 0;
  sel.potions = Math.min(sel.potions, Math.floor(s.resources.potions));
  const st = depthStatus(s, sel.party, sel.potions, sel.start);
  const key = `${sel.party.join(',')}|${sel.potions}|${sel.start}|${s.depth.best}`;
  if (estimate?.key !== key) estimate = { key, value: sel.party.length ? estimateDepth(s, sel.party, sel.potions, sel.start) : null };
  const est = estimate.value;
  const first = floorStats(s, sel.start);
  const rw = floorReward(s, sel.start);
  const candidates = s.hunters.filter((x) => canWork(x) || sel.party.includes(x.uid)).sort((a, b) => attackPower(s, b) - attackPower(s, a));
  return h('div', {},
    h('div', { class: 'card launch depth-launch' },
      h('div', { class: 'small muted' }, 'Start auf Ebene'),
      h('div', { class: 'chips' }, cps.map((f) => h('button', { class: `chip ${f === sel.start ? 'active' : ''}`, onClick: () => { sel.start = f; refreshSheet(); } }, f === 1 ? 'Ebene 1' : `🚩 ${f}`))),
      h('div', { class: 'row', style: { marginTop: '6px' } },
        h('div', { class: 'grow' },
          h('div', { class: 'small muted' }, `Trupp ${sel.party.length}/${max}${rule.maxParty ? ' (Wochenregel)' : ''}`),
          h('div', { class: 'launch-party' }, sel.party.length ? sel.party.map((uid) => getHunter(s, uid)?.avatar).join(' ') : 'Jäger unten antippen')),
        h('div', { class: 'center' }, h('div', { class: 'small muted' }, 'erwartet'), h('b', { class: 'depth-est' }, est ? `Ebene ${est.median}` : '–'),
          est && h('div', { class: 'tiny muted' }, `${est.low}–${est.high}`))),
      !rule.noPotions && h('div', { class: 'row', style: { marginTop: '6px' } },
        h('span', { class: 'small grow' }, `🧪 Tränke (Vorrat ${Math.floor(s.resources.potions)})`),
        h('div', { class: 'stepper' },
          h('button', { onClick: () => { sel.potions = Math.max(0, sel.potions - 1); refreshSheet(); } }, '−'),
          h('span', { class: 'v' }, sel.potions),
          h('button', { onClick: () => { sel.potions = Math.min(Math.floor(s.resources.potions), sel.potions + 1); refreshSheet(); } }, '+'))),
      elixirPicker(s, sel.elixir, (e) => { sel.elixir = e; refreshSheet(); }),
      h('div', { class: 'small muted', style: { marginTop: '4px' } }, `Erste Ebene: ${first.icon} ${first.name} (❤️ ${first.hp}) · je Ebene ca. ${rw.coins} 🪙 und ${rw.crystals}+ 🔹`),
      h('div', { class: 'btn-row' }, btn(st.ok ? '🕳️ Abstieg beginnen' : st.reason, () => {
        const r = startDepth(s, sel.party, sel.potions, sel.start, { elixir: sel.elixir });
        if (r.ok) { sel.party = []; sel.potions = 0; sel.elixir = null; } else toast(r.reason, 'warn');
      }, { disabled: !st.ok }))),
    h('div', { class: 'section-title' }, 'Trupp wählen (mindestens 50 % Leben)'),
    candidates.map((x) => {
      const chosen = sel.party.includes(x.uid);
      const weak = x.hp < maxHp(s, x) * 0.5;
      return hunterRow(s, x, {
        selected: chosen, disabled: weak && !chosen,
        right: h('span', { class: 'small' }, `⚔️ ${Math.round(attackPower(s, x))}`),
        onClick: () => {
          if (chosen) sel.party = sel.party.filter((u) => u !== x.uid);
          else if (weak) { toast(`${x.name} ist zu verletzt.`); return; }
          else if (sel.party.length < max) sel.party.push(x.uid);
          else { toast(`Höchstens ${max} Jäger.`); return; }
          refreshSheet();
        },
      });
    }));
}

export function showDepthReport(r) {
  const rule = DEPTH_RULES[r.rule];
  const title = { defeat: 'Niederlage in der Tiefe', retreat: 'Erschöpft zurück', recall: 'Zurückgerufen' }[r.reason] || 'Zurück aus der Tiefe';
  r.seen = true;
  showModal({
    icon: r.reason === 'defeat' ? '💫' : '🕳️',
    title,
    text: `Ebene ${r.startFloor} bis ${Math.max(r.startFloor, r.reached)} · ${r.cleared} Ebenen geschafft${rule ? ` · ${rule.icon} ${rule.name}` : ''}`,
    body: h('div', {},
      h('div', { class: 'row wrap small', style: { justifyContent: 'center' } },
        h('span', { class: 'tag gold' }, `🪙 ${r.coins}`),
        h('span', { class: 'tag rar-3' }, `🔹 ${r.crystals} Tiefenkristalle`),
        Object.entries(r.mats).map(([id, n]) => h('span', { class: `tag ${MATERIALS[id].special ? 'rare-find' : `rar-${MATERIALS[id].rarity}`}` }, `${MATERIALS[id].icon} ${MATERIALS[id].special ? MATERIALS[id].name + ' ' : ''}×${n}`)),
        Object.entries(r.chests || {}).map(([id, n]) => h('span', { class: 'tag gold' }, `${id === 'aeltesten' ? '💎 Ältestenkiste' : '🎁 Jagdkiste'} ×${n}`)),
        h('span', { class: 'tag' }, `⭐ +${r.xp} EP`)),
      r.reason === 'defeat' && h('p', { class: 'small muted' }, '30 % der Beute gingen bei der Flucht verloren.'),
      h('div', { class: 'log small', style: { maxHeight: '140px', overflow: 'auto', marginTop: '6px' } }, r.log.slice(0, 12).map((l) => h('div', {}, l)))),
    actions: [{ label: 'Weiter' }],
  });
}
