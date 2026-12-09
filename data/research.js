// Forschung im Archiv: dauerhafte Verbesserungen. Neues Projekt = neuer Eintrag.
//
// Felder:
//   name, icon, desc   Anzeige
//   bonus     Bonus je Stufe (Schlüssel siehe systems/bonuses.js), z. B. { production: 0.1 } = +10 % je Stufe
//   cost      Kosten für Stufe 1 (wachsen je Stufe mit costGrowth bzw. CONFIG.research.costGrowth)
//   hours     Forschungsdauer für Stufe 1 auf Archiv-Stufe 1 (wächst je Stufe mit timeGrowth)
//   tier      1 = Grundlagen (Stufe n braucht Archiv n), 2 = Fortgeschritten (braucht Archiv minArchive)
//   maxLevel, costGrowth, timeGrowth, minArchive   optional, sonst Werte aus CONFIG.research
// Ein höheres Archiv forscht schneller.

export const RESEARCH = {
  // ── Grundlagen (je 3 Stufen) ──
  vorrat:        { tier: 1, name: 'Vorratshaltung', icon: '📦', desc: 'Alle Lager fassen mehr.', bonus: { storage: 0.2 }, cost: { coins: 600, ore: 40 }, hours: 1.5 },
  ackerbau:      { tier: 1, name: 'Ackerbau', icon: '🌾', desc: 'Alle Produktionsräume liefern mehr.', bonus: { production: 0.1 }, cost: { coins: 900, ore: 60 }, hours: 3 },
  ausbildung:    { tier: 1, name: 'Ausbildung', icon: '🎓', desc: 'Trainingsräume trainieren schneller.', bonus: { trainSpeed: 0.15 }, cost: { coins: 800, herbs: 60 }, hours: 3 },
  jagdkunde:     { tier: 1, name: 'Jagdkunde', icon: '🏹', desc: 'Mehr Münzen und öfter Extrabeute auf der Jagd.', bonus: { huntCoins: 0.1, huntLoot: 0.15 }, cost: { coins: 1200, ore: 80 }, hours: 4 },
  heilkunde:     { tier: 1, name: 'Heilkunde', icon: '🩹', desc: 'Heiltränke und Kräuter heilen besser.', bonus: { heal: 0.15 }, cost: { coins: 1000, herbs: 120 }, hours: 4 },
  kartografie:   { tier: 1, name: 'Kartografie', icon: '🗺️', desc: 'Erkundungen bringen mehr Funde.', bonus: { exploreFinds: 0.1 }, cost: { coins: 1100, herbs: 80 }, hours: 4 },
  tierkunde:     { tier: 1, name: 'Tierkunde', icon: '🐾', desc: 'Begleiter werden stärker und schließen sich etwas öfter an.', bonus: { petPower: 0.1, petFind: 0.15 }, cost: { coins: 1300, food: 200 }, hours: 5 },
  schmiedekunst: { tier: 1, name: 'Schmiedekunst', icon: '🔨', desc: 'Ausrüstung verbessern kostet weniger.', bonus: { upgradeDiscount: 0.1 }, cost: { coins: 1400, ore: 120 }, hours: 5 },
  wehrbau:       { tier: 1, name: 'Wehrbau', icon: '🏰', desc: 'Mehr Schaden gegen Monster, die das Dorf überfallen.', bonus: { defense: 0.15 }, cost: { coins: 1000, ore: 100 }, hours: 4 },
};

// ── Fortgeschritten: ab Archiv Stufe 3, je 5 Stufen, kleine Schritte, lange Dauer ──
const ADV = { tier: 2, maxLevel: 5, minArchive: 3, costGrowth: 1.6, timeGrowth: 1.5 };
Object.assign(RESEARCH, {
  gewoelbe:      { ...ADV, name: 'Gewölbekeller', icon: '🏛️', desc: 'Tiefe Keller unter dem Dorf: noch mehr Lagerplatz.', bonus: { storage: 0.05 }, cost: { coins: 5000, ore: 400 }, hours: 8 },
  fruchtfolge:   { ...ADV, name: 'Fruchtfolge', icon: '🌱', desc: 'Klügere Abläufe in allen Produktionsräumen.', bonus: { production: 0.03 }, cost: { coins: 7000, herbs: 400 }, hours: 10 },
  drill:         { ...ADV, name: 'Drill', icon: '🥁', desc: 'Strengere Ausbilder: Training geht schneller.', bonus: { trainSpeed: 0.05 }, cost: { coins: 6000, food: 600 }, hours: 9 },
  faehrten:      { ...ADV, name: 'Fährtenlesen', icon: '👣', desc: 'Jäger finden die besten Stücke: mehr Münzen und Beute.', bonus: { huntCoins: 0.04, huntLoot: 0.05 }, cost: { coins: 8000, ore: 500 }, hours: 12 },
  taktik:        { ...ADV, name: 'Trupptaktik', icon: '🎯', desc: 'Eingespielte Trupps treffen härter (Jagd, Tiefe, Belagerung).', bonus: { huntAtk: 0.02 }, cost: { coins: 9000, ore: 600 }, hours: 12 },
  panzerkunde:   { ...ADV, name: 'Panzerkunde', icon: '🛡️', desc: 'Bessere Polster und Schnallen: mehr Schutz im Kampf.', bonus: { huntDef: 0.03 }, cost: { coins: 9000, ore: 600 }, hours: 12 },
  feldmedizin:   { ...ADV, name: 'Feldmedizin', icon: '⚕️', desc: 'Verbände und Tränke wirken stärker.', bonus: { heal: 0.05 }, cost: { coins: 7000, herbs: 500 }, hours: 10 },
  belagerung:    { ...ADV, name: 'Belagerungskunst', icon: '🏯', desc: 'Stärkeres Tor und mehr Schaden bei Belagerungen und Überfällen.', bonus: { defense: 0.05, siegeGate: 0.1 }, cost: { coins: 8000, ore: 700 }, hours: 12 },
  tiefenkunde:   { ...ADV, name: 'Tiefenkunde', icon: '🕳️', desc: 'Wer die Grollende Tiefe kennt, bringt mehr Kristalle heraus.', bonus: { depthCrystals: 0.08 }, cost: { coins: 10000, ore: 800 }, hours: 14 },
  handelsnetz:   { ...ADV, name: 'Handelsnetz', icon: '🐪', desc: 'Karawanen bringen mehr zurück.', bonus: { caravanReward: 0.06 }, cost: { coins: 8000, food: 800 }, hours: 12 },
  bestienkunde:  { ...ADV, name: 'Bestienkunde', icon: '📕', desc: 'Schwachstellen der Bosse kennen: mehr Schaden im selbst gesteuerten Bosskampf.', bonus: { bossDmg: 0.05 }, cost: { coins: 9000, ore: 600 }, hours: 12 },
});
