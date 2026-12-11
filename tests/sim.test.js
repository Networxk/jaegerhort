// Schnelltest der Spiellogik ohne Browser: node tests/sim.test.js
import assert from 'node:assert/strict';
import { CONFIG } from '../js/config.js';
import { MONSTERS } from '../js/data/monsters.js';
import { ROOMS } from '../js/data/rooms.js';
import { GEAR, MATERIALS } from '../js/data/items.js';
import { QUESTS } from '../js/data/quests.js';
import { EVENTS } from '../js/data/events.js';
import { createNewGame } from '../js/core/newgame.js';
import { simulate, catchUp } from '../js/core/sim.js';
import { migrate } from '../js/core/save.js';
import { buildRoom, upgradeRoom, digFloor } from '../js/systems/rooms.js';
import { collectAll } from '../js/systems/production.js';
import { assignHunter, autoAssign, createHunter } from '../js/systems/hunters.js';
import { startHunt, huntPreview, simulateCombat, fightersFor } from '../js/systems/expeditions.js';
import { startCraft } from '../js/systems/crafting.js';
import { addMat } from '../js/systems/inventory.js';
import { startIncident, sendHelpers } from '../js/systems/incidents.js';
import { resolveEvent } from '../js/systems/events.js';
import { activeQuests, claimQuest } from '../js/systems/quests.js';
import { rollDay, claimLogin, claimMission, claimMissionBonus } from '../js/systems/daily.js';
import { addChest, openChest, chestCount } from '../js/systems/chests.js';
import { CHESTS } from '../js/data/chests.js';
import { MISSION_POOL, LOGIN_REWARDS, MISSION_BONUS } from '../js/data/daily.js';
import { QUEST_TYPES } from '../js/systems/quests.js';
import { REGIONS, EXPLORE_FINDS } from '../js/data/regions.js';
import { startExploration, recallExploration, explorePreview, exploreStatus } from '../js/systems/explore.js';
import { canWork, maxHp, attackPower, defensePower, dismissHunter } from '../js/systems/hunters.js';
import { COMPANIONS } from '../js/data/companions.js';
import { addCompanion, assignCompanion, companionOf, companionGainXp, releaseCompanion, bonusLines, petScarcity } from '../js/systems/companions.js';
import { applyEffects } from '../js/systems/effects.js';
import { monsterStats, vetUnlocked, resolveHunt, repeatHuntPlan, repeatHunt } from '../js/systems/expeditions.js';
import { sellSurplus } from '../js/systems/inventory.js';
import { trainDuration } from '../js/systems/production.js';
import { populationCap, resourceCaps } from '../js/systems/economy.js';
import { SEASONAL } from '../js/data/seasonal.js';
import { seasonIdForDay, bonus, researchLevel } from '../js/systems/bonuses.js';
import { seasonInfo, claimSeasonGoal, checkSeason } from '../js/systems/seasonal.js';
import { chooseSpec } from '../js/systems/specs.js';
import { startResearch, cancelResearch } from '../js/systems/research.js';
import { trophiesOf, trophyBonus } from '../js/systems/trophies.js';
import { moveRoom, canMoveTo } from '../js/systems/rooms.js';
import { unseenReports, markReportsSeen } from '../js/systems/expeditions.js';
import { partyFor } from '../js/systems/expeditions.js';
import { bossEligible, createFight, tickFight, strike, special, dodge, finishBossFight } from '../js/systems/bossfight.js';
import { regionOrder, regionOfMonster, routePoints, pointAlong, huntTravel, exploreTravel, VILLAGE_POS } from '../js/systems/worldmap.js';
import { upgradeGear, gearAtk } from '../js/systems/gear.js';
import { ELEMENTS } from '../js/data/elements.js';
import { elementMult, armorMult } from '../js/systems/elements.js';
import { addGear, equip, gearValue } from '../js/systems/inventory.js';
import { traderState, buyOffer, refreshOffers, refreshCost, generateOffers, offerInfo, costLabel } from '../js/systems/trader.js';
import { ACHIEVEMENTS } from '../js/data/achievements.js';
import { ACHIEVEMENT_TYPES, checkAchievements, claimAchievement, claimableAchievements } from '../js/systems/achievements.js';

import { addResource, overflowLimit } from '../js/systems/economy.js';
import { CARAVANS } from '../js/data/caravans.js';
import { caravanStatus, caravanOpen, sendCaravan, caravanSlots } from '../js/systems/caravans.js';
import { rankOf, rankInfo, checkRank } from '../js/systems/rank.js';
import { huntPartyMax, masterUnlocked } from '../js/systems/expeditions.js';
import { roomMaxLevel } from '../js/systems/rooms.js';
import { maxPlusFor, upgradeCost, gearSet, activeSet, setBonus } from '../js/systems/gear.js';
import { DECOR } from '../js/data/decor.js';
import { buyDecor, decorStatus } from '../js/systems/decor.js';
import { injuredHunters, healAll, hunterStatus } from '../js/systems/hunters.js';
import { createSquad, sendAllSquads, squadStatus, updateSquad, squadFood } from '../js/systems/squads.js';
import { siegeStatus, startSiege, tickSiege } from '../js/systems/siege.js';
import { checkpoints, depthStatus, estimateDepth, startDepth, recallDepth, claimWeekly, floorStats, isBossFloor } from '../js/systems/depth.js';
import { DEPTH_RULES, DEPTH_ROTATION } from '../js/data/depth.js';
import { movesFor, MOVE_INFO, stunned } from '../js/systems/bossfight.js';
import { isNight } from '../js/systems/expeditions.js';
import { tickAlpha, spawnAlpha, alphaActive } from '../js/systems/alpha.js';
import { bestiaryLevel, bestiaryBonus, bestiaryNext } from '../js/systems/bestiary.js';
import { neighborPairs, neighborBonus } from '../js/systems/neighbors.js';
import { NEIGHBORS } from '../js/data/neighbors.js';
import { cycleDuration } from '../js/systems/production.js';
import { RESEARCH } from '../js/data/research.js';
import { researchMax, researchDuration, researchStatus } from '../js/systems/research.js';
import { makeFloor, floorFoe } from '../js/systems/depth.js';
import { salvagePreview, salvageGear } from '../js/systems/gear.js';
import { mergeCompanions, mergeCandidates, companionBonus, companionMaxLevel } from '../js/systems/companions.js';
import { cycleOutput, trainCap, isTrainedOut, setAutoTrain } from '../js/systems/production.js';
import { addXp } from '../js/systems/hunters.js';
import { parentRegion } from '../js/systems/worldmap.js';

let passed = 0;
function test(name, fn) {
  try { fn(); passed += 1; console.log(`  ✓ ${name}`); }
  catch (err) { console.error(`  ✗ ${name}\n    ${err.stack}`); process.exitCode = 1; }
}

console.log('Jägerhort – Logiktests');

test('Daten sind in sich stimmig', () => {
  for (const [id, m] of Object.entries(MONSTERS)) {
    if (m.requires) assert.ok(MONSTERS[m.requires], `${id}.requires`);
    for (const d of m.drops) assert.ok(MATERIALS[d.item], `${id} droppt unbekanntes ${d.item}`);
  }
  for (const [id, g] of Object.entries(GEAR)) {
    for (const mat of Object.keys(g.recipe?.mats || {})) assert.ok(MATERIALS[mat], `${id} braucht unbekanntes ${mat}`);
  }
  for (const q of QUESTS) {
    if (q.type === 'build') assert.ok(ROOMS[q.target], `${q.id}`);
    if (q.type === 'hunt' && q.target !== 'any') assert.ok(MONSTERS[q.target], `${q.id}`);
  }
  assert.equal(new Set(QUESTS.map((q) => q.id)).size, QUESTS.length, 'doppelte Auftrags-IDs');
  assert.equal(new Set(EVENTS.map((e) => e.id)).size, EVENTS.length, 'doppelte Ereignis-IDs');
  for (const m of MISSION_POOL) assert.ok(QUEST_TYPES[m.type], `Mission ${m.id}: unbekannter Typ ${m.type}`);
  assert.equal(new Set(MISSION_POOL.map((m) => m.id)).size, MISSION_POOL.length, 'doppelte Missions-IDs');
  for (const r of [...LOGIN_REWARDS, MISSION_BONUS]) {
    for (const id of Object.keys(r.chests || {})) assert.ok(CHESTS[id], `unbekannte Kiste ${id}`);
  }
});

test('Neues Spiel startet sinnvoll', () => {
  const s = createNewGame(0);
  assert.equal(s.hunters.length, CONFIG.startHunters);
  assert.equal(s.rooms.length, 4);
  assert.ok(s.hunters.some((h) => h.roomUid), 'jemand arbeitet');
});

test('Produktion: Garküche liefert selbst, Garten wird geerntet', () => {
  const s = createNewGame(0);
  const kitchen = s.rooms.find((r) => r.type === 'kitchen');
  const garden = s.rooms.find((r) => r.type === 'garden');
  for (const room of [kitchen, garden]) {
    if (!room.workers.length) assert.ok(assignHunter(s, s.hunters.find((h) => !h.roomUid || h.roomUid !== kitchen.uid).uid, room.uid).ok);
  }
  simulate(s, 900);
  assert.ok((s.stats.collected.food || 0) > 0, 'Proviant kam automatisch');
  assert.equal(kitchen.ready, null, 'keine Ernteblase an der Garküche');
  assert.ok(garden.ready?.herbs > 0, 'Garten wartet auf Ernte');
  assert.ok(collectAll(s).herbs > 0);
});

test('Balance: 18 Jäger mit 2 Küchen (Stufe 2 und 3) hungern nicht, auch offline', () => {
  const s = createNewGame(0);
  while (s.hunters.length < 18) s.hunters.push(createHunter(s));
  s.resources.coins = 99999; s.resources.ore = 999;
  s.floors = 6;
  const k2 = buildRoom(s, 'kitchen', 3, 0).room; upgradeRoom(s, k2);
  s.rooms.find((r) => r.type === 'kitchen' && r !== k2).level = 3;
  for (const room of s.rooms.filter((r) => r.type === 'kitchen')) {
    for (const h of s.hunters.filter((x) => !x.roomUid).slice(0, 2)) assignHunter(s, h.uid, room.uid);
  }
  s.resources.food = 100;
  const summary = catchUp(s, 8 * 3600 * 1000);
  assert.ok(summary.simulated > 0);
  assert.equal(s.hungry, false, `Proviant nach 8 h offline: ${Math.round(s.resources.food)}`);
});

test('Bauen, Verschmelzen und Ausbauen', () => {
  const s = createNewGame(0);
  s.resources.coins = 99999; s.resources.ore = 999;
  const a = buildRoom(s, 'mine', 2, 0);
  assert.ok(a.ok, a.reason);
  const b = buildRoom(s, 'mine', 2, 1);
  assert.ok(b.ok, b.reason);
  const mines = s.rooms.filter((r) => r.type === 'mine');
  assert.equal(mines.length, 1, 'zu einem Raum verschmolzen');
  assert.equal(mines[0].width, 2);
  assert.ok(upgradeRoom(s, mines[0]).ok);
  assert.equal(mines[0].level, 2);
  assert.ok(digFloor(s).ok);
  assert.equal(s.floors, CONFIG.startFloors + 1);
});

