// Bestienarena: Reiter im Jagd-Menü. Trupp wählen, Tickets, Rekorde, Lohn; die Kämpfe laufen im Bosskampf-Bildschirm.
import { game } from '../../game.js';
import { CONFIG } from '../../config.js';
import { MATERIALS } from '../../data/items.js';
import { CHESTS } from '../../data/chests.js';
import { getHunter } from '../../core/state.js';
import {
  arenaOpen, arenaState, ticketsLeft, arenaTickets, weekBest, startArena, arenaStatus, arenaFight, arenaField, finishRound, endArena, ARENA_MODS,
} from '../../systems/arena.js';
import { huntPartyMax } from '../../systems/expeditions.js';
import { canWork, attackPower } from '../../systems/hunters.js';
import { strongestParty } from '../../systems/loadout.js';
import { MONSTERS } from '../../data/monsters.js';
import { nextMidnight } from '../../systems/daily.js';
import { h, btn, fmt } from '../dom.js';
import { refreshSheet, closeSheet, toast, showModal } from '../overlays.js';
import { hunterRow } from './common.js';
import { fightScreen } from '../bossfight.js';
import { fieldScreen } from '../field.js';
import { pref, segRow } from '../listtools.js';
import { confetti } from '../fx.js';

const sel = { party: [], potions: 0 };

function lootText(loot) {
  const parts = [`${fmt(loot.coins)} 🪙`];
  if (loot.marks) parts.push(`${loot.marks} 🎖️`);
  for (const [id, n] of Object.entries(loot.chests || {})) parts.push(`${n}× ${CHESTS[id]?.icon}`);
  for (const [id, n] of Object.entries(loot.mats || {})) parts.push(`${n}× ${MATERIALS[id]?.icon}`);
  return parts.join(' · ');
}

function showSummary(sum) {
  if (!sum) return;
  if (sum.record) confetti();
  showModal({
    icon: sum.record ? '🏆' : '🏟️',
    title: sum.record ? `Neuer Rekord: Runde ${sum.cleared}!` : `Arena: ${sum.cleared} Runde${sum.cleared === 1 ? '' : 'n'} geschafft`,
    text: sum.cleared ? `Lohn: ${lootText(sum.loot)}` : 'Diesmal ging nichts – beim nächsten Ticket klappt es!',
  });
}

// Eine Runde im Kampfbildschirm spielen; danach weiter, aufhören oder Ende
const selfSteer = () => pref('arenaMode', 'field') === 'field';
function openRound() {
  const s = game.state;
  const field = selfSteer();
  const f = field ? arenaField(s) : arenaFight(s);
  if (!f) return;
  closeSheet();
  const run = arenaState(s).run;
  const mod = ARENA_MODS[f.arena.mod];
  (field ? fieldScreen : fightScreen)(f, {
    monsterId: run.spec.monsterId, veteran: false, cls: 'arena',
    title: `🏟️ Runde ${f.arena.round} · ${f.m.name}`,
    sub: `${mod ? `${mod.icon} ${mod.name}: ${mod.text}` : 'Aufwärmrunde'}${f.arena.mult > 1.001 ? ` · Stärke ×${f.arena.mult.toFixed(2)}` : ''} · ${field ? CONFIG.field.arenaTime : CONFIG.arena.timeLimit} s`,
    quitText: 'Lauf beenden? Diese Runde zählt als verloren – den Lohn der geschafften Runden behältst du.',
    onQuit: () => showSummary(endArena(game.state)),
    result: (r, close) => {
      const res = finishRound(game.state, f);
      if (!res) return [h('button', { class: 'btn block', onClick: () => close(true) }, 'Weiter')];
      if (res.won && field) res.log = res.log.length ? res.log : ['Weiter so!'];
      if (res.won) {
        return [
          h('p', { class: 'small' }, `Runde ${res.round} geschafft! ${res.log.join(' · ')}`),
          h('p', { class: 'small muted' }, `Zwischen den Runden: +${Math.round(CONFIG.arena.heal * 100)} % Leben, Ohnmächtige stehen mit ${Math.round(CONFIG.arena.revive * 100)} % wieder auf.`),
          h('button', { class: 'btn block arena-next', onClick: () => { close(true); setTimeout(openRound, 320); } }, `⚔️ Weiter zu Runde ${res.round + 1}`),
          h('button', {
            class: 'arena-stop',
            onClick: () => {
              if (!confirm(`Lauf nach Runde ${res.round} beenden? Der Lohn bleibt, das Ticket ist verbraucht.`)) return;
              close(true); showSummary(endArena(game.state));
            },
          }, '🏁 Lauf beenden'),
        ];
      }
      return [
        h('p', { class: 'small' }, `Ausgeschieden in Runde ${res.summary.cleared + 1}.`),
        h('button', { class: 'btn block', onClick: () => { close(true); showSummary(res.summary); } }, 'Weiter'),
      ];
    },
  });
}

