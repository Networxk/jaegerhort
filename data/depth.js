// Grollende Tiefe: Wochenregeln und Wochen-Belohnungen. Neue Regel = neuer Eintrag + in DEPTH_ROTATION.
//
// Regel-Felder (alle optional):
//   hp, atk          Faktoren auf die Monster
//   coins, crystals  Faktoren auf die Belohnungen
//   element          Waffen dieses Elements +30 % Schaden, alle anderen −10 %
//   noPotions        keine Heiltränke erlaubt
//   maxParty         höchstens so viele Jäger

export const DEPTH_RULES = {
  zaeh:   { name: 'Zähe Brut', icon: '🪨', desc: 'Monster haben +30 % Leben – dafür +40 % Kristalle.', hp: 1.3, crystals: 1.4 },
  wut:    { name: 'Blutrausch', icon: '🩸', desc: 'Monster schlagen 25 % härter zu – dafür +40 % Münzen.', atk: 1.25, coins: 1.4 },
  feuer:  { name: 'Feuerwoche', icon: '🔥', desc: 'Feuerwaffen treffen 30 % härter, alle anderen 10 % schwächer.', element: 'feuer' },
  eis:    { name: 'Frostwoche', icon: '❄️', desc: 'Eiswaffen treffen 30 % härter, alle anderen 10 % schwächer.', element: 'eis' },
  gift:   { name: 'Giftwoche', icon: '☠️', desc: 'Giftwaffen treffen 30 % härter, alle anderen 10 % schwächer.', element: 'gift' },
  donner: { name: 'Sturmwoche', icon: '⚡', desc: 'Donnerwaffen treffen 30 % härter, alle anderen 10 % schwächer.', element: 'donner' },
  karg:   { name: 'Karge Tiefe', icon: '🏜️', desc: 'Keine Heiltränke erlaubt – dafür +50 % Kristalle.', noPotions: true, crystals: 1.5 },
  klein:  { name: 'Kleiner Trupp', icon: '👥', desc: 'Höchstens 2 Jäger – dafür +50 % Münzen und Kristalle.', maxParty: 2, coins: 1.5, crystals: 1.5 },
  gold:   { name: 'Goldader', icon: '💰', desc: 'Doppelte Münzen in der Tiefe.', coins: 2 },
};

// Reihenfolge der Wochen (jede Woche ab Montag die nächste Regel)
export const DEPTH_ROTATION = ['zaeh', 'feuer', 'wut', 'karg', 'eis', 'klein', 'gift', 'gold', 'donner'];

// Wochen-Belohnungen für die erreichte Ebene (einmal pro Woche abholbar). Format wie Ereignis-Effekte.
export const DEPTH_WEEKLY = {
  5: { resources: { coins: 1500, potions: 3 } },
  10: { chests: { jagd: 2 }, mats: { tiefenkristall: 5 } },
  15: { chests: { aeltesten: 1 }, mats: { tiefenkristall: 8 } },
  20: { chests: { aeltesten: 2 }, mats: { tiefenkristall: 12 } },
  25: { chests: { aeltesten: 2 }, mats: { tiefenkristall: 18 } },
  30: { chests: { aeltesten: 3 }, mats: { tiefenkristall: 25 } },
};
