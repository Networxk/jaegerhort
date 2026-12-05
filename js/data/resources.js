// Ressourcen und Jäger-Werte. Neue Ressource: hier eintragen und in CONFIG.baseCaps ein Lagerlimit setzen.

export const RESOURCES = {
  coins:   { name: 'Münzen',     icon: '🪙' },
  food:    { name: 'Proviant',   icon: '🍖' },
  herbs:   { name: 'Kräuter',    icon: '🌿' },
  ore:     { name: 'Erz',        icon: '🪨' },
  potions: { name: 'Heiltränke', icon: '🧪' },
};
export const RESOURCE_ORDER = ['coins', 'food', 'herbs', 'ore', 'potions'];

export const STATS = {
  STR: { name: 'Stärke',   short: 'STÄ', icon: '💪' },
  DEX: { name: 'Geschick', short: 'GES', icon: '🎯' },
  END: { name: 'Ausdauer', short: 'AUS', icon: '🛡️' },
  INT: { name: 'Wissen',   short: 'WIS', icon: '📜' },
  CHA: { name: 'Charisma', short: 'CHA', icon: '🗣️' },
};
export const STAT_ORDER = ['STR', 'DEX', 'END', 'INT', 'CHA'];
