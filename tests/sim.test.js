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
});

test('Neues Spiel startet sinnvoll', () => {
  const s = createNewGame(0);
  assert.equal(s.hunters.length, CONFIG.startHunters);
  assert.equal(s.rooms.length, 4);
  assert.ok(s.hunters.some((h) => h.roomUid), 'jemand arbeitet');
});

test('Produktion läuft und lässt sich ernten', () => {
  const s = createNewGame(0);
  simulate(s, 120);
  const got = collectAll(s);
  assert.ok(Object.keys(got).length > 0, 'etwas geerntet');
  assert.ok(s.stats.collected.food > 0 || s.stats.collected.herbs > 0);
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
  const party = s.hunters.slice(0, 2).map((h) => h.uid);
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
  addMat(s, 'keiler_hauer', 3); addMat(s, 'dorn_borste', 4);
  const r = startCraft(s, forge, 'hauerschwert');
  assert.ok(r.ok, r.reason);
  simulate(s, 600);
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

console.log(`\n${passed} Tests bestanden${process.exitCode ? ' – es gibt Fehler' : ''}.`);
