// Jägerliste und Jäger-Details (Werte, Ausrüstung, Zuweisung, Heilen).
import { game } from '../../game.js';
import { CONFIG } from '../../config.js';
import { STATS, STAT_ORDER } from '../../data/resources.js';
import { GEAR, SLOT_NAMES } from '../../data/items.js';
import { ROOMS } from '../../data/rooms.js';
import { getHunter, roomCapacity } from '../../core/state.js';
import {
  maxHp, statValue, gearBonus, attackPower, defensePower, xpToNext, hunterStatus, levelCap,
  autoAssign, assignHunter, unassignHunter, healWithPotion, dismissHunter, canWork, bestStat, injuredHunters, healAll,
  eliteBonus, isElite,
} from '../../systems/hunters.js';
import { equip, unequip, equippedBy } from '../../systems/inventory.js';
import { fillAllTraining, trainableIdle } from '../../systems/production.js';
import { population, populationCap } from '../../systems/economy.js';
import { h, btn, bar } from '../dom.js';
import { openSheet, pushView, popView, toast, refreshSheet } from '../overlays.js';
import { hunterRow, gearStatsText, gearLine } from './common.js';
import { companionsView, hunterPetPicker } from './companions.js';
import { COMPANIONS } from '../../data/companions.js';
import { companionOf, bonusLines } from '../../systems/companions.js';
import { gearPower, gearName, gearPlus, activeSet, gearSet, setLabel } from '../../systems/gear.js';
import { equipBest } from '../../systems/loadout.js';
import { ELEMENTS } from '../../data/elements.js';
import { chipRow, pref } from '../listtools.js';
import { MONSTERS } from '../../data/monsters.js';
import { SPECS } from '../../data/specs.js';
import { specUnlocked, respecCost, chooseSpec } from '../../systems/specs.js';
import { confetti } from '../fx.js';
import { figureEl } from '../figures.js';
import { HEROES } from '../../data/heroes.js';
import { heroView, auraLines } from './heroes.js';
import { wardenPost, setWarden } from '../../systems/outposts.js';
import { REGIONS } from '../../data/regions.js';

const fail = (r) => { if (!r.ok) toast(r.reason, 'warn'); return r.ok; };
const ORDER = { down: 0, idle: 1, working: 2, hunting: 3, exploring: 3, post: 4 };

// Sortierungen der Jägerliste: Schlüssel → [Beschriftung, Wert (größer = weiter oben), Anzeige rechts]
const SORTS = {
  status: ['Status', (s, x) => -ORDER[hunterStatus(s, x).key] * 1000 + x.level, null],
  level: ['Stufe', (s, x) => x.level + x.xp / 1e6, (s, x) => `Stf. ${x.level}`],
  atk: ['⚔️ Angriff', (s, x) => attackPower(s, x), (s, x) => `⚔️ ${Math.round(attackPower(s, x))}`],
  def: ['🛡️ Schutz', (s, x) => defensePower(s, x), (s, x) => `🛡️ ${Math.round(defensePower(s, x))}`],
  hp: ['❤️ Leben', (s, x) => x.hp / maxHp(s, x), (s, x) => `❤️ ${Math.round((x.hp / maxHp(s, x)) * 100)} %`],
  ...Object.fromEntries(STAT_ORDER.map((st) => [st, [`${STATS[st].icon} ${STATS[st].short}`, (s, x) => statValue(s, x, st), (s, x) => `${STATS[st].icon} ${statValue(s, x, st)}`]])),
};
let sortKey = localStorage.getItem('jaegerhort-sort') || 'status';
if (!SORTS[sortKey]) sortKey = 'status';

