// Zentrale Balancing-Werte. Zahlen hier ändern, um das Spielgefühl anzupassen.
// Inhalte (Räume, Monster, Items, Ereignisse, Aufträge) liegen in js/data/.

export const CONFIG = {
  gameTitle: 'Jägerhort',
  version: '0.15',        // im Menü sichtbar: so erkennst du, ob ein Update angekommen ist
  saveKey: 'jaegerhort-save',
  saveVersion: 8,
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
  levelOutput: [1, 1.6, 2.4, 3.3, 4.3],   // Ertrag (und Trainingstempo) je Ausbaustufe (4/5 über den Jägerrang)
  roomCostGrowth: 1.35,         // jeder weitere Raum desselben Typs wird teurer
  demolishRefund: 0.5,

  // Jäger
  statMax: 10,
  trainCurve: 2,                // Trainingszeit wächst mit dem Quadrat des aktuellen Werts
  maxLevel: 50,
  xpBase: 25,
  xpExponent: 1.5,
  workXpPerCollect: 3,
  foodPerHunterPerMin: 1.0,
  hpRegenPctPerMin: 8,
  downRecoverPct: 0.5,          // ab diesem HP-Anteil ist ein Ohnmächtiger wieder einsatzbereit
  herbHealing: { speed: 2, hpPerHerb: 5 }, // mit Kräutern im Lager heilen Jäger doppelt so schnell; 1 Kraut = 5 LP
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

  // Trophäenhalle: Trophäen je Monster (wirken nur mit gebauter Halle)
  trophies: {
    tiers: [
      { id: 'bronze', name: 'Bronze', icon: '🥉', kills: 1 },
      { id: 'silber', name: 'Silber', icon: '🥈', kills: 10 },
      { id: 'gold', name: 'Gold', icon: '🥇', kills: 25 },
      { id: 'veteran', name: 'Veteran', icon: '★', vetKills: 3 },
    ],
    dmgPer: 0.03,     // +3 % Schaden gegen dieses Monster je Trophäe
    coinsPer: 0.05,   // +5 % Münzen von diesem Monster je Trophäe
  },

  // Selbst gesteuerter Bosskampf (erstes Erlegen und Veteranen)
  boss: {
    timeLimit: 90,          // Sekunden, dann entkommt das Monster
    strikeCooldown: 0.75,   // Sekunden zwischen Angriffen
    strikeShare: 0.12,      // Schaden je Tipp: Anteil einer automatischen Kampfrunde
    special: 4,             // Spezialangriff = 4 Schläge, Element zählt doppelt
    gaugePerStrike: 9, gaugePerDodge: 18,
    attackEvery: [3, 4.6],  // Abstand der Monsterangriffe (s)
    enragedFactor: 0.7,     // unter 40 % Leben greift es schneller an
    warning: 1.25,          // Vorwarnzeit (s)
    dodgeWindow: 0.95,      // so kurz vor dem Treffer zählt „Ausweichen“
    hitFactor: 1.45,        // Monsterschaden je Treffer (× Angriff)
    potionCooldown: 2,
  },

  // Spezialisierung (data/specs.js)
  specs: {
    unlockLevel: 10,      // ab dieser Jäger-Stufe wählbar
    respecPerLevel: 150,  // Wechseln kostet Münzen × Stufe
  },

  // Forschung im Archiv (data/research.js)
  research: {
    maxLevel: 3,
    costGrowth: 1.8,      // Kosten je Stufe × 1,8
    timeGrowth: 2,        // Dauer je Stufe × 2
  },

  // Elemente (data/elements.js)
  elements: {
    weakMult: 1.3,      // Waffe trifft die Schwäche des Monsters
    resistMult: 0.85,   // Monster widersteht dem Element der Waffe (Kampf reagiert empfindlich – sanft halten)
    armorReduce: 0.3,   // Rüstung im Element des Monsters fängt 30 % seiner Treffer ab
  },

  // Ausrüstung verbessern (+1 bis +5) in der Schmiede
  gearUpgrade: {
    maxPlus: 5,
    statPerPlus: 0.15,                // +15 % Angriff bzw. Schutz je Stufe (mindestens +1)
    forgeLevel: [1, 1, 2, 2, 3],      // nötige Schmiede-Stufe für +1 … +5
    costShare: 0.5,                   // Münzen/Erz je Stufe: Anteil der Herstellkosten × Zielstufe
    rareFrom: 4,                      // ab +4 zusätzlich 1 seltenes Material
  },

  // Ausrüstungs-Sets: Waffe + Rüstung aus Teilen desselben Monsters
  gearSets: { atk: 0.12, def: 0.12, vsMonster: 0.15 },

  // Fahrender Händler (Angebote in data/trader.js)
  trader: {
    offers: 6,                        // Angebote pro Tag
    refreshBase: 150,                 // Kosten für neue Ware (steigt mit jedem Mal am selben Tag)
  },

  // Veteranen: stärkere Version eines Monsters, frei nach unlockKills Erlegungen
  veteran: {
    unlockKills: 3,
    hp: 2.2, atk: 1.5, def: 1.5,  // Faktoren auf die Werte des Monsters
    time: 1.3,                    // Jagddauer
    coins: 2, xp: 1.8,
    extraRolls: 2,                // zusätzliche Beutewürfe
    rareWeight: 3,                // seltene Beute dreimal so häufig
    chestChance: 0.35,            // Chance auf eine Kiste (ab Stufe 5 eine Ältestenkiste)
  },

  // Überfälle und Zufallsereignisse
  incidents: {
    minGapSec: 480, maxGapSec: 1080, firstDelaySec: 600,
    minPop: 6, moveAfterSec: 12, leaveAfterSec: 75,
    hpFactor: 0.6, dpsFactor: 0.35, stealPerSec: 2,
  },
  randomEvents: { minGapSec: 240, maxGapSec: 540, firstDelaySec: 120 },

  // Überlauf: volle Lager → der Handelsposten verkauft den Rest automatisch
  overflow: {
    rate: 0.1,                                          // Anteil des Werts
    value: { food: 1, herbs: 2, ore: 3, potions: 30 },  // Wert je Einheit in Münzen
    dailyBase: 400, dailyPerModule: 150,                // Tageslimit: Basis + je Handelsposten-Modul × Stufe
  },

  // Karawanen (data/caravans.js)
  caravans: { slots: 1 },

  // Jägerrang (data/ranks.js): Punkte für Rang r = base × (r−1)^exp
  rank: { base: 300, exp: 1.6, productionPerRank: 0.01 },

  // Meister-Varianten (★★): zusätzlich zu den Veteranen-Werten
  master: {
    unlockVet: 5,           // so viele Veteranen-Erlegungen dieses Monsters (und Jägerrang 8)
    hp: 1.8, atk: 1.35, def: 1.3, time: 1.2, coins: 2, xp: 1.7,
    extraRolls: 3, chestChance: 0.6,
  },

  // Erkundungen (Gebiete in data/regions.js)
  explore: {
    maxParty: 2,
    durations: [900, 1800, 3600, 7200, 14400, 28800], // wählbare Dauer in Sekunden
    eventSec: 300,              // im Schnitt ein Fund alle 5 Minuten
    firstEventSec: 40,          // erster Fund kurz nach dem Aufbruch
    minHpPct: 0.5,              // so gesund muss ein Jäger beim Aufbruch sein
    potionThreshold: 0.4,       // darunter trinkt ein Jäger einen mitgenommenen Heiltrank
    retreatHpPct: 0.25,         // darunter kehrt der Trupp um
    returnShare: 0.15,          // Heimweg nach Zurückrufen: Anteil der bisherigen Zeit …
    returnMinSec: 20,           // … mindestens
    returnMaxSec: 600,          // … höchstens
    xpPerFind: 4,               // Erfahrung je Ereignis (mal Gebietsstufe)
    maxPotions: 5,
    maxLog: 80,
  },

  // Tierbegleiter (data/companions.js)
  companions: {
    maxLevel: 10,
    growthPerLevel: 0.15,       // Boni wachsen je Stufe um 15 % des Grundwerts
    xpBase: 30,                 // Erfahrung bis zur nächsten Stufe = xpBase × Stufe
    xpPerHunt: 15,              // je erfolgreicher Jagd (gescheitert: die Hälfte)
    xpPerExploreHour: 20,       // je Stunde Erkundung
    findWeight: 1.1,            // Gewicht „Jungtier gefunden“ auf Erkundungen (≈ jede 3.–4. Stunden-Erkundung)
    huntChance: 0.06,           // Chance je erfolgreicher Jagd, dass ein Jungtier mitkommt
  },

  quests: { activeCount: 3 },

  // Login-Bonus, Tagesmissionen, Kisten
  daily: {
    missionCount: 3,
    rewardScalePerTier: 0.3,    // Belohnungen wachsen je erlegter Monsterstufe um 30 %
  },
};
