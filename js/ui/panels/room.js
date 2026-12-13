// Raum-Details: Ertrag, Arbeiter, Ausbau, Schmiede-Rezepte.
import { game } from '../../game.js';
import { CONFIG } from '../../config.js';
import { ROOMS } from '../../data/rooms.js';
import { STATS, RESOURCES } from '../../data/resources.js';
import { GEAR, SLOT_NAMES } from '../../data/items.js';
import { MONSTERS } from '../../data/monsters.js';
import { getRoom, getHunter, roomCapacity } from '../../core/state.js';
import { cycleDuration, cycleOutput, cycleConsumption, collectRoom, trainDuration, trainCap, isTrainedOut, setAutoTrain } from '../../systems/production.js';
import { upgradeStatus, upgradeRoom, demolishRoom, moveStatus, roomMaxLevel, repairCost, repairRoom } from '../../systems/rooms.js';
import { isDamaged } from '../../systems/bonuses.js';
import { startMove } from '../village.js';
import { assignHunter, unassignHunter, statValue, canWork } from '../../systems/hunters.js';
import { recipeList, craftStatus, craftDuration, startCraft } from '../../systems/crafting.js';
import { sendHelpers, defenders } from '../../systems/incidents.js';
import { h, btn, costView, amountsView, fmtTime, bar, fmt } from '../dom.js';
import { openSheet, pushView, popView, toast, closeSheet } from '../overlays.js';
import { hunterRow, gearStatsText, matsView, progressBlock } from './common.js';
import { researchView } from './research.js';
import { caravansView } from './caravans.js';
import { overflowLimit, overflowToday } from '../../systems/economy.js';
import { siegeView, siegeStartCard } from './siege.js';
import { gateMaxHp } from '../../systems/siege.js';
import { NEIGHBORS } from '../../data/neighbors.js';
import { neighborPairs, neighborBonus } from '../../systems/neighbors.js';
import { trophiesOf, trophyCount, trophyTotal, nextTrophy } from '../../systems/trophies.js';

export function openRoomSheet(uid) {
  openSheet(roomView(uid));
}

const fail = (r) => { if (!r.ok) toast(r.reason, 'warn'); return r.ok; };

function roomView(uid) {
  return {
    id: 'room',
    title: () => {
      const room = getRoom(game.state, uid);
      return room ? `${ROOMS[room.type].icon} ${ROOMS[room.type].name}` : '';
    },
    render: () => {
      const s = game.state;
      const room = getRoom(s, uid);
      if (!room) return null;
      const def = ROOMS[room.type];
      return h('div', {},
        h('div', { class: 'card' },
          h('div', { class: 'row wrap', style: { marginBottom: '6px' } },
            h('span', { class: 'tag gold' }, `Stufe ${room.level}/${roomMaxLevel(s, room)}`),
            h('span', { class: 'tag' }, `Größe ${room.width}`),
            def.stat && h('span', { class: 'tag' }, `${STATS[def.stat].icon} ${STATS[def.stat].name}`)),
          h('div', { class: 'muted small' }, def.desc)),
        damageBlock(s, room),
        kindBlock(s, room),
        neighborBlock(s, room),
        workersBlock(s, room),
        actionsBlock(s, room));
    },
  };
}

