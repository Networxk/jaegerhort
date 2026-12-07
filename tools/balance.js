// Balancing-Simulation: ein einfacher „Spieler“ spielt N Tage, schaut dreimal täglich ~20 min rein
// und ist dazwischen offline. Ausgabe: Tageswerte für Proviant, Kräuter, Münzen, Hunger usw.
//   node tools/balance.js [Tage] [Läufe]
import { CONFIG } from '../js/config.js';
import { ROOMS } from '../js/data/rooms.js';
import { createNewGame } from '../js/core/newgame.js';
import { simulate, catchUp } from '../js/core/sim.js';
import { collectAll } from '../js/systems/production.js';
import { autoAssign, canWork, attackPower, maxHp } from '../js/systems/hunters.js';
import { resourceCaps, population, populationCap } from '../js/systems/economy.js';
import { buildRoom, buildStatus, upgradeRoom, upgradeStatus, digFloor, digStatus, isSlotFree } from '../js/systems/rooms.js';
import { monsterList, huntPreview, startHunt } from '../js/systems/expeditions.js';
import { regionList, explorePreview, startExploration } from '../js/systems/explore.js';
import { resolveEvent } from '../js/systems/events.js';
import { sendHelpers } from '../js/systems/incidents.js';
import { activeQuests, isComplete, claimQuest } from '../js/systems/quests.js';
import { rollDay, claimLogin, claimMission, claimMissionBonus, missionViews } from '../js/systems/daily.js';
import { openChest } from '../js/systems/chests.js';
import { ACHIEVEMENTS } from '../js/data/achievements.js';
import { claimAchievement } from '../js/systems/achievements.js';
import { traderAvailable, traderState, buyOffer } from '../js/systems/trader.js';
import { startResearch, researchStatus } from '../js/systems/research.js';
import { RESEARCH } from '../js/data/research.js';

const DAYS = Number(process.argv[2] || 30);
const RUNS = Number(process.argv[3] || 3);
const SESSIONS = [[8, 20], [13, 20], [20, 25]]; // [Uhrzeit, Minuten aktiv]
const TICK = 30; // Sekunden zwischen Ernten im aktiven Spiel

function freeSlot(s) {
  for (let f = 0; f < s.floors; f++) for (let x = 0; x < CONFIG.slotsPerFloor; x++) if (isSlotFree(s, f, x)) return [f, x];
  return null;
}

// Bevorzugt neben einem gleichen Raum bauen (verschmelzen).
function slotFor(s, type) {
  for (const r of s.rooms) {
    if (r.type !== type || r.width >= CONFIG.maxMergeWidth) continue;
    if (isSlotFree(s, r.floor, r.slot + r.width)) return [r.floor, r.slot + r.width];
    if (isSlotFree(s, r.floor, r.slot - 1)) return [r.floor, r.slot - 1];
  }
  return freeSlot(s);
}

const modules = (s, type) => s.rooms.filter((r) => r.type === type).reduce((n, r) => n + r.width * r.level, 0);

function manage(s, day) {
  const targetPop = Math.min(8 + Math.floor(day * 0.8), 32); // realistisches Wachstum
  // Was fehlt am meisten? Proviant > Betten > Rest
  const caps = resourceCaps(s);
  const wants = [];
  const foodPerMin = population(s) * CONFIG.foodPerHunterPerMin;
  if (s.resources.food < caps.food * 0.5) wants.push('kitchen');
  if (population(s) < targetPop && populationCap(s) - population(s) < 2) wants.push('quarters');
  if (!modules(s, 'mine')) wants.push('mine');
  if (!modules(s, 'trade')) wants.push('trade');
  if ((s.resources.herbs >= caps.herbs * 0.95 || s.resources.ore >= caps.ore * 0.95) && modules(s, 'storage') < population(s) / 6) wants.push('storage');
  if (population(s) >= 7 && !modules(s, 'infirmary')) wants.push('infirmary');
  if (population(s) >= 10 && !modules(s, 'archive')) wants.push('archive');
  if (modules(s, 'trade') < population(s) / 6) wants.push('trade');
  if (modules(s, 'mine') < population(s) / 8) wants.push('mine');
  for (const type of wants) {
    // Erst ausbauen, wenn das billiger ist
    const room = s.rooms.filter((r) => r.type === type).sort((a, b) => a.level - b.level)[0];
    const up = room && upgradeStatus(s, room);
    if (up?.ok && (up.cost.coins || 0) < s.resources.coins * 0.6) { upgradeRoom(s, room); return; }
    const st = buildStatus(s, type);
    if (!st.ok) continue;
    const slot = slotFor(s, type);
    if (!slot) { if (digStatus(s).ok) digFloor(s); return; }
    buildRoom(s, type, ...slot);
    autoAssign(s);
    return;
  }
  // Überschuss: irgendwas ausbauen
  if (s.resources.coins > 2500) {
    const r = s.rooms.find((x) => (ROOMS[x.type].kind === 'production' || x.type === 'archive') && upgradeStatus(s, x).ok);
    if (r) upgradeRoom(s, r);
  }
}

