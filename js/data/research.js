// Forschung im Archiv: dauerhafte Verbesserungen in je 3 Stufen. Neues Projekt = neuer Eintrag.
//
// Felder:
//   name, icon, desc   Anzeige
//   bonus     Bonus je Stufe (Schlüssel siehe systems/bonuses.js), z. B. { production: 0.1 } = +10 % je Stufe
//   cost      Kosten für Stufe 1 (wachsen je Stufe mit CONFIG.research.costGrowth)
//   hours     Forschungsdauer für Stufe 1 auf Archiv-Stufe 1 (wächst je Stufe mit timeGrowth)
// Stufe n braucht ein Archiv der Stufe n. Ein höheres Archiv forscht schneller.

export const RESEARCH = {
  vorrat:        { name: 'Vorratshaltung', icon: '📦', desc: 'Alle Lager fassen mehr.', bonus: { storage: 0.2 }, cost: { coins: 600, ore: 40 }, hours: 0.5 },
  ackerbau:      { name: 'Ackerbau', icon: '🌾', desc: 'Alle Produktionsräume liefern mehr.', bonus: { production: 0.1 }, cost: { coins: 900, ore: 60 }, hours: 1 },
  ausbildung:    { name: 'Ausbildung', icon: '🎓', desc: 'Trainingsräume trainieren schneller.', bonus: { trainSpeed: 0.15 }, cost: { coins: 800, herbs: 60 }, hours: 1 },
  jagdkunde:     { name: 'Jagdkunde', icon: '🏹', desc: 'Mehr Münzen und öfter Extrabeute auf der Jagd.', bonus: { huntCoins: 0.1, huntLoot: 0.15 }, cost: { coins: 1200, ore: 80 }, hours: 1.5 },
  heilkunde:     { name: 'Heilkunde', icon: '🩹', desc: 'Heiltränke und Kräuter heilen besser.', bonus: { heal: 0.15 }, cost: { coins: 1000, herbs: 120 }, hours: 1.5 },
  kartografie:   { name: 'Kartografie', icon: '🗺️', desc: 'Erkundungen bringen mehr Funde.', bonus: { exploreFinds: 0.1 }, cost: { coins: 1100, herbs: 80 }, hours: 1.5 },
  tierkunde:     { name: 'Tierkunde', icon: '🐾', desc: 'Begleiter werden stärker und schließen sich öfter an.', bonus: { petPower: 0.1, petFind: 0.3 }, cost: { coins: 1300, food: 200 }, hours: 2 },
  schmiedekunst: { name: 'Schmiedekunst', icon: '🔨', desc: 'Ausrüstung verbessern kostet weniger.', bonus: { upgradeDiscount: 0.1 }, cost: { coins: 1400, ore: 120 }, hours: 2 },
  wehrbau:       { name: 'Wehrbau', icon: '🏰', desc: 'Mehr Schaden gegen Monster, die das Dorf überfallen.', bonus: { defense: 0.15 }, cost: { coins: 1000, ore: 100 }, hours: 1.5 },
};