function kindBlock(s, room) {
  const def = ROOMS[room.type];
  if (def.kind === 'production') {
    const out = cycleOutput(room);
    const cons = cycleConsumption(room);
    const dur = cycleDuration(s, room);
    const outText = out.recruit ? '1 neuer Jäger' : out.elixir ? `+${out.elixir} ⚗️ Elixier${out.elixir > 1 ? 'e' : ''} (zufällig)` : amountsView(out);
    return h('div', { class: 'card' },
      h('div', { class: 'row' }, h('b', {}, 'Ertrag'), h('span', { class: 'right' }, outText)),
      cons && h('div', { class: 'row small muted' }, 'Verbrauch', h('span', { class: 'right' }, Object.entries(cons).map(([k, v]) => `−${v} ${RESOURCES[k].icon}`).join(' '))),
      def.popCap && h('div', { class: 'row small muted' }, 'Betten', h('span', { class: 'right' }, `+${def.popCap * room.width * room.level}`)),
      h('div', { class: 'row small muted' }, 'Dauer pro Zyklus', h('span', { class: 'right' }, Number.isFinite(dur) ? fmtTime(dur) : 'niemand arbeitet')),
      progressBlock(room.ready ? 'Fertig – zum Ernten tippen' : 'Fortschritt', room.ready ? 1 : room.progress, { dataset: { roomProgress: room.uid } }),
      room.blocked && h('div', { class: 'small', style: { color: 'var(--warn)' } }, room.blocked === 'beds'
        ? '🛏️ Alle Betten belegt – es geht weiter, sobald du Quartiere vergrößerst oder ausbaust.'
        : `⚠ Zu wenig ${RESOURCES[room.blocked]?.name}.`),
      room.ready && btn('🧺 Ernten', () => { collectRoom(s, room); popView(); openRoomSheet(room.uid); }, { cls: 'block' }),
      room.type === 'trade' && h('div', { class: 'small muted', style: { marginTop: '8px' } }, `💰 Ist ein Lager voll, verkauft der Handelsposten den Überschuss automatisch für Münzen – heute ${Math.floor(overflowToday(s).coins)}/${overflowLimit(s)} 🪙 (mehr durch Größe und Ausbau).`),
      room.type === 'trade' && h('div', { class: 'btn-row' }, btn(`🐫 Karawanen (${s.caravans.length} unterwegs)`, () => pushView(caravansView()), { cls: 'secondary block' })));
  }
  if (def.kind === 'training') {
    return h('div', { class: 'card' },
      h('div', { class: 'small muted' }, `Trainiert ${STATS[def.stat].name} bis ${trainCap(room)}${room.level < 5 ? ` (Stufe 4: bis ${CONFIG.trainCap[3]}, Stufe 5: bis ${CONFIG.trainCap[4]} – über den Jägerrang)` : ''}. Jeder weitere Punkt dauert deutlich länger. Höhere Stufen trainieren schneller.`),
      h('div', { class: 'toggle-row', style: { marginTop: '6px' } },
        h('div', { class: 'grow' }, h('b', {}, '🔁 Auto-Training'),
          h('div', { class: 'small muted' }, `Wer ${STATS[def.stat].name} ${trainCap(room)} erreicht, macht Platz: Untätige mit niedrigerem Wert rücken nach, sonst tauscht ein Arbeiter aus der Produktion den Platz. Läuft auch offline.`)),
        h('button', { class: `switch ${room.autoTrain ? 'on' : ''}`, 'aria-label': 'Auto-Training', onClick: () => {
          const n = setAutoTrain(s, room, !room.autoTrain);
          if (room.autoTrain) toast(n ? `🎓 ${n} Platz/Plätze neu besetzt.` : '🔁 Auto-Training an.');
        } })),
      room.type === 'archive' && h('div', { class: 'btn-row' }, btn('📚 Forschung öffnen', () => pushView(researchView()), { cls: 'block' })));
  }
  if (def.kind === 'storage') {
    return h('div', { class: 'card' }, h('b', {}, 'Zusätzliches Lager'),
      h('div', { class: 'row wrap', style: { marginTop: '6px' } }, Object.entries(def.caps).map(([k, v]) =>
        h('span', { class: 'tag' }, `${RESOURCES[k].icon} +${v * room.width * room.level}`))));
  }
  if (def.kind === 'workshop') return workshopBlock(s, room);
  if (def.kind === 'crafting') return forgeBlock(s, room);
  if (def.kind === 'hall') return trophyBlock(s);
  if (def.kind === 'gate') {
    const inc = s.incident;
    return h('div', { class: 'card' },
      h('div', { class: 'small muted' }, `Torverteidigung: +${def.defense[room.level - 1]} Schaden/s bei Überfällen.`),
      inc && h('div', { style: { marginTop: '8px' } },
        h('b', {}, `${MONSTERS[inc.monsterId].icon} ${MONSTERS[inc.monsterId].name} greift an!`),
        h('div', { class: 'small muted' }, `${defenders(s).length} Verteidiger im Kampf`),
        btn('⚔️ Verstärkung schicken', () => { if (!sendHelpers(s)) toast('Niemand verfügbar', 'warn'); }, { cls: 'block danger' })),
      h('div', { class: 'small muted', style: { marginTop: '6px' } }, `Torstärke bei Belagerungen: ${gateMaxHp(s)} (höhere Torstufe = stärker).`),
      s.siege
        ? h('div', { class: 'btn-row' }, btn('🏯 Belagerung ansehen', () => pushView(siegeView()), { cls: 'danger block' }))
        : siegeStartCard(s));
  }
  return null;
}

