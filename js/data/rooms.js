// Raumtypen. Neuer Raum = neuer Eintrag, kein weiterer Code nötig.
//
// Felder:
//   name, icon, color, desc   Anzeige
//   kind        'gate' | 'production' | 'training' | 'crafting' | 'storage' | 'hall'
//   unique      true = nur einmal pro Dorf baubar
//   stat        Jäger-Wert, der die Arbeit beschleunigt (siehe data/resources.js)
//   produces    Ertrag pro Zyklus und Modul auf Stufe 1. Sonderfall 'recruit' = ein neuer Jäger
//   consumes    Verbrauch pro Zyklus und Modul (optional)
//   autoCollect Ertrag geht ohne Ernten direkt ins Lager (auch offline)
//   cycleSec    Zyklusdauer bei voller Besetzung mit Wert 5
//   trainSec    nur Training: Grundzeit pro Punkt (× aktueller Wert ^ CONFIG.trainCurve)
//   workersPerModule  optional, sonst CONFIG.workersPerModule
//   mergeable   gleiche Räume nebeneinander verschmelzen zu größeren Räumen
//   buildable   false = kann nicht gebaut/abgerissen werden
//   maxLevel    höchste Ausbaustufe
//   cost        Baukosten (steigen mit jedem weiteren Raum dieses Typs)
//   upgradeCost Kosten pro Modul für Stufe 2, 3, …
//   unlockPop   nötige Einwohnerzahl
//   popCap      zusätzliche Bettplätze pro Modul und Stufe
//   caps        zusätzliches Lagerlimit pro Modul und Stufe
//   defense     nur Tor: Zusatzschaden pro Sekunde je Stufe bei Überfällen

