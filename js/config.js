// Zentrale Balancing-Werte. Zahlen hier ändern, um das Spielgefühl anzupassen.
// Inhalte (Räume, Monster, Items, Ereignisse, Aufträge) liegen in js/data/.

export const CONFIG = {
  gameTitle: 'Jägerhort',
  saveKey: 'jaegerhort-save',
  saveVersion: 1,
  autosaveSec: 10,
  offlineMaxHours: 8,     // so viel Abwesenheit wird maximal nachgerechnet
  offlineStepSec: 5,      // Schrittweite der Nachberechnung

  // Dorf-Raster
  slotsPerFloor: 3,       // Bauplätze pro Ebene
  maxMergeWidth: 3,       // so viele gleiche Räume verschmelzen maximal
  startFloors: 3,
  maxFloors: 15,
  digCostBase: 400,
  digCostGrowth: 1.55,

  // Start
  startResources: { coins: 600, food: 150, herbs: 80, ore: 40, potions: 3 },
  startHunters: 5,
  basePopCap: 6,
  baseCaps: { food: 300, herbs: 200, ore: 200, potions: 10 },

  // Räume
  workersPerModule: 2,
  standardStat: 5,              // bei diesem Wert braucht ein voll besetzter Raum genau cycleSec
  levelOutput: [1, 1.6, 2.4],   // Ertrag (und Trainingstempo) je Ausbaustufe
  roomCostGrowth: 1.35,         // jeder weitere Raum desselben Typs wird teurer
  demolishRefund: 0.5,

  // Jäger
  statMax: 10,
  maxLevel: 50,
  xpBase: 25,
  xpExponent: 1.5,
  workXpPerCollect: 3,
  foodPerHunterPerMin: 1.0,
  hpRegenPctPerMin: 8,
  downRecoverPct: 0.5,          // ab diesem HP-Anteil ist ein Ohnmächtiger wieder einsatzbereit
  morale: { start: 70, matchPerMin: 1, workPerMin: 0.2, idlePerMin: -0.5, hungryPerMin: -4, collectBonus: 1 },

  // Jagd
  hunt: {
    maxParty: 4,
    maxRounds: 14,
    faintLimit: 3,
    potionThreshold: 0.35,
    potionHeal: 0.5,
    rollsBase: 2,               // Beutewürfe = rollsBase + Anzahl Jäger
    previewRuns: 200,           // Simulationen für die Erfolgschance
  },

  // Überfälle und Zufallsereignisse
  incidents: {
    minGapSec: 480, maxGapSec: 1080, firstDelaySec: 600,
    minPop: 6, moveAfterSec: 12, leaveAfterSec: 75,
    hpFactor: 0.6, dpsFactor: 0.35, stealPerSec: 2,
  },
  randomEvents: { minGapSec: 240, maxGapSec: 540, firstDelaySec: 120 },

  quests: { activeCount: 3 },
};
