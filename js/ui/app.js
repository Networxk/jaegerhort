// Verdrahtet die Oberfläche: Navigation, Hinweise, Ereignis-Dialoge, Aktualisierung.
import { game } from '../game.js';
import { MONSTERS } from '../data/monsters.js';
import { ROOMS } from '../data/rooms.js';
import { RESOURCES } from '../data/resources.js';
import { getRoom } from '../core/state.js';
import { on, isMuted } from '../core/bus.js';
import { CARAVANS } from '../data/caravans.js';
import { readyCount } from '../systems/production.js';
import { unseenReports } from '../systems/expeditions.js';
import { unseenExploreReports } from '../systems/explore.js';
import { showExploreReturn, exploreReportView } from './panels/explore.js';
import { bump, confetti, confettiAt, flash, banner } from './fx.js';
import { play, unlockAudio } from './sound.js';
import { initMusic } from './music.js';
import { applySettings } from './settings.js';
import { RESEARCH } from '../data/research.js';
import { CONFIG } from '../config.js';
import { hasHall } from '../systems/trophies.js';
import { showNewCompanion, companionView } from './panels/companions.js';
import { claimableCount } from '../systems/quests.js';
import { sendHelpers, defenders } from '../systems/incidents.js';
import { currentEvent, choiceAvailable, resolveEvent } from '../systems/events.js';
import { claimableDailyCount } from '../systems/daily.js';
import { claimableAchievements } from '../systems/achievements.js';
import { totalChests } from '../systems/chests.js';
import { showLoginModal, showSeasonModal } from './panels/daily.js';
import { seasonClaimable } from '../systems/seasonal.js';
import { openSpecCount } from '../systems/specs.js';
import { h, amountsView, flyText, fmtDuration, bar } from './dom.js';
import { toast, initSheet, refreshSheet, showModal, currentViewId, closeSheet, sheetOpen, pushView } from './overlays.js';
import { updateLive } from './live.js';
import { renderHud, updateHud } from './hud.js';
import { renderVillage, updateVillage, scrollToRoom, collectAllWithFx } from './village.js';
import { openHuntersSheet } from './panels/hunters.js';
import { openHuntSheet } from './panels/hunt.js';
import { openInventorySheet } from './panels/inventory.js';
import { openQuestsSheet, openQuestsTab } from './panels/quests.js';
import { openHubSheet } from './panels/hub.js';
import { claimableTotal } from '../systems/hub.js';
import { siegeAlert, showSiegeEnd } from './panels/siege.js';
import { healAll } from '../systems/hunters.js';
import { showDepthReport } from './panels/depth.js';
import { alphaActive } from '../systems/alpha.js';
import { weeklyClaimable } from '../systems/depth.js';
import { seasonClaimable as huntSeasonClaimable } from '../systems/huntseason.js';
import { showSeasonEnd } from './panels/huntseason.js';
import { showChapterOpen, showChapterDone } from './panels/chronicle.js';
import { showWonderBuilt } from './panels/wonders.js';
import { chapterClaimable } from '../systems/chapters.js';
import { bountyClaimable } from '../systems/bounties.js';
import { showHeroJoined } from './panels/heroes.js';
import { showFestivalStart } from './panels/festival.js';
import { HEROES } from '../data/heroes.js';
import { REGIONS } from '../data/regions.js';
import { CHESTS } from '../data/chests.js';
import { readyOutposts } from '../systems/outposts.js';
import { guideBar } from './guide.js';

// Neuer Tab in der Navigation = Eintrag hier + Button in index.html.
const TABS = {
  hunters: { open: openHuntersSheet, view: 'hunters' },
  hunt: { open: openHuntSheet, view: 'hunt' },
  inventory: { open: openInventorySheet, view: 'inventory' },
  quests: { open: openQuestsSheet, view: 'quests' },
  menu: { open: () => openHubSheet(), view: 'hub' },
};

let pending = false;
function scheduleRender() {
  if (pending) return;
  pending = true;
  // Microtask statt requestAnimationFrame: läuft auch, wenn der Browser Animationen drosselt.
  queueMicrotask(() => {
    pending = false;
    renderVillage();
    renderAlerts();
    refreshSheet();
    updateBadges();
  });
}