test('Jagd: Vorschau, Start, Auflösung', () => {
  const s = createNewGame(0);
  const party = s.hunters.slice(0, 3).map((h) => h.uid);
  const chance = huntPreview(s, 'dornenhauer', party, 2);
  assert.ok(chance > 0.5, `Erfolgschance zu niedrig: ${chance}`);
  const res = startHunt(s, 'dornenhauer', party, 2);
  assert.ok(res.ok, res.reason);
  simulate(s, MONSTERS.dornenhauer.huntSec + 2);
  assert.equal(s.expeditions.length, 0);
  assert.equal(s.reports.length, 1);
  assert.ok(s.hunters.every((h) => !h.expUid));
});

test('Balance: Starttrupp schafft Tier 1, aber nicht Tier 3', () => {
  const s = createNewGame(0);
  const party = [...s.hunters].sort((a, b) => attackPower(s, b) - attackPower(s, a)).slice(0, 2).map((h) => h.uid);
  const f = fightersFor(s, party);
  let w1 = 0, w3 = 0;
  for (let i = 0; i < 300; i++) {
    if (simulateCombat(f, MONSTERS.dornenhauer, 2).success) w1++;
    if (simulateCombat(f, MONSTERS.sumpfschlund, 2).success) w3++;
  }
  console.log(`    Tier 1: ${(w1 / 3).toFixed(0)} %, Tier 3: ${(w3 / 3).toFixed(0)} %`);
  assert.ok(w1 / 300 > 0.6);
  assert.ok(w3 / 300 < 0.2);
});

test('Schmiede stellt Ausrüstung her', () => {
  const s = createNewGame(0);
  s.resources.coins = 9999; s.resources.ore = 500;
  while (s.hunters.length < ROOMS.forge.unlockPop) s.hunters.push(createHunter(s));
  const built = buildRoom(s, 'forge', 2, 2);
  assert.ok(built.ok, built.reason);
  const forge = built.room;
  const h = s.hunters.find((x) => !x.roomUid) || s.hunters[0];
  assert.ok(assignHunter(s, h.uid, forge.uid).ok);
  for (const [m, n] of Object.entries(GEAR.hauerschwert.recipe.mats)) addMat(s, m, n);
  assert.ok(GEAR.hauerschwert.recipe.mats.keiler_hauer > 3, 'Rezepte brauchen mehr Material (längerer Grind)');
  const r = startCraft(s, forge, 'hauerschwert');
  assert.ok(r.ok, r.reason);
  simulate(s, 1200);
  assert.ok(forge.ready?.gear === 'hauerschwert');
  collectAll(s);
  assert.ok(s.inventory.gear.some((g) => g.id === 'hauerschwert'));
});

test('Überfall wird mit Verstärkung abgewehrt', () => {
  const s = createNewGame(0);
  startIncident(s, 'dornenhauer');
  assert.ok(s.incident);
  sendHelpers(s, 4);
  simulate(s, 60);
  assert.equal(s.incident, null);
  assert.equal(s.stats.incidentsWon, 1);
});

test('Ereignis und Auftrag wenden Effekte an', () => {
  const s = createNewGame(0);
  s.pendingEvent = 'fund';
  const coins = s.resources.coins;
  assert.ok(resolveEvent(s, 0).ok);
  assert.ok(s.resources.coins > coins);
  s.stats.collected.food = 50;
  const q = activeQuests(s)[0];
  assert.ok(claimQuest(s, q.id).ok);
});

test('Offline-Nachberechnung und Speicherformat', () => {
  const s = createNewGame(0);
  const summary = catchUp(s, 2 * 3600 * 1000);
  assert.ok(summary.simulated > 0);
  assert.equal(s.time, 2 * 3600 * 1000);
  const copy = migrate(JSON.parse(JSON.stringify(s)));
  assert.equal(copy.hunters.length, s.hunters.length);
});

test('Langzeitlauf: 1 Stunde Spiel mit Ernten ohne Fehler', () => {
  const s = createNewGame(0);
  s.resources.coins = 5000;
  buildRoom(s, 'mine', 1, 2);
  buildRoom(s, 'trade', 2, 0);
  for (let m = 0; m < 60; m++) {
    simulate(s, 60);
    collectAll(s);
    autoAssign(s);
    if (s.pendingEvent) resolveEvent(s, 0);
  }
  console.log(`    nach 1 h: ${s.hunters.length} Jäger, ${Math.round(s.resources.food)} Proviant, ${Math.round(s.resources.coins)} Münzen`);
  assert.ok(s.hunters.length >= CONFIG.startHunters);
});

test('Login-Bonus: Serie zählt hoch und bricht bei Lücke ab', () => {
  const s = createNewGame(0);
  const day1 = new Date(2026, 11, 1, 10).getTime();
  assert.ok(rollDay(s, day1));
  assert.equal(s.daily.streak, 1);
  assert.equal(rollDay(s, day1 + 3600e3), false, 'gleicher Tag');
  const coins = s.resources.coins;
  assert.ok(claimLogin(s).ok);
  assert.ok(s.resources.coins > coins, 'Tag 1 gibt Münzen');
  assert.equal(claimLogin(s).ok, false, 'nur einmal pro Tag');
  rollDay(s, new Date(2026, 11, 2, 9).getTime());
  assert.equal(s.daily.streak, 2);
  rollDay(s, new Date(2026, 11, 5, 9).getTime());
  assert.equal(s.daily.streak, 1, 'Lücke setzt Serie zurück');
});

test('Tagesmissionen: Fortschritt, Abholen, Bonus-Kiste', () => {
  const s = createNewGame(0);
  rollDay(s, new Date(2026, 11, 1, 10).getTime());
  assert.equal(s.daily.missions.length, CONFIG.daily.missionCount);
  // Missionen künstlich erfüllen, indem die Zähler steigen
  s.stats.collected.food = (s.stats.collected.food || 0) + 9999;
  s.stats.collected.herbs = (s.stats.collected.herbs || 0) + 9999;
  s.stats.huntsTotal += 99; s.stats.upgrades += 9; s.stats.built += 9; s.stats.recruited += 9; s.stats.explorations += 9;
  for (const m of s.daily.missions) {
    const r = claimMission(s, m.id);
    assert.ok(r.ok, `${m.id}: ${r.reason}`);
  }
  assert.ok(claimMissionBonus(s).ok);
  assert.equal(chestCount(s, 'jagd'), 1);
});

test('Nicht abgeholte Belohnungen werden am nächsten Tag gutgeschrieben', () => {
  const s = createNewGame(0);
  rollDay(s, new Date(2026, 11, 1, 10).getTime());
  const coins = s.resources.coins;
  rollDay(s, new Date(2026, 11, 2, 10).getTime());
  assert.ok(s.resources.coins > coins, 'Login von Tag 1 automatisch gutgeschrieben');
  assert.equal(s.daily.loginPending, true);
});

test('Kisten öffnen liefert Beute', () => {
  const s = createNewGame(0);
  addChest(s, 'jagd', 1);
  addChest(s, 'aeltesten', 1);
  const a = openChest(s, 'jagd');
  const b = openChest(s, 'aeltesten');
  assert.ok(a.ok && b.ok);
  assert.equal(a.results.length, CHESTS.jagd.rolls);
  assert.equal(b.results.length, CHESTS.aeltesten.rolls);
  assert.equal(openChest(s, 'jagd').ok, false, 'keine Kiste mehr');
});

test('Migration: Spielstand v1 wird zu v2', () => {
  const s = createNewGame(0);
  const old = JSON.parse(JSON.stringify(s));
  old.version = 1;
  delete old.daily; delete old.inventory.chests; delete old.stats.built; delete old.stats.chestsOpened;
  delete old.explorations; delete old.exploreReports; delete old.stats.explorations;
  const m = migrate(old);
  assert.equal(m.version, CONFIG.saveVersion);
  assert.ok(m.daily && m.inventory.chests && m.stats.built === 0);
  assert.ok(Array.isArray(m.explorations) && Array.isArray(m.exploreReports) && m.stats.explorations === 0);
  assert.ok(rollDay(m, Date.now()));
  simulate(m, 5);
});

test('Erkundungsgebiete sind stimmig', () => {
  for (const [id, r] of Object.entries(REGIONS)) {
    assert.ok(MONSTERS[r.monster], `${id}.monster`);
    assert.ok(r.critters.length && r.sights.length, `${id}: Texte fehlen`);
    for (const k of Object.keys(r.finds || {})) assert.ok(k in EXPLORE_FINDS, `${id}: unbekannte Fundart ${k}`);
  }
});

test('Erkundung: Aufbruch, Funde, Rückkehr mit Beute', () => {
  const s = createNewGame(0);
  const h = s.hunters.find((x) => x.roomUid);
  const room = h.roomUid;
  assert.equal(exploreStatus(s, 'rotsand', [h.uid]).ok, false, 'Gebiet 2 noch gesperrt');
  const r = startExploration(s, 'fluesterwald', [h.uid], 3600, 1);
  assert.ok(r.ok, r.reason);
  assert.equal(canWork(h), false);
  assert.equal(startExploration(s, 'fluesterwald', [h.uid], 1800).ok, false, 'nicht doppelt');
  simulate(s, 1800);
  assert.ok(r.exp.log.length >= 3, `Tagebuch: ${r.exp.log.length} Einträge`);
  simulate(s, 1802);
  assert.equal(s.explorations.length, 0);
  const rep = s.exploreReports[0];
  assert.ok(rep && rep.finds > 0, 'Funde');
  console.log(`    1 h Flüsterwald: ${rep.finds} Funde, ${rep.xp} EP, HP ${Math.round(rep.party[0].hpPct * 100)} %`);
  assert.equal(h.expUid, null);
  assert.equal(h.roomUid, room, 'zurück im alten Raum');
  assert.equal(QUEST_TYPES.explore(s), 1);
});

test('Erkundung: Zurückrufen und Umkehr bei Verletzung', () => {
  const s = createNewGame(0);
  const [a, b] = s.hunters;
  assert.ok(startExploration(s, 'fluesterwald', [a.uid], 28800).ok);
  simulate(s, 600);
  assert.ok(recallExploration(s, s.explorations[0].uid).ok);
  simulate(s, 600 * CONFIG.explore.returnShare + 2);
  assert.equal(s.explorations.length, 0, 'nach kurzem Heimweg zurück');
  assert.ok(s.exploreReports[0].reason);
  // Starttrupp im letzten Gebiet: muss vorzeitig umkehren, überlebt aber
  s.stats.hunts.glutschwinge = 1;
  assert.equal(explorePreview(s, 'wolkenthron', [b.uid], 3600).level, 3, 'Gefahr sehr hoch');
  assert.ok(startExploration(s, 'wolkenthron', [b.uid], 28800).ok);
  simulate(s, 6 * 3600);
  const rep = s.exploreReports[0];
  assert.ok(rep.reason?.includes('verletzt'), 'kehrt verletzt um');
  const hpPct = rep.party[0].hpPct;
  assert.ok(hpPct > 0 && hpPct < 0.5, `HP bei Rückkehr: ${hpPct}`); // Stufenaufstiege heilen etwas
  assert.ok(b.hp >= 1 && !b.down && b.hp <= maxHp(s, b));
});

test('Erkundung läuft offline weiter', () => {
  const s = createNewGame(0);
  assert.ok(startExploration(s, 'fluesterwald', [s.hunters[0].uid], 7200).ok);
  const summary = catchUp(s, 3 * 3600 * 1000);
  assert.equal(summary.newExplorations.length, 1);
  assert.equal(s.explorations.length, 0);
});

test('Begleiter: Daten stimmig', () => {
  for (const [id, r] of Object.entries(REGIONS)) for (const c of r.companions || []) assert.ok(COMPANIONS[c], `${id}: unbekannter Begleiter ${c}`);
  for (const q of QUESTS) for (const c of Object.keys(q.reward.companions || {})) assert.ok(COMPANIONS[c], `${q.id}: ${c}`);
  for (const id of Object.keys(COMPANIONS)) assert.ok(bonusLines(id).length > 0, `${id}: keine Boni`);
});

