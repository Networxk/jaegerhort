// Dorfwunder: Großprojekte, eins je Chronik-Kapitel. Bauen dauert Tage (läuft offline weiter), immer nur eins
// gleichzeitig. Kosten vor allem Münzen und Teile der Urwesen; dafür gibt es dauerhafte Boni (systems/bonuses.js).
// Neues Wunder = neuer Eintrag.
//   chapter   ab welchem Chronik-Kapitel baubar
//   hours     Bauzeit
//   cost      Ressourcen (Lagergrenzen beachten), mats: Materialien
//   bonus     Dauer-Boni (Schlüssel wie in systems/bonuses.js)
//   x         Lage am Himmel über dem Dorf (Prozent)

export const WONDERS = {
  wolkenwarte: {
    name: 'Wolkenwarte', icon: '🌩️', chapter: 1, hours: 36, x: 12,
    desc: 'Ein Turm bis in die Wolken. Die Späher sehen jede Beute schon von Weitem.',
    cost: { coins: 150000, ore: 800 }, mats: { wolkenhaut: 25, sturmbarte: 12, donnerperle: 4 },
    bonus: { huntAtk: 0.05, huntCoins: 0.1 },
  },
  bluetenbrunnen: {
    name: 'Blütenbrunnen', icon: '⛲', chapter: 2, hours: 48, x: 30,
    desc: 'Gereinigtes Wasser der Faulblüte. Heilt Wunden und lässt die Felder wuchern.',
    cost: { coins: 220000, herbs: 800 }, mats: { rankenfaser: 25, giftsporen: 12, bluetenherz: 4 },
    bonus: { heal: 0.5, production: 0.15 },
  },
  sonnenesse: {
    name: 'Sonnenesse', icon: '🔆', chapter: 3, hours: 60, x: 48,
    desc: 'Eine Esse, die mit Phönixfeuer brennt. Verbessern wird billiger, Bosse fallen schneller.',
    cost: { coins: 300000, ore: 1000 }, mats: { sonnenfeder: 25, glutkralle: 12, phoenixasche: 4 },
    bonus: { upgradeDiscount: 0.15, bossDmg: 0.15 },
  },
  eisbibliothek: {
    name: 'Eisbibliothek', icon: '📘', chapter: 4, hours: 72, x: 64,
    desc: 'Das Wissen der Tiefsee, in Eis gebunden. Jäger lernen schneller, Beute fällt reicher aus.',
    cost: { coins: 380000, ore: 1000, herbs: 600 }, mats: { krakententakel: 25, eistinte: 12, tiefseeperle: 4 },
    bonus: { vetXp: 0.25, trainSpeed: 0.25, huntLoot: 0.05 },
  },
  leerentor: {
    name: 'Leerentor', icon: '🌀', chapter: 5, hours: 84, x: 80,
    desc: 'Ein gezähmter Riss ins Nichts. Die Tiefe gibt mehr Kristalle her, die Jäger halten mehr aus.',
    cost: { coins: 460000, ore: 1000 }, mats: { leerenschuppe: 25, schattenauge: 12, nichtsherz: 4 },
    bonus: { depthCrystals: 0.3, huntDef: 0.06 },
  },
  weltenherz: {
    name: 'Weltenherz', icon: '💠', chapter: 6, hours: 96, x: 92,
    desc: 'Das gebändigte Herz des Weltenbrechers schlägt unter dem Dorf. Alles wird stärker.',
    cost: { coins: 600000, ore: 1000, food: 1000 }, mats: { sternenschuppe: 25, kometenhorn: 12, weltenkern: 4 },
    bonus: { huntAtk: 0.05, huntDef: 0.05, production: 0.15, caravanReward: 0.25 },
  },
};