export function initUI() {
  initSheet();
  renderHud();
  renderVillage();
  renderAlerts();
  updateBadges();

  for (const button of document.querySelectorAll('#nav button')) {
    button.addEventListener('click', () => {
      bump(button.querySelector('b'), 'tap');
      const tab = TABS[button.dataset.tab];
      if (sheetOpen() && currentViewId() === tab.view) closeSheet();
      else tab.open();
    });
  }

  const fab = document.getElementById('fab-collect');
  fab.addEventListener('click', () => {
    const got = collectAllWithFx();
    bump(fab, 'tap');
    play('collect');
    const rect = fab.getBoundingClientRect();
    const text = amountsView(Object.fromEntries(Object.entries(got).filter(([k]) => RESOURCES[k])));
    if (text) flyText(text, rect.left - 60, rect.top - 10);
    if (got.recruit) toast(`${got.recruit} neue(r) Jäger im Dorf!`);
    scheduleRender();
  });

  applySettings();
  unlockAudio();
  initMusic();
  // Töne zu Spielereignissen (stumm während der Offline-Nachberechnung)
  const SOUND_EVENTS = {
    depart: 'depart', incident: 'alarm', incidentWon: 'success', exploreReport: 'success', companion: 'pet',
    achievement: 'achievement', built: 'build', roomUpgraded: 'upgrade', levelup: 'levelup',
  };
  for (const [event, sound] of Object.entries(SOUND_EVENTS)) on(event, () => play(sound));
  on('report', (r) => play(r.success ? 'success' : 'fail'));

  on('toast', ({ text, type }) => toast(text, type));
  on('structure', scheduleRender);
  on('reset', () => { renderHud(); closeSheet(); });
  on('event', () => showPendingEvent());
  on('daily', () => showLoginModal());
  on('season', (e) => showSeasonModal(e));
  on('exploreReport', (report) => showExploreReturn(report, () => {
    openHuntSheet('explore');
    pushView(exploreReportView(report.uid));
  }));
  on('report', (r) => {
    const m = MONSTERS[r.monsterId];
    if (r.squad) return; // Trupp-Jagden melden sich nur kurz (Toast), sonst gäbe es ständig Banner
    if (!r.success) { banner({ icon: '💫', title: 'Jagd gescheitert', sub: `${m.name} war zu stark`, kind: 'info', ms: 1800 }); return; }
    banner(r.alpha
      ? { icon: m.icon, title: 'Wandernde Bestie erlegt!', sub: `Alpha-${m.name} bezwungen – mit Kiste!`, kind: 'victory', ms: 3200, big: true }
      : r.veteran === 'master'
      ? { icon: m.icon, title: '★★ Meister erlegt!', sub: `${m.name} bezwungen${r.chest ? ' – mit Ältestenkiste!' : ''}`, kind: 'victory', ms: 3000 }
      : r.veteran
      ? { icon: m.icon, title: '★ Veteran erlegt!', sub: `${m.name} besiegt${r.chest ? ' – mit Kiste!' : ''}`, kind: 'gold', ms: 2800 }
      : r.firstKill
        ? { icon: m.icon, title: 'Erstmals erlegt!', sub: `${m.name} besiegt – ein neues Monster und Gebiet warten`, kind: 'gold', ms: 2800 }
        : { icon: m.icon, title: 'Jagd erfolgreich!', sub: `${m.name} erlegt – der Trupp kehrt heim`, kind: 'gold' });
    confettiAt(document.querySelector('#nav [data-tab="hunt"]'), 16);
    if (r.trophy) {
      const t = CONFIG.trophies.tiers.find((x) => x.id === r.trophy);
      banner({ icon: t?.icon || '🏆', title: 'Neue Trophäe!', sub: `${t?.name} – ${m.name}${hasHall(game.state) ? '' : ' · baue eine 🏆 Trophäenhalle, damit sie wirkt'}`, kind: 'gold', ms: 2600 });
    }
  });
  on('incident', (inc) => {
    const m = MONSTERS[inc.monsterId];
    flash('flash-red');
    bump(document.getElementById('village'), 'quake');
    banner({ icon: m.icon, title: 'Überfall!', sub: `${m.name} bricht durchs Jagdtor!`, kind: 'danger', ms: 2600 });
  });
  on('researchDone', ({ id, level }) => {
    banner({ icon: RESEARCH[id].icon, title: 'Forschung abgeschlossen!', sub: `${RESEARCH[id].name} Stufe ${level}`, kind: 'gold' });
    play('upgrade');
  });
  on('incidentWon', ({ monsterId, coins }) => {
    banner({ icon: '🛡️', title: 'Dorf verteidigt!', sub: `${MONSTERS[monsterId].name} vertrieben · +${coins} 🪙`, kind: 'victory' });
    confetti();
  });
  on('achievement', (a) => {
    const where = 'Belohnung unter 📜 Aufträge → Erfolge';
    banner({ icon: a.icon, title: 'Erfolg erreicht!', sub: `${a.title} – ${where}`, kind: 'gold', ms: 2600, group: { id: 'erfolg', name: a.title, many: 'Erfolge erreicht!', where } });
    updateBadges();
  });
  on('siege', ({ phase, warn, wave, waves }) => {
    if (isMuted()) return;
    if (phase === 'warn') {
      banner({ icon: '🏯', title: warn ? 'Späher melden eine Horde!' : 'Die Horde rückt an!', sub: warn ? 'Belagerung in Kürze – bereite das Tor vor' : 'Gleich beginnt die erste Welle', kind: 'danger', ms: 3000 });
      play('alarm');
    } else if (phase === 'wave') {
      banner({ icon: '⚔️', title: `Welle ${wave}/${waves}!`, sub: wave === waves ? 'Die letzte Welle – angeführt von einem Veteranen' : 'Haltet das Tor!', kind: 'danger', ms: 2000 });
      flash('flash-red');
      bump(document.getElementById('village'), 'quake');
      play('alarmShort');
    } else if (phase === 'break') {
      banner({ icon: '🛡️', title: `Welle ${wave} abgewehrt!`, sub: 'Kurze Atempause – jetzt heilen!', kind: 'victory', ms: 2000 });
      play('success');
    }
  });
  on('siegeEnd', (r) => {
    showSiegeEnd(r);
    if (r.win) { confetti(); play('achievement'); } else play('fail');
  });
  on('alpha', ({ monsterId }) => {
    if (isMuted()) return;
    const m = MONSTERS[monsterId];
    banner({ icon: m.icon, title: 'Eine Wandernde Bestie!', sub: `Alpha-${m.name} wurde gesichtet – nur für kurze Zeit (🏹 Jagd)`, kind: 'gold', ms: 3200 });
    play('alarmShort');
  });
  on('depthBoss', ({ floor, name }) => {
    if (isMuted()) return;
    banner({ icon: '👑', title: `Ebene ${floor} bezwungen!`, sub: `${name} liegt am Boden`, kind: 'gold', ms: 2200 });
  });
  on('depthReport', (r) => { if (!isMuted()) showDepthReport(r); });
  on('huntSeasonLevel', ({ level }) => {
    banner({ icon: '🏅', title: `Saisonstufe ${level}!`, sub: 'Belohnung unter 📜 Aufträge → Saison', kind: 'gold', ms: 2200 });
    play('claim');
    updateBadges();
  });
  on('huntSeasonEnd', (sum) => showSeasonEnd(sum));
  on('chapterOpen', ({ id }) => { showChapterOpen(id, () => openQuestsTab('story')); play('achievement'); });
  on('chapterDone', ({ id, log }) => { showChapterDone(id, log); confetti(); play('achievement'); });
  on('wonderBuilt', ({ id }) => { showWonderBuilt(id); confetti(); play('achievement'); });
  on('raidKilled', () => {
    banner({ icon: '☄️', title: 'Weltboss bezwungen!', sub: 'Der Weltenbrecher fällt – bis nächste Woche', kind: 'victory', ms: 3200, big: true });
    confetti();
  });
  on('rankUp', ({ rank, perks, log = [], title }) => {
    const sub = [title && `„${title}“`, ...perks.map((p) => `${p.icon} ${p.text}`)].filter(Boolean).join(' · ') || '+1 % Ertrag für das ganze Dorf';
    banner({ icon: '🎖️', title: `Jägerrang ${rank}!`, sub, kind: 'victory', ms: 3600, big: true });
    if (log.length) toast(`🎖️ Rang-Belohnung: ${log.join(', ')}`);
    play('levelup');
    confetti();
    renderVillage();
  });
  on('festival', (e) => showFestivalStart(e));
  on('heroJoined', (e) => showHeroJoined(e));
  on('heroHeard', ({ ids }) => {
    const def = HEROES[ids[0]];
    banner({ icon: '🌟', title: ids.length > 1 ? `${ids.length} Helden wurden gesichtet!` : `Man erzählt sich von ${def.name} …`, sub: 'Ihre Sagen warten in der 🏰 Zentrale → Dorf → Helden', kind: 'gold', ms: 3400 });
    play('achievement');
  });
  on('plague', ({ id }) => {
    if (isMuted()) return;
    banner({ icon: '⚠️', title: 'Außenposten belagert!', sub: `${MONSTERS[REGIONS[id].monster].name} in ${REGIONS[id].name} – jag es, sonst ruht der Nachschub`, kind: 'danger', ms: 3200 });
    play('alarmShort');
  });
  on('outpostFreed', ({ id, chest, marks }) => {
    if (isMuted()) return;
    banner({ icon: '🛖', title: 'Außenposten befreit!', sub: `${REGIONS[id].name}: ${CHESTS[chest].icon} ${CHESTS[chest].name}, +${marks} 🎖️ und 12 h doppelter Ertrag`, kind: 'victory', ms: 3200 });
  });
  on('caravanBack', ({ id, lines }) => {
    const c = CARAVANS[id];
    if (isMuted() || !c) return; // offline zurück: steht im Willkommen-Dialog
    banner({ icon: c.icon, title: 'Karawane zurück!', sub: `${c.name}: ${lines.join(', ')}`, kind: 'gold', ms: 3000 });
    play('claim');
  });
  on('companion', (c) => showNewCompanion(c, () => {
    openHuntersSheet();
    pushView(companionView(c.uid));
  }));

  window.addEventListener('error', (e) => toast(`Fehler: ${e.message}`, 'danger'));
  window.addEventListener('unhandledrejection', (e) => toast(`Fehler: ${e.reason?.message || e.reason}`, 'danger'));
}

