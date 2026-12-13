// Karawanen: Vorräte einsetzen, nach einigen Stunden kommt Ware zurück. Neue Route = neuer Eintrag.
//
// Felder:
//   name, icon, desc   Anzeige
//   hours     Dauer in Stunden (läuft auch offline)
//   cost      Vorräte, die mitgegeben werden
//   minTier   ab welcher erlegten Monsterstufe die Route offen ist (optional)
//   rewards   Liste: { kind, … } – coins (min,max; wächst mit dem Fortschritt), chest (id, n),
//             mats (min,max Teile freigeschalteter Monster), rare (n seltene Teile), companion, potions (n),
//             urmats (min,max Teile der Urwesen offener Chronik-Kapitel), elixir (n zufällige Elixiere, ab Alchemie)
// Münzen und Material-Mengen wachsen mit der höchsten erlegten Monsterstufe (CONFIG.caravans).

export const CARAVANS = {
  markt: {
    name: 'Markt im Tal', icon: '🛒', hours: 4,
    desc: 'Proviant und Kräuter gegen Münzen – ein sicheres Geschäft.',
    cost: { food: 200, herbs: 100 },
    rewards: [{ kind: 'coins', min: 500, max: 800 }, { kind: 'potions', n: 2 }],
  },
  erzpass: {
    name: 'Über den Erzpass', icon: '⛰️', hours: 6,
    desc: 'Erz für die Schmieden jenseits der Berge. Zurück kommt Monster-Material und eine Kiste.',
    cost: { food: 250, ore: 200 },
    rewards: [{ kind: 'mats', min: 6, max: 10 }, { kind: 'chest', id: 'jagd', n: 1 }, { kind: 'coins', min: 200, max: 400 }],
  },
  tierpfad: {
    name: 'Tierpfad', icon: '🐾', hours: 6,
    desc: 'Händler aus den Wäldern bringen ein Jungtier mit – sicher.',
    cost: { food: 350, herbs: 150 },
    rewards: [{ kind: 'companion' }, { kind: 'coins', min: 150, max: 300 }],
  },
  gildenstadt: {
    name: 'Gildenstadt', icon: '🏰', hours: 8, minTier: 3,
    desc: 'Die große Jägergilde zahlt gut für Vorräte – mit einer Ältestenkiste.',
    cost: { food: 400, herbs: 200, ore: 200, potions: 3 },
    rewards: [{ kind: 'chest', id: 'aeltesten', n: 1 }, { kind: 'coins', min: 600, max: 1000 }, { kind: 'rare', n: 1 }],
  },
  fernhandel: {
    name: 'Fernhandel', icon: '🐫', hours: 12, minTier: 5,
    desc: 'Eine lange Reise in ferne Länder. Seltene Schätze, wenn sie heil zurückkommt.',
    cost: { food: 600, herbs: 300, ore: 400 },
    rewards: [{ kind: 'chest', id: 'aeltesten', n: 2 }, { kind: 'rare', n: 2 }, { kind: 'mats', min: 8, max: 12 }, { kind: 'coins', min: 1000, max: 1600 }],
  },
  sternenroute: {
    name: 'Sternenroute', icon: '🌠', hours: 16, minTier: 13,
    desc: 'Über die Wolken bis an den Rand der Welt. Bringt Teile der Urwesen, Elixiere und viele Münzen.',
    cost: { food: 1000, herbs: 600, ore: 800, potions: 10 },
    rewards: [{ kind: 'urmats', min: 4, max: 7 }, { kind: 'chest', id: 'aeltesten', n: 3 }, { kind: 'elixir', n: 2 }, { kind: 'rare', n: 3 }, { kind: 'coins', min: 2500, max: 4000 }],
  },
};
