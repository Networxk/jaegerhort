// Zentrale Balancing-Werte. Zahlen hier ändern, um das Spielgefühl anzupassen.
// Inhalte (Räume, Monster, Items, Ereignisse, Aufträge) liegen in js/data/.

export const CONFIG = {
  gameTitle: 'Jägerhort',
  version: '1.0',        // im Menü sichtbar: so erkennst du, ob ein Update angekommen ist
  saveKey: 'jaegerhort-save',
  saveVersion: 14,
  autosaveSec: 10,
  backup: { everyMin: 30, keep: 5, remindDays: 7 }, // Sicherungen im Gerät; Erinnerung an eine Sicherung außerhalb
  offlineMaxHours: 16,     // so viel Abwesenheit wird maximal nachgerechnet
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
  levelOutput: [1, 1.6, 2.5, 3.8, 5.2],   // Ertrag (und Trainingstempo) je Ausbaustufe (4/5 über den Jägerrang – lohnt sich fürs Late Game)
  roomCostGrowth: 1.35,         // jeder weitere Raum desselben Typs wird teurer
  demolishRefund: 0.5,

  // Jäger
  statMax: 10,                  // Grenze für Werte allgemein (Ereignisse, Anzeige)
  trainCap: [10, 10, 10, 12, 15],  // so hoch trainiert ein Trainingsraum je Ausbaustufe (4/5 über den Jägerrang)
  trainCurve: 2,                // Trainingszeit wächst mit dem Quadrat des aktuellen Werts
  maxLevel: 80,
  elite: { from: 50, perLevel: 0.01 },    // Elite-Stufen 51–80: je Stufe +1 % Angriff, Schutz und Leben (Stufe 80: +30 %)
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
    dmgSpread: [0.72, 1.28],    // Schadensschwankung je Treffer (breiter = weichere Erfolgschancen statt 0 %/100 %)
    critChance: 0.12, critMult: 1.7, // kritische Treffer der Jäger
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
    timeLimit: 100,         // Sekunden, dann entkommt das Monster
    hpFactor: 1.25,         // Boss hält im Zweikampf mehr aus als in der automatischen Jagd
    strikeCooldown: 0.75,   // Sekunden zwischen Angriffen
    strikeShare: 0.12,      // Schaden je Tipp: Anteil einer automatischen Kampfrunde
    special: 4,             // Spezialangriff = 4 Schläge, Element zählt doppelt
    gaugePerStrike: 9, gaugePerDodge: 18,
    attackEvery: [3, 4.6],  // Abstand der Monsterangriffe (s)
    enragedFactor: 0.7,     // unter 40 % Leben greift es schneller an
    warning: 1.25,          // Vorwarnzeit (s)
    dodgeWindow: 0.95,      // so kurz vor dem Treffer zählt „Ausweichen“
    hitFactor: 1.6,         // Monsterschaden je Treffer (× Angriff)
    potionCooldown: 2,
  },

  // Jagd zum Selbersteuern (systems/field.js): Echtzeit im Revier, Maße in Pixeln bei Zoom 1
  field: {
    w: 920, h: 1180,          // Größe des Reviers
    timeLimit: 180, soloTime: 30, // Sekunden, dann zieht das Monster ab (je fehlendem Jäger unter 3 etwas mehr)
    raidTime: 90, arenaTime: 120, // Weltboss-Angriff, Arena-Runde
    hp: 1.45,                 // Monsterleben gegenüber der automatischen Jagd
    lead: 0.036,              // Schaden je Treffer-Einheit: Anteil einer automatischen Kampfrunde des Trupps
    ally: 0.15,               // Treffer der Mitjäger: Anteil ihrer eigenen Kampfrunde
    hit: 1,                   // Monsterschaden je Treffer (× Angriff × Treffer pro Runde)
    allyHurt: 0.5,            // Mitjäger stecken nur diesen Anteil ein
    speed: 172,               // Laufgeschwindigkeit
    rollCost: 27, staminaRegen: 27, rollInv: 0.34, perfect: 0.2,    // Ausweichrolle: Ausdauer, Schutzzeit, Zeitfenster „perfekt“
    crit: 0.12, critMult: 1.7,
    partShare: 0.19,          // so viel Leben (Anteil) muss ein Körperteil einstecken, bis es bricht
    poise: 140, poiseGrow: 1.25, downTime: 3.6, downDmg: 1.3,       // Umwerfen
    cool: [1.35, 2.2],        // Pause zwischen Angriffen des Monsters
    variantSpeed: { true: 0.92, master: 0.86, alpha: 0.88, legend: 0.8, raid: 0.86 },
    special: 9,               // Rudelangriff = so viele Treffer-Einheiten
    returnSec: 13,            // so lange fehlt ein Ohnmächtiger
  },

  // Helden (data/heroes.js): Startstufe mindestens, je Stern +20 % Aura (und stärkere Heldenkraft)
  heroes: {
    minLevel: 10, statCap: 15, auraPerStar: 0.2,
    stars: [{ marks: 8, coins: 15000 }, { marks: 15, coins: 40000 }, { marks: 25, coins: 100000 }, { marks: 40, coins: 250000 }, { marks: 60, coins: 500000 }],
  },

  // Außenposten in eroberten Gebieten (systems/outposts.js)
  outposts: {
    kills: 10,                          // so oft muss das Gebietsmonster erlegt sein
    slotsBase: 2, ranksPerSlot: 2,      // erlaubte Außenposten = 2 + Jägerrang / 2
    maxLevel: 5,
    output: [1, 1.7, 2.6, 3.7, 5],      // Ertrag je Ausbaustufe
    capHours: 24, readyHours: 6,        // Lager fasst 24 h; ab 6 h meldet er sich zum Abholen
    coins: 9, coinsExp: 1.3,            // Münzen je Stunde = 9 × Stufe^1,3
    res: { ore: 16, herbs: 16, food: 30 }, resPerTier: 1.2, // Vorrat des Gebiets je Stunde + 1,2 × Stufe
    mats: [0.5, 0.2, 0.014],            // Material je Stunde: gewöhnlich, ungewöhnlich, selten
    costCoins: 1500, costGrowth: 1.6, costOre: 35, costMats: [8, 3, 1],
    warden: 0.4, wardenPerLevel: 0.005, wardenHero: 0.2, // Kommandant: +40 % und +0,5 % je Stufe, Helden zusätzlich +20 %
    wardenXp: 2.5,                      // Erfahrung je Stunde × Gebietsstufe
    plagueHours: [20, 32], boostHours: 12, boost: 1,     // Plage alle 20–32 h; danach 12 h doppelter Ertrag
    bonusEvery: 3, bonus: { production: 0.02, huntCoins: 0.02 }, // je 3 Außenposten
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
    costShare: 0.8,                   // Münzen/Erz je Stufe: Anteil der Herstellkosten × Zielstufe
    rareFrom: 4,                      // ab +4 zusätzlich 1 seltenes Material
  },

  // Längerer Grind für Ausrüstung: Rezept-Materialien und Schmiedezeit (data/items.js),
  // Verbessern: Materialien × Zielstufe, seltene Teile ab +4 (Zielstufe − 2), ab +6 Tiefenkristalle
  gearGrind: { recipeMats: 1.6, craftTime: 1.5, upgradeMatsPerLevel: 1, crystalsPerLevel: 3 },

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
    hpFactor: 0.6, dpsFactor: 0.35,
    // Plündern, solange sich niemand wehrt: je Sekunde dieser Anteil der Vorräte (mindestens stealMin × Monsterstufe)
    steal: { pct: 0.003, coinPct: 0.0012, min: 0.5, roomExtra: 2 }, // 75 s ungestört ≈ 20 % der Vorräte, ≈ 8 % der Münzen
  },
  randomEvents: { minGapSec: 240, maxGapSec: 540, firstDelaySec: 120 },

  // Überlauf: volle Lager → der Handelsposten verkauft den Rest automatisch
  overflow: {
    rate: 0.1,                                          // Anteil des Werts
    value: { food: 1, herbs: 2, ore: 3, potions: 30 },  // Wert je Einheit in Münzen
    dailyBase: 400, dailyPerModule: 150,                // Tageslimit: Basis + je Handelsposten-Modul × Stufe
  },

  // Karawanen (data/caravans.js)
  caravans: {
    slots: 1,
    tierSq: 0.05,       // Münzen: × (1 + 0,3 × Stufe + 0,05 × Stufe²) – Stufe 13 ≈ ×13, Stufe 18 ≈ ×23
    matsPerTier: 0.05,  // Material-Mengen: × (1 + 0,05 × Stufe)
  },

  // Jägerrang (data/ranks.js): Punkte für Rang r = base × (r−1)^exp, ab Rang 20 steiler (Legendenränge bis 50)
  rank: {
    base: 300, exp: 1.6, productionPerRank: 0.01, max: 50,
    legendFrom: 20, legendBase: 2400, legendExp: 1.6,  // Rang r > 20: Punkte(20) + 2400 × (r − 20)^1,6
    chestFrom: 21,                                       // ab hier bringt jeder Aufstieg eine Ältestenkiste, jeder 5. Rang mehr
  },

  // Meister-Varianten (★★): zusätzlich zu den Veteranen-Werten
  master: {
    unlockVet: 5,           // so viele Veteranen-Erlegungen dieses Monsters (und Jägerrang 8)
    hp: 1.8, atk: 1.35, def: 1.3, time: 1.2, coins: 2, xp: 1.7,
    extraRolls: 3, chestChance: 0.6,
  },

  // Legenden-Varianten (★★★): ab Jägerrang 25 und 5 Meister-Erlegungen, zusätzlich zu den Meister-Werten
  legend: {
    unlockMaster: 5,
    hp: 1.6, atk: 1.25, def: 1.2, time: 1.15, coins: 2, xp: 1.5,
    extraRolls: 3, chestChance: 0.8,
    shards: [[13, 3], [10, 2], [6, 1]],   // Legendensplitter je Erlegung: ab Monsterstufe 13 drei, ab 10 zwei, ab 6 einer
  },

  // Kopfgeldbrett (systems/bounties.js): Verträge mit Bedingungen, Lohn in Jagdmarken
  bounty: {
    slots: 3, newEveryHours: 3, lastHours: 24, tierRange: 4,
    rerollBase: 300, coinsPerTier: 450,
  },

  // Bestienarena (systems/arena.js): Bosskämpfe am Stück, jede Runde härter
  arena: {
    tickets: 3, maxPotions: 5, timeLimit: 75, heal: 0.25, revive: 0.3,
    growth: 0.11,           // je Runde über dem stärksten Monster: +11 % Leben und Angriff
    coinsPerTier: 220,      // Münzen je geschaffter Runde × Monsterstufe
    marksEvery: 3,          // alle 3 Runden eine Jagdmarke
    chests: { 5: 'jagd', 10: 'aeltesten', 15: 'aeltesten', 20: 'aeltesten' },
    shardsFrom: 12,         // ab Runde 12 je Runde ein Legendensplitter
  },

  // Nachtjagd: Jagden, die zwischen from und to Uhr beginnen, sind härter und lohnender
  night: { from: 21, to: 5, hp: 1.15, atk: 1.15, coins: 1.3, xp: 1.2, rareWeight: 2 },

  // Wandernde Bestie (systems/alpha.js): ein Alpha-Monster taucht für einige Stunden auf der Karte auf
  alpha: {
    gapHours: [16, 30], stayHours: 10, minTier: 2,
    tierBelowTop: [1, 3],         // Bestie aus Monstern 1–3 Stufen unter deinem stärksten erlegten (nie das stärkste)
    hp: 1.3, atk: 1.1, def: 1.1, time: 1.2, coins: 2, xp: 1.6, extraRolls: 4,
    // Beute für die ultimative Alpha-Ausrüstung: je Erlegung Alpha-Klauen, mit Glück ein Bestienherz
    claws: 1, clawsHighTier: 2, highTier: 9,          // ab Monsterstufe 9 zwei Klauen
    heartChance: 0.2, heartChanceHigh: 0.3, heartBossS: 0.15, // Bestienherz; Wertung S im Bosskampf erhöht die Chance
  },

  // Bestiarium: Wissen je Monster aus Erlegungen; je Stufe Bonus auf EP und Extrabeute gegen dieses Monster
  bestiary: { kills: [1, 5, 15, 40, 100], xp: 0.04, loot: 0.04 },

  // Schmiede: so viele Teile lassen sich zusätzlich vormerken, während sie arbeitet
  forge: { queue: 4 },

  // Trupps (systems/squads.js): gespeicherte Jagdtrupps, optional automatisch
  squads: { max: 4, autoMinHp: 0.75, foodPerHunter: 6 },  // Auto-Jagd: alle ≥ 75 % LP; Proviant je Jäger × Monsterstufe

  // Belagerung (systems/siege.js): mehrere Wellen am Jagdtor
  siege: {
    waves: 5, breakSec: 25, warnSec: 90, cooldownHours: 8, randomGapHours: [18, 36], minPop: 10,
    maxDefenders: 8, gateHp: [400, 800, 1300], gateDps: 1.2,
    hpFactor: 0.55, dmgFactor: 0.35, waveGrowth: 0.12, plunder: 0.15, plunderCoins: 0.06,
    // Verlorene Belagerung beschädigt Räume (halbes Tempo, Werkstätten halb wirksam) – heilt von selbst oder per Reparatur
    damageRooms: 2, damageHours: 8, repairBase: 4000,
    // Ansturm der Urwesen (einmal je Chronik-Kapitel, aus der Chronik gestartet): Diener in Wellen, zuletzt das Urwesen
    chapter: { waves: 6, minionHp: 0.22, minionAtk: 0.55, bossHp: 0.7, bossAtk: 0.8, chests: 3, mats: 6 },
  },

  // Grollende Tiefe (systems/depth.js): endlose Ebenen, alle 5 ein Wächter, Wochenregel
  depth: {
    floorSec: 240, bossEvery: 5, checkpointEvery: 5,
    hpGrowth: 0.07, atkGrowth: 0.045, defGrowth: 0.03, bossHp: 1.6, bossAtk: 1.2,
    restHeal: 0.1, retreatHp: 0.2, coinShare: 0.5, matRolls: 2,
    crystals: { base: 1, perFloors: 5, boss: 3 },
    milestones: [5, 10, 15, 20, 25, 30],
    // Zufall je Ebene (keine Wächter-Ebene): Gewichte der Ebenen-Arten
    floorTypes: { fight: 56, elite: 16, horde: 8, treasure: 8, spring: 7, trap: 5 },
    variance: [0.9, 1.15],              // Stärke schwankt je Ebene
    trapDamage: 0.15, springHeal: 0.35,
    // Seltene Funde für die Abgrund-Ausrüstung: ab Ebene, Grundchance, Zuwachs je Ebene, Höchstchance, Boni
    finds: {
      abgrundsplitter: { from: 5, chance: 0.12, perFloor: 0.012, max: 0.45, elite: 0.25, horde: 0.2, treasure: 0.6, boss: 1 },
      leerenherz: { from: 15, chance: 0, perFloor: 0, max: 0.6, elite: 0.08, treasure: 0.15, boss: 0.5 },
      sternenstahl: { from: 20, chance: 0.05, perFloor: 0.004, max: 0.15, elite: 0.15, treasure: 0.2, boss: 0.6 },
    },
  },

  // Jagdsaisons (Langzeit-Motor, data/huntseasons.js): Kalendermonat, 30 Stufen, Ruhm bleibt dauerhaft
  huntSeason: {
    petLevel: 25, pet: 'sternhirsch', // exklusiver Saison-Begleiter (data/companions.js)
    levels: 30, base: 36, tierFactor: 0.5,   // Punkte bis Stufe L = base × (1 + 0,5 × Monsterstufe bei Saisonbeginn) × L(L+1)/2
    famePerRank: 20, fameMaxRank: 15,        // je 20 Ruhm eine Ruhmesstufe (höchstens 15)
    fameBonus: { production: 0.01, huntCoins: 0.01 }, // je Ruhmesstufe
  },

  // Weltboss (Chronik-Kapitel 6, systems/raid.js): Lebensbalken = Leben × hpMult, je Sieg +20 % (höchstens 5×)
  raid: {
    hpMult: 8, growth: 0.2, growthCap: 5,
    thresholds: [{ pct: 0.25, chest: 'jagd', n: 3 }, { pct: 0.5, chest: 'aeltesten', n: 1 }, { pct: 0.75, chest: 'aeltesten', n: 2 }],
    killChests: 4, killMats: { weltenkern: 2, sternenstahl: 1, tiefenkristall: 20 },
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
    findWeight: 0.45,           // Gewicht „Jungtier gefunden“ auf Erkundungen
    huntChance: 0.02,           // Chance je erfolgreicher Jagd, dass ein Jungtier mitkommt
    scarcity: 4,                // je mehr Begleiter, desto seltener neue: Chance ÷ (1 + Anzahl/4)
    maxStars: 3,                // Verschmelzen: zwei gleiche Tiere mit gleich vielen Sternen → ein Tier mit +1 ★
    starBonus: 0.4,             // je Stern +40 % auf alle Boni
    levelsPerStar: 5,           // je Stern 5 Stufen mehr möglich
  },

  // Zerlegen von Ausrüstung: Anteil der Rezept- und Verbesserungs-Materialien, die zurückkommen
  salvage: { mats: 0.5, upgrade: 0.5, ore: 0.3 },

  quests: { activeCount: 3, guideUntil: 14 }, // guideUntil: so viele Aufträge lang zeigt eine Leiste den nächsten Schritt

  // Login-Bonus, Tagesmissionen, Kisten
  daily: {
    missionCount: 3,
    rewardScalePerTier: 0.3,    // Belohnungen wachsen je erlegter Monsterstufe um 30 %
  },
};
