// Belagerung: Hinweiskarte im Dorf, Detailansicht (Wellen, Gegner, Verteidiger, Tor) und Ergebnis.
import { game } from '../../game.js';
import { CONFIG } from '../../config.js';
import { MONSTERS } from '../../data/monsters.js';
import { MATERIALS } from '../../data/items.js';
import { CHESTS } from '../../data/chests.js';
import { RESOURCES } from '../../data/resources.js';
import { getHunter } from '../../core/state.js';
import { maxHp, injuredHunters, healAll } from '../../systems/hunters.js';
import { siegeStatus, startSiege, reinforceSiege, retreatSiege, siegeDefenders, siegeCooldownLeft, gateMaxHp } from '../../systems/siege.js';
import { h, btn, bar, fmtTime, fmt } from '../dom.js';
import { chapterById } from '../../data/chapters.js';
import { openSheet, toast, showModal } from '../overlays.js';
import { registerLive } from '../live.js';

const pct = (a, b) => Math.max(0, Math.min(1, a / Math.max(1, b)));

registerLive('[data-siege-gate]', (el, s) => { if (s.siege) el.firstChild.style.width = `${pct(s.siege.gateHp, s.siege.gateMax) * 100}%`; });
registerLive('[data-siege-foe]', (el, s) => {
  const e = s.siege?.enemies[Number(el.dataset.siegeFoe)];
  if (e) { el.firstChild.style.width = `${pct(e.hp, e.maxHp) * 100}%`; el.parentElement?.classList.toggle('dead', e.hp <= 0); }
});
registerLive('[data-siege-total]', (el, s) => {
  const si = s.siege;
  if (!si || !si.enemies.length) return;
  el.firstChild.style.width = `${pct(si.enemies.reduce((a, e) => a + Math.max(0, e.hp), 0), si.enemies.reduce((a, e) => a + e.maxHp, 0)) * 100}%`;
});
registerLive('[data-siege-def]', (el, s) => {
  const x = getHunter(s, Number(el.dataset.siegeDef));
  if (x) { el.firstChild.style.width = `${pct(x.hp, maxHp(s, x)) * 100}%`; el.classList.toggle('low', x.hp / maxHp(s, x) < 0.35); }
});
registerLive('[data-siege-timer]', (el, s) => { if (s.siege) el.textContent = fmtTime(Math.max(0, s.siege.timer)); });

function phaseText(si) {
  if (si.phase === 'warn') return si.wave === 0 ? (si.chapter ? `Die Brut rückt an: ${MONSTERS[chapterById(si.chapter).monster].icon} ${MONSTERS[chapterById(si.chapter).monster].name} …` : 'Die Horde rückt an …') : '';
  if (si.phase === 'break') return `Welle ${si.wave}/${si.waves} geschafft – Atempause`;
  return `Welle ${si.wave}/${si.waves} stürmt das Tor!`;
}

// Kompakte Karte für den Hinweisbereich über dem Dorf.
export function siegeAlert(s) {
  const si = s.siege;
  if (!si) return null;
  const fighting = si.phase === 'fight';
  const defs = siegeDefenders(s).length;
  return h('div', { class: `alert siege-alert ${fighting ? '' : 'calm'}`, onClick: () => openSheet(siegeView()) },
    h('span', { class: 'big' }, '🏯'),
    h('div', { class: 'grow' },
      h('b', {}, phaseText(si)),
      h('div', { class: 'small' }, fighting ? `${defs} Verteidiger am Tor · Tor ${Math.round(pct(si.gateHp, si.gateMax) * 100)} %` : h('span', {}, 'Nächste Welle in ', h('b', { dataset: { siegeTimer: '' } }, fmtTime(si.timer)))),
      fighting ? bar(0, '', { dataset: { siegeTotal: '' } }) : bar(pct(si.gateHp, si.gateMax), 'gate', { dataset: { siegeGate: '' } })),
    h('button', { class: 'btn danger small', onClick: (e) => { e.stopPropagation(); openSheet(siegeView()); } }, 'Ansehen'));
}

