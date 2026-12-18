// Kopfgeldbrett: Vertragsarten und Marken-Laden. Logik in systems/bounties.js.
//
// BOUNTY_KINDS: Vertragsarten. w = Gewicht beim Ziehen, marks = Lohn in Jagdmarken.
//   text(c, m)  Beschreibung (c = Vertrag, m = Zielmonster oder null)
// BOUNTY_SHOP: was es für Jagdmarken gibt. give im Format der Auftragsbelohnungen
//   (resources, chests, mats, companions, decor) oder elixir: Anzahl zufälliger Elixiere. once = nur einmal.

const VARIANT = { vet: '★ Veteran', master: '★★ Meister', legend: '★★★ Legende' };

export const BOUNTY_KINDS = {
  hunt: { icon: '🏹', w: 5, marks: 1, text: (c, m) => `Erlege ${c.n}× ${m.icon} ${m.name}.` },
  variant: { icon: '★', w: 4, marks: 2, text: (c, m) => `Erlege ${m.icon} ${m.name} als ${VARIANT[c.variant]}${c.n > 1 ? ` (${c.n}×)` : ''}.` },
  small: { icon: '🗡️', w: 3, marks: 2, text: (c, m) => `Erlege ${m.icon} ${m.name} mit höchstens ${c.maxParty} Jägern.` },
  nopotion: { icon: '🚱', w: 3, marks: 2, text: (c, m) => `Erlege ${m.icon} ${m.name}, ohne einen Heiltrank zu trinken.` },
  boss: { icon: '⚔️', w: 2, marks: 3, text: (c, m) => `Besiege ${m.icon} ${m.name} (ab ★ Veteran) selbst im Bosskampf mit Wertung A oder S.` },
  night: { icon: '🌙', w: 1, marks: 2, text: (c, m) => `Erlege ${m.icon} ${m.name} bei Nacht (Jagd zwischen 21 und 5 Uhr starten).` },
  depth: { icon: '🕳️', w: 2, marks: 2, text: (c) => `Schaffe ${c.n} Ebenen in der Grollenden Tiefe.` },
  arena: { icon: '🏟️', w: 2, marks: 2, text: (c) => `Erreiche in einem Arena-Lauf Runde ${c.n}.` },
  defend: { icon: '🛡️', w: 1, marks: 1, text: (c) => `Wehre ${c.n} Überfall${c.n > 1 ? 'e' : ''} auf das Dorf ab.` },
};

// Wochen-Kopfgeld: eins pro Woche (ab Montag), größer und lohnender
export const WEEKLY_KINDS = {
  weeklyLegend: { icon: '★★★', marks: 14, chests: 3, text: (w) => `Erlege ${w.n} legendäre Monster ★★★.` },
  weeklyMaster: { icon: '★★', marks: 12, chests: 2, text: (w) => `Erlege ${w.n} Meister-Monster ★★ ab Stufe ${w.minTier}.` },
  weeklyTier: { icon: '🏹', marks: 10, chests: 2, text: (w) => `Erlege ${w.n} Monster ab Stufe ${w.minTier}.` },
};

export const BOUNTY_SHOP = [
  { id: 'jagdkiste', icon: '🎁', name: 'Jagdkiste', price: 2, give: { chests: { jagd: 1 } } },
  { id: 'elixier', icon: '⚗️', name: 'Zufälliges Elixier', price: 3, give: { elixir: 1 }, needs: 'elixirs' },
  { id: 'kristalle', icon: '🔹', name: '5 Tiefenkristalle', price: 4, give: { mats: { tiefenkristall: 5 } } },
  { id: 'aeltesten', icon: '💎', name: 'Ältestenkiste', price: 6, give: { chests: { aeltesten: 1 } } },
  { id: 'splitter', icon: '🌠', name: 'Legendensplitter', price: 8, give: { mats: { legendensplitter: 1 } } },
  { id: 'alphaklaue', icon: '🐾', name: 'Alpha-Klaue', price: 10, give: { mats: { alphaklaue: 1 } } },
  { id: 'sternenstahl', icon: '✴️', name: 'Sternenstahl', price: 14, give: { mats: { sternenstahl: 1 } } },
  { id: 'bestienherz', icon: '❤️‍🔥', name: 'Bestienherz', price: 25, give: { mats: { bestienherz: 1 } } },
  { id: 'kopfgeldtafel', icon: '🎯', name: 'Deko: Kopfgeldtafel', sub: '+5 % Jagd-Münzen', price: 40, once: true, give: { decor: 'kopfgeldtafel' } },
  { id: 'schattenrabe', icon: '🐦‍⬛', name: 'Schattenrabe', sub: 'Legendärer Begleiter – nur hier', price: 60, once: true, give: { companions: { schattenrabe: 1 } } },
];
