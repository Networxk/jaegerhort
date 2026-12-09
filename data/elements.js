// Elemente für Waffen, Rüstungen und Monster. Neues Element = neuer Eintrag.
//
// Waffen (data/items.js → element): treffen ein Monster, das gegen dieses Element schwach ist,
//   härter (CONFIG.elements.weakMult); widersteht es dem Element, weniger (resistMult).
// Monster (data/monsters.js): element = eigene Angriffsart (und Widerstand), weak = Schwäche.
// Rüstungen (element): schwächen Angriffe von Monstern desselben Elements (armorReduce).

export const ELEMENTS = {
  feuer:  { name: 'Feuer',  icon: '🔥', color: '#ff7a3c' },
  eis:    { name: 'Eis',    icon: '❄️', color: '#7fd0ff' },
  gift:   { name: 'Gift',   icon: '☠️', color: '#a6e05a' },
  donner: { name: 'Donner', icon: '⚡', color: '#ffe066' },
};