// Wie ein Spieler, der nicht beliebig anwirbt: Quartiere nur so weit besetzen, wie gewünscht.
function limitPop(s, target) {
  if (population(s) < target) return;
  for (const r of s.rooms) if (r.type === 'quarters') { for (const uid of [...r.workers]) { const h = s.hunters.find((x) => x.uid === uid); r.workers = r.workers.filter((x) => x !== uid); if (h) h.roomUid = null; } r.ready = null; }
}

function hunt(s) {
  if (s.expeditions.length) return;
  const ready = s.hunters.filter((h) => canWork(h) && h.hp > maxHp(s, h) * 0.7).sort((a, b) => attackPower(s, b) - attackPower(s, a)).slice(0, 4);
  if (ready.length < 2 || population(s) < 5) return;
  const party = ready.map((h) => h.uid);
  const potions = Math.min(2, Math.floor(s.resources.potions));
  const options = monsterList(s).filter((m) => m.unlocked).reverse();
  for (const m of options) {
    if (huntPreview(s, m.id, party, potions) >= 0.65) { startHunt(s, m.id, party, potions); return; }
  }
}

function explore(s, hours) {
  if (s.explorations.length || population(s) < 8) return;
  const h = s.hunters.filter((x) => canWork(x) && x.hp >= maxHp(s, x) * 0.6).sort((a, b) => attackPower(s, a) - attackPower(s, b))[0];
  if (!h) return;
  const dur = [...CONFIG.explore.durations].reverse().find((d) => d <= hours * 3600) || CONFIG.explore.durations[0];
  const region = regionList(s).filter((r) => r.unlocked).reverse().find((r) => explorePreview(s, r.id, [h.uid], dur).level <= 1);
  if (region) startExploration(s, region.id, [h.uid], dur);
}

// Kauft beim Händler, was er sich bequem leisten kann (dreifacher Preis auf dem Konto).
// Forscht, sobald er sich das Projekt doppelt leisten kann.
function research(s) {
  if (s.research?.active) return;
  for (const id of Object.keys(RESEARCH)) {
    const st = researchStatus(s, id);
    if (st.ok && (st.cost.coins || 0) * 2 < s.resources.coins) { startResearch(s, id); return; }
  }
}

function shop(s) {
  if (!traderAvailable(s)) return;
  traderState(s).offers.forEach((o, i) => { if (!o.sold && s.resources.coins > o.price * 3) buyOffer(s, i); });
}

function claimAll(s) {
  if (s.daily.loginPending) claimLogin(s);
  for (const m of missionViews(s)) if (m.done && !m.claimed) claimMission(s, m.id);
  claimMissionBonus(s);
  for (const q of activeQuests(s)) if (isComplete(s, q)) claimQuest(s, q.id);
  for (const a of ACHIEVEMENTS) claimAchievement(s, a.id);
  for (const id of Object.keys(s.inventory.chests)) while (s.inventory.chests[id] > 0) openChest(s, id);
}

