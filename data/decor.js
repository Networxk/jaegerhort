// Dekorationen: einmal kaufen, stehen sichtbar auf der Dorf-Oberfläche und geben einen kleinen Dauerbonus.
// Neue Dekoration = neuer Eintrag.
//   name, icon, desc   Anzeige
//   cost       Preis (Ressourcen); mats = Materialien
//   bonus      Boni wie in systems/bonuses.js (production, huntCoins, heal, exploreFinds, petFind,
//              defense, traderDiscount, trainSpeed, vetChest …)
//   minRank    nötiger Jägerrang (optional)
//   x          Platz auf der Oberfläche (Prozent von links)

export const DECOR = {
  laterne: { name: 'Laternenkette', icon: '🏮', x: 30, desc: 'Warmes Licht – die Arbeit geht leichter von der Hand.', cost: { coins: 1500 }, bonus: { production: 0.01 } },
  feuer:   { name: 'Lagerfeuer', icon: '🔥', x: 52, desc: 'Abends wird hier geübt und erzählt.', cost: { coins: 2000, food: 200 }, bonus: { trainSpeed: 0.05 } },
  baum:    { name: 'Uralte Eiche', icon: '🌳', x: 92, desc: 'Ein heiliger Baum – Erkunder finden mehr.', cost: { coins: 2500, herbs: 300 }, bonus: { exploreFinds: 0.04 } },
  banner:  { name: 'Dorfbanner', icon: '🚩', x: 78, desc: 'Das Wappen des Dorfs – die Gilde zahlt besser.', cost: { coins: 3000 }, bonus: { huntCoins: 0.04 } },
  zelt:    { name: 'Händlerzelt', icon: '⛺', x: 64, desc: 'Händler bleiben gern – ihre Preise sinken.', cost: { coins: 3500 }, bonus: { traderDiscount: 0.06 } },
  brunnen: { name: 'Heilbrunnen', icon: '⛲', x: 40, desc: 'Klares Quellwasser – Verletzte heilen schneller.', cost: { coins: 4000, ore: 200 }, bonus: { heal: 0.08 } },
  glocke:  { name: 'Alarmglocke', icon: '🔔', x: 22, minRank: 3, desc: 'Bei Überfällen sind alle schneller zur Stelle.', cost: { coins: 4500, ore: 250 }, bonus: { defense: 0.1 } },
  hirsch:  { name: 'Hirschgeweih-Bogen', icon: '🦌', x: 84, minRank: 4, desc: 'Tiere fassen schneller Vertrauen.', cost: { coins: 5000, food: 400 }, bonus: { petFind: 0.25 } },
  statue:  { name: 'Jägerstatue', icon: '🗿', x: 46, minRank: 5, desc: 'Ein Denkmal für die besten Jäger des Dorfs.', cost: { coins: 8000, ore: 500 }, bonus: { production: 0.03 } },
  schaedel: { name: 'Drachenschädel', icon: '💀', x: 70, minRank: 8, desc: 'Der Schädel eines Ältesten – Veteranen lassen öfter Kisten fallen.', cost: { coins: 15000 }, mats: { aeltesten_juwel: 1 }, bonus: { vetChest: 0.15 } },
};
