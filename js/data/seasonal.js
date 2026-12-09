// Zeitlich begrenzte Ereignisse. Sie wechseln nach dem echten Kalender (für alle Spieler gleich).
//
// Felder:
//   name, icon, desc   Anzeige
//   bonus     Boni, solange das Ereignis läuft (Schlüssel siehe systems/bonuses.js)
//   goal      Ereignis-Ziel: type (Zähler aus QUEST_TYPES bzw. ACHIEVEMENT_TYPES), target, amount, text, reward
//
// SEASON_CYCLE: Ablauf über 10 Tage (null = kein Ereignis). BLOOD_MOON_EVERY: alle n Tage Blutmond.

export const SEASONAL = {
  grossjagd: {
    name: 'Großjagd', icon: '🎯',
    desc: 'Die Jägergilde zahlt Prämien: +50 % Münzen und eine Extrabeute bei jeder erfolgreichen Jagd.',
    bonus: { huntCoins: 0.5, huntLootRolls: 1 },
    goal: { type: 'hunt', target: 'any', amount: 5, text: 'Schließe 5 Jagden erfolgreich ab.', reward: { chests: { jagd: 1 }, resources: { coins: 400 } } },
  },
  erntefest: {
    name: 'Erntefest', icon: '🌾',
    desc: 'Das ganze Dorf feiert: +40 % Ertrag in allen Produktionsräumen.',
    bonus: { production: 0.4 },
    goal: { type: 'collect', target: 'herbs', amount: 250, text: 'Sammle 250 Kräuter.', reward: { resources: { coins: 500, potions: 3 } } },
  },
  haendlerfest: {
    name: 'Händlerfest', icon: '🎪',
    desc: 'Ein ganzer Händlerzug macht Halt: 3 Waren mehr, alles 25 % günstiger.',
    bonus: { traderExtra: 3, traderDiscount: 0.25 },
    goal: { type: 'traderBought', amount: 3, text: 'Kaufe 3-mal beim Händler.', reward: { chests: { jagd: 2 } } },
  },
  nebelzeit: {
    name: 'Nebelzeit', icon: '🌫️',
    desc: 'Dichter Nebel lockt Seltenes hervor: Erkundungen finden 50 % mehr, Jungtiere zeigen sich dreimal so oft.',
    bonus: { exploreFinds: 0.5, petFind: 1 },
    goal: { type: 'explore', amount: 2, text: 'Schließe 2 Erkundungen ab.', reward: { chests: { jagd: 1 }, resources: { herbs: 100 } } },
  },
  blutmond: {
    name: 'Blutmond', icon: '🌕',
    desc: 'Die Monster sind rastlos: Veteranen geben 50 % mehr Erfahrung und doppelt so oft Kisten. Überfälle kommen häufiger.',
    bonus: { vetChest: 1, vetXp: 0.5, incidentRate: 0.6 },
    goal: { type: 'vetHunts', amount: 2, text: 'Erlege 2 Veteranen-Monster.', reward: { chests: { aeltesten: 1 } } },
  },
};

export const SEASON_CYCLE = ['grossjagd', 'grossjagd', null, 'erntefest', 'erntefest', null, 'haendlerfest', 'nebelzeit', 'nebelzeit', null];
export const BLOOD_MOON_EVERY = 14;