test('Begleiter: zuordnen, Boni, Stufen, Freilassen', () => {
  const s = createNewGame(0);
  const [a, b] = s.hunters;
  const atk = attackPower(s, a); const def = defensePower(s, a); const hp = maxHp(s, a);
  const dog = addCompanion(s, 'jagdhund');
  const pig = addCompanion(s, 'frischling');
  assert.ok(assignCompanion(s, dog.uid, a).ok);
  assert.ok(attackPower(s, a) > atk, 'Angriff steigt');
  assert.ok(assignCompanion(s, pig.uid, a).ok, 'Wechsel');
  assert.equal(companionOf(s, a).uid, pig.uid);
  assert.equal(dog.hunterUid, null, 'alter Begleiter frei');
  assert.ok(defensePower(s, a) > def && maxHp(s, a) > hp);
  assert.ok(assignCompanion(s, pig.uid, b).ok, 'zu anderem Jäger');
  assert.equal(companionOf(s, a), null);
  const before = defensePower(s, b);
  assert.ok(companionGainXp(s, b, 500) > 0, 'Stufenaufstieg');
  assert.ok(defensePower(s, b) > before, 'Boni wachsen mit Stufe');
  assert.ok(startExploration(s, 'fluesterwald', [b.uid], 900).ok);
  assert.equal(releaseCompanion(s, pig.uid).ok, false, 'nicht während der Reise');
  assert.equal(assignCompanion(s, dog.uid, b).ok, false, 'Jäger unterwegs');
  simulate(s, 1000);
  assert.ok(dismissHunter(s, b.uid).ok);
  assert.equal(pig.hunterUid, null, 'bleibt beim Fortschicken im Dorf');
  assert.ok(releaseCompanion(s, pig.uid).ok);
  assert.ok(!s.companions.includes(pig) && s.companions.includes(dog), 'nur der Frischling ist fort'); // Erkundung kann ein Jungtier bringen
});

test('Begleiter: aus Auftrag, Kiste und Erkundung', () => {
  const s = createNewGame(0);
  applyEffects(s, { companions: { eule: 1 } });
  assert.equal(s.companions[0].id, 'eule');
  addChest(s, 'aeltesten', 40);
  for (let i = 0; i < 40; i++) openChest(s, 'aeltesten');
  assert.ok(s.companions.length > 1, `aus 40 Ältestenkisten: ${s.companions.length - 1} Begleiter`);
  // Jungtier auf Erkundung: nur Begleiter-Funde zulassen
  const t = createNewGame(0);
  const saved = CONFIG.companions.findWeight;
  CONFIG.companions.findWeight = 1e6;
  try {
    assert.ok(startExploration(t, 'fluesterwald', [t.hunters[0].uid], 3600).ok);
    simulate(t, 3602);
  } finally { CONFIG.companions.findWeight = saved; }
  assert.equal(t.companions.length, 1, 'genau ein Jungtier pro Erkundung');
  assert.ok(REGIONS.fluesterwald.companions.includes(t.companions[0].id));
  assert.equal(t.exploreReports[0].loot.companions.length, 1);
});

test('Migration: v3 erhält Begleiter-Liste', () => {
  const s = createNewGame(0);
  startExploration(s, 'fluesterwald', [s.hunters[0].uid], 900);
  const old = JSON.parse(JSON.stringify(s));
  old.version = 3; delete old.companions; delete old.explorations[0].loot.companions;
  const m = migrate(old);
  assert.ok(Array.isArray(m.companions));
  simulate(m, 1000);
  assert.equal(m.explorations.length, 0);
});

test('Veteranen: Freischaltung, Werte, Belohnung', () => {
  const s = createNewGame(0);
  const v = monsterStats('dornenhauer', true);
  const m = MONSTERS.dornenhauer;
  assert.ok(v.hp > m.hp && v.atk > m.atk && v.huntSec > m.huntSec && v.coins[1] > m.coins[1]);
  assert.equal(MONSTERS.dornenhauer.hp, m.hp, 'Original bleibt unverändert');
  const party = s.hunters.slice(0, 4).map((h) => h.uid);
  assert.equal(startHunt(s, 'dornenhauer', party, 0, true).ok, false, 'noch gesperrt');
  s.stats.hunts.dornenhauer = CONFIG.veteran.unlockKills;
  assert.ok(vetUnlocked(s, 'dornenhauer'));
  // Starker Trupp, damit der Sieg sicher ist
  for (const h of s.hunters) { h.level = 30; h.stats.STR = 10; h.stats.END = 10; h.hp = maxHp(s, h); }
  const r = startHunt(s, 'dornenhauer', party, 0, true);
  assert.ok(r.ok, r.reason);
  assert.equal(r.exp.endsAt - r.exp.startedAt, v.huntSec * 1000);
  const report = resolveHunt(s, r.exp);
  assert.ok(report.success && report.veteran);
  assert.equal(s.stats.vetHuntsTotal, 1);
  const lootCount = Object.values(report.loot).reduce((a, b) => a + b, 0);
  assert.ok(lootCount >= CONFIG.hunt.rollsBase + party.length + CONFIG.veteran.extraRolls, 'Extrabeute');
  assert.equal(report.firstKill, false);
});

test('Erfolge: Daten, stille Erstprüfung, Meldung, Abholen', () => {
  assert.equal(new Set(ACHIEVEMENTS.map((a) => a.id)).size, ACHIEVEMENTS.length, 'doppelte Erfolgs-IDs');
  for (const a of ACHIEVEMENTS) {
    assert.ok(ACHIEVEMENT_TYPES[a.type] || QUEST_TYPES[a.type], `${a.id}: unbekannter Typ ${a.type}`);
    for (const id of Object.keys(a.reward.chests || {})) assert.ok(CHESTS[id], `${a.id}: Kiste ${id}`);
  }
  const s = createNewGame(0);
  s.stats.huntsTotal = 5;
  assert.equal(checkAchievements(s).length, 0, 'erster Aufruf meldet nichts');
  assert.ok(claimableAchievements(s) >= 1, 'aber abholbar');
  s.stats.explorations = 5;
  const fresh = checkAchievements(s);
  assert.ok(fresh.some((a) => a.id === 'explore_1'), 'neuer Erfolg gemeldet');
  assert.equal(checkAchievements(s).length, 0, 'nur einmal');
  const coins = s.resources.coins;
  assert.ok(claimAchievement(s, 'hunts_1').ok);
  assert.ok(s.resources.coins > coins);
  assert.equal(claimAchievement(s, 'hunts_1').ok, false, 'nur einmal abholen');
  assert.equal(claimAchievement(s, 'hunts_2').ok, false, 'noch nicht erreicht');
});

test('Migration: v4 erhält Erfolge und Veteranen-Zähler', () => {
  const s = createNewGame(0);
  const old = JSON.parse(JSON.stringify(s));
  old.version = 4; delete old.achievements; delete old.stats.vetHunts; delete old.stats.vetHuntsTotal; delete old.stats.bestStreak;
  const m = migrate(old);
  assert.ok(m.achievements && m.stats.vetHunts && m.stats.vetHuntsTotal === 0);
  checkAchievements(m);
});

test('Ausrüstung verbessern: Kosten, Schmiede-Stufe, Werte', () => {
  const s = createNewGame(0);
  s.resources.coins = 99999; s.resources.ore = 999;
  const sword = addGear(s, 'hauerschwert');
  const h = s.hunters[0];
  assert.ok(equip(s, h.uid, sword.uid).ok);
  const atk0 = attackPower(s, h);
  assert.equal(upgradeGear(s, sword.uid).ok, false, 'ohne Schmiede nicht möglich');
  while (s.hunters.length < ROOMS.forge.unlockPop) s.hunters.push(createHunter(s));
  const forge = buildRoom(s, 'forge', 2, 2).room;
  assert.equal(upgradeGear(s, sword.uid).reason, 'Materialien fehlen');
  addMat(s, 'keiler_hauer', 200); addMat(s, 'dorn_borste', 200);
  assert.ok(upgradeGear(s, sword.uid).ok);
  assert.ok(upgradeGear(s, sword.uid).ok);
  assert.equal(sword.plus, 2);
  assert.ok(attackPower(s, h) > atk0, 'Angriff steigt');
  assert.ok(upgradeGear(s, sword.uid).reason.includes('Stufe 2'), 'Schmiede Stufe 2 nötig für +3');
  forge.level = 3;
  assert.ok(upgradeGear(s, sword.uid).ok);
  assert.equal(upgradeGear(s, sword.uid).reason, 'Materialien fehlen', '+4 braucht seltenes Material');
  addMat(s, 'waldjuwel', 5); // +4: 2, +5: 3 seltene Teile
  assert.ok(upgradeGear(s, sword.uid).ok && upgradeGear(s, sword.uid).ok);
  assert.equal(sword.plus, CONFIG.gearUpgrade.maxPlus);
  assert.equal(upgradeGear(s, sword.uid).ok, false, 'nicht über +5');
  assert.ok(gearAtk(sword) >= GEAR.hauerschwert.atk + 5);
  assert.ok(gearValue('hauerschwert', 5) > gearValue('hauerschwert'));
});

test('Händler: Angebote, Kaufen, neue Ware', () => {
  const s = createNewGame(new Date(2026, 11, 1, 10).getTime());
  assert.equal(buyOffer(s, 0).ok, false, 'ohne Handelsposten kein Händler');
  s.resources.coins = 99999;
  buildRoom(s, 'trade', 2, 0);
  const t = traderState(s);
  assert.equal(t.offers.length, CONFIG.trader.offers);
  for (const o of t.offers) assert.ok(costLabel(o) && offerInfo(o).name, `Angebot ${o.kind}`);
  const idx = t.offers.findIndex((o) => ['mats', 'rareMat', 'chest', 'companion', 'gear'].includes(o.kind));
  const coins = s.resources.coins;
  assert.ok(buyOffer(s, idx).ok);
  assert.ok(s.resources.coins < coins);
  assert.equal(buyOffer(s, idx).reason, 'Verkauft');
  const day1 = t.offers.map((o) => o.item).join();
  const cost1 = refreshCost(s);
  assert.ok(refreshOffers(s).ok);
  assert.ok(refreshCost(s) > cost1, 'Neue Ware wird teurer');
  s.time = new Date(2026, 11, 2, 10).getTime();
  assert.equal(traderState(s).refreshes, 0, 'neuer Tag, neue Ware');
  assert.ok(day1.length > 0);
  // Alle Angebotsarten lassen sich erzeugen
  s.stats.hunts = Object.fromEntries(Object.keys(MONSTERS).map((id) => [id, 1]));
  const kinds = new Set();
  for (let i = 0; i < 60; i++) for (const o of generateOffers(s)) kinds.add(o.kind);
  for (const k of ['mats', 'rareMat', 'chest', 'potions', 'resource', 'companion', 'gear', 'swapRare', 'swapMats', 'swapPotions', 'swapChest', 'swapPet']) assert.ok(kinds.has(k), `Art ${k} kommt vor`);
  // Tauschhandel bezahlt mit Material statt Münzen
  const swap = generateOffers(s).concat(...Array.from({ length: 30 }, () => generateOffers(s))).find((o) => o.kind === 'swapRare');
  assert.ok(swap && swap.cost.mats && !swap.cost.res, 'Tausch kostet Material');
});