export function openHuntersSheet() {
  openSheet({
    id: 'hunters',
    title: () => `🧑‍🤝‍🧑 Jäger (${population(game.state)}/${populationCap(game.state)})`,
    render: () => {
      const s = game.state;
      const [, value, label] = SORTS[sortKey];
      const list = [...s.hunters].sort((a, b) => value(s, b) - value(s, a) || b.level - a.level);
      const idle = s.hunters.filter((x) => !x.roomUid && canWork(x)).length;
      const chips = h('div', { class: 'chips' }, Object.entries(SORTS).map(([key, [name]]) => h('button', {
        class: `chip ${key === sortKey ? 'active' : ''}`,
        onClick: () => { sortKey = key; localStorage.setItem('jaegerhort-sort', key); refreshSheet(); },
      }, name)));
      setTimeout(() => { const a = chips.querySelector('.active'); if (a) chips.scrollLeft = a.offsetLeft - chips.clientWidth / 2 + a.offsetWidth / 2; }, 0);
      return h('div', {},
        h('div', { class: 'btn-row', style: { marginTop: 0, marginBottom: '10px' } },
          btn(`🤖 Untätige zuweisen (${idle})`, () => {
            const n = autoAssign(s);
            toast(n ? `${n} Jäger zugewiesen.` : 'Kein freier Platz in Produktionsräumen.');
          }, { cls: 'secondary', disabled: !idle }),
          btn(`🐾 Begleiter (${s.companions.length})`, () => pushView(companionsView()), { cls: 'secondary' })),
        trainableIdle(s) > 0 && h('div', { class: 'btn-row', style: { marginTop: 0, marginBottom: '10px' } },
          btn(`🎓 Untätige ins Training (${trainableIdle(s)})`, () => {
            const n = fillAllTraining(s);
            toast(n ? `🎓 ${n} Jäger trainieren jetzt.` : 'Kein passender Trainingsplatz frei.');
          }, { cls: 'secondary' })),
        healAllButton(s),
        h('div', { class: 'small muted', style: { margin: '0 2px 4px' } }, 'Sortieren nach'),
        chips,
        list.map((x) => hunterRow(s, x, {
          onClick: () => pushView(hunterView(x.uid)),
          highlight: STAT_ORDER.includes(sortKey) ? sortKey : undefined,
          right: label ? h('span', { class: 'sort-val' }, label(s, x)) : null,
        })));
    },
  });
}

// „Alle heilen“: je Verletztem ein Trank, Ohnmächtige zuerst. Auch im Dorf-Hinweis (ui/app.js) genutzt.
export function healAllButton(s, { compact = false } = {}) {
  const injured = injuredHunters(s);
  if (!injured.length) return null;
  const down = injured.filter((x) => x.down).length;
  const potions = Math.floor(s.resources.potions);
  const n = Math.min(injured.length, potions);
  return h('div', { class: `card heal-all ${compact ? 'compact' : ''}` },
    h('div', { class: 'row' },
      h('div', { class: 'grow small' }, h('b', {}, `🩹 ${injured.length} verletzt${down ? `, ${down} ohnmächtig` : ''}`),
        h('div', { class: 'muted' }, potions ? `Je Jäger 1 Trank (Vorrat ${potions}) – Ohnmächtige zuerst.` : 'Keine Heiltränke im Lager – das Lazarett braut welche.')),
      btn(`🧪 Alle heilen (${n})`, (e) => {
        const r = healAll(s);
        if (!r.ok) { toast(r.reason, 'warn'); return; }
        confetti(e.clientX, e.clientY, 14);
        toast(`🧪 ${r.healed} Jäger geheilt.`);
      }, { disabled: !n, cls: 'small' })),
    down > 0 && potions > 0 && injured.length > potions && h('div', { class: 'btn-row' },
      btn(`Nur Ohnmächtige (${Math.min(down, potions)})`, () => { const r = healAll(s, { onlyDown: true }); if (r.ok) toast(`🧪 ${r.healed} wieder auf den Beinen.`); }, { cls: 'secondary small' })));
}

