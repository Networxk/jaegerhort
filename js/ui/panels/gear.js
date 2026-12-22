// Ausrüstungsteil im Detail: Werte, Verbessern (+1 … +5), Verkaufen.
import { game } from '../../game.js';
import { CONFIG } from '../../config.js';
import { GEAR, SLOT_NAMES, MATERIALS } from '../../data/items.js';
import { equippedBy, gearValue, sellGear, equip } from '../../systems/inventory.js';
import {
  upgradeCost, upgradeGearStatus, upgradeGear, gearAtk, gearDef, gearName, gearPlus, bestForgeLevel, maxPlusFor, gearSet, setLabel, salvagePreview, salvageGear,
  oreDeposited, oreStillNeeded, depositOre, gearPower, reachablePlus, upgradeAllTheWay,
} from '../../systems/gear.js';
import { attackPower } from '../../systems/hunters.js';
import { toggleLock } from '../../systems/loadout.js';
import { MONSTERS } from '../../data/monsters.js';
import { RUNES, runeCost } from '../../data/runes.js';
import { matChip } from '../matsource.js';
import { runesOpen, runeStatus, socketRune, runeLabel, runeValue, runeCostFor, maxRuneGrade, gradeLabel } from '../../systems/runes.js';
import { h, btn, costView, fmt, bar } from '../dom.js';
import { popView, pushView, toast } from '../overlays.js';
import { bump, confetti } from '../fx.js';
import { play } from '../sound.js';
import { gearStatsText, matsView, hunterRow } from './common.js';

const stars = (plus, max) => '★'.repeat(plus) + '☆'.repeat(Math.max(0, max - plus));

// Runen (ab Chronik-Kapitel 4): eine je Teil, drei Grade; eine neue ersetzt die alte
function runeBlock(s, g) {
  if (!runesOpen(s)) return null;
  const grades = Array.from({ length: maxRuneGrade(s) }, (_, i) => i + 1);
  const costText = (gr) => { const c = runeCostFor(s, gr); return `${c.cost.coins} 🪙 · ${Object.entries(c.mats).map(([m, n]) => `${n} ${MATERIALS[m].icon}`).join(' ')}`; };
  return h('div', { class: 'card rune-card' },
    h('div', { class: 'row' }, h('b', { class: 'grow' }, '✨ Rune'), h('span', { class: `tag ${g.rune ? 'gold' : ''}` }, g.rune ? `${runeLabel(g.rune)} (+${Math.round(runeValue(g.rune) * 100)} %)` : 'keine')),
    h('div', { class: 'row wrap small', style: { marginTop: '4px' } }, Object.keys(runeCost(grades.length).mats).map((m) => matChip(s, m, null, { cls: '' }))),
    h('div', { class: 'tiny muted' }, `Kosten je Grad – ${grades.map((gr) => `${gradeLabel(gr)}: ${costText(gr)}`).join(' · ')}. Eine neue Rune ersetzt die alte.${grades.length < 4 ? ' Grad IV: Runenschmiede Stufe 3.' : ''}`),
    Object.entries(RUNES).map(([type, r]) => h('div', { class: 'row small rune-row' },
      h('span', { class: 'grow' }, `${r.icon} ${r.name} – +${Math.round(r.per * 100)} % ${r.desc} je Grad`),
      grades.map((gr) => {
        const st = runeStatus(s, g, type, gr);
        return btn(gradeLabel(gr), () => {
          if (g.rune && !confirm(`${runeLabel(g.rune)} durch ${r.name} ${gradeLabel(gr)} ersetzen?`)) return;
          const res = socketRune(s, g.uid, type, gr);
          if (!res.ok) toast(res.reason, 'warn');
        }, { cls: 'small secondary', disabled: !st.ok, title: st.ok ? costText(gr) : st.reason });
      }))));
}

// Jäger für ein Ausrüstungsteil wählen: zeigt, was sich für jeden ändern würde
function gearHunterPicker(uid) {
  return {
    id: 'gear-hunter',
    title: 'Wem geben?',
    render: () => {
      const s = game.state;
      const g = s.inventory.gear.find((x) => x.uid === uid);
      if (!g) return null;
      const slot = GEAR[g.id].slot;
      const now = (x) => { const cur = s.inventory.gear.find((y) => y.uid === x[slot]); return cur ? gearPower(cur) : 0; };
      const list = s.hunters.filter((x) => !x.expUid).sort((a, b) => attackPower(s, b) - attackPower(s, a));
      return h('div', {}, list.map((x) => {
        const diff = gearPower(g) - now(x);
        return hunterRow(s, x, {
          selected: x[slot] === uid,
          right: h('span', { class: `sort-val ${diff > 0 ? 'good-text' : diff < 0 ? 'bad-text' : ''}` }, x[slot] === uid ? 'trägt es' : `${diff > 0 ? '▲ +' : diff < 0 ? '▼ ' : '± '}${diff}`),
          onClick: () => { const r = equip(s, x.uid, uid); if (!r.ok) toast(r.reason, 'warn'); else popView(); },
        });
      }));
    },
  };
}

