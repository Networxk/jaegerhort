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

// Chronik-Begleiter: Blitzfuchs (Kapitel 1) und die legendären (Seltenheit 4) – kommen nie aus Kisten,
// nur aus der Chronik und selten in ihren Gebieten.
Object.assign(COMPANIONS, {
  blitzfuchs: {
    name: 'Blitzfuchs', icon: '🦊', rarity: 3,
    desc: 'Flink wie ein Blitz. Wo er hinspringt, knistert die Luft – und Funde tauchen auf.',
    bonus: { atk: 10, finds: 0.2, xp: 0.1 },
  },
  phoenixkueken: {
    name: 'Phönixküken', icon: '🐣', rarity: 4,
    desc: 'Legendär. Ein Küken aus Asche, warm wie ein Ofen. Es wächst mit jeder Jagd – und brennt hell.',
    bonus: { atk: 15, hp: 40, loot: 0.3 },
  },
  leerenluchs: {
    name: 'Leerenluchs', icon: '🐈‍⬛', rarity: 4,
    desc: 'Legendär. Ein Luchs aus Schatten, der zwischen den Welten geht. Er sieht, was andere übersehen.',
    bonus: { atk: 12, def: 8, rare: 0.5, xp: 0.2 },
  },
});

// Saison-Begleiter (Seltenheit 5, mythisch): nur aus der Jagdsaison (Stufe 25), nie aus Kisten, Karawanen oder Gebieten.
// fameScale: wächst zusätzlich mit jeder Ruhmesstufe (je Stufe +6 % auf alle Boni).
Object.assign(COMPANIONS, {
  sternhirsch: {
    name: 'Sternenhirsch', icon: '🦌', rarity: 5, exclusive: 'season', fameScale: 0.06,
    desc: 'Mythisch – nur in der Jagdsaison zu verdienen. Sein Geweih trägt die Sterne jeder vergangenen Saison: Er wird mit jeder Ruhmesstufe stärker. Jede weitere Saison bringt einen neuen, der sich mit ihm verschmelzen lässt.',
    bonus: { atk: 16, def: 8, hp: 45, loot: 0.3, xp: 0.15, rare: 0.3 },
  },
});

// Exklusive Begleiter der Wilden Jagd (v0.25): nie aus Kisten, Karawanen oder Gebieten.
//   schattenrabe: nur im Marken-Laden des Kopfgeldbretts
//   goldloewe:    Belohnung für Jägerrang 35, rankScale = je Rang über 35 zusätzlich +4 % auf alle Boni
Object.assign(COMPANIONS, {
  schattenrabe: {
    name: 'Schattenrabe', icon: '🐦‍⬛', rarity: 4, exclusive: 'bounty',
    desc: 'Legendär – nur für Jagdmarken. Er sitzt auf dem Kopfgeldbrett und kennt jede Fährte: mehr Beute, mehr Seltenes.',
    bonus: { atk: 12, loot: 0.4, rare: 0.4, xp: 0.1 },
  },
  goldloewe: {
    name: 'Goldlöwe', icon: '🦁', rarity: 5, exclusive: 'rank', rankScale: 0.04,
    desc: 'Mythisch – nur für Jägerrang 35. Ein Löwe mit goldener Mähne, der nur Legenden folgt. Mit jedem weiteren Rang wird er stärker.',
    bonus: { atk: 20, def: 10, hp: 50, loot: 0.25, xp: 0.2 },
  },
});

// Fest-Begleiter (v1.0): nur als zehntes Geschenk eines Jahresfests (data/festivals.js)
Object.assign(COMPANIONS, {
  schlitterling: {
    name: 'Schlitterling', icon: '🐧', rarity: 4, exclusive: 'festival',
    desc: 'Legendär – nur zum Winterfest. Läuft nie, wenn er rutschen kann, und rammt dabei alles um, was im Weg steht.',
    bonus: { atk: 11, hp: 45, finds: 0.25, loot: 0.25 },
  },
  bluetenhase: {
    name: 'Blütenhase', icon: '🐇', rarity: 4, exclusive: 'festival',
    desc: 'Legendär – nur zum Blütenfest. Wo er entlanghoppelt, blüht es. Und wo es blüht, liegt meistens etwas.',
    bonus: { atk: 9, xp: 0.25, rare: 0.5, finds: 0.2 },
  },
  sonnenkaefer: {
    name: 'Sonnenkäfer', icon: '🐞', rarity: 4, exclusive: 'festival',
    desc: 'Legendär – nur zum Sonnwendfeuer. Klein, rund und glühend heiß. Bringt mehr Glück als jede Münze.',
    bonus: { atk: 14, loot: 0.35, xp: 0.15 },
  },
  nachtflatterer: {
    name: 'Nachtflatterer', icon: '🦇', rarity: 4, exclusive: 'festival',
    desc: 'Legendär – nur in der Ahnennacht. Er hört Beute, bevor sie da ist, und trägt den Namen eines alten Jägers.',
    bonus: { atk: 13, def: 6, rare: 0.35, loot: 0.2 },
  },
});

export const PET_NAMES = [
  'Bello', 'Krümel', 'Funke', 'Schatten', 'Pfote', 'Rauch', 'Mira', 'Tapsi', 'Wolke', 'Asche',
  'Flitz', 'Kralle', 'Borste', 'Nebel', 'Sturm', 'Glut', 'Fips', 'Luna', 'Brumm', 'Zottel',
];
