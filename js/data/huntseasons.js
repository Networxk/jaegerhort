// Jagdsaisons: Jeder Kalendermonat ist eine Saison mit eigenem Thema. Was im Thema liegt, zählt doppelt.
// Neue Saison = neuer Eintrag + in SEASON_ROTATION.
//   name, icon, desc   Anzeige
//   double             was doppelt zählt: elements (Monster-Elemente) und/oder Punkte-Arten (siehe POINTS)
//   decor              Saison-Dekoration (data/decor.js), Belohnung auf Saisonstufe 15

export const HUNT_SEASONS = {
  glut:     { name: 'Glutsaison', icon: '🔥', desc: 'Feuer-Monster zählen doppelt.', double: { elements: ['feuer'] }, decor: 'glutschale' },
  frost:    { name: 'Frostsaison', icon: '❄️', desc: 'Eis-Monster zählen doppelt.', double: { elements: ['eis'] }, decor: 'eisskulptur' },
  tiefe:    { name: 'Saison der Tiefe', icon: '🕳️', desc: 'Ebenen der Grollenden Tiefe zählen doppelt.', double: { kinds: ['depthFloors'] }, decor: 'tiefenobelisk' },
  bestien:  { name: 'Bestiensaison', icon: '🐾', desc: 'Veteranen, Meister und Wandernde Bestien zählen doppelt.', double: { kinds: ['vetHunts', 'masterHunts', 'alphaKills'] }, decor: 'mammutknochen' },
  handel:   { name: 'Handelssaison', icon: '🐫', desc: 'Karawanen und Erkundungen zählen doppelt.', double: { kinds: ['caravans', 'explorations'] }, decor: 'basar' },
  wehr:     { name: 'Wehrsaison', icon: '🏯', desc: 'Belagerungswellen und abgewehrte Überfälle zählen doppelt.', double: { kinds: ['siegeWaves', 'incidentsWon'] }, decor: 'wachturm' },
  schmiede: { name: 'Schmiedesaison', icon: '⚒️', desc: 'Schmieden, Verbessern und Forschung zählen doppelt.', double: { kinds: ['crafted', 'gearUpgrades', 'researched'] }, decor: 'riesenamboss' },
  sturm:    { name: 'Sturmsaison', icon: '⚡', desc: 'Donner- und Gift-Monster zählen doppelt.', double: { elements: ['donner', 'gift'] }, decor: 'sturmglocke' },
};
export const SEASON_ROTATION = ['glut', 'tiefe', 'frost', 'bestien', 'handel', 'sturm', 'wehr', 'schmiede'];

// Saisonpunkte je Tat (Jagden mal Monsterstufe). Gezählt wird über die Statistik – nichts muss extra mitlaufen.
export const POINTS = {
  hunts: 10, vetHunts: 10, masterHunts: 20, alphaKills: 250, depthFloors: 15, siegeWaves: 30, incidentsWon: 20,
  caravans: 40, explorations: 20, researched: 60, crafted: 20, gearUpgrades: 15, bossWins: 50,
};