export function updateUI() {
  updateHud();
  updateVillage();
  updateLive(document.getElementById('alerts'));
  updateLive(document.querySelector('#sheet .sheet-body'));
  updateFab();
}

function updateFab() {
  const n = readyCount(game.state);
  const fab = document.getElementById('fab-collect');
  fab.classList.toggle('hidden', n < 2);
  if (n >= 2) fab.innerHTML = `🧺<span class="count">${n}</span>`;
}

const lastBadge = {};
function updateBadges() {
  const s = game.state;
  const set = (tab, n) => {
    const badge = document.querySelector(`#nav [data-tab="${tab}"] .badge`);
    badge.classList.toggle('hidden', !n);
    badge.textContent = n;
    if (n > (lastBadge[tab] ?? n)) bump(badge, 'pop');
    lastBadge[tab] = n;
  };
  set('hunt', unseenReports(s) + unseenExploreReports(s) + (alphaActive(s) ? 1 : 0) + weeklyClaimable(s));
  set('hunters', openSpecCount(s));
  set('quests', claimableCount(s) + claimableDailyCount(s) + claimableAchievements(s) + seasonClaimable(s) + huntSeasonClaimable(s) + chapterClaimable(s) + bountyClaimable(s));
  set('inventory', totalChests(s));
  set('menu', claimableTotal(s, { rooms: false }));
}

