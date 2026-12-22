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

// Chronik-Dekorationen: Abschlussbelohnung je Kapitel (data/chapters.js), nicht käuflich
const CHRONIK = { season: true, reward: 'Chronik', cost: {} };
Object.assign(DECOR, {
  walanker:       { ...CHRONIK, name: 'Walanker', icon: '⚓', x: 10, desc: 'Chronik 1: ein Anker, der einst den Sturmwal hielt.', bonus: { huntCoins: 0.03 } },
  alchemiekessel: { ...CHRONIK, name: 'Alchemiekessel', icon: '⚗️', x: 18, desc: 'Chronik 2: blubbert Tag und Nacht.', bonus: { heal: 0.05 } },
  sonnenaltar:    { ...CHRONIK, name: 'Sonnenaltar', icon: '🔆', x: 42, desc: 'Chronik 3: wird nie kalt.', bonus: { trainSpeed: 0.04 } },
  runenstein:     { ...CHRONIK, name: 'Runenstein', icon: '🪨', x: 50, desc: 'Chronik 4: voller Zeichen aus Krakentinte.', bonus: { upgradeDiscount: 0.04 } },
  sternenportal:  { ...CHRONIK, name: 'Sternenportal', icon: '🌌', x: 62, desc: 'Chronik 5: ein Blick in die Leere.', bonus: { depthCrystals: 0.06 } },
  drachenthron:   { ...CHRONIK, name: 'Drachenthron', icon: '🏛️', x: 82, desc: 'Chronik 6: der Thron der Weltenbrecher-Jäger.', bonus: { production: 0.03 } },
});

// Belohnungs-Dekorationen: Jägerrang 45 und der Marken-Laden des Kopfgeldbretts (nicht mit Münzen käuflich)
Object.assign(DECOR, {
  legendenstatue: { season: true, reward: 'Rang', rewardText: 'Belohnung für Jägerrang 45', cost: {}, name: 'Legendenstatue', icon: '🗽', x: 4, desc: 'Rang 45: Das Dorf ehrt seine Legende – alle arbeiten stolzer.', bonus: { production: 0.05 } },
  kopfgeldtafel: { season: true, reward: 'Marken', rewardText: 'Im Marken-Laden des Kopfgeldbretts', cost: {}, name: 'Kopfgeldtafel', icon: '🎯', x: 98, desc: 'Steckbriefe aller erlegten Bestien – die Gilde zahlt mehr.', bonus: { huntCoins: 0.05 } },
});

// Fest-Dekorationen (data/festivals.js): zehntes Geschenk eines Jahresfests
const fest = (name) => ({ season: true, reward: 'Fest', rewardText: `Zehntes Geschenk: ${name}`, cost: {} });
Object.assign(DECOR, {
  rodelschlitten: { ...fest('Winterfest (20. Dezember bis 6. Januar)'), name: 'Rodelschlitten', icon: '🛷', x: 41, desc: 'Vom Winterfest: Die Kinder rodeln, die Großen arbeiten beschwingt.', bonus: { production: 0.03 } },
  bluetenbogen:   { ...fest('Blütenfest (20. März bis 6. April)'), name: 'Blütenbogen', icon: '💐', x: 70, desc: 'Vom Blütenfest: Wer hindurchgeht, findet unterwegs mehr.', bonus: { exploreFinds: 0.05 } },
  sonnenrad:      { ...fest('Sonnwendfeuer (19. Juni bis 6. Juli)'), name: 'Sonnenrad', icon: '🌞', x: 52, desc: 'Vom Sonnwendfeuer: Es dreht sich, wenn die Jäger heimkommen.', bonus: { huntCoins: 0.04 } },
  ahnenstein:     { ...fest('Ahnennacht (24. Oktober bis 10. November)'), name: 'Ahnenstein', icon: '🪦', x: 92, desc: 'Von der Ahnennacht: Die alten Jäger wachen über das Dorf.', bonus: { vetXp: 0.05, defense: 0.04 } },
});

// Saison-Dekorationen: nicht käuflich, nur als Belohnung der Jagdsaison (Stufe 15, data/huntseasons.js)
const SEASONAL = { season: true, cost: {} };
Object.assign(DECOR, {
  glutschale:    { ...SEASONAL, name: 'Glutschale', icon: '🕯️', x: 6, desc: 'Aus der Glutsaison: wärmt die Schmiede.', bonus: { trainSpeed: 0.03 } },
  eisskulptur:   { ...SEASONAL, name: 'Eisskulptur', icon: '☃️', x: 14, desc: 'Aus der Frostsaison: schmilzt nie.', bonus: { heal: 0.04 } },
  tiefenobelisk: { ...SEASONAL, name: 'Tiefenobelisk', icon: '🔮', x: 34, desc: 'Aus der Saison der Tiefe: summt leise.', bonus: { depthCrystals: 0.05 } },
  mammutknochen: { ...SEASONAL, name: 'Mammutknochen', icon: '🦣', x: 58, desc: 'Aus der Bestiensaison: Beweis großer Jagden.', bonus: { vetChest: 0.05 } },
  basar:         { ...SEASONAL, name: 'Kleiner Basar', icon: '🎪', x: 74, desc: 'Aus der Handelssaison: Händler kommen gern.', bonus: { caravanReward: 0.05 } },
  wachturm:      { ...SEASONAL, name: 'Wachturm', icon: '🗼', x: 96, desc: 'Aus der Wehrsaison: sieht Angreifer früh.', bonus: { defense: 0.06 } },
  riesenamboss:  { ...SEASONAL, name: 'Riesenamboss', icon: '⚒️', x: 26, desc: 'Aus der Schmiedesaison: unverwüstlich.', bonus: { upgradeDiscount: 0.03 } },
  sturmglocke:   { ...SEASONAL, name: 'Sturmglocke', icon: '🪁', x: 88, desc: 'Aus der Sturmsaison: klingt bei Gewitter.', bonus: { huntCoins: 0.03 } },
});