// Set-Bonus: Waffe und Rüstung aus Teilen desselben Monsters.
function setLine(s, x) {
  const set = activeSet(s, x);
  if (set) {
    const L = setLabel(set);
    return h('div', { class: 'card set-card' }, h('b', {}, `${L.icon} ${L.name}-Set aktiv`),
      h('div', { class: 'small' }, `+${Math.round(CONFIG.gearSets.atk * 100)} % Angriff · +${Math.round(CONFIG.gearSets.def * 100)} % Schutz · ${L.vs}`));
  }
  const w = x.weapon && s.inventory.gear.find((g) => g.uid === x.weapon);
  const a = x.armor && s.inventory.gear.find((g) => g.uid === x.armor);
  const hint = (w && gearSet(w.id)) || (a && gearSet(a.id));
  return hint ? h('div', { class: 'small muted', style: { margin: '2px 2px 6px' } }, `Tipp: Waffe und Rüstung des ${setLabel(hint).name}-Sets zusammen ergeben einen Set-Bonus.`) : null;
}

// Jäger in der aktuellen Sortierung der Liste (für Wischen und ‹ ›).
function sortedHunters(s) {
  const [, value] = SORTS[sortKey];
  return [...s.hunters].sort((a, b) => value(s, b) - value(s, a) || b.level - a.level);
}