test('Elemente: Daten stimmig, jede Schwäche hat eine Waffe', () => {
  for (const [id, m] of Object.entries(MONSTERS)) {
    if (m.weak) assert.ok(ELEMENTS[m.weak], `${id}.weak`);
    if (m.element) assert.ok(ELEMENTS[m.element], `${id}.element`);
    assert.notEqual(m.weak, m.element, `${id}: Schwäche = eigenes Element`);
  }
  for (const [id, g] of Object.entries(GEAR)) if (g.element) assert.ok(ELEMENTS[g.element], `${id}.element`);
  for (const el of Object.keys(ELEMENTS)) assert.ok(Object.values(GEAR).some((g) => g.slot === 'weapon' && g.element === el), `Waffe für ${el}`);
});

test('Elemente: Schwäche erhöht die Erfolgschance, Widerstand senkt sie', () => {
  const s = createNewGame(0);
  const party = s.hunters.slice(0, 3);
  for (const h of party) { h.level = 7; h.stats.STR = 5; h.stats.DEX = 5; h.stats.END = 5; h.hp = maxHp(s, h); } // feste Werte: verlässlicher Vergleich
  const ids = party.map((h) => h.uid);
  const chanceWith = (gearId) => {
    for (const h of party) { const g = addGear(s, gearId); equip(s, h.uid, g.uid); h.hp = maxHp(s, h); }
    let wins = 0;
    const f = fightersFor(s, ids);
    for (let i = 0; i < 600; i++) if (simulateCombat(f, MONSTERS.klingenkralle, 3).success) wins++;
    return wins / 600;
  };
  // Klingenkralle: schwach gegen Gift, widersteht Donner. Schlundhammer (Gift, 19) vs Blitzspeer (Donner, 23).
  const gift = chanceWith('schlundhammer');
  const donner = chanceWith('blitzspeer');
  console.log(`    Klingenkralle: Gift-Waffe ${Math.round(gift * 100)} %, Donner-Waffe ${Math.round(donner * 100)} %`);
  assert.ok(gift > donner + 0.15, 'schwächere Waffe mit passendem Element gewinnt deutlich öfter');
  assert.equal(elementMult('gift', MONSTERS.klingenkralle), CONFIG.elements.weakMult);
  assert.equal(elementMult('donner', MONSTERS.klingenkralle), CONFIG.elements.resistMult);
  assert.equal(armorMult('donner', MONSTERS.klingenkralle), 1 - CONFIG.elements.armorReduce);
});

test('Jagd wiederholen: gleicher Trupp, verfügbare Tränke', () => {
  const s = createNewGame(0);
  const party = s.hunters.slice(0, 3).map((h) => h.uid);
  s.resources.potions = 5;
  const r = startHunt(s, 'dornenhauer', party, 2);
  const report = resolveHunt(s, r.exp);
  assert.equal(report.potionsTaken, 2);
  for (const h of s.hunters) { h.down = false; h.hp = maxHp(s, h); }
  s.resources.potions = 1;
  const plan = repeatHuntPlan(s, report);
  assert.deepEqual(plan.party, party);
  assert.equal(plan.potions, 1, 'nur so viele Tränke wie vorhanden');
  const again = repeatHunt(s, report);
  assert.ok(again.ok, again.reason);
  assert.equal(repeatHunt(s, report).ok, false, 'Trupp ist schon unterwegs');
});

test('Material: Überschuss verkaufen behält je 10, Seltenes bleibt', () => {
  const s = createNewGame(0);
  addMat(s, 'dorn_borste', 25); addMat(s, 'keiler_hauer', 4); addMat(s, 'waldjuwel', 30);
  const coins = s.resources.coins;
  const expected = 15 * MATERIALS.dorn_borste.value;
  const r = sellSurplus(s, 10);
  assert.ok(r.ok);
  assert.equal(r.value, expected);
  assert.equal(s.inventory.mats.dorn_borste, 10);
  assert.equal(s.inventory.mats.keiler_hauer, 4);
  assert.equal(s.inventory.mats.waldjuwel, 30, 'Seltenes nicht verkauft');
  assert.equal(s.resources.coins, coins + expected);
  assert.equal(sellSurplus(s, 10).ok, false, 'danach kein Überschuss');
});

test('Weltkarte: Lage, Pfad, Position der Trupps', () => {
  const order = regionOrder();
  assert.equal(order.length, Object.keys(REGIONS).length);
  for (const id of order) {
    const m = REGIONS[id].map;
    assert.ok(m && m.x >= 5 && m.x <= 95 && m.y >= 3 && m.y <= 90, `${id}: Kartenlage fehlt oder außerhalb`);
    assert.ok(regionOfMonster(REGIONS[id].monster) === id);
  }
  assert.equal(order[0], 'fluesterwald');
  const route = routePoints('nebelsumpf');
  assert.equal(route.length, 4, 'Dorf + 3 Gebiete');
  const start = pointAlong(route, 0); const end = pointAlong(route, 1); const mid = pointAlong(route, 0.5);
  assert.deepEqual(start, VILLAGE_POS);
  assert.ok(Math.abs(end.x - REGIONS.nebelsumpf.map.x) < 0.01 && Math.abs(end.y - REGIONS.nebelsumpf.map.y) < 0.01);
  assert.ok(mid.y < start.y && mid.y > end.y, 'Mitte liegt dazwischen');
  const exp = { startedAt: 0, endsAt: 1000 };
  assert.equal(huntTravel(exp, 200).phase, 'out');
  assert.equal(huntTravel(exp, 500).phase, 'fight');
  assert.equal(huntTravel(exp, 900).phase, 'back');
  assert.ok(huntTravel(exp, 1000).f < 0.01, 'am Ende wieder im Dorf');
  const ex = { startedAt: 0, endsAt: 3600e3, returning: false };
  assert.equal(exploreTravel(ex, 1800e3).phase, 'search');
  assert.equal(exploreTravel({ ...ex, returning: true, returnFrom: 1800e3, returnAt: 1900e3 }, 1850e3).phase, 'back');
});

test('Training: jeder Punkt dauert spürbar länger', () => {
  const s = createNewGame(0);
  s.resources.coins = 99999;
  while (s.hunters.length < ROOMS.arena.unlockPop) s.hunters.push(createHunter(s));
  const arena = buildRoom(s, 'arena', 2, 0).room;
  const h = s.hunters[0];
  h.morale = 100;
  h.stats.STR = 3; const t3 = trainDuration(s, arena, h);
  h.stats.STR = 8; const t8 = trainDuration(s, arena, h);
  console.log(`    Stärke 3→4: ${Math.round(t3 / 60)} min, 8→9: ${(t8 / 3600).toFixed(1)} h (Stufe 1, volle Stimmung)`);
  assert.ok(t3 > 15 * 60, 'nicht mehr in Minuten');
  assert.ok(t8 > 1.5 * 3600, 'hohe Werte brauchen Stunden');
  assert.ok(t8 / t3 > 6, 'quadratisch steigend');
});

test('Quartiere: bei vollen Betten keine wartenden Bewohner', () => {
  const s = createNewGame(0);
  const q = s.rooms.find((r) => r.type === 'quarters');
  while (s.hunters.length < populationCap(s)) s.hunters.push(createHunter(s));
  for (const h of s.hunters.slice(0, 2)) assignHunter(s, h.uid, q.uid);
  q.ready = { recruit: 1 };
  simulate(s, 600);
  assert.equal(q.ready, null, 'keine Blase bei vollen Betten');
  assert.equal(q.blocked, 'beds');
  s.hunters.pop(); // ein Bett wird frei
  simulate(s, 5);
  assert.ok(q.ready?.recruit, 'sofort wieder bereit, wenn Platz ist');
});

test('Begleiter: realistisch häufig auf Erkundungen und Jagden', () => {
  let trips = 0; let pets = 0;
  for (let i = 0; i < 40; i++) {
    const s = createNewGame(0);
    startExploration(s, 'fluesterwald', [s.hunters[0].uid], 3600);
    simulate(s, 3602);
    trips += 1; pets += s.companions.length;
  }
  console.log(`    Jungtier nach 1-h-Erkundung: ${Math.round((pets / trips) * 100)} %`);
  assert.ok(pets / trips < 0.3, 'nicht mehr bei fast jeder Erkundung (v0.16: seltener)');
  const s = createNewGame(0);
  for (const h of s.hunters) { h.level = 20; h.hp = maxHp(s, h); }
  let got = 0;
  for (let i = 0; i < 150; i++) {
    const r = startHunt(s, 'dornenhauer', s.hunters.slice(0, 3).map((h) => h.uid), 0);
    const rep = resolveHunt(s, r.exp);
    if (rep.pet) got++;
    for (const h of s.hunters) { h.down = false; h.hp = maxHp(s, h); }
  }
  assert.ok(got <= 8, `Jungtiere nach Jagden: ${got} von 150 – je mehr man hat, desto seltener`);
  assert.ok(petScarcity({ companions: new Array(8) }) < petScarcity({ companions: [] }) / 2.5, 'Seltenheit wächst mit der Anzahl');
});

test('Ereignisse: Kalender, Boni, Ziel und Belohnung', () => {
  const kinds = new Set();
  for (let d = 0; d < 30; d++) { const id = seasonIdForDay(20000 + d); if (id) { kinds.add(id); assert.ok(SEASONAL[id], id); } }
  for (const id of Object.keys(SEASONAL)) assert.ok(kinds.has(id), `${id} kommt in 30 Tagen vor`);
  for (const [id, e] of Object.entries(SEASONAL)) assert.ok(QUEST_TYPES[e.goal.type] || ACHIEVEMENT_TYPES[e.goal.type], `${id}: Zieltyp`);
  // Einen Großjagd-Tag finden und Boni prüfen
  let day = 20000; while (seasonIdForDay(day) !== 'grossjagd') day++;
  const s = createNewGame(day * 864e5 + 12 * 3600e3 - new Date(day * 864e5).getTimezoneOffset() * 60e3);
  const e = seasonInfo(s);
  assert.equal(e?.id, 'grossjagd');
  assert.ok(bonus(s, 'huntCoins') >= 0.5);
  assert.equal(claimSeasonGoal(s).ok, false, 'Ziel noch offen');
  s.stats.huntsTotal += e.goal.amount;
  const coins = s.resources.coins;
  assert.ok(claimSeasonGoal(s).ok);
  assert.ok(s.resources.coins > coins);
  assert.equal(claimSeasonGoal(s).ok, false, 'nur einmal');
  assert.ok(checkSeason(s), 'meldet sich einmal');
  assert.equal(checkSeason(s), null);
});

test('Spezialisierung: ab Stufe 10, Boni wirken, Wechsel kostet', () => {
  const s = createNewGame(0);
  const h = s.hunters[0];
  assert.equal(chooseSpec(s, h.uid, 'klinge').ok, false, 'zu niedrige Stufe');
  h.level = CONFIG.specs.unlockLevel;
  const atk = attackPower(s, h);
  assert.ok(chooseSpec(s, h.uid, 'klinge').ok, 'erste Wahl kostenlos');
  assert.ok(Math.abs(attackPower(s, h) - atk * 1.2) < 0.01, '+20 % Angriff');
  s.resources.coins = 0;
  assert.equal(chooseSpec(s, h.uid, 'waechter').reason, 'Zu wenig Münzen');
  s.resources.coins = 99999;
  const def = defensePower(s, h);
  assert.ok(chooseSpec(s, h.uid, 'waechter').ok);
  assert.ok(defensePower(s, h) > def);
  // Anführer stärkt den ganzen Trupp
  const [a, b] = s.hunters.slice(1, 3);
  const before = fightersFor(s, [a.uid, b.uid])[1].atk;
  a.level = 10; chooseSpec(s, a.uid, 'anfuehrer');
  assert.ok(fightersFor(s, [a.uid, b.uid])[1].atk > before, 'Aura wirkt auf andere');
});

