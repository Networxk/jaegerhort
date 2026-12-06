// Erfolge: dauerhafte Ziele mit Belohnung. Neuer Erfolg = neuer Eintrag (Stufen = mehrere Einträge).
//
// Felder: id, icon, title, text, type (Zähler aus systems/quests.js → QUEST_TYPES oder
// ACHIEVEMENT_TYPES in systems/achievements.js), target (je nach Typ), amount, reward (wie bei Aufträgen)
// tier: 1 Bronze, 2 Silber, 3 Gold (nur Anzeige)

const tiers = (base, steps) => steps.map(([amount, reward], i) => ({
  ...base, id: `${base.id}_${i + 1}`, title: `${base.title} ${['I', 'II', 'III'][i]}`,
  text: base.text(amount), amount, reward, tier: i + 1,
}));

export const ACHIEVEMENTS = [
  ...tiers({ id: 'food', icon: '🍖', title: 'Vorratsmeister', type: 'collect', target: 'food', text: (n) => `Sammle insgesamt ${n} Proviant.` },
    [[500, { resources: { coins: 150 } }], [5000, { resources: { coins: 600 } }], [25000, { chests: { aeltesten: 1 } }]]),
  ...tiers({ id: 'coins', icon: '🪙', title: 'Kaufmann', type: 'collect', target: 'coins', text: (n) => `Nimm insgesamt ${n} Münzen im Handelsposten ein.` },
    [[2000, { resources: { ore: 60 } }], [20000, { chests: { jagd: 2 } }], [100000, { chests: { aeltesten: 1 } }]]),
  ...tiers({ id: 'hunts', icon: '🏹', title: 'Jäger', type: 'hunt', target: 'any', text: (n) => `Schließe ${n} Jagden erfolgreich ab.` },
    [[5, { resources: { coins: 200, potions: 2 } }], [25, { chests: { jagd: 1 } }], [100, { chests: { aeltesten: 2 } }]]),
  ...tiers({ id: 'species', icon: '📖', title: 'Monsterkundler', type: 'species', text: (n) => `Erlege ${n} verschiedene Monsterarten.` },
    [[3, { resources: { coins: 300 } }], [6, { chests: { jagd: 2 } }], [8, { chests: { aeltesten: 1 } }]]),
  ...tiers({ id: 'veteran', icon: '★', title: 'Veteranenjäger', type: 'vetHunts', text: (n) => `Erlege ${n} Veteranen-Monster.` },
    [[1, { resources: { coins: 400, potions: 3 } }], [10, { chests: { aeltesten: 1 } }], [30, { chests: { aeltesten: 2 } }]]),
  { id: 'dragon', icon: '🐲', title: 'Drachentöter', text: 'Erlege den Himmelsfürsten.', type: 'hunt', target: 'himmelsfuerst', amount: 1, reward: { chests: { aeltesten: 3 } }, tier: 3 },
  ...tiers({ id: 'explore', icon: '🧭', title: 'Entdecker', type: 'explore', text: (n) => `Schließe ${n} Erkundungen ab.` },
    [[5, { resources: { coins: 250 } }], [20, { chests: { jagd: 2 } }], [50, { chests: { aeltesten: 1 } }]]),
  ...tiers({ id: 'pets', icon: '🐾', title: 'Tierfreund', type: 'companions', text: (n) => `Besitze ${n} Tierbegleiter.` },
    [[1, { resources: { coins: 150 } }], [4, { resources: { coins: 500, potions: 3 } }], [7, { chests: { aeltesten: 1 } }]]),
  ...tiers({ id: 'petlevel', icon: '💞', title: 'Bester Freund', type: 'petLevel', text: (n) => `Bringe einen Begleiter auf Stufe ${n}.` },
    [[3, { resources: { coins: 200 } }], [6, { chests: { jagd: 1 } }], [10, { chests: { aeltesten: 1 } }]]),
  ...tiers({ id: 'pop', icon: '👥', title: 'Dorfgründer', type: 'population', text: (n) => `Erreiche ${n} Einwohner.` },
    [[10, { resources: { coins: 300 } }], [20, { chests: { jagd: 1 } }], [30, { chests: { aeltesten: 1 } }]]),
  ...tiers({ id: 'floors', icon: '⛏️', title: 'Tiefgräber', type: 'floors', text: (n) => `Grabe dein Dorf auf ${n} Ebenen aus.` },
    [[5, { resources: { coins: 300 } }], [8, { resources: { coins: 1000 } }], [12, { chests: { aeltesten: 1 } }]]),
  ...tiers({ id: 'craft', icon: '🔨', title: 'Meisterschmied', type: 'craft', text: (n) => `Stelle ${n} Ausrüstungsteile her.` },
    [[3, { resources: { ore: 60 } }], [10, { chests: { jagd: 1 } }], [25, { chests: { aeltesten: 1 } }]]),
  ...tiers({ id: 'forgeplus', icon: '✨', title: 'Feinschmied', type: 'maxPlus', text: (n) => `Verbessere ein Ausrüstungsteil auf +${n}.` },
    [[1, { resources: { ore: 50 } }], [3, { chests: { jagd: 1 } }], [5, { chests: { aeltesten: 1 } }]]),
  ...tiers({ id: 'trader', icon: '🛒', title: 'Stammkunde', type: 'traderBought', text: (n) => `Kaufe ${n}-mal beim fahrenden Händler.` },
    [[3, { resources: { coins: 200 } }], [15, { chests: { jagd: 1 } }], [40, { chests: { aeltesten: 1 } }]]),
  ...tiers({ id: 'trophies', icon: '🏆', title: 'Trophäensammler', type: 'trophies', text: (n) => `Sammle ${n} Trophäen.` },
    [[4, { resources: { coins: 400 } }], [14, { chests: { jagd: 2 } }], [32, { chests: { aeltesten: 2 } }]]),
  ...tiers({ id: 'boss', icon: '⚔️', title: 'Bossbezwinger', type: 'bossWins', text: (n) => `Gewinne ${n} selbst gesteuerte Bosskämpfe.` },
    [[1, { resources: { coins: 300, potions: 3 } }], [5, { chests: { jagd: 2 } }], [15, { chests: { aeltesten: 1 } }]]),
  ...tiers({ id: 'research', icon: '📚', title: 'Gelehrter', type: 'researched', text: (n) => `Schließe ${n} Forschungen ab.` },
    [[1, { resources: { coins: 300 } }], [6, { chests: { jagd: 2 } }], [18, { chests: { aeltesten: 2 } }]]),
  ...tiers({ id: 'specs', icon: '✨', title: 'Meisterschaft', type: 'specs', text: (n) => `Spezialisiere ${n} Jäger.` },
    [[1, { resources: { coins: 300 } }], [4, { chests: { jagd: 1 } }], [10, { chests: { aeltesten: 1 } }]]),
  ...tiers({ id: 'defend', icon: '🛡️', title: 'Bollwerk', type: 'defend', text: (n) => `Wehre ${n} Überfälle ab.` },
    [[3, { resources: { coins: 250, potions: 2 } }], [10, { chests: { jagd: 1 } }], [25, { chests: { aeltesten: 1 } }]]),
  ...tiers({ id: 'train', icon: '💪', title: 'Ausbilder', type: 'train', text: (n) => `Trainiere ${n} Wertpunkte.` },
    [[5, { resources: { coins: 200 } }], [20, { chests: { jagd: 1 } }], [60, { chests: { aeltesten: 1 } }]]),
  ...tiers({ id: 'level', icon: '⭐', title: 'Held', type: 'maxLevel', text: (n) => `Bringe einen Jäger auf Stufe ${n}.` },
    [[5, { resources: { coins: 200 } }], [15, { chests: { jagd: 1 } }], [30, { chests: { aeltesten: 1 } }]]),
  ...tiers({ id: 'chests', icon: '🎁', title: 'Schatzsucher', type: 'chestsOpened', text: (n) => `Öffne ${n} Kisten.` },
    [[5, { resources: { coins: 200 } }], [25, { chests: { jagd: 1 } }], [75, { chests: { aeltesten: 1 } }]]),
  ...tiers({ id: 'streak', icon: '📅', title: 'Treue Seele', type: 'bestStreak', text: (n) => `Komm ${n} Tage in Folge ins Dorf.` },
    [[3, { resources: { coins: 200 } }], [7, { chests: { jagd: 1 } }], [30, { chests: { aeltesten: 2 } }]]),
];
