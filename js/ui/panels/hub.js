// Dorfzentrale (letzter Reiter unten): „Jetzt“ (alles abholen, Vorschläge, was läuft, nächste Ziele),
// „Dorf“ (Kacheln zu allen Dorf-Bereichen) und „Einstellungen“. Logik in systems/hub.js.
import { game } from '../../game.js';
import { ROOMS } from '../../data/rooms.js';
import { GEAR } from '../../data/items.js';
import { MONSTERS } from '../../data/monsters.js';
import { WONDERS } from '../../data/wonders.js';

import { claimables, claimableTotal, claimEverything, hubActions, running, goals, upgradableRooms, upgradableGear, damagedRooms } from '../../systems/hub.js';
import { questProgress } from '../../systems/quests.js';
import { sendHelpers } from '../../systems/incidents.js';
import { healAll, autoAssign } from '../../systems/hunters.js';
import { sendAllSquads } from '../../systems/squads.js';
import { sendCaravan, caravanSlots } from '../../systems/caravans.js';
import { fillAllTraining } from '../../systems/production.js';
import { repairRoom, upgradeRoom, upgradeStatus } from '../../systems/rooms.js';
import { upgradeGear, upgradeGearStatus, gearName, gearPower } from '../../systems/gear.js';
import { equippedBy } from '../../systems/inventory.js';
import { canChooseSpec } from '../../systems/specs.js';
import { rankOf, rankTitle } from '../../systems/rank.js';
import { bestiaryTotal } from '../../systems/bestiary.js';
import { wonderCurrent, wondersAvailable } from '../../systems/wonders.js';
import { contentOpen } from '../../systems/chapteropen.js';
import { elixirsOpen } from '../../systems/elixirs.js';
import { traderAvailable, traderState } from '../../systems/trader.js';
import { h, btn, bar, fmt, costView } from '../dom.js';
import { openSheet, closeSheet, pushView, refreshSheet, toast, showModal } from '../overlays.js';
import { confetti } from '../fx.js';
import { play } from '../sound.js';
import { settingsTab } from './menu.js';
import { rankView } from './rank.js';
import { caravansView } from './caravans.js';
import { decorView } from './decor.js';
import { bestiaryView } from './bestiary.js';
import { siegeView } from './siege.js';
import { alchemyView } from './alchemy.js';
import { wondersView } from './wonders.js';
import { researchView } from './research.js';
import { statsView } from './stats.js';
import { companionsView } from './companions.js';
import { hunterView } from './hunters.js';
import { openHuntSheet, monsterPlanView } from './hunt.js';
import { openRecipes } from './forge.js';
import { openAllChestsUI } from './daily.js';
import { openQuestsTab } from './quests.js';
import { openTraderSheet } from './trader.js';
import { gearView } from './gear.js';
import { TILES, RUN } from '../hubparts.js'; // Kacheln und Aktionen anderer Bereiche (Helden, Außenposten, Fest)

let tab = 'now';
let showAll = false;


export function openHubSheet(startTab = 'now') {
  tab = typeof startTab === 'string' ? startTab : 'now';
  showAll = false;
  openSheet({
    id: 'hub',
    title: () => ({ now: '🏰 Dorfzentrale', village: '🏘️ Dein Dorf', settings: '⚙️ Einstellungen' })[tab],
    render: () => {
      const s = game.state;
      const n = claimableTotal(s);
      const seg = h('div', { class: 'seg' }, [['now', `🔔 Jetzt${n ? ` (${n})` : ''}`], ['village', '🏘️ Dorf'], ['settings', '⚙️']].map(([id, label]) =>
        h('button', { class: tab === id ? 'active' : '', style: id === 'settings' ? { flex: '0 0 52px' } : {}, onClick: () => { tab = id; refreshSheet(); } }, label)));
      return h('div', {}, seg, tab === 'settings' ? settingsTab(s) : tab === 'village' ? villageTab(s) : nowTab(s));
    },
  });
}

// ── Jetzt ────────────────────────────────────────────────
const greeting = () => { const x = new Date().getHours(); return x < 5 ? 'Gute Nacht' : x < 11 ? 'Guten Morgen' : x < 17 ? 'Guten Tag' : x < 22 ? 'Guten Abend' : 'Gute Nacht'; };