test('Forschung: Archiv nötig, läuft offline, Boni wirken', () => {
  const s = createNewGame(0);
  s.resources.coins = 99999; s.resources.ore = 999; s.resources.herbs = 999; s.resources.food = 999;
  assert.equal(startResearch(s, 'vorrat').reason, 'Erst ein Archiv bauen');
  while (s.hunters.length < ROOMS.archive.unlockPop) s.hunters.push(createHunter(s));
  const arch = buildRoom(s, 'archive', 2, 0);
  assert.ok(arch.ok, arch.reason);
  const cap = resourceCaps(s).food;
  assert.ok(startResearch(s, 'vorrat').ok);
  assert.equal(startResearch(s, 'ackerbau').reason, 'Es wird schon geforscht');
  catchUp(s, s.time + 2 * 3600e3);
  assert.equal(researchLevel(s, 'vorrat'), 1, 'offline fertig geworden');
  assert.ok(resourceCaps(s).food > cap, 'mehr Lagerplatz');
  assert.ok(startResearch(s, 'vorrat').reason.includes('Archiv Stufe 2'), 'Stufe 2 braucht Archiv 2');
  assert.ok(cancelResearch(s).ok === false);
});

test('Trophäenhalle: einmal baubar, Trophäen wirken nur mit Halle', () => {
  const s = createNewGame(0);
  s.resources.coins = 99999; s.resources.ore = 999;
  while (s.hunters.length < ROOMS.trophy.unlockPop) s.hunters.push(createHunter(s));
  s.stats.hunts.dornenhauer = 12; s.stats.vetHunts = { dornenhauer: 3 };
  assert.deepEqual(trophiesOf(s, 'dornenhauer').map((t) => t.id), ['bronze', 'silber', 'veteran']);
  assert.equal(trophyBonus(s, 'dornenhauer', 'dmg'), 0, 'ohne Halle kein Bonus');
  const ids = s.hunters.slice(0, 2).map((h) => h.uid);
  const atk0 = partyFor(s, ids, 'dornenhauer')[0].atk;
  assert.ok(buildRoom(s, 'trophy', 2, 0).ok);
  assert.equal(buildRoom(s, 'trophy', 2, 1).reason, 'Nur einmal baubar');
  assert.ok(Math.abs(trophyBonus(s, 'dornenhauer', 'dmg') - 3 * CONFIG.trophies.dmgPer) < 1e-9);
  assert.ok(partyFor(s, ids, 'dornenhauer')[0].atk > atk0, 'mehr Schaden gegen dieses Monster');
  assert.equal(partyFor(s, ids, 'schnappechse')[0].atk, fightersFor(s, ids)[0].atk, 'nicht gegen andere');
  // Neue Trophäe wird im Bericht vermerkt
  const t = createNewGame(0);
  const r = startHunt(t, 'dornenhauer', t.hunters.slice(0, 3).map((h) => h.uid), 0);
  const rep = resolveHunt(t, r.exp);
  if (rep.success) assert.equal(rep.trophy, 'bronze');
});

test('Bosskampf: Ausweichen, Spezial, Tränke, Ergebnis mit Wertung', () => {
  const s = createNewGame(0);
  for (const h of s.hunters) { h.level = 6; h.hp = maxHp(s, h); }
  s.resources.potions = 3;
  assert.ok(bossEligible(s, 'dornenhauer', false), 'erstes Erlegen ist ein Boss');
  const r = startHunt(s, 'dornenhauer', s.hunters.slice(0, 3).map((h) => h.uid), 2);
  const f = createFight(s, r.exp);
  // Ausweichen zu früh zählt nicht
  while (!f.telegraph) tickFight(f, 0.05);
  assert.equal(dodge(f), f.telegraph.hitAt - f.t <= CONFIG.boss.dodgeWindow, 'Fenster wird geprüft');
  // Ein „perfekter“ Spieler
  let guard = 0;
  while (!f.over && guard++ < 5000) {
    tickFight(f, 0.05);
    if (f.gauge >= 100) special(f); else strike(f);
    if (f.telegraph && !f.telegraph.tried && f.telegraph.hitAt - f.t < 0.4) dodge(f);
  }
  assert.equal(f.over, 'success');
  const coinsBefore = s.resources.coins;
  const rep = finishBossFight(s, r.exp.uid, f);
  assert.ok(rep.success && rep.manual, 'Bericht als Bosskampf');
  assert.ok(['S', 'A', 'B'].includes(rep.grade));
  assert.ok(s.resources.coins > coinsBefore);
  assert.equal(s.expeditions.length, 0, 'Jagd sofort beendet');
  assert.equal(s.stats.bossWins, 1);
  assert.equal(bossEligible(s, 'dornenhauer', false), false, 'danach nur noch als Veteran');
  assert.equal(bossEligible(s, 'dornenhauer', true), true);
  // Ohne Ausweichen gegen ein starkes Monster: Niederlage
  const w = createNewGame(0);
  w.stats.hunts = { dornenhauer: 1, schnappechse: 1, sumpfschlund: 1 };
  const r2 = startHunt(w, 'klingenkralle', w.hunters.slice(0, 2).map((h) => h.uid), 0);
  const f2 = createFight(w, r2.exp);
  while (!f2.over) { tickFight(f2, 0.05); strike(f2); }
  assert.notEqual(f2.over, 'success');
  const rep2 = finishBossFight(w, r2.exp.uid, f2);
  assert.equal(rep2.success, false);
});

test('Räume verschieben: freie Plätze, breite Räume, Verschmelzen, Tor bleibt', () => {
  const s = createNewGame(0);
  s.resources.coins = 99999;
  const garden = s.rooms.find((r) => r.type === 'garden');
  const workers = [...garden.workers];
  assert.equal(moveRoom(s, garden.uid, 0, 1).ok, false, 'belegter Platz');
  assert.ok(moveRoom(s, garden.uid, 2, 2).ok);
  assert.equal(garden.floor, 2); assert.equal(garden.slot, 2);
  assert.deepEqual(garden.workers, workers, 'Arbeiter ziehen mit');
  const gate = s.rooms.find((r) => r.type === 'gate');
  assert.equal(moveRoom(s, gate.uid, 2, 0).ok, false, 'Tor lässt sich nicht verschieben');
  // Breiter Raum braucht nebeneinander freie Plätze; neben gleichem Raum wird verschmolzen
  const m1 = buildRoom(s, 'mine', 2, 0).room; const merged = buildRoom(s, 'mine', 2, 1).room;
  assert.equal(merged.width, 2);
  assert.equal(canMoveTo(s, merged, 1, 2), false, 'nur ein Platz frei');
  assert.ok(m1);
  const k2 = buildRoom(s, 'kitchen', 1, 2).room;
  assert.ok(moveRoom(s, k2.uid, 0, 2).ok);
  assert.equal(s.rooms.find((r) => r.type === 'kitchen').width, 2, 'neben der Garküche verschmolzen');
});

test('Berichte: alle als gelesen markieren', () => {
  const s = createNewGame(0);
  for (const h of s.hunters) { h.level = 20; }
  for (let i = 0; i < 8; i++) {
    for (const h of s.hunters) { h.down = false; h.hp = maxHp(s, h); }
    resolveHunt(s, startHunt(s, 'dornenhauer', s.hunters.slice(0, 2).map((h) => h.uid), 0).exp);
  }
  assert.equal(unseenReports(s), 8);
  markReportsSeen(s);
  assert.equal(unseenReports(s), 0);
});

test('Ereignisse: Händler-Varianten sind gültig', () => {
  const traders = EVENTS.filter((e) => e.id.startsWith('haendler'));
  assert.ok(traders.length >= 6, 'mehrere Händler-Varianten');
  for (const e of EVENTS) for (const c of e.choices) {
    for (const id of Object.keys(c.effects.chests || {})) assert.ok(CHESTS[id], `${e.id}: Kiste ${id}`);
    for (const id of Object.keys(c.effects.companions || {})) assert.ok(COMPANIONS[id], `${e.id}: Begleiter ${id}`);
    for (const id of Object.keys(c.effects.mats || {})) assert.ok(MATERIALS[id], `${e.id}: Material ${id}`);
  }
  const s = createNewGame(0);
  s.pendingEvent = 'haendler_tier'; s.resources.coins = 1000;
  assert.ok(resolveEvent(s, 0).ok);
  assert.equal(s.companions[0]?.id, 'waldkatze');
});

// ── v0.15: Überlauf, Karawanen, Rang, Meister, Sets, Dekorationen, Endgame ──
const winFor = (exp) => ({ success: true, outcome: 'success', rounds: 5, faints: 0, potionsUsed: 0, log: [], party: exp.party.map(() => ({ hp: 100, faints: 0 })) });

test('Überlauf: volles Lager wird nur mit Handelsposten zu Münzen', () => {
  const s = createNewGame(0);
  const cap = resourceCaps(s).food;
  s.resources.food = cap; s.resources.coins = 0;
  addResource(s, 'food', 100);
  assert.equal(s.resources.coins, 0, 'ohne Handelsposten kein Verkauf');
  s.resources.coins = 5000;
  assert.ok(buildRoom(s, 'trade', 2, 0).ok);
  const before = s.resources.coins;
  addResource(s, 'food', 100);
  assert.equal(s.resources.food, resourceCaps(s).food);
  assert.equal(s.resources.coins - before, 100 * CONFIG.overflow.value.food * CONFIG.overflow.rate);
  assert.ok(s.stats.overflowCoins > 0);
  addResource(s, 'potions', 1e6); // Tageslimit
  assert.ok(Math.abs(s.stats.overflowCoins - overflowLimit(s)) < 1e-6, 'nicht mehr als das Tageslimit');
  s.time += 864e5;
  addResource(s, 'food', 100);
  assert.ok(s.stats.overflowCoins > overflowLimit(s), 'neuer Tag, neues Limit');
});

test('Karawanen: losschicken, offline zurück, Belohnung', () => {
  const s = createNewGame(0);
  Object.assign(s.resources, { coins: 5000, food: 300, herbs: 200 });
  assert.equal(caravanStatus(s, 'markt').ok, false, 'braucht Handelsposten');
  buildRoom(s, 'trade', 2, 0);
  assert.equal(caravanOpen(s, 'gildenstadt'), false, 'Gildenstadt erst ab Monsterstufe 3');
  const coins = s.resources.coins; const food = s.resources.food;
  assert.ok(sendCaravan(s, 'markt').ok);
  assert.equal(s.resources.food, food - CARAVANS.markt.cost.food, 'Vorräte bezahlt');
  assert.equal(sendCaravan(s, 'markt').ok, false, 'nur 1 Platz am Anfang');
  const sum = catchUp(s, s.time + 5 * 3600e3);
  assert.equal(s.caravans.length, 0);
  assert.equal(sum.caravansBack, 1);
  assert.equal(s.stats.caravans, 1);
  assert.ok(s.resources.coins >= coins + 500, 'Münzen zurück');
});