// Werkstätten: Wirkung je Stufe
const BONUS_LABEL = {
  huntTime: (v) => `⏱ Jagden −${Math.round(v * 100)} % kürzer`, partySize: (v) => `👥 +${v} Platz im Trupp`,
  defense: (v) => `🏹 +${Math.round(v * 100)} % Schaden bei Überfällen und Belagerungen`, siegeGate: (v) => `🏰 +${Math.round(v * 100)} % Torstärke`,
  repairSpeed: (v) => `🔧 Schäden heilen ${Math.round(v * 100)} % schneller`, runeDiscount: (v) => `✨ Runen −${Math.round(v * 100)} % Kosten`,
  runeGrade: () => '🔯 Runen-Grad IV',
};
export const bonusText = (b) => Object.entries(b || {}).map(([k, v]) => (BONUS_LABEL[k] ? BONUS_LABEL[k](v) : `${k} +${v}`));
function workshopBlock(s, room) {
  const def = ROOMS[room.type];
  return h('div', { class: 'card workshop-card' },
    h('b', {}, 'Wirkung'),
    (def.bonus || []).map((b, i) => h('div', { class: `small workshop-lvl ${i + 1 === room.level ? 'current' : i + 1 < room.level ? 'past' : 'future'}` },
      h('b', {}, `Stufe ${i + 1}: `), bonusText(b).join(' · '))),
    isDamaged(s, room) && h('div', { class: 'small', style: { color: 'var(--bad)', marginTop: '6px' } }, 'Beschädigt: wirkt nur halb.'));
}

// Schaden durch eine verlorene Belagerung: halbes Tempo bis repariert
function damageBlock(s, room) {
  if (!isDamaged(s, room)) return null;
  const cost = repairCost(s, room);
  return h('div', { class: 'card damage-card' },
    h('div', { class: 'row' }, h('b', { class: 'grow' }, '🔥 Beschädigt'), h('span', { class: 'small' }, 'heil in ', h('b', { dataset: { countdown: room.damagedUntil } }, ''))),
    h('div', { class: 'small muted' }, 'Die Horde hat hier gewütet: Der Raum arbeitet halb so schnell (Werkstätten wirken halb). Er wird von selbst wieder heil – oder du reparierst sofort.'),
    h('div', { class: 'btn-row' }, btn(`🔧 Reparieren (${fmt(cost.coins)} 🪙)`, () => fail(repairRoom(s, room)), { cls: 'block', disabled: (s.resources.coins || 0) < cost.coins })));
}

// Nachbarschafts-Boni (data/neighbors.js): passende Räume nebeneinander oder übereinander.
function neighborBlock(s, room) {
  const pairs = neighborPairs(s, room);
  const options = NEIGHBORS.filter((p) => p.rooms.includes(room.type));
  if (!options.length) return null;
  return h('div', { class: 'card neighbor-card' },
    h('div', { class: 'row' }, h('b', { class: 'grow' }, '🤝 Nachbarn'), pairs.length > 0 && h('span', { class: 'tag good' }, `+${Math.round(neighborBonus(s, room) * 100)} % Tempo`)),
    options.map((p) => {
      const other = p.rooms.find((t) => t !== room.type) || room.type;
      const active = pairs.some((x) => x.pair === p);
      return h('div', { class: `small ${active ? 'good-text' : 'muted'}` }, `${active ? '✓' : '○'} ${p.icon} ${p.name}: neben ${ROOMS[other].icon} ${ROOMS[other].name} +${Math.round(p.bonus * 100)} %`);
    }),
    h('div', { class: 'tiny muted', style: { marginTop: '4px' } }, 'Gilt für Räume Wand an Wand oder direkt darüber/darunter. Mit ↔️ Verschieben lässt sich das Dorf umbauen.'));
}