export function claimAllUI() {
  const r = claimEverything(game.state);
  if (!r.n) { toast('Gerade liegt nichts zum Abholen bereit.'); return; }
  play('chest');
  showModal({
    icon: '🎁', iconClass: 'chest-open',
    title: `${r.n} Belohnung${r.n > 1 ? 'en' : ''} abgeholt!`,
    text: r.from.map((x) => `${x.icon} ${x.n}`).join('   '),
    body: h('div', { class: 'loot-list loot-grid' }, r.gains.length ? r.gains.map((g) => h('div', { class: `loot ${g.rank <= 2 ? 'loot-rare' : ''}` }, `+${fmt(g.n)} ${g.icon || ''} ${g.name || ''}`)) : h('div', { class: 'loot' }, 'Deine Lager waren schon voll.')),
    onShow: () => setTimeout(() => confetti(window.innerWidth / 2, window.innerHeight * 0.3, 44), 350),
    actions: [{ label: 'Großartig!' }],
  });
}

function nowTab(s) {
  const src = claimables(s);
  const n = src.reduce((a, x) => a + x.n, 0);
  const actions = hubActions(s);
  const shown = showAll ? actions : actions.slice(0, 6);
  const live = running(s);
  const rank = rankOf(s);
  return h('div', {},
    h('div', { class: `card hub-hero ${n ? 'ready' : ''}` },
      h('div', { class: 'row' },
        h('div', { class: 'grow' }, h('b', { class: 'hub-hello' }, `${greeting()}, ${rankTitle(rank).name}!`),
          h('div', { class: 'small muted' }, n ? 'Hier liegt etwas für dich bereit:' : 'Alles abgeholt. Das Dorf steht gut da.')),
        h('span', { class: 'hub-rank' }, `🎖️ ${rank}`)),
      n > 0 && h('div', { class: 'row wrap small', style: { marginTop: '6px' } }, src.map((x) => h('span', { class: 'tag gold' }, `${x.icon} ${x.name} ${x.n}`))),
      n > 0 && h('div', { class: 'btn-row' }, btn(`🎁 Alles abholen (${n})`, claimAllUI, { cls: 'block hub-claim' }))),

    actions.length > 0 && h('div', { class: 'section-title' }, `Das lohnt sich jetzt (${actions.length})`),
    shown.map((a) => h('div', { class: `list-item hub-action ${a.prio >= 85 ? 'urgent' : ''}` },
      h('div', { class: 'avatar' }, a.icon),
      h('div', { class: 'grow' }, h('b', {}, a.title), h('div', { class: 'small muted' }, a.sub, a.data?.until && [' · noch ', h('b', { dataset: { countdown: a.data.until } }, '')])),
      btn(a.label, (e) => runAction(a, e), { cls: 'small' }))),
    actions.length > shown.length && btn(`${actions.length - shown.length} weitere anzeigen`, () => { showAll = true; refreshSheet(); }, { cls: 'secondary block' }),
    !actions.length && h('div', { class: 'card small center muted' }, '🌿 Gerade gibt es nichts zu tun. Genieß die Ruhe – oder geh selbst auf die Jagd!'),

    live.length > 0 && h('div', { class: 'section-title' }, 'Läuft gerade'),
    live.length > 0 && h('div', { class: 'card hub-live' }, live.map((x) => h('div', { class: 'row small' }, h('span', {}, x.icon), h('span', { class: 'grow ellipsis' }, x.text),
      x.until ? h('b', { dataset: { countdown: x.until } }, '') : h('span', { class: 'muted' }, 'läuft')))),

    h('div', { class: 'section-title' }, 'Nächste Ziele'),
    goals(s).map((g) => goalCard(s, g)));
}

function goalCard(s, g) {
  const open = RUN[g.id] ? () => RUN[g.id](g) : { rank: () => pushView(rankView()), chapter: () => openQuestsTab('story'), season: () => openQuestsTab('season'), quest: () => openQuestsTab('story') }[g.id];
  const p = g.quest ? questProgress(s, g.quest) / g.quest.amount : g.p;
  const text = g.quest ? `${questProgress(s, g.quest)}/${g.quest.amount}` : g.text;
  return h('button', { class: 'list-item goal', onClick: open },
    h('div', { class: 'avatar', style: { fontSize: '20px' } }, g.icon),
    h('div', { class: 'grow' }, h('b', {}, g.title), g.sub && h('div', { class: 'small muted clamp2' }, g.sub),
      p != null && h('div', { class: 'row small', style: { marginTop: '4px' } }, h('div', { class: 'grow' }, bar(p, 'xp')), h('span', { class: 'muted' }, text)),
      g.until && h('div', { class: 'small' }, 'öffnet in ', h('b', { dataset: { countdown: g.until } }, ''))));
}