test('Jägerrang: Punkte, Ränge, Freischaltungen', () => {
  const s = createNewGame(0);
  assert.equal(rankOf(s), 1);
  assert.equal(caravanSlots(s), CONFIG.caravans.slots);
  const party = huntPartyMax(s);
  const gear = addGear(s, Object.keys(GEAR).find((id) => GEAR[id].slot === 'weapon'));
  s.stats.researched = 500; // 12 500 Punkte
  const r = rankInfo(s);
  assert.ok(r.rank >= 10 && r.progress >= 0 && r.progress < 1, `Rang ${r.rank}`);
  assert.equal(huntPartyMax(s), party + 1, 'Rang 7: größerer Trupp');
  assert.equal(caravanSlots(s), CONFIG.caravans.slots + 2, 'Rang 3 und 9: Karawanen');
  assert.equal(maxPlusFor(s), 10, 'Rang 6: bis +10');
  gear.plus = 5;
  assert.ok(upgradeCost(gear, s), 'über +5 hinaus verbesserbar');
  const kitchen = s.rooms.find((x) => x.type === 'kitchen');
  assert.equal(roomMaxLevel(s, kitchen), ROOMS.kitchen.maxLevel + 2, 'Rang 5 und 10: Raumstufen');
  assert.ok(bonus(s, 'production') >= (r.rank - 1) * CONFIG.rank.productionPerRank - 1e-9);
  s.rankSeen = 1;
  assert.equal(checkRank(s), r.rank);
  assert.equal(checkRank(s), null, 'nur einmal melden');
});

test('Meister: Freischaltung, stärker, zählt eigene Statistik', () => {
  const s = createNewGame(0);
  for (const x of s.hunters) x.level = 30;
  const uids = s.hunters.slice(0, 2).map((x) => x.uid);
  s.stats.hunts.dornenhauer = 10; s.stats.vetHunts = { dornenhauer: CONFIG.master.unlockVet };
  assert.equal(masterUnlocked(s, 'dornenhauer'), false, 'braucht Jägerrang 8');
  s.stats.researched = 300;
  assert.ok(masterUnlocked(s, 'dornenhauer'));
  const v = monsterStats('dornenhauer', true); const m = monsterStats('dornenhauer', 'master');
  assert.ok(m.hp > v.hp && m.atk > v.atk && m.name.includes('★★'));
  const st = startHunt(s, 'dornenhauer', uids, 0, 'master');
  assert.ok(st.ok, st.reason);
  assert.equal(st.exp.veteran, 'master');
  const rep = resolveHunt(s, st.exp, winFor(st.exp));
  assert.equal(rep.veteran, 'master');
  assert.equal(s.stats.masterHunts.dornenhauer, 1);
  assert.equal(s.stats.vetHunts.dornenhauer, CONFIG.master.unlockVet, 'Meister zählt nicht als Veteran');
});

test('Sets: Waffe und Rüstung vom selben Monster geben Bonus', () => {
  const s = createNewGame(0);
  const h = s.hunters[0];
  const armorIds = Object.keys(GEAR).filter((id) => GEAR[id].slot === 'armor' && gearSet(id));
  const armorId = armorIds.find((id) => Object.keys(GEAR).some((w) => GEAR[w].slot === 'weapon' && gearSet(w) === gearSet(id)));
  assert.ok(armorId, 'mindestens ein vollständiges Set');
  const weaponId = Object.keys(GEAR).find((w) => GEAR[w].slot === 'weapon' && gearSet(w) === gearSet(armorId));
  const w = addGear(s, weaponId);
  assert.ok(equip(s, h.uid, w.uid).ok);
  assert.equal(activeSet(s, h), null);
  const atk = attackPower(s, h);
  const a = addGear(s, armorId);
  assert.ok(equip(s, h.uid, a.uid).ok);
  assert.equal(activeSet(s, h), gearSet(armorId));
  assert.ok(attackPower(s, h) > atk, 'Set erhöht den Angriff');
  assert.equal(setBonus(s, h, 'vsMonster'), CONFIG.gearSets.vsMonster);
});

test('Dekorationen: kaufen, Bonus, Rangsperre', () => {
  const s = createNewGame(0);
  s.resources.coins = 50000;
  const before = bonus(s, 'production');
  assert.ok(buyDecor(s, 'laterne').ok);
  assert.ok(Math.abs(bonus(s, 'production') - before - DECOR.laterne.bonus.production) < 1e-9);
  assert.equal(buyDecor(s, 'laterne').ok, false, 'nur einmal');
  assert.ok(decorStatus(s, 'statue').locked, 'Statue erst ab Rang 5');
  for (const [id, d] of Object.entries(DECOR)) {
    assert.ok(d.x >= 0 && d.x <= 100, id);
    for (const m of Object.keys(d.mats || {})) assert.ok(MATERIALS[m], `${id}: ${m}`);
  }
});

test('Endgame und Spielstand v8: Daten stimmig, Migration', () => {
  for (const id of ['nachtreisser', 'kristallwurm', 'urherrscher']) {
    assert.ok(MONSTERS[id], id);
    assert.ok(regionOfMonster(id), `${id} hat ein Gebiet`);
    assert.ok(QUESTS.some((q) => q.target === id), `${id} hat einen Auftrag`);
    for (const d of MONSTERS[id].drops) assert.ok(MATERIALS[d.item], `${id}: ${d.item}`);
  }
  for (const [id, g] of Object.entries(GEAR)) for (const m of Object.keys(g.recipe?.mats || {})) assert.ok(MATERIALS[m], `${id}: ${m}`);
  for (const c of Object.values(CARAVANS)) for (const r of c.rewards) if (r.kind === 'chest') assert.ok(CHESTS[r.id]);
  const s = createNewGame(0);
  const old = JSON.parse(JSON.stringify(s));
  old.version = 7; delete old.caravans; delete old.decor; delete old.stats.masterHunts; delete old.rankSeen;
  const m = migrate(old);
  assert.equal(m.version, CONFIG.saveVersion);
  assert.ok(Array.isArray(m.caravans) && Array.isArray(m.decor) && m.stats.masterHunts);
  simulate(m, 60);
});

// ── v0.16: Heilen, Trupps, Belagerung, Tiefe, Bosskampf-Muster, Nacht, Bestie, Bestiarium, Nachbarn, Forschung ──
const strongVillage = (level = 30) => {
  const s = createNewGame(new Date(2026, 0, 5, 12).getTime());
  while (s.hunters.length < 12) s.hunters.push(createHunter(s));
  for (const x of s.hunters) { x.level = level; x.hp = maxHp(s, x); }
  s.timers.incident = 1e9; s.timers.event = 1e9; s.timers.siege = 1e9;
  return s;
};

test('Alle heilen: Ohnmächtige zuerst, Tränke werden verbraucht', () => {
  const s = strongVillage(10);
  const [a, b, c] = s.hunters;
  a.hp = 0; a.down = true; b.hp = 1; c.hp = maxHp(s, c) * 0.5;
  s.resources.potions = 2;
  assert.equal(injuredHunters(s)[0], a, 'Ohnmächtige zuerst');
  const r = healAll(s);
  assert.equal(r.healed, 2);
  assert.equal(s.resources.potions, 0);
  assert.ok(!a.down && a.hp === maxHp(s, a) && b.hp === maxHp(s, b));
  assert.ok(c.hp < maxHp(s, c), 'ohne Trank bleibt der Dritte verletzt');
  assert.equal(healAll(s).ok, false);
  s.resources.potions = 5; c.down = true; c.hp = 0; b.hp = 1;
  assert.equal(healAll(s, { onlyDown: true }).healed, 1, 'nur Ohnmächtige');
});

test('Trupps: speichern, alle losschicken, Auto-Jagd auch offline', () => {
  const s = strongVillage(20);
  s.resources.food = 300;
  const uids = s.hunters.slice(0, 2).map((x) => x.uid);
  const r = createSquad(s, { members: uids, monsterId: 'dornenhauer' });
  assert.ok(r.ok, r.reason);
  assert.equal(createSquad(s, { members: uids, monsterId: 'dornenhauer', veteran: 'alpha' }).ok, false, 'Bestie nicht als Ziel');
  assert.equal(sendAllSquads(s), 1);
  assert.ok(s.hunters[0].expUid, 'unterwegs');
  assert.equal(squadStatus(s, r.squad).ok, false);
  simulate(s, 200);
  assert.ok(s.reports[0]?.squad === r.squad.uid, 'Bericht gehört zum Trupp');
  updateSquad(s, r.squad.uid, { auto: true });
  const runs = s.stats.squadRuns;
  catchUp(s, s.time + 2 * 3600e3);
  assert.ok(s.stats.squadRuns - runs >= 3, `Auto-Jagden offline: ${s.stats.squadRuns - runs}`);
  assert.ok(squadFood(s, r.squad) > 0);
});

test('Belagerung: starke Verteidigung gewinnt, schwache verliert', () => {
  const win = strongVillage(40);
  win.stats.hunts.dornenhauer = 3; win.stats.hunts.schnappechse = 3;
  assert.ok(siegeStatus(win).ok, siegeStatus(win).reason);
  assert.ok(startSiege(win).ok);
  let t = 0;
  while (win.siege && t < 1200) { tickSiege(win, 1); t += 1; }
  assert.equal(win.siege, null, 'Belagerung zu Ende');
  assert.ok(win.siegeReport.win, `gewonnen nach ${t} s`);
  assert.equal(win.stats.siegesWon, 1);
  assert.ok(siegeStatus(win).cooldown, 'Abklingzeit');
  const lose = strongVillage(1);
  lose.stats.hunts.dornenhauer = 3; lose.stats.hunts.schnappechse = 3;
  lose.resources.food = 1000; lose.resources.herbs = 100;
  for (const x of lose.hunters) { x.down = true; x.hp = 0; }
  startSiege(lose);
  t = 0;
  while (lose.siege && t < 3000) { tickSiege(lose, 1); t += 1; }
  assert.equal(lose.siegeReport.win, false, 'ohne Verteidiger fällt das Tor');
  assert.ok(lose.siegeReport.plundered.food > 0, 'Vorräte geplündert');
});

test('Grollende Tiefe: Abstieg offline, Bestmarke, Kristalle, Wochenbelohnung', () => {
  const s = strongVillage(35);
  const party = s.hunters.slice(0, 4).map((x) => x.uid);
  assert.deepEqual(checkpoints(s), [1]);
  assert.equal(depthStatus(s, party, 0, 6).ok, false, 'Kontrollpunkt noch nicht erreicht');
  const est = estimateDepth(s, party, 0, 1);
  assert.ok(est.median >= 1, `Schätzung ${est.median}`);
  assert.ok(startDepth(s, party, 0, 1).ok);
  assert.equal(hunterStatus(s, s.hunters[0]).text, 'In der Tiefe');
  catchUp(s, s.time + 3 * 3600e3);
  if (s.depth.run) recallDepth(s);
  const rep = s.depth.lastReport;
  assert.ok(rep.cleared >= 3, `Ebenen: ${rep.cleared}`);
  assert.ok(s.depth.best >= 3);
  assert.ok((s.inventory.mats.tiefenkristall || 0) > 0, 'Tiefenkristalle erhalten');
  assert.ok(s.hunters.slice(0, 4).every((x) => !x.expUid), 'alle zurück');
  if (s.depth.best >= 5) {
    assert.ok(checkpoints(s).includes(6), 'Kontrollpunkt 6');
    assert.ok(claimWeekly(s, 5).ok);
    assert.equal(claimWeekly(s, 5).ok, false, 'nur einmal pro Woche');
  }
  assert.ok(floorStats(s, 20).hp > floorStats(s, 19).hp && isBossFloor(20), 'Wächter auf Ebene 20');
  assert.ok(DEPTH_ROTATION.every((id) => DEPTH_RULES[id]));
});