export function hunterView(startUid) {
  let uid = startUid;
  // Zum vorherigen (-1) oder nächsten (+1) Jäger wechseln – mit seitlichem Einschub.
  const go = (dir) => {
    const list = sortedHunters(game.state);
    if (list.length < 2) return;
    const i = list.findIndex((x) => x.uid === uid);
    uid = list[(i + dir + list.length) % list.length].uid;
    refreshSheet();
    const content = document.querySelector('#sheet .sheet-body > div');
    if (content) content.classList.add('view-in', dir > 0 ? 'from-right' : 'from-left');
    document.querySelector('#sheet .sheet-body').scrollTop = 0;
  };
  return {
    id: 'hunter',
    title: () => { const x = getHunter(game.state, uid); return x ? `${x.avatar} ${x.name}` : ''; },
    render: () => {
      const s = game.state;
      const x = getHunter(s, uid);
      if (!x) return null;
      const mh = maxHp(s, x);
      const status = hunterStatus(s, x);
      const best = bestStat(x);
      const list = sortedHunters(s);
      const pos = list.findIndex((y) => y.uid === uid) + 1;
      const root = h('div', { class: 'swipe-area' });
      // Wischgeste: waagerecht mindestens 50 px und deutlich mehr als senkrecht
      let sx = 0; let sy = 0;
      root.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
      root.addEventListener('touchend', (e) => {
        const dx = e.changedTouches[0].clientX - sx;
        const dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.6) go(dx < 0 ? 1 : -1);
      }, { passive: true });
      root.append(...[
        list.length > 1 && h('div', { class: 'hunter-nav' },
          h('button', { class: 'nav-arrow', 'aria-label': 'Vorheriger Jäger', onClick: () => go(-1) }, '‹'),
          h('span', { class: 'small muted' }, `${pos} / ${list.length} · wischen zum Blättern`),
          h('button', { class: 'nav-arrow', 'aria-label': 'Nächster Jäger', onClick: () => go(1) }, '›')),
        h('div', {},
        h('div', { class: 'card hunter-hero' },
          figureEl(x, s, 'hero-fig'),
          h('div', { class: 'row' }, h('b', {}, `Stufe ${x.level}`), isElite(x) && h('span', { class: 'tag elite-tag' }, `🌟 Elite +${Math.round(eliteBonus(x) * 1000) / 10} %`), h('span', { class: 'tag' }, status.text),
            h('span', { class: 'right small muted' }, `Stimmung ${Math.round(x.morale)} %`)),
          h('div', { class: 'small muted', style: { marginTop: '6px' } }, `Lebenspunkte ${Math.round(x.hp)}/${mh}`),
          bar(x.hp / mh, 'hp thick', { dataset: { hp: x.uid } }),
          x.level < levelCap(s) && h('div', { class: 'small muted', style: { marginTop: '6px' } }, `Erfahrung ${Math.floor(x.xp)}/${xpToNext(x.level)}`),
          x.level < levelCap(s) && bar(x.xp / xpToNext(x.level), 'xp'),
          h('div', { class: 'row small', style: { marginTop: '8px' } },
            h('span', {}, `⚔️ Angriff ${Math.round(attackPower(s, x))}`),
            h('span', { class: 'right' }, `🛡️ Schutz ${Math.round(defensePower(s, x))}`))),
        h('div', { class: 'stat-grid', style: { marginBottom: '8px' } }, STAT_ORDER.map((st) => {
          const bonus = gearBonus(s, x, st);
          return h('div', {},
            h('div', { class: 'v' }, x.stats[st], bonus ? h('small', {}, ` +${bonus}`) : null),
            h('div', { class: 'l' }, `${STATS[st].icon} ${STATS[st].short}${st === best ? ' ★' : ''}`));
        })),
        h('div', { class: 'small muted', style: { marginBottom: '8px' } }, `★ = bester Wert. In passenden Räumen steigt die Stimmung.`),

        x.hero && h('button', { class: 'list-item hero-link', onClick: () => pushView(heroView(x.hero)) },
          h('div', { class: 'avatar' }, HEROES[x.hero].icon),
          h('div', { class: 'grow' }, h('b', {}, `Held: ${HEROES[x.hero].title}`), h('div', { class: 'small good-text' }, auraLines(s, x.hero).join(' · '))),
          h('span', { class: 'muted' }, 'Sterne ›')),
        x.expUid === 'post' && h('div', { class: 'list-item' }, h('div', { class: 'avatar' }, '🛖'),
          h('div', { class: 'grow' }, h('b', {}, 'Kommandant im Außenposten'), h('div', { class: 'small muted' }, REGIONS[wardenPost(s, uid)]?.name || '')),
          btn('Abziehen', () => { const post = wardenPost(s, uid); if (post) fail(setWarden(s, post, null)); else { x.expUid = null; refreshSheet(); } }, { cls: 'small secondary' })),

        h('div', { class: 'row', style: { margin: '14px 2px 6px' } }, h('span', { class: 'section-title grow', style: { margin: 0 } }, 'Ausrüstung'),
          btn('⚡ Beste anlegen', (e) => {
            const r = equipBest(s, uid);
            if (!r.ok) { toast(r.reason, 'warn'); return; }
            if (r.changed) { confetti(e.clientX, e.clientY, 16); toast(`⚡ ${x.name}: +${r.gain} Kampfkraft.`); } else toast(`${x.name} trägt schon das beste freie Teil.`);
          }, { cls: 'small secondary', disabled: !!x.expUid })),
        ['weapon', 'armor'].map((slot) => h('button', {
          class: 'list-item', onClick: () => pushView(gearPickerView(uid, slot)),
        },
        h('div', { class: 'grow' }, h('div', { class: 'small muted' }, SLOT_NAMES[slot]), h('b', {}, gearLine(s, x, slot))),
        h('span', { class: 'muted' }, 'Wechseln ›'))),
        setLine(s, x),

        h('div', { class: 'section-title' }, 'Spezialisierung'),
        specBlock(s, x),

        h('div', { class: 'section-title' }, 'Begleiter'),
        (() => {
          const pet = companionOf(s, x);
          return h('button', { class: 'list-item', onClick: () => (x.expUid ? toast(`${x.name} ist unterwegs.`) : pushView(hunterPetPicker(uid))) },
            h('div', { class: 'avatar pet-avatar' }, pet ? COMPANIONS[pet.id].icon : '🐾'),
            h('div', { class: 'grow' },
              h('b', {}, pet ? `${pet.name} (${COMPANIONS[pet.id].name}, Stf. ${pet.level})` : 'Kein Begleiter'),
              h('div', { class: 'small muted' }, pet ? bonusLines(pet.id, pet.level, pet.stars || 0).join(' · ') : (s.companions.length ? 'Tippen, um einen zu wählen' : 'Jungtiere findest du auf Erkundungen'))),
            h('span', { class: 'muted' }, 'Wechseln ›'));
        })(),

        h('div', { class: 'section-title' }, 'Aktionen'),
        h('div', { class: 'btn-row' },
          btn('🏠 Raum zuweisen', () => pushView(roomPickerView(uid)), { cls: 'secondary', disabled: !canWork(x) }),
          x.roomUid && btn('Aus Raum nehmen', () => unassignHunter(s, uid), { cls: 'secondary' })),
        h('div', { class: 'btn-row' },
          btn(`🧪 Heiltrank (${s.resources.potions})`, () => fail(healWithPotion(s, uid)), { disabled: x.hp >= mh || s.resources.potions < 1 || !!x.expUid }),
          !x.hero && btn('Fortschicken', () => {
            if (confirm(`${x.name} wirklich aus dem Dorf fortschicken? Angelegte Ausrüstung bleibt im Lager.`) && fail(dismissHunter(s, uid))) popView();
          }, { cls: 'danger', disabled: !!x.expUid })))].filter(Boolean));
      return root;
    },
  };
}