// Aktionen hinter den Vorschlägen
function runAction(a, e) {
  const s = game.state;
  const party = () => confetti(e.clientX, e.clientY, 14);
  if (RUN[a.id]) { RUN[a.id](a, e); return; }
  switch (a.id) {
    case 'incident': if (!sendHelpers(s)) toast('Niemand verfügbar.', 'warn'); break;
    case 'heal': { const r = healAll(s); if (r.ok) { party(); toast(`🧪 ${r.healed} Jäger geheilt.`); } else toast(r.reason, 'warn'); break; }
    case 'alpha': pushView(monsterPlanView(s.alpha.monsterId, 'alpha')); break;
    case 'chests': openAllChestsUI(); break;
    case 'squads': if (!sendAllSquads(s)) toast('Kein Trupp ist bereit.', 'warn'); break;
    case 'repair': {
      if (!confirm(`Alle beschädigten Räume für ${fmt(a.data.cost)} Münzen reparieren?`)) break;
      let k = 0;
      for (const r of damagedRooms(s)) if (repairRoom(s, r).ok) k += 1;
      toast(k ? `🔧 ${k} Räume repariert.` : 'Zu wenig Münzen.', k ? '' : 'warn');
      break;
    }
    case 'research': pushView(researchView()); break;
    case 'caravan': { const r = sendCaravan(s, a.data.id); if (!r.ok) toast(r.reason, 'warn'); break; }
    case 'forge': openRecipes(); break;
    case 'gear': pushView(gearUpgradesView()); break;
    case 'rooms': pushView(roomUpgradesView()); break;
    case 'workshop': closeSheet(); toast(`Tippe im Dorf auf einen freien Platz (+) – dort findest du ${a.title.replace(' baubar', '')}.`); break;
    case 'wonder': pushView(wondersView()); break;
    case 'arena': openHuntSheet('arena'); break;
    case 'merge': pushView(companionsView()); break;
    case 'spec': { const x = s.hunters.find(canChooseSpec); if (x) pushView(hunterView(x.uid)); break; }
    case 'train': { const k = fillAllTraining(s); toast(k ? `🎓 ${k} Jäger trainieren jetzt.` : 'Kein passender Platz frei.'); break; }
    case 'idle': { const k = autoAssign(s); toast(k ? `🏠 ${k} Jäger arbeiten jetzt.` : 'Alle Räume sind voll – schick sie auf Jagd, Erkundung oder in die Tiefe.'); break; }
    case 'depth': openHuntSheet('depth'); break;
    default: break;
  }
  refreshSheet();
}

// Liste: bezahlbare Raumausbauten
function roomUpgradesView() {
  return {
    id: 'room-upgrades', title: '⬆️ Räume ausbauen',
    render: () => {
      const s = game.state;
      const list = upgradableRooms(s).sort((a, b) => (upgradeStatus(s, a).cost.coins || 0) - (upgradeStatus(s, b).cost.coins || 0));
      return h('div', {},
        !list.length && h('div', { class: 'card muted center' }, '✓ Gerade ist kein weiterer Ausbau bezahlbar.'),
        list.map((r) => { const st = upgradeStatus(s, r); return h('div', { class: 'list-item' },
          h('div', { class: 'avatar' }, ROOMS[r.type].icon),
          h('div', { class: 'grow' }, h('b', {}, `${ROOMS[r.type].name} · Stufe ${r.level} → ${r.level + 1}`), h('div', { class: 'small muted' }, `Ebene ${r.floor} · Größe ${r.width} · `, costView(s, st.cost))),
          btn('Ausbauen', (e) => { const x = upgradeRoom(s, r); if (x.ok) confetti(e.clientX, e.clientY, 18); else toast(x.reason, 'warn'); }, { cls: 'small' })); }));
    },
  };
}