test('Bosskampf: jedes Monster hat Muster; Panzer, Regeneration, Brüllen, Finte wirken', () => {
  for (const id of Object.keys(MONSTERS)) assert.ok(movesFor(MONSTERS[id], id).every((k) => MOVE_INFO[k]), id);
  const s = strongVillage(20);
  const exp = { monsterId: 'felskoloss', veteran: false, party: s.hunters.slice(0, 3).map((x) => x.uid), potions: 2 };
  const rng = () => 0.5;
  const f = createFight(s, exp);
  assert.ok(f.maxHp > MONSTERS.felskoloss.hp, 'Boss hält im Zweikampf mehr aus');
  const normal = strike(f, rng);
  f.strikeReady = 0; f.channel = { type: 'shield', until: f.t + 5 };
  const blocked = strike(f, rng);
  assert.ok(blocked < normal * 0.5, 'Panzer schluckt Schaden');
  f.gauge = 100; f.strikeReady = 0;
  special(f, rng);
  assert.equal(f.channel, null, 'Spezial bricht den Panzer');
  f.channel = { type: 'heal', until: f.t + 4, need: 4, hits: 0, perSec: 10 };
  for (let i = 0; i < 4; i++) { f.strikeReady = 0; strike(f, rng); }
  assert.equal(f.channel, null, '4 Treffer unterbrechen die Regeneration');
  // Brüllen ohne Ausweichen lähmt
  f.telegraph = null; f.nextAttack = 1e9; f.moves = ['roar'];
  f.nextAttack = f.t; tickFight(f, 0.01, rng);
  assert.ok(f.telegraph?.roar);
  tickFight(f, 3, rng);
  assert.ok(stunned(f), 'gelähmt');
  f.strikeReady = 0;
  assert.equal(strike(f, rng), 0, 'kein Angriff während der Lähmung');
  // Finte: zu frühes Ausweichen lähmt kurz
  const g = createFight(s, exp);
  g.moves = ['feint']; g.nextAttack = 0;
  tickFight(g, 0.01, rng);
  assert.ok(g.telegraph?.feint);
  dodge(g);
  tickFight(g, 1, rng);
  assert.ok(stunned(g) && g.telegraph?.name === 'Hinterhalt', 'Finte bestraft frühes Ausweichen');
});

test('Nachtjagd: stärker, lohnender, im Bericht vermerkt', () => {
  assert.ok(isNight(new Date(2026, 0, 5, 23).getTime()) && isNight(new Date(2026, 0, 5, 3).getTime()));
  assert.ok(!isNight(new Date(2026, 0, 5, 12).getTime()));
  const n = monsterStats('dornenhauer', false, { night: true });
  assert.ok(n.hp > MONSTERS.dornenhauer.hp && n.coins[1] > MONSTERS.dornenhauer.coins[1]);
  const s = strongVillage(20);
  s.time = new Date(2026, 0, 5, 22).getTime();
  const r = startHunt(s, 'dornenhauer', s.hunters.slice(0, 2).map((x) => x.uid), 0);
  assert.ok(r.exp.night);
  const rep = resolveHunt(s, r.exp, winFor(r.exp));
  assert.ok(rep.night && s.stats.nightHunts === 1);
});

test('Wandernde Bestie: erscheint, einmal jagbar, zieht weiter', () => {
  const s = strongVillage(30);
  tickAlpha(s);
  assert.equal(alphaActive(s), false, 'ohne erlegte Monster keine Bestie');
  s.stats.hunts.dornenhauer = 5; s.stats.hunts.schnappechse = 5;
  spawnAlpha(s, 'schnappechse');
  assert.ok(alphaActive(s, 'schnappechse'));
  const m = monsterStats('schnappechse', 'alpha');
  assert.ok(m.hp > monsterStats('schnappechse', true).hp && m.name.startsWith('Alpha'));
  const uids = s.hunters.slice(0, 3).map((x) => x.uid);
  const st = startHunt(s, 'schnappechse', uids, 0, 'alpha');
  assert.ok(st.ok, st.reason);
  assert.equal(startHunt(s, 'schnappechse', s.hunters.slice(3, 5).map((x) => x.uid), 0, 'alpha').ok, false, 'nur ein Trupp');
  const vets = s.stats.vetHuntsTotal;
  const rep = resolveHunt(s, st.exp, winFor(st.exp));
  assert.ok(rep.alpha && rep.chest, 'Kiste garantiert');
  assert.equal(s.stats.alphaKills, 1);
  assert.equal(s.stats.vetHuntsTotal, vets, 'zählt nicht als Veteran');
  assert.equal(alphaActive(s), false, 'erlegt');
  tickAlpha(s);
  assert.ok(s.alpha.nextAt > s.time, 'nächste Sichtung geplant');
});

test('Bestiarium: Wissen aus Erlegungen gibt Boni', () => {
  const s = createNewGame(0);
  assert.equal(bestiaryLevel(s, 'dornenhauer'), 0);
  s.stats.hunts.dornenhauer = 15;
  assert.equal(bestiaryLevel(s, 'dornenhauer'), 3);
  assert.ok(bestiaryBonus(s, 'dornenhauer', 'xp') > 0);
  s.stats.hunts.dornenhauer = 1000;
  assert.equal(bestiaryLevel(s, 'dornenhauer'), CONFIG.bestiary.kills.length);
  assert.equal(bestiaryNext(s, 'dornenhauer'), null);
});

test('Raum-Nachbarn: Küche neben Kräutergarten arbeitet schneller', () => {
  const s = createNewGame(0);
  s.resources.coins = 9999;
  const kitchen = s.rooms.find((r) => r.type === 'kitchen');
  const garden = s.rooms.find((r) => r.type === 'garden');
  const before = cycleDuration(s, kitchen);
  const touching = neighborPairs(s, kitchen).length > 0;
  if (!touching) {
    // auf einen angrenzenden Platz ziehen
    const spot = [[kitchen.floor, kitchen.slot + kitchen.width], [kitchen.floor, kitchen.slot - 1], [kitchen.floor + 1, kitchen.slot]].find(([fl, sl]) => canMoveTo(s, garden, fl, sl));
    assert.ok(spot, 'freier Nachbarplatz');
    assert.ok(moveRoom(s, garden.uid, spot[0], spot[1]).ok);
  }
  assert.ok(neighborBonus(s, kitchen) > 0, 'Bonus aktiv');
  assert.ok(touching || cycleDuration(s, kitchen) < before, 'schneller');
  for (const p of NEIGHBORS) for (const t of p.rooms) assert.ok(ROOMS[t], `${p.name}: ${t}`);
});

test('Forschung: fortgeschritten ab Archiv 3, 5 Stufen, langsamer und schwächer', () => {
  const adv = Object.entries(RESEARCH).filter(([, r]) => r.tier === 2);
  assert.ok(adv.length >= 8);
  for (const [id, r] of adv) {
    assert.equal(researchMax(id), 5);
    assert.ok(researchDuration(id, 1) > researchDuration('ackerbau', 3) * 0.5, `${id} dauert lange`);
    for (const v of Object.values(r.bonus)) assert.ok(v <= 0.1, `${id}: kleine Schritte`);
  }
  const s = createNewGame(0);
  s.resources.coins = 1e6; s.resources.ore = 1e5; s.resources.herbs = 1e5; s.resources.food = 1e5;
  while (s.hunters.length < ROOMS.archive.unlockPop) s.hunters.push(createHunter(s));
  const arch = buildRoom(s, 'archive', 2, 2).room;
  assert.ok(researchStatus(s, 'taktik').reason.includes('Archiv Stufe 3'));
  arch.level = 3;
  assert.ok(startResearch(s, 'taktik').ok);
  s.research.active = null; s.research.levels.taktik = 5;
  assert.ok(researchStatus(s, 'taktik').max);
  const h = s.hunters[0];
  const plain = fightersFor(createNewGame(0), []).length; // nur Aufruf prüfen
  assert.equal(plain, 0);
  assert.ok(fightersFor(s, [h.uid])[0].atk > attackPower(s, h), 'Trupptaktik wirkt im Kampf');
});

test('Grind: Rezepte und Verbessern teurer, +6 braucht Tiefenkristalle', () => {
  const s = strongVillage(10);
  s.resources.coins = 1e6; s.resources.ore = 1e5;
  s.stats.researched = 500; // Jägerrang ≥ 6
  const g = addGear(s, 'hauerschwert');
  g.plus = 5;
  const c = upgradeCost(g, s);
  assert.equal(c.target, 6);
  assert.equal(c.mats.tiefenkristall, CONFIG.gearGrind.crystalsPerLevel);
  assert.equal(c.mats.waldjuwel, 4, '+6 braucht 4 seltene Teile');
});

test('Spielstand v9 und neue Erfolge', () => {
  const s = createNewGame(0);
  const old = JSON.parse(JSON.stringify(s));
  old.version = 8; delete old.squads; delete old.depth; delete old.alpha; delete old.siege; delete old.siegeLast;
  const m = migrate(old);
  assert.equal(m.version, CONFIG.saveVersion);
  assert.ok(Array.isArray(m.squads) && m.depth && m.depth.best === 0);
  simulate(m, 30);
  for (const a of ACHIEVEMENTS) assert.ok(ACHIEVEMENT_TYPES[a.type] || QUEST_TYPES[a.type], `Erfolg ${a.id}: Typ ${a.type}`);
  checkAchievements(m);
});

// ── v0.19: Zufalls-Tiefe, Abgrund-Ausrüstung, Magmawyrm, Verschmelzen, Zerlegen, Erz ──
test('Tiefe: Ebenen werden ausgewürfelt (Arten, Elite, Monster)', () => {
  const s = strongVillage(30);
  const types = new Set(); const monsters = new Set(); let elites = 0;
  for (let i = 0; i < 400; i++) {
    const fl = makeFloor(s, 6 + (i % 13));
    types.add(fl.type); monsters.add(fl.monsterId);
    if (fl.type === 'elite') { elites++; assert.ok(fl.affixes.length >= 1); }
    const foe = floorFoe(s, fl);
    if (['treasure', 'spring', 'trap'].includes(fl.type)) assert.equal(foe, null);
    else assert.ok(foe.hp > 0 && foe.atk > 0 && foe.drops?.length, fl.type);
  }
  for (const t of ['fight', 'elite', 'horde', 'treasure', 'spring', 'trap']) assert.ok(types.has(t), `Art ${t} kommt vor`);
  assert.ok(monsters.size >= 4, `verschiedene Monster: ${monsters.size}`);
  assert.equal(makeFloor(s, 10).type, 'boss', 'Wächter auf jeder 5. Ebene');
  assert.ok(elites > 20);
});

test('Tiefe: tiefe Läufe bringen seltene Funde für die Abgrund-Ausrüstung', () => {
  const s = strongVillage(50);
  for (const x of s.hunters) { for (const k of Object.keys(x.stats)) x.stats[k] = 10; x.hp = maxHp(s, x); }
  for (const x of s.hunters.slice(0, 4)) { const w = addGear(s, 'urzeitaxt'); w.plus = 10; const a = addGear(s, 'herrscherruestung'); a.plus = 10; equip(s, x.uid, w.uid); equip(s, x.uid, a.uid); x.hp = maxHp(s, x); }
  s.depth.best = 15;
  const st = startDepth(s, s.hunters.slice(0, 4).map((x) => x.uid), 0, 16);
  assert.ok(st.ok, st.reason);
  catchUp(s, s.time + 8 * 3600e3);
  if (s.depth.run) recallDepth(s);
  const rep = s.depth.lastReport;
  const rare = (s.inventory.mats.abgrundsplitter || 0) + (s.inventory.mats.leerenherz || 0) + (s.inventory.mats.sternenstahl || 0);
  assert.ok(rep.cleared >= 1, `Ebenen ${rep.cleared}`);
  if (rep.cleared >= 5) assert.ok(rare > 0, `seltene Funde nach ${rep.cleared} Ebenen: ${rare}`);
  for (const id of ['abgrundklinge', 'abgrundpanzer']) {
    assert.ok(GEAR[id].ultimate && gearSet(id) === 'abgrund');
    for (const m of Object.keys(GEAR[id].recipe.mats)) assert.ok(MATERIALS[m], `${id}: ${m}`);
    assert.ok(GEAR[id].recipe.mats.abgrundsplitter >= 10, 'Rezept wird nicht vom Grind-Faktor verändert, braucht aber viel');
  }
  assert.ok(GEAR.abgrundklinge.atk > GEAR.urzeitaxt.atk && GEAR.abgrundpanzer.def > GEAR.herrscherruestung.def, 'stärkste Ausrüstung');
  const g = addGear(s, 'abgrundklinge'); g.plus = 3;
  assert.equal(upgradeCost(g, s).mats.abgrundsplitter, 2, 'Abgrund-Verbessern braucht Splitter');
});