function renderAlerts() {
  const s = game.state;
  const root = document.getElementById('alerts');
  const parts = [];
  const inc = s.incident;
  if (inc) {
    const m = MONSTERS[inc.monsterId];
    const room = getRoom(s, inc.roomUid);
    const defs = defenders(s).length;
    parts.push(h('div', { class: 'alert', onClick: () => scrollToRoom(inc.roomUid) },
      h('span', { class: 'big' }, m.icon),
      h('div', { class: 'grow' },
        h('b', {}, `${m.name} wütet in: ${room ? ROOMS[room.type].name : '?'}`),
        h('div', { class: 'small' }, defs ? `${defs} Jäger kämpfen` : 'Niemand wehrt sich – Vorräte werden geplündert!'),
        bar(inc.hp / inc.maxHp, '', { 'data-inc-hp': '' })),
      h('button', { class: 'btn danger small', onClick: (e) => { e.stopPropagation(); if (!sendHelpers(s)) toast('Niemand verfügbar.', 'warn'); } }, '⚔️ Hilfe')));
  }
  const siege = siegeAlert(s);
  if (siege) parts.push(siege);
  // Viele Ohnmächtige (z. B. nach einem Überfall): direkt alle heilen
  const down = s.hunters.filter((x) => x.down && !x.expUid).length;
  if (down >= 2) {
    const potions = Math.floor(s.resources.potions);
    parts.push(h('div', { class: 'alert heal' }, h('span', { class: 'big' }, '💫'),
      h('div', { class: 'grow small' }, h('b', {}, `${down} Jäger ohnmächtig`), h('div', {}, potions ? `${potions} Tränke im Lager` : 'Keine Tränke – sie erholen sich langsam.')),
      potions > 0 && h('button', { class: 'btn small', onClick: () => { const r = healAll(s); toast(r.ok ? `🧪 ${r.healed} Jäger geheilt.` : r.reason, r.ok ? '' : 'warn'); } }, '🧪 Alle heilen')));
  }
  if (s.hungry) {
    parts.push(h('div', { class: 'alert hunger' }, h('span', { class: 'big' }, '🍖'),
      h('div', { class: 'grow small' }, h('b', {}, 'Kein Proviant mehr! '), 'Die Jäger heilen nicht und die Stimmung sinkt. Baue oder besetze Garküchen.')));
  }
  const guide = !inc && guideBar(s); // neue Dörfer: nächster Auftrag
  if (guide) parts.push(guide);
  root.replaceChildren(...parts);
}