// Liste: getragene Teile, die sich jetzt verbessern lassen
function gearUpgradesView() {
  return {
    id: 'gear-upgrades', title: '⏫ Ausrüstung verbessern',
    render: () => {
      const s = game.state;
      const list = upgradableGear(s).sort((a, b) => gearPower(b) - gearPower(a));
      return h('div', {},
        h('div', { class: 'small muted', style: { margin: '0 2px 8px' } }, 'Getragene Teile, für die alles Nötige im Lager liegt. Antippen zeigt Details.'),
        !list.length && h('div', { class: 'card muted center' }, '✓ Gerade reicht das Material für nichts Weiteres.'),
        list.map((g) => { const o = equippedBy(s, g.uid); const st = upgradeGearStatus(s, g); return h('div', { class: 'list-item' },
          h('button', { class: 'mat-info grow', onClick: () => pushView(gearView(g.uid)) },
            h('div', { class: 'avatar' }, GEAR[g.id].icon),
            h('div', { class: 'grow' }, h('b', {}, `${gearName(g)} → +${st.cost.target}`), h('div', { class: 'small muted' }, o ? `${o.avatar} ${o.name} · ` : '', costView(s, st.cost.cost)))),
          btn('Verbessern', (e) => { const r = upgradeGear(s, g.uid); if (r.ok) { play('forge'); confetti(e.clientX, e.clientY, 18); } else toast(r.reason, 'warn'); }, { cls: 'small' })); }));
    },
  };
}

// ── Dorf: Kacheln ────────────────────────────────────────
function villageTab(s) {
  const w = wonderCurrent(s);
  const trade = s.rooms.some((r) => r.type === 'trade');
  const tiles = [
    ...TILES.map((fn) => fn(s)),
    { icon: '🎖️', name: 'Jägerrang', sub: `Rang ${rankOf(s)}`, open: () => pushView(rankView()) },
    { icon: '📚', name: 'Forschung', sub: s.research?.active ? 'läuft' : 'Archiv ruht', open: () => pushView(researchView()) },
    { icon: '🐫', name: 'Karawanen', sub: trade ? `${s.caravans.length}/${caravanSlots(s)} unterwegs` : 'braucht Handelsposten', open: () => pushView(caravansView()) },
    { icon: '🔨', name: 'Schmiede', sub: 'Rezepte', open: () => openRecipes() },
    { icon: '🐾', name: 'Begleiter', sub: `${s.companions.length} Tiere`, open: () => pushView(companionsView()) },
    traderAvailable(s) && { icon: '🛒', name: 'Händler', sub: traderState(s).seen ? 'heutige Ware' : 'neue Ware!', open: () => openTraderSheet(), badge: traderState(s).seen ? 0 : '!' },
    contentOpen(s, 1) && { icon: '🏛️', name: 'Dorfwunder', sub: w ? `${WONDERS[w.id].icon} im Bau` : `${(s.wonders?.built || []).length}/${Object.keys(WONDERS).length} gebaut`, open: () => pushView(wondersView()), badge: !w && wondersAvailable(s) ? '!' : 0 },
    elixirsOpen(s) && { icon: '⚗️', name: 'Alchemie', sub: 'Elixiere brauen', open: () => pushView(alchemyView()) },
    { icon: '🏯', name: 'Belagerung', sub: s.siege ? 'läuft!' : `${s.stats.siegesWon || 0} überstanden`, open: () => pushView(siegeView()), badge: s.siege ? '!' : 0 },
    { icon: '📖', name: 'Bestiarium', sub: `${bestiaryTotal(s)}/${Object.keys(MONSTERS).length * 5} Wissen`, open: () => pushView(bestiaryView()) },
    { icon: '🎨', name: 'Schmücken', sub: `${(s.decor || []).length} Stück`, open: () => pushView(decorView()) },
    { icon: '📊', name: 'Statistik', sub: 'Alle Zahlen', open: () => pushView(statsView()) },
  ].filter(Boolean);
  return h('div', { class: 'tiles' }, tiles.map((t) => h('button', { class: 'tile', onClick: t.open },
    t.badge ? h('i', { class: 'tile-badge' }, t.badge) : null,
    h('span', { class: 'tile-icon' }, t.icon), h('b', {}, t.name), h('span', { class: 'tile-sub' }, t.sub))));
}

