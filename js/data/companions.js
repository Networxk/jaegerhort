// Tierbegleiter. Jeder Jäger kann einen Begleiter haben. Neuer Begleiter = neuer Eintrag.
//
// Felder:
//   name, icon, desc   Anzeige
//   rarity     1 häufig – 3 selten
//   bonus      Boni auf Stufe 1, wachsen je Begleiter-Stufe um CONFIG.companions.growthPerLevel:
//     atk      Angriff (Jagd, Überfälle, Kämpfe auf Erkundung)
//     def      Schutz
//     hp       Lebenspunkte
//     xp       Anteil mehr Erfahrung (0.2 = +20 %)
//     loot     Chance je Jagd auf einen zusätzlichen Beutewurf
//     finds    Anteil mehr Funde auf Erkundungen
//     rare     Anteil höhere Chance auf Seltenes bei Erkundungen
// Wo man sie findet: Erkundungsgebiete (data/regions.js → companion), Ältestenkisten, Aufträge.

export const COMPANIONS = {
  jagdhund: {
    name: 'Jagdhund', icon: '🐕', rarity: 1,
    desc: 'Treu und mit feiner Nase. Spürt auf der Jagd zusätzliche Beute auf.',
    bonus: { atk: 3, loot: 0.25 },
  },
  waldkatze: {
    name: 'Waldkatze', icon: '🐈', rarity: 1,
    desc: 'Schleicht lautlos voraus und entdeckt, was anderen entgeht.',
    bonus: { finds: 0.15, def: 2 },
  },
  frischling: {
    name: 'Frischling', icon: '🐖', rarity: 1,
    desc: 'Ein zäher kleiner Keiler, der sich mutig in jeden Angriff wirft.',
    bonus: { def: 5, hp: 15 },
  },
  eule: {
    name: 'Nachteule', icon: '🦉', rarity: 2,
    desc: 'Weise und wachsam. Wer mit ihr reist, lernt schneller.',
    bonus: { xp: 0.2, rare: 0.25 },
  },
  falke: {
    name: 'Klippenfalke', icon: '🦅', rarity: 2,
    desc: 'Kreist hoch über dem Trupp und meldet Seltenes schon von Weitem.',
    bonus: { rare: 0.4, atk: 3 },
  },
  frostwolf: {
    name: 'Frostwolf', icon: '🐺', rarity: 3,
    desc: 'Ein Jungtier aus dem ewigen Eis. Beißt hart und weicht nie zurück.',
    bonus: { atk: 9, def: 3 },
  },
  glutdrache: {
    name: 'Glutdrache', icon: '🐉', rarity: 3,
    desc: 'Ein kleiner Drache, kaum größer als eine Katze – aber sein Feueratem ist echt.',
    bonus: { atk: 12, loot: 0.3 },
  },
};

export const PET_NAMES = [
  'Bello', 'Krümel', 'Funke', 'Schatten', 'Pfote', 'Rauch', 'Mira', 'Tapsi', 'Wolke', 'Asche',
  'Flitz', 'Kralle', 'Borste', 'Nebel', 'Sturm', 'Glut', 'Fips', 'Luna', 'Brumm', 'Zottel',
];