export function siegeView() {
  return {
    id: 'siege',
    title: () => (game.state.siege?.chapter ? `${chapterById(game.state.siege.chapter).icon} Ansturm der Urwesen` : '🏯 Belagerung'),
    render: () => {
      const s = game.state;
      const si = s.siege;
      if (!si) {
        const r = s.siegeReport;
        return h('div', {}, r ? siegeResult(r) : h('div', { class: 'card muted' }, 'Gerade keine Belagerung.'), siegeStartCard(s));
      }
      const defs = si.defenders.map((uid) => getHunter(s, uid)).filter(Boolean);
      const injured = injuredHunters(s).length;
      return h('div', {},
        h('div', { class: `card siege-head ${si.phase}` },
          h('div', { class: 'row' },
            h('div', { class: 'grow' }, h('b', {}, phaseText(si) || 'Vorbereitung'),
              si.phase !== 'fight' && h('div', { class: 'small muted' }, 'Weiter in ', h('b', { dataset: { siegeTimer: '' } }, fmtTime(si.timer)))),
            h('div', { class: 'wave-dots' }, Array.from({ length: si.waves }, (_, i) => h('i', { class: i < si.wave - (si.phase === 'fight' ? 1 : 0) ? 'done' : i === si.wave - 1 && si.phase === 'fight' ? 'now' : '' })))),
          h('div', { class: 'small muted', style: { marginTop: '6px' } }, `🏰 Tor ${Math.round(si.gateHp)}/${si.gateMax}`),
          bar(pct(si.gateHp, si.gateMax), 'gate thick', { dataset: { siegeGate: '' } }),
          h('div', { class: 'small muted', style: { marginTop: '6px' } }, `Beute bisher: ${si.rewards.coins} 🪙 · ${Object.values(si.rewards.mats).reduce((a, b) => a + b, 0)} Teile`)),
        si.enemies.length > 0 && h('div', { class: 'section-title' }, si.phase === 'fight' ? 'Angreifer' : 'Letzte Welle'),
        si.enemies.length > 0 && h('div', { class: 'siege-foes' }, si.enemies.map((e, i) => h('div', { class: `foe ${e.boss ? 'boss' : ''} ${e.hp <= 0 ? 'dead' : ''}` },
          h('span', { class: 'foe-icon' }, e.icon), h('div', { class: 'small foe-name' }, e.name),
          bar(pct(e.hp, e.maxHp), 'hp', { dataset: { siegeFoe: i } })))),
        h('div', { class: 'btn-row' },
          btn(`🧪 Alle heilen${injured ? ` (${Math.min(injured, Math.floor(s.resources.potions))})` : ''}`, () => { const r = healAll(s); toast(r.ok ? `🧪 ${r.healed} Jäger geheilt.` : r.reason, r.ok ? '' : 'warn'); }, { disabled: !injured || s.resources.potions < 1 }),
          btn('📯 Verstärkung', () => { const n = reinforceSiege(s); toast(n ? `${n} Jäger eilen ans Tor.` : 'Niemand mehr verfügbar.', n ? '' : 'warn'); }, { cls: 'secondary' })),
        h('div', { class: 'section-title' }, `Verteidiger (${siegeDefenders(s).length} kämpfen)`),
        defs.length === 0 && h('div', { class: 'card small muted' }, 'Die Verteidiger stellen sich auf, sobald die erste Welle kommt.'),
        h('div', { class: 'siege-defs' }, defs.map((x) => h('div', { class: `def ${x.down ? 'down' : ''} ${x.expUid ? 'away' : ''}` },
          h('span', {}, x.avatar), h('div', { class: 'small' }, x.name), bar(pct(x.hp, maxHp(s, x)), 'hp', { dataset: { siegeDef: x.uid } })))),
        h('div', { class: 'small muted', style: { margin: '10px 2px' } }, 'Die Verteidiger kämpfen von selbst. Fällt jemand, tippe „Alle heilen“ oder hol Verstärkung. Steht niemand mehr, nimmt das Tor Schaden – fällt es, plündert die Horde einen Teil der Vorräte.'),
        h('div', { class: 'btn-row' }, btn('🏳️ Aufgeben', () => {
          if (confirm('Belagerung aufgeben? Du behältst die Hälfte der Beute, die Horde plündert etwas weniger.')) retreatSiege(s);
        }, { cls: 'secondary small' })));
    },
  };
}