export function showPendingEvent() {
  const s = game.state;
  const e = currentEvent(s);
  if (!e) return;
  showModal({
    icon: e.icon, title: e.title, text: e.text,
    actions: e.choices.map((c, i) => ({
      label: c.label, cls: i === 0 ? '' : 'secondary', disabled: !choiceAvailable(s, c),
      onClick: () => {
        const r = resolveEvent(game.state, i);
        if (r.ok && r.log.length) toast(r.log.join(' · '));
      },
    })),
  });
}

export function showWelcome(summary) {
  const gained = Object.entries(summary.gained).filter(([, v]) => v !== 0);
  const capped = summary.elapsed > summary.simulated + 1;
  showModal({
    icon: '🌄',
    title: 'Willkommen zurück!',
    text: `Du warst ${fmtDuration(summary.elapsed)} fort.${capped ? ` Nachgerechnet wurden höchstens ${fmtDuration(summary.simulated)}.` : ''}`,
    body: h('div', {},
      gained.length > 0 && h('p', { class: 'small' }, gained.map(([k, v]) => `${v > 0 ? '+' : ''}${v} ${RESOURCES[k]?.icon || k}`).join('   ')),
      summary.newReports.length > 0 && h('p', { class: 'small' }, `${summary.newReports.length} Jagd(en) beendet – Berichte unter 🏹 Jagd.`),
      summary.newExplorations?.length > 0 && h('p', { class: 'small' }, `🧭 ${summary.newExplorations.length} Erkundung(en) heimgekehrt – Tagebuch unter 🏹 Jagd → Erkunden.`),
      summary.caravansBack > 0 && h('p', { class: 'small' }, `🐫 ${summary.caravansBack} Karawane(n) zurück – Ware liegt im Lager.`),
      readyOutposts(game.state) > 0 && h('p', { class: 'small' }, `🛖 ${readyOutposts(game.state)} Außenposten haben Nachschub für dich (🏰 Zentrale).`),
      summary.squadRuns > 0 && h('p', { class: 'small' }, `🚩 Deine Auto-Trupps sind ${summary.squadRuns}-mal losgezogen.`),
      summary.depthReport && h('p', { class: 'small' }, `🕳️ Der Tiefen-Trupp ist zurück: ${summary.depthReport.cleared} Ebenen, +${summary.depthReport.crystals} 🔹 (🏹 Jagd → Tiefe).`),
      summary.overflowCoins > 0 && h('p', { class: 'small' }, `💰 Lager waren voll: Der Handelsposten hat den Überschuss verkauft (+${summary.overflowCoins} 🪙).`),
      h('p', { class: 'small muted' }, 'Volle Räume warten darauf, geerntet zu werden.')),
    actions: [{ label: 'Weiter' }],
  });
}