const coinSources = { handel: 0, jagd: 0, erkundung: 0, rest: 0, ausgegeben: 0 };
function runOnce() {
  const start = new Date(2026, 0, 1, 8).getTime();
  const s = createNewGame(start);
  const days = [];
  for (let d = 0; d < DAYS; d++) {
    const day = { foodStart: [], hungryTicks: 0, ticks: 0, herbsFull: 0, coinsGained: 0 };
    SESSIONS.forEach(([hour, minutes], i) => {
      const at = new Date(2026, 0, 1 + d, hour).getTime();
      if (at > s.time) catchUp(s, at);
      rollDay(s, s.time);
      day.foodStart.push(Math.round(s.resources.food));
      const nextHour = SESSIONS[i + 1]?.[0] ?? SESSIONS[0][0] + 24;
      for (let t = 0; t < minutes * 60; t += TICK) {
        const coins = s.resources.coins;
        const trade0 = s.stats.collected.coins || 0; const rep0 = s.reports[0]?.uid; const ex0 = s.exploreReports[0]?.uid;
        simulate(s, TICK);
        if (s.pendingEvent && !resolveEvent(s, 0).ok) resolveEvent(s, 1);
        if (s.incident) sendHelpers(s);
        if (t % 120 === 0) collectAll(s); // ernten alle 2 Minuten
        autoAssign(s);
        claimAll(s);
        if (t % 300 === 0) { manage(s, d); shop(s); research(s); }
        limitPop(s, Math.min(8 + Math.floor(d * 0.8), 32));
        hunt(s);
        if (t === 0) explore(s, nextHour - hour);
        day.ticks += 1;
        if (s.hungry) day.hungryTicks += 1;
        if (s.resources.herbs >= resourceCaps(s).herbs - 1) day.herbsFull += 1;
        day.coinsGained += Math.max(0, s.resources.coins - coins);
        const dTrade = (s.stats.collected.coins || 0) - trade0;
        const dHunt = s.reports.filter((r) => r.uid > (rep0 ?? 0)).reduce((a, r) => a + r.coins, 0);
        const dEx = s.exploreReports.filter((r) => r.uid > (ex0 ?? 0)).reduce((a, r) => a + (r.loot.resources.coins || 0), 0);
        const delta = s.resources.coins - coins;
        coinSources.handel += dTrade; coinSources.jagd += dHunt; coinSources.erkundung += dEx;
        const rest = delta - dTrade - dHunt - dEx; if (rest > 0) coinSources.rest += rest; else coinSources.ausgegeben -= rest;
      }
    });
    days.push({
      d: d + 1, pop: population(s), food: day.foodStart, hunger: day.hungryTicks / day.ticks, herbsFull: day.herbsFull / day.ticks,
      coins: Math.round(s.resources.coins), overflow: Math.round(s.stats.overflowCoins || 0), herbs: Math.round(s.resources.herbs), potions: Math.floor(s.resources.potions), cap: resourceCaps(s),
      kitchens: modules(s, 'kitchen'), tier: Math.max(0, ...monsterList(s).filter((m) => m.kills).map((m) => m.tier)),
    });
  }
  return days;
}

const pct = (v) => `${Math.round(v * 100)} %`.padStart(5);
const all = [];
for (let r = 0; r < RUNS; r++) all.push(runOnce());
console.log(`Balancing-Simulation: ${DAYS} Tage × ${RUNS} Läufe, 3 Sitzungen/Tag\n`);
console.log('Tag  Jäger  Küche(Mod×Stf)  Proviant beim Öffnen (8/13/20 Uhr)   Hunger aktiv  Kräuter voll  Kräuter/Tränke  Münzen  Monsterstufe');
for (const d of [1, 2, 3, 5, 7, 10, 14, 20, 25, 30].filter((x) => x <= DAYS)) {
  const rows = all.map((run) => run[d - 1]);
  const avg = (f) => rows.reduce((a, x) => a + f(x), 0) / rows.length;
  const food = [0, 1, 2].map((i) => Math.round(avg((x) => x.food[i]))).join(' / ');
  console.log(`${String(d).padStart(3)}  ${avg((x) => x.pop).toFixed(0).padStart(5)}  ${avg((x) => x.kitchens).toFixed(1).padStart(14)}  ${food.padStart(32)}   ${pct(avg((x) => x.hunger)).padStart(11)}  ${pct(avg((x) => x.herbsFull)).padStart(12)}  ${(Math.round(avg((x) => x.herbs)) + ' / ' + avg((x) => x.potions).toFixed(1)).padStart(13)}  ${String(Math.round(avg((x) => x.coins))).padStart(6)}  ${avg((x) => x.tier).toFixed(1).padStart(12)}`);
}

console.log('\nMünzquellen in aktiven Sitzungen (Summe aller Läufe):', coinSources);
for (const d of [5, 10, 20, 30].filter((x) => x <= DAYS)) {
  console.log(`Überlauf-Verkauf bis Tag ${d} (Ø je Lauf, inkl. offline): ${Math.round(all.reduce((a, run) => a + run[d - 1].overflow, 0) / all.length)} 🪙`);
}
