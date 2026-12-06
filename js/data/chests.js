// Beutekisten: Belohnung aus Login-Bonus und Tagesmissionen. Neue Kiste = neuer Eintrag.
//
// Felder: name, icon, desc, rolls (Anzahl Ziehungen), table (Beutetabelle mit Gewicht w)
// Arten in der Tabelle (Logik in systems/chests.js):
//   coins     Münzen min–max (wächst mit dem Spielfortschritt)
//   resource  Ressource res, min–max
//   mats      min–max Materialien eines bereits freigeschalteten Monsters
//   rareMat   ein seltenes Material (Seltenheit 3) eines freigeschalteten Monsters
//   gear      ein Ausrüstungsteil, das zum Spielfortschritt passt
//   recruit   ein neuer Jäger (bei vollem Dorf gibt es stattdessen Münzen)
//   companion ein Tierbegleiter (seltenere Tiere mit dem Spielfortschritt)

export const CHESTS = {
  jagd: {
    name: 'Jagdkiste', icon: '🎁',
    desc: 'Eine solide Holzkiste mit Vorräten und Monsterteilen.',
    rolls: 3,
    table: [
      { kind: 'coins', w: 4, min: 80, max: 200 },
      { kind: 'resource', res: 'ore', w: 3, min: 20, max: 50 },
      { kind: 'resource', res: 'potions', w: 2, min: 1, max: 2 },
      { kind: 'mats', w: 4, min: 1, max: 3 },
      { kind: 'recruit', w: 0.5 },
      { kind: 'companion', w: 0.35 },
    ],
  },
  aeltesten: {
    name: 'Ältestenkiste', icon: '💎',
    desc: 'Mit Runen verziert. Enthält oft Seltenes – manchmal sogar Ausrüstung.',
    rolls: 5,
    table: [
      { kind: 'coins', w: 3, min: 300, max: 700 },
      { kind: 'resource', res: 'ore', w: 2, min: 60, max: 120 },
      { kind: 'resource', res: 'potions', w: 2, min: 2, max: 4 },
      { kind: 'mats', w: 4, min: 2, max: 5 },
      { kind: 'rareMat', w: 1.5 },
      { kind: 'gear', w: 1 },
      { kind: 'recruit', w: 1 },
      { kind: 'companion', w: 1.2 },
    ],
  },
};