function rewardsCard() {
  const R = CONFIG.arena;
  return h('div', { class: 'card small' },
    h('b', {}, 'Lohn je geschaffter Runde'),
    h('div', { style: { marginTop: '4px' } }, `🪙 Münzen je Runde (wächst) · 🎖️ Jagdmarke alle ${R.marksEvery} Runden`),
    h('div', {}, Object.entries(R.chests).map(([n, id]) => `Runde ${n}: ${CHESTS[id].icon}`).join(' · ')),
    h('div', {}, `Ab Runde ${R.shardsFrom}: je Runde 1 🌠 Legendensplitter`),
    h('div', { class: 'muted', style: { marginTop: '4px' } }, `Gegner: anfangs 5 Stufen unter deinem stärksten Monster, alle 2 Runden stärker; ab Runde 12 +${Math.round(R.growth * 100)} % je Runde. Ab Runde 3 mit Modifikator (${Object.values(ARENA_MODS).map((m) => m.icon).join(' ')}).`));
}

// Steuern (Revier) oder Tippen – jederzeit umschaltbar, auch mitten im Lauf
const modeRow = () => h('div', { style: { margin: '8px 0 2px' } }, segRow('arenaMode', [['field', '🎮 Selbst steuern'], ['tap', '👆 Tipp-Kampf']], 'field'));