test('Magmawyrm: Feuer-Monster mit vollem Feuer-Set', () => {
  const m = MONSTERS.magmawyrm;
  assert.equal(m.element, 'feuer');
  assert.ok(m.tier > MONSTERS.urherrscher.tier && regionOfMonster('magmawyrm'));
  assert.equal(GEAR.magmaklinge.element, 'feuer');
  assert.equal(GEAR.magmapanzer.element, 'feuer');
  assert.equal(gearSet('magmaklinge'), 'magmawyrm');
  assert.equal(gearSet('magmapanzer'), 'magmawyrm', 'vollständiges Set');
  assert.ok(QUESTS.some((q) => q.target === 'magmawyrm') && movesFor(m, 'magmawyrm').length >= 4);
  for (const d of m.drops) assert.ok(MATERIALS[d.item]);
});

test('Begleiter verschmelzen: Sterne machen stärker', () => {
  const s = createNewGame(0);
  const a = addCompanion(s, 'jagdhund'); const b = addCompanion(s, 'jagdhund'); const c = addCompanion(s, 'eule');
  a.level = 4; b.level = 9;
  const h = s.hunters[0];
  assignCompanion(s, a.uid, h);
  const atk0 = companionBonus(s, h, 'atk');
  assert.equal(mergeCompanions(s, a.uid, c.uid).ok, false, 'nur gleiche Art');
  assert.deepEqual(mergeCandidates(s, a.uid).map((x) => x.uid), [b.uid]);
  assert.ok(mergeCompanions(s, a.uid, b.uid).ok);
  assert.equal(a.stars, 1);
  assert.equal(a.level, 9, 'höhere Stufe bleibt');
  assert.ok(!s.companions.includes(b), 'zweites Tier geht auf');
  assert.ok(companionBonus(s, h, 'atk') > atk0 * 1.5, 'deutlich stärker');
  assert.equal(companionMaxLevel(a), CONFIG.companions.maxLevel + CONFIG.companions.levelsPerStar);
  const d = addCompanion(s, 'jagdhund');
  assert.equal(mergeCompanions(s, a.uid, d.uid).ok, false, 'gleich viele Sterne nötig');
});

test('Zerlegen: Materialien aus Rezept und Verbesserungen zurück', () => {
  const s = createNewGame(0);
  const g = addGear(s, 'hauerschwert'); g.plus = 3;
  const p = salvagePreview(s, g);
  const recipe = GEAR.hauerschwert.recipe.mats.keiler_hauer;
  assert.ok(p.mats.keiler_hauer > Math.floor(recipe * 0.5), 'mehr als nur das Rezept (Verbesserungen zählen mit)');
  const ore = s.resources.ore;
  assert.ok(salvageGear(s, g.uid).ok);
  assert.ok(!s.inventory.gear.includes(g));
  assert.equal(s.inventory.mats.keiler_hauer, p.mats.keiler_hauer);
  assert.ok(s.resources.ore > ore);
  const w = addGear(s, 'hauerschwert'); equip(s, s.hunters[0].uid, w.uid);
  assert.equal(salvageGear(s, w.uid).ok, false, 'angelegte Teile nicht');
});

test('Erzmine: Late-Game-Ertrag deutlich höher', () => {
  const room = { type: 'mine', width: 3, level: 4 };
  assert.ok(cycleOutput(room).ore >= 100, `Größe 3, Stufe 4: ${cycleOutput(room).ore} Erz`);
  assert.ok(cycleOutput({ type: 'mine', width: 3, level: 5 }).ore > cycleOutput(room).ore);
});

test('Bestien-Ausrüstung: stärkste im Spiel, Teile nur von der Wandernden Bestie', () => {
  const others = Object.entries(GEAR).filter(([, g]) => g.set !== 'alpha');
  assert.ok(GEAR.alphaklinge.atk > Math.max(...others.map(([, g]) => g.atk || 0)) * 1.2, 'deutlich stärkste Waffe');
  assert.ok(GEAR.alphapanzer.def > Math.max(...others.map(([, g]) => g.def || 0)) * 1.2, 'deutlich stärkste Rüstung');
  assert.equal(gearSet('alphaklinge'), 'alpha');
  for (const m of Object.keys(GEAR.alphaklinge.recipe.mats)) assert.ok(MATERIALS[m], m);
  assert.ok(!Object.values(MONSTERS).some((m) => m.drops.some((d) => ['alphaklaue', 'bestienherz'].includes(d.item))), 'kein normales Monster lässt sie fallen');
  // Beute der Bestie
  const s = strongVillage(30);
  s.stats.hunts.dornenhauer = 5; s.stats.hunts.schnappechse = 5;
  let hearts = 0; let claws = 0;
  for (let i = 0; i < 60; i++) {
    spawnAlpha(s, 'schnappechse');
    for (const x of s.hunters) { x.hp = maxHp(s, x); x.down = false; }
    const st = startHunt(s, 'schnappechse', s.hunters.slice(0, 3).map((x) => x.uid), 0, 'alpha');
    const rep = resolveHunt(s, st.exp, winFor(st.exp));
    claws += rep.loot.alphaklaue || 0; hearts += rep.loot.bestienherz || 0;
  }
  assert.equal(claws, 60 * CONFIG.alpha.claws);
  assert.ok(hearts > 2 && hearts < 30, `Bestienherzen aus 60 Bestien: ${hearts}`);
  // Set-Bonus größer als bei normalen Sets
  const h = s.hunters[0];
  const w = addGear(s, 'alphaklinge'); const a = addGear(s, 'alphapanzer');
  equip(s, h.uid, w.uid); equip(s, h.uid, a.uid);
  assert.ok(setBonus(s, h, 'atk') > CONFIG.gearSets.atk, 'Bestien-Set gibt extra Angriff');
  const g = addGear(s, 'alphaklinge'); g.plus = 7;
  const c = upgradeCost(g, s);
  assert.ok(c.mats.alphaklaue >= 3 && c.mats.bestienherz === 1, '+8 braucht Klauen und ein Herz');
});

// ── v0.21: Training, Elite-Stufen, Frostbehemoth, Kampf-Balance ──
test('Training: Grenze nach Raumstufe, Auto-Training tauscht Ausgelernte', () => {
  const s = createNewGame(0);
  s.resources.coins = 99999; s.resources.ore = 9999;
  while (s.hunters.length < 10) s.hunters.push(createHunter(s));
  const arena = buildRoom(s, 'arena', 2, 2).room;
  assert.equal(trainCap(arena), 10);
  arena.level = 4; assert.equal(trainCap(arena), 12);
  arena.level = 5; assert.equal(trainCap(arena), 15);
  arena.level = 3;
  const [a, b] = s.hunters.filter((x) => !x.roomUid);
  a.stats.STR = 9; b.stats.STR = 3;
  for (const x of s.hunters) if (x !== a && x !== b) { x.stats.STR = 10; }
  assert.ok(assignHunter(s, a.uid, arena.uid).ok);
  setAutoTrain(s, arena, true);
  assert.ok(arena.workers.includes(b.uid), 'freier Platz wird mit Untätigem gefüllt');
  a.train = 1e9; // nächster Punkt sofort
  simulate(s, 2);
  assert.equal(a.stats.STR, 10);
  assert.ok(!arena.workers.includes(a.uid), 'Ausgelernter macht Platz');
  assert.ok(a.roomUid !== arena.uid);
  arena.level = 4;
  assert.ok(!isTrainedOut(arena, a), 'auf Stufe 4 geht es weiter bis 12');
});

test('Elite-Stufen: bis 80, je Stufe mehr Kampfkraft', () => {
  const s = createNewGame(0);
  const h = s.hunters[0];
  h.level = 50; const atk50 = attackPower(s, h); const hp50 = maxHp(s, h);
  h.level = 80; const atk80 = attackPower(s, h);
  assert.equal(CONFIG.maxLevel, 80);
  assert.ok(atk80 > (atk50 + 45) * 1.25, 'Elite-Bonus wirkt zusätzlich zum normalen Stufenzuwachs');
  assert.ok(maxHp(s, h) > hp50 * 1.3);
  h.level = 79; h.xp = 0;
  addXp(s, h, 1e7);
  assert.equal(h.level, 80, 'nicht über 80');
});

test('Frostbehemoth: Eis-Monster mit Eis-Set; Elemente ausgeglichen; Karte verzweigt', () => {
  const m = MONSTERS.frostbehemoth;
  assert.equal(m.element, 'eis'); assert.equal(m.weak, 'feuer');
  assert.equal(gearSet('gletscherspalter'), 'frostbehemoth');
  assert.equal(gearSet('polarpanzer'), 'frostbehemoth');
  assert.equal(GEAR.gletscherspalter.element, 'eis');
  const count = {};
  for (const x of Object.values(MONSTERS)) if (x.element) count[x.element] = (count[x.element] || 0) + 1;
  assert.ok(Math.max(...Object.values(count)) - Math.min(...Object.values(count)) <= 1, `Elemente: ${JSON.stringify(count)}`);
  // Weg zum Frostgipfel führt nicht durch den Glutschlund
  const route = routePoints('frostgipfel');
  assert.ok(!route.includes(REGIONS.glutschlund.map));
  assert.equal(route[route.length - 2], REGIONS.urzeitkluft.map);
  assert.equal(parentRegion('glutschlund'), 'urzeitkluft');
});

test('Kampf: weichere Chancen, Bestie nie das stärkste Monster', () => {
  const s = strongVillage(30);
  for (const [id, mm] of Object.entries(MONSTERS)) if (mm.tier <= 12) s.stats.hunts[id] = 5;
  const seen = new Set();
  for (let i = 0; i < 40; i++) { s.alpha = null; spawnAlpha(s); seen.add(MONSTERS[s.alpha.monsterId].tier); }
  assert.ok(Math.max(...seen) <= 11 && Math.min(...seen) >= 9, `Bestie aus Stufe ${[...seen].join(',')}`);
  // Kritische Treffer: gleicher Trupp, gleiche Kämpfe – Ergebnis schwankt
  let hits = 0;
  const fighters = [{ uid: 1, name: 'A', hp: 100, maxHp: 100, atk: 50, def: 10, mf: 1, faints: 0 }];
  const crits = new Set();
  for (let i = 0; i < 200; i++) crits.add(simulateCombat(fighters, { ...MONSTERS.dornenhauer, hp: 400 }, 0).rounds);
  hits = crits.size;
  assert.ok(hits >= 3, 'Rundenzahl schwankt');
});

console.log(`\n${passed} Tests bestanden${process.exitCode ? ' – es gibt Fehler' : ''}.`);