export function siegeStartCard(s) {
  const st = siegeStatus(s);
  const cd = siegeCooldownLeft(s);
  return h('div', { class: 'card siege-start' },
    h('div', { class: 'row' }, h('span', { class: 'big-icon' }, '🏯'),
      h('div', { class: 'grow' }, h('b', {}, 'Belagerung herausfordern'),
        h('div', { class: 'small muted' }, `${CONFIG.siege.waves} Wellen gegen das Tor (Torstärke ${gateMaxHp(s)}). Bis zu ${CONFIG.siege.maxDefenders} Jäger verteidigen automatisch. Sieg: viel Beute und eine Kiste.`))),
    h('div', { class: 'btn-row' }, btn(st.ok ? '🏯 Horde anlocken' : cd > 0 && st.cooldown ? `Wieder in ${fmtTime(cd)}` : st.reason, () => {
      const r = startSiege(s);
      if (!r.ok) toast(r.reason, 'warn'); else openSheet(siegeView());
    }, { disabled: !st.ok })));
}

function siegeResult(r) {
  return h('div', { class: `card center siege-result ${r.win ? 'win' : 'lose'}` },
    h('div', { class: 'big-icon' }, r.win ? '🏆' : r.retreat ? '🏳️' : '🔥'),
    h('h3', {}, r.win ? 'Das Tor hat gehalten!' : r.retreat ? 'Rückzug' : 'Das Tor ist gefallen'),
    h('div', { class: 'small muted' }, `${r.wavesWon}/${r.waves} Wellen abgewehrt`),
    h('div', { class: 'row wrap small', style: { justifyContent: 'center', marginTop: '6px' } },
      r.coins > 0 && h('span', { class: 'tag gold' }, `🪙 ${r.coins}`),
      r.chest && h('span', { class: 'tag gold' }, `${CHESTS[r.chest].icon} ${CHESTS[r.chest].name}`),
      Object.entries(r.mats).map(([id, n]) => h('span', { class: `tag rar-${MATERIALS[id].rarity}` }, `${MATERIALS[id].icon} ×${n}`)),
      Object.entries(r.chapterLoot || {}).map(([id, n]) => h('span', { class: `tag rar-${MATERIALS[id].rarity}` }, `${MATERIALS[id].icon} ${MATERIALS[id].name} ×${n}`)),
      r.chapter && r.win && h('span', { class: 'tag gold' }, `${CONFIG.siege.chapter.chests}× 💎 Ältestenkiste`),
      Object.entries(r.plundered || {}).map(([res, n]) => h('span', { class: 'tag bad' }, `−${fmt(n)} ${RESOURCES[res].icon}`))),
    r.damaged?.length > 0 && h('div', { class: 'small', style: { color: 'var(--bad)', marginTop: '6px' } }, `🔥 Beschädigt: ${r.damaged.join(', ')} – arbeiten halb so schnell, bis sie heil oder repariert sind.`));
}

export function showSiegeEnd(r) {
  showModal({
    icon: r.win ? '🏆' : r.retreat ? '🏳️' : '🔥',
    title: r.win ? (r.chapter ? 'Ansturm abgewehrt!' : 'Belagerung überstanden!') : r.retreat ? 'Rückzug vom Tor' : 'Das Tor ist gefallen',
    text: `${r.wavesWon} von ${r.waves} Wellen abgewehrt.${r.xp ? ` Jeder Verteidiger: +${r.xp} EP.` : ''}`,
    body: siegeResult(r),
    actions: [{ label: 'Weiter' }],
  });
}

export const siegeMonsterIcon = (id) => MONSTERS[id]?.icon || '👹';