export const ROOMS = {
  gate: {
    name: 'Jagdtor', icon: '🏰', color: '#6d4c41', kind: 'gate', stat: 'END',
    desc: 'Der einzige Weg ins Dorf. Wachen hier halten angreifende Monster auf. Von hier ziehen die Jäger los.',
    buildable: false, mergeable: false, maxLevel: 3,
    upgradeCost: [{ coins: 500, ore: 30 }, { coins: 1500, ore: 100 }],
    defense: [0, 4, 10],
  },
  kitchen: {
    name: 'Garküche', icon: '🍲', color: '#b4532a', kind: 'production', stat: 'DEX',
    desc: 'Hier wird Wildbret zu Proviant verarbeitet. Liefert von selbst ins Lager – auch wenn du nicht da bist. Jeder Jäger isst ständig mit.',
    produces: { food: 6 }, cycleSec: 30, autoCollect: true,
    mergeable: true, buildable: true, maxLevel: 3,
    cost: { coins: 100 }, upgradeCost: [{ coins: 250 }, { coins: 750, ore: 30 }], unlockPop: 0,
  },
  garden: {
    name: 'Kräutergarten', icon: '🌿', color: '#4f7f34', kind: 'production', stat: 'INT',
    desc: 'Heilkräuter für das Lazarett. Verletzte Jäger heilen mit Kräutern im Lager dreimal so schnell.',
    produces: { herbs: 6 }, cycleSec: 40,
    mergeable: true, buildable: true, maxLevel: 3,
    cost: { coins: 120 }, upgradeCost: [{ coins: 300 }, { coins: 900, ore: 30 }], unlockPop: 0,
  },
  mine: {
    name: 'Erzmine', icon: '⛏️', color: '#5f636b', kind: 'production', stat: 'STR',
    desc: 'Tief im Fels wird Erz geschlagen – für die Schmiede und jeden Ausbau.',
    produces: { ore: 10 }, cycleSec: 45,
    mergeable: true, buildable: true, maxLevel: 3,
    cost: { coins: 150 }, upgradeCost: [{ coins: 350 }, { coins: 1000 }], unlockPop: 0,
  },
  trade: {
    name: 'Handelsposten', icon: '⚖️', color: '#a8832a', kind: 'production', stat: 'CHA',
    desc: 'Händler aus dem Tal kaufen Felle und Schnitzereien. Bringt Münzen.',
    produces: { coins: 25 }, cycleSec: 40,
    mergeable: true, buildable: true, maxLevel: 3,
    cost: { coins: 200 }, upgradeCost: [{ coins: 400 }, { coins: 1200, ore: 40 }], unlockPop: 0,
  },
  quarters: {
    name: 'Quartiere', icon: '🛏️', color: '#6e5182', kind: 'production', stat: 'CHA',
    desc: 'Mehr Betten für mehr Jäger. Bewohner hier werben neue Jäger an.',
    produces: { recruit: 1 }, cycleSec: 150, popCap: 4,
    mergeable: true, buildable: true, maxLevel: 3,
    cost: { coins: 150 }, upgradeCost: [{ coins: 400 }, { coins: 1200, ore: 40 }], unlockPop: 0,
  },
  storage: {
    name: 'Vorratslager', icon: '📦', color: '#7d6242', kind: 'storage', workersPerModule: 0,
    desc: 'Erhöht, wie viel Proviant, Kräuter, Erz und Tränke das Dorf lagern kann.',
    caps: { food: 150, herbs: 100, ore: 120, potions: 5 },
    mergeable: true, buildable: true, maxLevel: 3,
    cost: { coins: 200 }, upgradeCost: [{ coins: 400 }, { coins: 1100, ore: 40 }], unlockPop: 6,
  },
  infirmary: {
    name: 'Lazarett', icon: '🩹', color: '#2f7f77', kind: 'production', stat: 'INT',
    desc: 'Braut aus Kräutern Heiltränke. Tränke retten Jäger auf der Jagd und heilen Verletzte.',
    produces: { potions: 1 }, consumes: { herbs: 6 }, cycleSec: 60,
    mergeable: true, buildable: true, maxLevel: 3,
    cost: { coins: 400 }, upgradeCost: [{ coins: 700, ore: 20 }, { coins: 1600, ore: 60 }], unlockPop: 7,
  },
  forge: {
    name: 'Schmiede', icon: '🔨', color: '#963524', kind: 'crafting', stat: 'STR',
    desc: 'Schmiedet aus Monster-Materialien Waffen und Rüstungen. Höhere Stufen schalten stärkere Ausrüstung frei.',
    mergeable: true, buildable: true, maxLevel: 3,
    cost: { coins: 500 }, upgradeCost: [{ coins: 900, ore: 60 }, { coins: 2500, ore: 150 }], unlockPop: 7,
  },
  arena: {
    name: 'Kampfgrube', icon: '🥊', color: '#7f3535', kind: 'training', stat: 'STR', trainSec: 150,
    desc: 'Trainiert Stärke.',
    mergeable: true, buildable: true, maxLevel: 3,
    cost: { coins: 400 }, upgradeCost: [{ coins: 800 }, { coins: 2000, ore: 60 }], unlockPop: 9,
  },
  climb: {
    name: 'Kletterwand', icon: '🧗', color: '#47704f', kind: 'training', stat: 'DEX', trainSec: 150,
    desc: 'Trainiert Geschick.',
    mergeable: true, buildable: true, maxLevel: 3,
    cost: { coins: 450 }, upgradeCost: [{ coins: 800 }, { coins: 2000, ore: 60 }], unlockPop: 11,
  },
  trail: {
    name: 'Ausdauerpfad', icon: '🏃', color: '#4f6380', kind: 'training', stat: 'END', trainSec: 150,
    desc: 'Trainiert Ausdauer – mehr Lebenspunkte und Schutz.',
    mergeable: true, buildable: true, maxLevel: 3,
    cost: { coins: 500 }, upgradeCost: [{ coins: 850 }, { coins: 2100, ore: 60 }], unlockPop: 13,
  },
  archive: {
    name: 'Archiv', icon: '📚', color: '#434f80', kind: 'training', stat: 'INT', trainSec: 150,
    desc: 'Trainiert Wissen. Hier wird auch geforscht (Menü → Forschung): ein höheres Archiv forscht schneller und schaltet höhere Stufen frei.',
    mergeable: true, buildable: true, maxLevel: 3,
    cost: { coins: 550 }, upgradeCost: [{ coins: 900 }, { coins: 2200, ore: 60 }], unlockPop: 10,
  },
  tavern: {
    name: 'Taverne', icon: '🍺', color: '#8d6024', kind: 'training', stat: 'CHA', trainSec: 150,
    desc: 'Trainiert Charisma.',
    mergeable: true, buildable: true, maxLevel: 3,
    cost: { coins: 600 }, upgradeCost: [{ coins: 950 }, { coins: 2300, ore: 60 }], unlockPop: 17,
  },
};

// Trophäenhalle wird unten ergänzt (eigener Abschnitt, damit die Liste oben übersichtlich bleibt).
ROOMS.trophy = {
  name: 'Trophäenhalle', icon: '🏆', color: '#7a5a1e', kind: 'hall', workersPerModule: 0,
  desc: 'Hier hängen die Trophäen deiner Jagden. Jede Trophäe macht deine Jäger gegen dieses Monster stärker und bringt mehr Münzen.',
  mergeable: false, buildable: true, maxLevel: 1, unique: true,
  cost: { coins: 800, ore: 60 }, unlockPop: 8,
};

export const BUILDABLE =Object.keys(ROOMS).filter((id) => ROOMS[id].buildable);
