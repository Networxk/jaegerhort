// Runen (ab Chronik-Kapitel 4): eine Rune je Ausrüstungsteil, drei Grade. Neue Rune = neuer Eintrag.
//   key   welcher Wert: atk (Angriff), def (Schutz), hp (Leben), loot (Chance auf Extrabeute)
//   per   Bonus je Grad (Grad 3 = dreifach)

export const RUNES = {
  kraft:  { name: 'Kraftrune', icon: '🔴', key: 'atk', per: 0.05, desc: 'mehr Angriff' },
  schutz: { name: 'Schutzrune', icon: '🔵', key: 'def', per: 0.05, desc: 'mehr Schutz' },
  leben:  { name: 'Lebensrune', icon: '🟢', key: 'hp', per: 0.06, desc: 'mehr Leben' },
  glueck: { name: 'Glücksrune', icon: '🟡', key: 'loot', per: 0.05, desc: 'öfter Extrabeute' },
};
export const RUNE_GRADES = 3; // Grad IV zusätzlich mit der Runenschmiede Stufe 3
export const RUNE_CHAPTER = 4;

// Kosten für Grad g (Teile des Eiskraken + Tiefenkristalle)
export const runeCost = (g) => ({
  cost: { coins: 3000 * g },
  mats: { krakententakel: 2 * g, eistinte: g, tiefenkristall: 4 * g, ...(g >= 3 ? { tiefseeperle: g >= 4 ? 3 : 1 } : {}), ...(g >= 4 ? { nichtsherz: 1 } : {}) },
});
