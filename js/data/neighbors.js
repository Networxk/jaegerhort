// Raum-Nachbarschaften: passende Räume direkt nebeneinander (gleiche Ebene) oder übereinander
// arbeiten beide schneller. Neues Paar = neuer Eintrag.
//   rooms   die beiden Raumtypen (data/rooms.js)
//   bonus   Tempo-Bonus für beide (0.1 = +10 %)
//   name    Anzeige

export const NEIGHBORS = [
  { rooms: ['kitchen', 'garden'], bonus: 0.1, name: 'Kräuterküche', icon: '🌿' },
  { rooms: ['infirmary', 'garden'], bonus: 0.1, name: 'Frische Kräuter', icon: '🩹' },
  { rooms: ['mine', 'forge'], bonus: 0.1, name: 'Kurze Wege', icon: '⛏️' },
  { rooms: ['trade', 'storage'], bonus: 0.1, name: 'Lagerhandel', icon: '📦' },
  { rooms: ['quarters', 'tavern'], bonus: 0.1, name: 'Gesellige Runde', icon: '🍺' },
  { rooms: ['arena', 'trail'], bonus: 0.1, name: 'Trainingslager', icon: '🥊' },
  { rooms: ['archive', 'infirmary'], bonus: 0.1, name: 'Heilwissen', icon: '📚' },
  { rooms: ['climb', 'arena'], bonus: 0.1, name: 'Kraft und Geschick', icon: '🧗' },
];

export const NEIGHBOR_MAX = 0.2; // höchstens +20 % pro Raum