function specBlock(s, x) {
  if (!specUnlocked(x)) {
    return h('div', { class: 'card small muted' },
      `Ab Stufe ${CONFIG.specs.unlockLevel} wählt ${x.name} eine Spezialisierung – z. B. Klingenmeister, Wächter oder Fährtensucher. Noch ${CONFIG.specs.unlockLevel - x.level} Stufe(n).`);
  }
  if (!x.spec) {
    return h('button', { class: 'list-item spec-open', onClick: () => pushView(specPickerView(x.uid)) },
      h('div', { class: 'avatar' }, '✨'),
      h('div', { class: 'grow' }, h('b', {}, 'Spezialisierung wählen'), h('div', { class: 'small muted' }, 'Ein dauerhafter Bonus, passend zur Rolle dieses Jägers.')),
      h('span', { class: 'muted' }, '›'));
  }
  const sp = SPECS[x.spec];
  return h('button', { class: 'list-item', onClick: () => pushView(specPickerView(x.uid)) },
    h('div', { class: 'avatar' }, sp.icon),
    h('div', { class: 'grow' }, h('b', {}, sp.name), h('div', { class: 'small muted' }, sp.desc)),
    h('span', { class: 'muted small' }, 'Wechseln ›'));
}

function specPickerView(uid) {
  return {
    id: 'spec-picker',
    title: 'Spezialisierung',
    render: () => {
      const s = game.state;
      const x = getHunter(s, uid);
      if (!x) return null;
      const cost = respecCost(x);
      return h('div', {},
        h('div', { class: 'small muted', style: { margin: '0 2px 10px' } }, x.spec
          ? `Wechseln kostet ${cost.coins} 🪙 (${CONFIG.specs.respecPerLevel} je Stufe).`
          : `${x.avatar} ${x.name} hat Stufe ${x.level} erreicht. Die erste Wahl ist kostenlos.`),
        Object.entries(SPECS).map(([id, sp]) => h('button', {
          class: `list-item ${x.spec === id ? 'selected' : ''}`,
          onClick: () => {
            if (x.spec === id) return;
            if (x.spec && !confirm(`${x.name} zum ${sp.name} umschulen? Kostet ${cost.coins} Münzen.`)) return;
            const r = chooseSpec(s, uid, id);
            if (!r.ok) { toast(r.reason, 'warn'); return; }
            confetti(window.innerWidth / 2, window.innerHeight / 2, 24);
            popView();
          },
        },
        h('div', { class: 'avatar' }, sp.icon),
        h('div', { class: 'grow' }, h('b', {}, sp.name), h('div', { class: 'small muted' }, sp.desc)),
        x.spec === id && h('span', { class: 'tag good' }, 'aktiv'))));
    },
  };
}