// Trophäenhalle: alle Monster mit Trophäen, Boni und der nächsten Trophäe.
function trophyBlock(s) {
  const T = CONFIG.trophies;
  return h('div', {},
    h('div', { class: 'card row' },
      h('span', { class: 'big-icon' }, '🏆'),
      h('div', { class: 'grow' }, h('b', {}, `${trophyCount(s)} von ${trophyTotal()} Trophäen`),
        h('div', { class: 'small muted' }, `Jede Trophäe: +${Math.round(T.dmgPer * 100)} % Schaden und +${Math.round(T.coinsPer * 100)} % Münzen gegen dieses Monster.`))),
    Object.entries(MONSTERS).map(([id, m]) => {
      const have = new Set(trophiesOf(s, id).map((t) => t.id));
      const next = nextTrophy(s, id);
      const known = (s.stats.hunts[id] || 0) > 0;
      return h('div', { class: `card trophy-row ${known ? '' : 'unknown'}` },
        h('div', { class: 'row' },
          h('span', { class: 'big-icon', style: { fontSize: '28px' } }, known ? m.icon : '❔'),
          h('div', { class: 'grow' },
            h('b', {}, known ? m.name : '???'),
            h('div', { class: 'small muted' }, have.size
              ? `+${Math.round(have.size * T.dmgPer * 100)} % Schaden · +${Math.round(have.size * T.coinsPer * 100)} % Münzen`
              : 'Noch keine Trophäe')),
          h('div', { class: 'trophy-medals' }, T.tiers.map((t) => h('span', { class: `medal-mini ${have.has(t.id) ? `on t-${t.id}` : ''}`, title: t.name }, t.icon)))),
        next && known && h('div', { class: 'small muted', style: { marginTop: '4px' } },
          `Nächste: ${next.icon} ${next.name} – ${next.kills ? 'Erlegungen' : 'Veteranen'} ${Math.min(next.current, next.need)}/${next.need}`));
    }));
}

function forgeBlock(s, room) {
  const parts = [];
  if (room.ready?.gear) {
    const g = GEAR[room.ready.gear];
    parts.push(h('div', { class: 'row' }, h('span', { class: 'big-icon' }, g.icon), h('div', { class: 'grow' }, h('b', {}, g.name), h('div', { class: 'small muted' }, 'Fertig!'))),
      btn('Abholen', () => collectRoom(s, room), { cls: 'block' }));
  } else if (room.craft) {
    const g = GEAR[room.craft.gearId];
    const dur = craftDuration(s, room, room.craft.gearId);
    parts.push(h('div', { class: 'row' }, h('span', { class: 'big-icon' }, g.icon), h('div', { class: 'grow' }, h('b', {}, g.name),
      h('div', { class: 'small muted' }, Number.isFinite(dur) ? `noch ca. ${fmtTime((1 - room.craft.progress) * dur)}` : 'pausiert – kein Schmied'))),
    progressBlock('Fortschritt', room.craft.progress, { dataset: { roomProgress: room.uid } }));
  } else {
    parts.push(h('div', { class: 'small muted', style: { marginBottom: '8px' } }, room.workers.length ? 'Die Schmiede ist bereit.' : 'Weise einen Schmied zu, um loszulegen.'),
      btn('📜 Rezepte ansehen', () => pushView(recipesView(room.uid)), { cls: 'block' }));
  }
  return h('div', { class: 'card' }, parts);
}

function recipesView(uid) {
  return {
    id: 'recipes',
    title: '📜 Rezepte',
    render: () => {
      const s = game.state;
      const room = getRoom(s, uid);
      if (!room) return null;
      const list = recipeList();
      const group = (slot) => list.filter((r) => r.slot === slot).map((r) => {
        const st = craftStatus(s, room, r.id);
        const dur = craftDuration(s, room, r.id);
        return h('div', { class: `card ${st.locked ? 'list-item disabled' : ''}`, style: st.locked ? { display: 'block' } : {} },
          h('div', { class: 'row' }, h('span', { class: 'big-icon' }, r.icon),
            h('div', { class: 'grow' }, h('b', {}, r.name), h('div', { class: 'small muted' }, gearStatsText(r.id))),
            h('span', { class: 'tag' }, `Stufe ${r.recipe.forgeLevel}`)),
          h('div', { class: 'row small', style: { marginTop: '6px' } }, costView(s, r.recipe.cost),
            h('span', { class: 'right muted' }, Number.isFinite(dur) ? `⏱ ${fmtTime(dur)}` : '')),
          matsView(s, r.recipe.mats),
          h('div', { class: 'btn-row' }, btn(st.ok ? 'Schmieden' : st.reason, () => { if (fail(startCraft(s, room, r.id))) popView(); }, { disabled: !st.ok, cls: 'small' })));
      });
      return h('div', {},
        h('div', { class: 'section-title' }, SLOT_NAMES.weapon), group('weapon'),
        h('div', { class: 'section-title' }, SLOT_NAMES.armor), group('armor'));
    },
  };
}

