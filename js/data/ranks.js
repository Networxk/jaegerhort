// Jägerrang des Dorfs: Punkte für alles, was du erreichst; jeder Rang bringt +1 % Ertrag,
// bestimmte Ränge schalten etwas frei. Neue Freischaltung = neuer Eintrag.
//   key   Schlüssel für rankPerk() in systems/rank.js
//   value wird über alle erreichten Einträge mit gleichem Schlüssel aufsummiert
//   reward einmalige Belohnung beim Erreichen (Format wie Auftragsbelohnungen)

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
  // ── Legendenränge (21–50) ──
  { rank: 21, key: 'rankChest', value: 1, icon: '💎', text: 'Ab jetzt bringt jeder Rangaufstieg eine Ältestenkiste' },
  { rank: 22, key: 'bountySlots', value: 1, icon: '🎯', text: '+1 Kopfgeld gleichzeitig' },
  { rank: 23, key: 'squads', value: 1, icon: '🚩', text: '+1 gespeicherter Trupp' },
  { rank: 25, key: 'legend', value: 1, icon: '★★★', text: 'Legendäre Monster ★★★ (nach 5 Meister-Erlegungen)' },
  { rank: 26, key: 'maxLevel', value: 10, icon: '⭐', text: 'Jäger bis Stufe 90' },
  { rank: 28, key: 'caravanSlots', value: 1, icon: '🐫', text: '+1 Karawane gleichzeitig' },
  { rank: 30, key: 'gearPlus', value: 2, icon: '🔨', text: 'Ausrüstung bis +12 (mit Legendensplittern)' },
  { rank: 32, key: 'arenaTickets', value: 1, icon: '🏟️', text: '+1 Arena-Ticket pro Tag' },
  { rank: 34, key: 'maxLevel', value: 10, icon: '⭐', text: 'Jäger bis Stufe 100' },
  { rank: 35, key: 'goldloewe', value: 1, icon: '🦁', text: 'Mythischer Begleiter: der Goldlöwe', reward: { companions: { goldloewe: 1 } } },
  { rank: 37, key: 'squads', value: 1, icon: '🚩', text: '+1 gespeicherter Trupp' },
  { rank: 38, key: 'exploreParty', value: 1, icon: '🧭', text: '+1 Platz bei Erkundungen' },
  { rank: 40, key: 'gearPlus', value: 3, icon: '🔨', text: 'Ausrüstung bis +15' },
  { rank: 42, key: 'bountySlots', value: 1, icon: '🎯', text: '+1 Kopfgeld gleichzeitig' },
  { rank: 45, key: 'legendStatue', value: 1, icon: '🗽', text: 'Deko: Legendenstatue (+5 % Ertrag)', reward: { decor: 'legendenstatue' } },
  { rank: 48, key: 'arenaTickets', value: 1, icon: '🏟️', text: '+1 Arena-Ticket pro Tag' },
  { rank: 50, key: 'livingLegend', value: 1, icon: '👑', text: 'Lebende Legende: +10 % Jagd-Münzen und Ertrag' },
];

// Titel je Rangband (ab Rang from)
export const RANK_TITLES = [
  { from: 1, name: 'Lehrling', cls: 'r-bronze' },
  { from: 5, name: 'Fährtenleser', cls: 'r-bronze' },
  { from: 10, name: 'Jäger', cls: 'r-silver' },
  { from: 15, name: 'Meisterjäger', cls: 'r-silver' },
  { from: 20, name: 'Großjäger', cls: 'r-gold' },
  { from: 25, name: 'Bestienbändiger', cls: 'r-gold' },
  { from: 30, name: 'Drachenjäger', cls: 'r-ruby' },
  { from: 35, name: 'Sternenjäger', cls: 'r-ruby' },
  { from: 40, name: 'Mythenjäger', cls: 'r-myth' },
  { from: 45, name: 'Legende', cls: 'r-myth' },
  { from: 50, name: 'Lebende Legende', cls: 'r-legend' },
];

// Punkte je Tat (Jagden zählen mal Monsterstufe)
export const RANK_POINTS = {
  hunt: 10, vetHunt: 20, masterHunt: 40, legendHunt: 80, exploration: 15, bossWin: 40, built: 5, upgrade: 8,
  researched: 25, crafted: 6, gearUpgrade: 6, incident: 15, trader: 3, caravan: 20, trophy: 30, achievement: 10,
  depthFloor: 6, siegeWave: 10, siegeWon: 40, alpha: 60, bounty: 60, arenaRound: 25,
};