export function arenaTab(s) {
  if (!arenaOpen(s)) {
    return h('div', { class: 'card center' }, h('div', { class: 'big-icon' }, '🏟️'), h('b', {}, 'Die Bestienarena ist noch geschlossen'),
      h('div', { class: 'small muted' }, 'Sie öffnet, sobald dein Dorf ein Monster der Stufe 4 erlegt hat.'));
  }
  const a = arenaState(s);
  if (a.run) {
    const run = a.run;
    return h('div', {},
      h('div', { class: 'card arena-hero' },
        h('div', { class: 'row' }, h('span', { class: 'big-icon' }, '🏟️'),
          h('div', { class: 'grow' }, h('b', {}, `Lauf offen: Runde ${run.round}`), h('div', { class: 'small muted' }, `${run.cleared} geschafft · ${run.party.map((uid) => getHunter(s, uid)?.avatar).join(' ')} · 🧪 ${run.potions - run.potionsUsed}`))),
        run.cleared > 0 && h('div', { class: 'small', style: { marginTop: '6px' } }, `Bisher: ${lootText(run.loot)}`),
        modeRow(),
        h('div', { class: 'btn-row' }, btn(`⚔️ Runde ${run.round} kämpfen`, () => openRound()),
          btn('🏁 Beenden', () => { if (confirm('Lauf beenden und Lohn sichern?')) showSummary(endArena(s)); }, { cls: 'secondary' }))));
  }
  sel.party = sel.party.filter((uid) => { const x = getHunter(s, uid); return x && canWork(x); });
  const maxPot = Math.min(CONFIG.arena.maxPotions, Math.floor(s.resources.potions));
  sel.potions = Math.min(sel.potions, maxPot);
  const status = arenaStatus(s, sel.party, sel.potions);
  const left = ticketsLeft(s);
  const candidates = s.hunters.filter((x) => canWork(x) || sel.party.includes(x.uid)).sort((x, y) => attackPower(s, y) - attackPower(s, x));
  return h('div', {},
    h('div', { class: 'card arena-hero' },
      h('div', { class: 'row' }, h('span', { class: 'big-icon' }, '🏟️'),
        h('div', { class: 'grow' }, h('b', {}, 'Bestienarena'),
          h('div', { class: 'small muted' }, 'Bosskämpfe am Stück – du steuerst selbst. Wie weit kommt dein Trupp?')),
        h('div', { class: 'center' }, h('div', { class: 'tiny muted' }, 'Rekord'), h('b', { class: 'arena-best' }, a.best || '–'))),
      h('div', { class: 'row small', style: { marginTop: '8px' } },
        h('span', { class: 'tag' }, `🎟️ ${left}/${arenaTickets(s)} Tickets`),
        h('span', { class: 'tag' }, `📅 Woche: Runde ${weekBest(s) || '–'}`),
        h('span', { class: 'tag' }, `🏟️ ${a.runs || 0} Läufe`),
        left < 1 && h('span', { class: 'small muted' }, 'neue in ', h('b', { dataset: { countdown: nextMidnight(s.time) } }, ''))),
      a.last && h('div', { class: 'small muted', style: { marginTop: '6px' } }, `Letzter Lauf: ${a.last.cleared} Runden${a.last.record ? ' (Rekord!)' : ''} · ${lootText(a.last.loot)}`)),
    h('div', { class: 'card launch' },
      h('div', { class: 'row' },
        h('div', { class: 'grow' }, h('div', { class: 'small muted' }, `Trupp ${sel.party.length}/${huntPartyMax(s)} · Jäger bleiben unverletzt`),
          h('div', { class: 'launch-party' }, sel.party.length ? sel.party.map((uid) => getHunter(s, uid)?.avatar).join(' ') : 'Jäger unten antippen'))),
      h('div', { class: 'row', style: { marginTop: '6px' } },
        h('span', { class: 'small grow' }, `🧪 Tränke für den ganzen Lauf (höchstens ${CONFIG.arena.maxPotions}, Rest kommt zurück)`),
        h('div', { class: 'stepper' },
          h('button', { onClick: () => { sel.potions = Math.max(0, sel.potions - 1); refreshSheet(); } }, '−'),
          h('span', { class: 'v' }, sel.potions),
          h('button', { onClick: () => { sel.potions = Math.min(maxPot, sel.potions + 1); refreshSheet(); } }, '+'))),
      h('div', { class: 'btn-row' }, btn('⭐ Stärkster Trupp', () => {
        const top = Object.keys(s.stats.hunts).filter((id) => MONSTERS[id]).sort((x, y) => MONSTERS[y].tier - MONSTERS[x].tier)[0];
        if (top) sel.party = strongestParty(s, top);
        sel.potions = maxPot; refreshSheet();
      }, { cls: 'secondary small' })),
      modeRow(),
      h('div', { class: 'btn-row' }, btn(status.ok ? '🏟️ Lauf starten (1 Ticket)' : status.reason, () => {
        const r = startArena(s, sel.party, sel.potions);
        if (!r.ok) { toast(r.reason, 'warn'); return; }
        sel.potions = 0;
        openRound();
      }, { disabled: !status.ok }))),
    rewardsCard(),
    h('div', { class: 'section-title' }, `Trupp (${sel.party.length}/${huntPartyMax(s)})`),
    candidates.map((x) => {
      const chosen = sel.party.includes(x.uid);
      return hunterRow(s, x, {
        selected: chosen,
        right: h('div', { class: 'center small' }, `⚔️ ${Math.round(attackPower(s, x))}`),
        onClick: () => {
          if (chosen) sel.party = sel.party.filter((u) => u !== x.uid);
          else if (sel.party.length < huntPartyMax(s)) sel.party.push(x.uid);
          else toast(`Höchstens ${huntPartyMax(s)} Jäger.`);
          refreshSheet();
        },
      });
    }));
}

export const arenaBadge = (s) => (arenaOpen(s) && !arenaState(s).run && ticketsLeft(s) > 0 ? ticketsLeft(s) : 0);