function gearPickerView(uid, slot) {
  return {
    id: 'gear-picker',
    title: `${SLOT_NAMES[slot]} wählen`,
    render: () => {
      const s = game.state;
      const x = getHunter(s, uid);
      if (!x) return null;
      const el = pref('pickElement', 'all');
      const all = s.inventory.gear.filter((g) => GEAR[g.id].slot === slot);
      const current = all.find((g) => g.uid === x[slot]);
      const items = all.filter((g) => el === 'all' || GEAR[g.id].element === el).sort((a, b) => gearPower(b) - gearPower(a));
      const row = (g) => {
        const owner = equippedBy(s, g.uid);
        const diff = gearPower(g) - (current ? gearPower(current) : 0);
        return h('button', {
          class: `list-item ${x[slot] === g.uid ? 'selected' : ''} ${owner?.expUid ? 'disabled' : ''}`,
          onClick: () => { if (fail(equip(s, uid, g.uid))) popView(); },
        },
        h('div', { class: `avatar plus-${gearPlus(g)}` }, GEAR[g.id].icon),
        h('div', { class: 'grow' }, h('b', {}, gearName(g)), h('div', { class: 'small muted' }, gearStatsText(g)),
          owner && owner.uid !== uid && h('div', { class: 'tiny muted' }, `trägt ${owner.avatar} ${owner.name}${owner.expUid ? ' (unterwegs)' : ' – wird getauscht'}`)),
        h('span', { class: `sort-val ${diff > 0 ? 'good-text' : diff < 0 ? 'bad-text' : ''}` }, g === current ? 'angelegt' : `${diff > 0 ? '▲ +' : diff < 0 ? '▼ ' : '± '}${diff}`));
      };
      const free = items.filter((g) => !equippedBy(s, g.uid) || g === current);
      const worn = items.filter((g) => equippedBy(s, g.uid) && g !== current);
      return h('div', {},
        x[slot] && btn('Ablegen', () => { if (fail(unequip(s, uid, slot))) popView(); }, { cls: 'secondary block' }),
        !all.length && h('div', { class: 'card muted' }, 'Keine passende Ausrüstung im Lager. Baue eine Schmiede!'),
        all.length > 1 && h('div', { style: { marginTop: '8px' } }, chipRow('pickElement', [['all', 'Alle'], ...Object.entries(ELEMENTS).map(([id, e]) => [id, `${e.icon} ${e.name}`])], 'all')),
        free.map(row),
        worn.length > 0 && h('div', { class: 'section-title' }, 'Tragen andere'),
        worn.map(row));
    },
  };
}

function roomPickerView(uid) {
  return {
    id: 'room-picker',
    title: 'Raum wählen',
    render: () => {
      const s = game.state;
      const x = getHunter(s, uid);
      if (!x) return null;
      const rooms = s.rooms.filter((r) => roomCapacity(r) > 0)
        .map((r) => ({ r, def: ROOMS[r.type], v: ROOMS[r.type].stat ? statValue(s, x, ROOMS[r.type].stat) : 0 }))
        .sort((a, b) => b.v - a.v);
      return h('div', {}, rooms.map(({ r, def, v }) => {
        const full = r.workers.length >= roomCapacity(r) && !r.workers.includes(uid);
        return h('button', {
          class: `list-item ${full ? 'disabled' : ''} ${r.uid === x.roomUid ? 'selected' : ''}`,
          onClick: () => { if (fail(assignHunter(s, uid, r.uid))) popView(); },
        },
        h('div', { class: 'avatar' }, def.icon),
        h('div', { class: 'grow' }, h('b', {}, def.name), h('div', { class: 'small muted' }, `Ebene ${r.floor} · ${r.workers.length}/${roomCapacity(r)} belegt`)),
        def.stat && h('span', { class: 'tag' }, `${STATS[def.stat].short} ${v}`));
      }));
    },
  };
}