export function gearView(uid) {
  return {
    id: 'gear',
    title: () => { const g = game.state.inventory.gear.find((x) => x.uid === uid); return g ? `${GEAR[g.id].icon} ${gearName(g)}` : ''; },
    render: () => {
      const s = game.state;
      const g = s.inventory.gear.find((x) => x.uid === uid);
      if (!g) return null;
      const def = GEAR[g.id];
      const owner = equippedBy(s, g.uid);
      const plus = gearPlus(g);
      const next = upgradeCost(g, s);
      const status = upgradeGearStatus(s, g);
      const isWeapon = def.slot === 'weapon';
      const now = isWeapon ? gearAtk(g) : gearDef(g);
      const after = next && (isWeapon ? gearAtk(g, next.target) : gearDef(g, next.target));
      const icon = h('div', { class: 'gear-big' }, def.icon);
      const set = gearSet(g.id);

      return h('div', {},
        h('div', { class: `card gear-hero plus-${plus}` },
          icon,
          h('div', { class: `gear-stars ${maxPlusFor(s) > 5 ? 'ten' : ''}` }, stars(plus, maxPlusFor(s))),
          h('div', { class: 'center small muted' }, `${SLOT_NAMES[def.slot]} · ${gearStatsText(g)}`),
          set && h('div', { class: 'center', style: { marginTop: '6px' } }, h('span', { class: 'tag set-tag' }, `${setLabel(set).icon} ${setLabel(set).name}-Set`)),
          def.ultimate && h('div', { class: 'center', style: { marginTop: '4px' } }, h('span', { class: 'tag ultimate-tag' }, '✦ Ultimative Ausrüstung')),
          owner && h('div', { class: 'center', style: { marginTop: '6px' } }, h('span', { class: 'tag good' }, `getragen von ${owner.avatar} ${owner.name}`)),
          h('div', { class: 'btn-row' },
            btn(owner ? '🔁 Anderem Jäger geben' : '👤 Einem Jäger geben', () => pushView(gearHunterPicker(uid)), { cls: 'small secondary' }),
            btn(g.lock ? '🔒 Geschützt' : '🔓 Schützen', () => { const on = toggleLock(s, uid); toast(on ? '🔒 Dieses Teil kann nicht mehr versehentlich zerlegt oder verkauft werden.' : '🔓 Schutz aufgehoben.'); }, { cls: `small ${g.lock ? '' : 'secondary'}` }))),

        h('div', { class: 'section-title' }, '🔨 Verbessern'),
        next
          ? h('div', { class: 'card' },
            h('div', { class: 'row' },
              h('b', { class: 'grow' }, `Stufe +${next.target}`),
              h('span', { class: 'upgrade-arrow' }, `${isWeapon ? '⚔️' : '🛡️'} ${now} → `, h('b', { class: 'up' }, after))),
            h('div', { class: 'small muted', style: { marginTop: '6px' } }, 'Kosten'),
            // Erz: nur, was noch fehlt (Eingezahltes liegt schon in der Schmiede)
            costView(s, oreStillNeeded(g, next) ? { ...next.cost, ore: oreStillNeeded(g, next) } : { coins: next.cost.coins }),
            matsView(s, next.mats),
            next.cost.ore > 0 && h('div', { class: 'ore-deposit' },
              h('div', { class: 'row small' }, h('span', { class: 'grow' }, `⛏️ Erz in der Schmiede: ${fmt(oreDeposited(g))} / ${fmt(next.cost.ore)}`),
                oreStillNeeded(g, next) > 0 && h('span', { class: 'muted' }, `Lager: ${fmt(Math.floor(s.resources.ore || 0))}`)),
              bar(oreDeposited(g) / next.cost.ore, 'thick'),
              oreStillNeeded(g, next) > 0 && h('div', { class: 'tiny muted' }, 'Großes Erz-Paket? Zahl es in Raten ein – die Schmiede bewahrt es auf, auch über die Lagergrenze hinaus.'),
              oreStillNeeded(g, next) > 0 && (s.resources.ore || 0) >= 1 && h('div', { class: 'btn-row' },
                btn(`⛏️ ${fmt(Math.min(Math.floor(s.resources.ore || 0), oreStillNeeded(g, next)))} Erz einzahlen`, () => { const r = depositOre(s, uid); if (!r.ok) toast(r.reason, 'warn'); }, { cls: 'secondary' }))),
            h('div', { class: 'small muted', style: { marginTop: '6px' } },
              `Braucht Schmiede Stufe ${next.forgeLevel}${bestForgeLevel(s) ? ` (deine: Stufe ${bestForgeLevel(s)})` : ' – noch keine gebaut'}`),
            h('div', { class: 'btn-row' }, btn(status.ok ? `🔨 Auf +${next.target} verbessern` : status.reason, () => {
              const r = upgradeGear(s, uid);
              if (!r.ok) { toast(r.reason, 'warn'); return; }
              play('forge');
              const rect = icon.getBoundingClientRect();
              confetti(rect.left + rect.width / 2, rect.top + rect.height / 2, 22);
              setTimeout(() => bump(document.querySelector('.gear-big'), 'forged'), 20);
            }, { disabled: !status.ok }),
            status.ok && reachablePlus(s, g) > next.target && btn(`⏫ Gleich auf +${reachablePlus(s, g)}`, () => {
              const r = upgradeAllTheWay(s, uid);
              if (!r.ok) { toast(r.reason, 'warn'); return; }
              play('forge');
              confetti(undefined, window.innerHeight * 0.35, 40);
              setTimeout(() => bump(document.querySelector('.gear-big'), 'forged'), 20);
            }, { cls: 'secondary' })))
          : h('div', { class: 'card center' }, maxPlusFor(s) < 15
            ? `✨ +${maxPlusFor(s)} erreicht – mit höherem Jägerrang geht es weiter (Rang 6: +10, Rang 30: +12, Rang 40: +15).`
            : '✨ Höchste Stufe erreicht – ein Meisterstück!'),
        set && h('div', { class: 'small muted', style: { margin: '6px 2px 0' } },
          `Set-Bonus: Waffe und Rüstung des ${setLabel(set).name}-Sets zusammen tragen → +${Math.round(CONFIG.gearSets.atk * 100)} % Angriff, +${Math.round(CONFIG.gearSets.def * 100)} % Schutz und ${setLabel(set).vs}.`),

        h('div', { class: 'small muted', style: { margin: '6px 2px 0' } },
          `Jede Stufe bringt +${Math.round(CONFIG.gearUpgrade.statPerPlus * 100)} % ${isWeapon ? 'Angriff' : 'Schutz'}. Ab +${CONFIG.gearUpgrade.rareFrom} braucht es seltene Materialien, über +5 zusätzlich 🔹 Tiefenkristalle aus der Grollenden Tiefe.`),

        runeBlock(s, g),
        (() => {
          const p = salvagePreview(s, g);
          const list = Object.entries(p.mats).map(([id, n]) => `${n}× ${MATERIALS[id].icon} ${MATERIALS[id].name}`);
          return h('div', { class: 'card salvage-card', style: { marginTop: '14px' } },
            h('b', {}, '♻️ Zerlegen'),
            h('div', { class: 'small muted' }, `Bringt etwa die Hälfte der Materialien zurück – auch aus den Verbesserungen: ${list.length ? list.join(', ') : 'keine Materialien'}, +${p.ore} Erz.`),
            g.lock ? h('div', { class: 'small muted', style: { marginTop: '4px' } }, '🔒 Geschützt – oben den Schutz aufheben, um es zu zerlegen oder zu verkaufen.')
              : owner ? h('div', { class: 'small muted', style: { marginTop: '4px' } }, `Zum Zerlegen oder Verkaufen erst bei ${owner.name} ablegen.`)
              : h('div', { class: 'btn-row' },
                btn('♻️ Zerlegen', () => {
                  if (!confirm(`${gearName(g)} zerlegen? Das Teil ist danach weg.`)) return;
                  const r = salvageGear(s, uid);
                  if (r.ok) popView(); else toast(r.reason, 'warn');
                }, { cls: 'secondary' }),
                btn(`Verkaufen (${gearValue(g.id, plus)} 🪙)`, () => {
                  if (!confirm(`${gearName(g)} für ${gearValue(g.id, plus)} Münzen verkaufen?`)) return;
                  const r = sellGear(s, uid);
                  if (r.ok) popView(); else toast(r.reason, 'warn');
                }, { cls: 'secondary' })));
        })());
    },
  };
}