function workersBlock(s, room) {
  const def = ROOMS[room.type];
  const cap = roomCapacity(room);
  if (!cap) return null;
  const rows = room.workers.map((hid) => getHunter(s, hid)).filter(Boolean).map((w) => {
    const extra = def.kind === 'training'
      ? h('div', { style: { marginTop: '4px' } },
        isTrainedOut(room, w)
          ? h('span', { class: 'tag good' }, `Ausgelernt (${trainCap(room)})${room.autoTrain ? ' – wird getauscht' : ''}`)
          : bar(w.train / trainDuration(s, room, w), 'xp', { dataset: { train: w.uid } }))
      : null;
    return hunterRow(s, w, {
      highlight: def.stat, showStatus: w.down, extra,
      right: h('button', { class: 'btn secondary small', onClick: () => unassignHunter(s, w.uid) }, '✕'),
    });
  });
  return h('div', {},
    h('div', { class: 'section-title' }, `Arbeiter (${room.workers.length}/${cap})`),
    rows,
    room.workers.length < cap && btn('+ Jäger zuweisen', () => pushView(pickerView(room.uid)), { cls: 'secondary block' }));
}

function pickerView(uid) {
  return {
    id: 'picker',
    title: 'Jäger wählen',
    render: () => {
      const s = game.state;
      const room = getRoom(s, uid);
      if (!room) return null;
      const stat = ROOMS[room.type].stat;
      // Untätige zuerst, dann Arbeitende, zuletzt Verhinderte; innerhalb jeweils nach passendem Wert.
      const group = (x) => (!canWork(x) ? 2 : x.roomUid ? 1 : 0);
      const list = s.hunters
        .filter((x) => x.roomUid !== uid)
        .sort((a, b) => group(a) - group(b) || (stat ? statValue(s, b, stat) - statValue(s, a, stat) : b.level - a.level));
      if (!list.length) return h('div', { class: 'card muted' }, 'Alle Jäger arbeiten bereits hier.');
      const idle = list.filter((x) => group(x) === 0);
      const row = (x) => hunterRow(s, x, {
        highlight: stat, disabled: !canWork(x),
        onClick: () => { if (fail(assignHunter(s, x.uid, uid))) popView(); },
      });
      return h('div', {},
        stat && h('div', { class: 'small muted', style: { marginBottom: '8px' } }, `Sortiert nach ${STATS[stat].name}. Jäger mit hohem Wert arbeiten schneller – und sind zufriedener, wenn es ihr bester Wert ist.`),
        h('div', { class: 'section-title' }, `Untätig (${idle.length})`),
        idle.length ? idle.map(row) : h('div', { class: 'card muted small' }, 'Niemand ist untätig.'),
        list.length > idle.length && h('div', { class: 'section-title' }, 'Arbeiten woanders'),
        list.filter((x) => group(x) > 0).map(row));
    },
  };
}

function actionsBlock(s, room) {
  const def = ROOMS[room.type];
  const up = upgradeStatus(s, room);
  return h('div', { class: 'card', style: { marginTop: '12px' } },
    up.max
      ? h('div', { class: 'small muted center' }, 'Höchste Ausbaustufe erreicht.')
      : h('div', {},
        h('div', { class: 'row' }, h('b', {}, `Ausbau auf Stufe ${room.level + 1}`), h('span', { class: 'right' }, costView(s, up.cost))),
        up.mats && matsView(s, up.mats),
        h('div', { class: 'small muted' }, def.kind === 'crafting' ? 'Schaltet stärkere Rezepte frei.'
          : def.kind === 'workshop' ? `Danach: ${bonusText(def.bonus?.[room.level]).join(' · ')}`
            : room.type === 'alchemielabor' ? 'Ein Elixier mehr pro Zyklus.' : 'Mehr Ertrag pro Zyklus. Nur gleiche Stufen verschmelzen.'),
        h('div', { class: 'btn-row' }, btn('⬆️ Ausbauen', () => fail(upgradeRoom(s, room)), { disabled: !up.ok }))),
    def.buildable && h('div', { class: 'btn-row', style: { marginTop: '14px' } }, btn('↔️ Verschieben', () => {
      const st = moveStatus(s, room);
      if (!st.ok) { toast(st.reason, 'warn'); return; }
      closeSheet();
      startMove(room.uid);
    }, { cls: 'secondary' })),
    def.buildable && h('div', { class: 'row', style: { marginTop: '14px', justifyContent: 'flex-end' } }, btn('🗑️ Abreißen', () => {
      if (confirm(`${def.name} wirklich abreißen? Du bekommst die Hälfte der Baukosten zurück.`) && fail(demolishRoom(s, room))) popView();
    }, { cls: 'danger small' })));
}
