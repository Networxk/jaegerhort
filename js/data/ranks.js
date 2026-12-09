// Jägerrang des Dorfs: Punkte für alles, was du erreichst; jeder Rang bringt +1 % Ertrag,
// bestimmte Ränge schalten etwas frei. Neue Freischaltung = neuer Eintrag.
//   key   Schlüssel für rankPerk() in systems/rank.js
//   value wird über alle erreichten Einträge mit gleichem Schlüssel aufsummiert

export const RANK_PERKS = [
  { rank: 3, key: 'caravanSlots', value: 1, icon: '🐫', text: '+1 Karawane gleichzeitig' },
  { rank: 5, key: 'roomLevels', value: 1, icon: '⬆️', text: 'Räume bis Stufe 4 ausbaubar' },
  { rank: 6, key: 'gearPlus', value: 5, icon: '🔨', text: 'Ausrüstung bis +10 verbessern' },
  { rank: 7, key: 'partySize', value: 1, icon: '🏹', text: '+1 Platz im Jagdtrupp' },
  { rank: 8, key: 'master', value: 1, icon: '★★', text: 'Meister-Varianten der Monster' },
  { rank: 9, key: 'caravanSlots', value: 1, icon: '🐫', text: '+1 Karawane gleichzeitig' },
  { rank: 10, key: 'roomLevels', value: 1, icon: '⬆️', text: 'Räume bis Stufe 5 ausbaubar' },
  { rank: 12, key: 'exploreParty', value: 1, icon: '🧭', text: '+1 Platz bei Erkundungen' },
  { rank: 15, key: 'caravanSlots', value: 1, icon: '🐫', text: '+1 Karawane gleichzeitig' },
  { rank: 20, key: 'partySize', value: 1, icon: '🏹', text: '+1 Platz im Jagdtrupp' },
];

// Punkte je Tat (Jagden zählen mal Monsterstufe)
export const RANK_POINTS = {
  hunt: 10, vetHunt: 20, masterHunt: 40, exploration: 15, bossWin: 40, built: 5, upgrade: 8,
  researched: 25, crafted: 6, gearUpgrade: 6, incident: 15, trader: 3, caravan: 20, trophy: 30, achievement: 10,
  depthFloor: 6, siegeWave: 10, siegeWon: 40, alpha: 60,
};
