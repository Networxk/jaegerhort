// Chronik des Jägerhorts: Kapitel, die nach Datum UND Fortschritt freigegeben werden (ein Kapitel öffnet,
// wenn sein Datum erreicht und das vorige abgeschlossen ist). So kommt etwa alle anderthalb Wochen Neues – ohne neues Update.
// Neues Kapitel = neuer Eintrag.
//
//   opens     Datum [Jahr, Monat 0–11, Tag] (Ortszeit, ab Mitternacht)
//   monster   Urwesen des Kapitels (data/monsters.js, Feld chapter)
//   story     Einleitung (erscheint beim Freischalten)
//   quests    Chronik-Aufträge, der Reihe nach: type/target/amount wie in data/quests.js (+ eigene Typen in systems/quests.js)
//   reward    Abschlussbelohnung: Effekte (resources, chests, mats, companions) + decor, fame, elixirs
//   feature   Kurzbeschreibung der neuen Mechanik (Anzeige)

export const CHAPTERS = [
  {
    id: 1, title: 'Das Erwachen', icon: '🌪️', opens: [2026, 11, 1], monster: 'sturmwal',
    story: 'Seit der Urherrscher gefallen ist, bebt die Erde. Über dem Frostgipfel reißen die Wolken auf – und etwas Gewaltiges schwimmt durch den Himmel. Die Ältesten sprechen von sechs Urwesen, die erwachen, wenn der Uralte stirbt. Das erste ist da.',
    feature: 'Die Chronik beginnt: etwa alle anderthalb Wochen ein neues Urwesen, neue Gebiete und neue Ausrüstung.',
    quests: [
      { id: 'c1_1', title: 'Ein Schatten am Himmel', text: 'Erlege den Sturmwal über dem Wolkenmeer.', type: 'hunt', target: 'sturmwal', amount: 1, reward: { resources: { coins: 8000 } } },
      { id: 'c1_2', title: 'Walfänger', text: 'Schmiede die Sturmharpune aus den Teilen des Sturmwals.', type: 'ownGear', target: 'sturmharpune', amount: 1, reward: { chests: { aeltesten: 1 } } },
      { id: 'c1_3', title: 'Sturmerprobt', text: 'Erlege den Sturmwal als Veteran.', type: 'vetHunt', target: 'sturmwal', amount: 1, reward: { chests: { aeltesten: 1 } } },
    ],
    reward: { companions: { blitzfuchs: 1 }, decor: 'walanker', resources: { coins: 10000 } },
  },
  {
    id: 2, title: 'Die Faulblüte', icon: '🥀', opens: [2026, 11, 22], monster: 'faulbluete',
    story: 'Ein süßlicher Geruch zieht durch die Täler. Im Faulen Garten ist eine Blüte erwacht, groß wie ein Turm, und ihr Pollen vergiftet alles. Die Kräuterkundigen des Dorfs haben eine Idee: Aus Ranken und Sporen lassen sich Elixiere brauen, die stärker machen.',
    feature: 'Neu: Alchemie – Elixiere für Jagd, Bosskampf und Tiefe (Angriff, Schutz, Glück).',
    quests: [
      { id: 'c2_1', title: 'Der Geruch der Fäulnis', text: 'Erlege die Faulblüte im Faulen Garten.', type: 'hunt', target: 'faulbluete', amount: 1, reward: { resources: { coins: 10000 } } },
      { id: 'c2_2', title: 'Erste Mixturen', text: 'Braue 3 Elixiere (🏰 Zentrale → Dorf → Alchemie).', type: 'elixirs', amount: 3, reward: { elixirs: { kraft: 2, stein: 2 } } },
      { id: 'c2_3', title: 'Gegen die Seuche', text: 'Erlege die Faulblüte 5-mal.', type: 'hunt', target: 'faulbluete', amount: 5, reward: { chests: { aeltesten: 2 } } },
    ],
    reward: { decor: 'alchemiekessel', elixirs: { glueck: 3 }, resources: { coins: 12000 } },
  },
  {
    id: 3, title: 'Die Feuerkrone', icon: '🔥', opens: [2027, 0, 1], monster: 'phoenix',
    story: 'Die Nächte werden hell. Über der Sonnenschmiede kreist ein Vogel aus reinem Feuer, der niemals stirbt – er verbrennt und steigt aus seiner Asche neu auf. Wer seine Asche sammelt, so heißt es, kann ein Küken aufziehen.',
    feature: 'Neu: legendäre Begleiter – Phönixküken und später der Leerenluchs.',
    quests: [
      { id: 'c3_1', title: 'Ewige Flamme', text: 'Erlege den Sonnenphönix.', type: 'hunt', target: 'phoenix', amount: 1, reward: { resources: { coins: 12000 } } },
      { id: 'c3_2', title: 'Asche zu Asche', text: 'Sammle 3 Phönixasche.', type: 'haveMat', target: 'phoenixasche', amount: 3, reward: { chests: { aeltesten: 2 } } },
      { id: 'c3_3', title: 'Im Feuer geschmiedet', text: 'Erlege den Sonnenphönix 3-mal als Veteran.', type: 'vetHunt', target: 'phoenix', amount: 3, reward: { chests: { aeltesten: 2 } } },
    ],
    reward: { companions: { phoenixkueken: 1 }, decor: 'sonnenaltar', resources: { coins: 15000 } },
  },
  {
    id: 4, title: 'Der Schläfer unter dem Eis', icon: '🦑', opens: [2027, 0, 12], monster: 'eiskraken',
    story: 'Das Gefrorene Meer knackt und bricht. Unter dem Eis bewegt sich etwas mit hundert Armen. Die Schmiede finden in seiner Tinte uralte Zeichen – Runen, die Waffen und Rüstungen eine neue Kraft geben.',
    feature: 'Neu: Runen – eine Rune je Ausrüstungsteil (Kraft, Schutz, Leben, Glück), in drei Graden.',
    quests: [
      { id: 'c4_1', title: 'Unter dem Eis', text: 'Erlege den Eiskraken.', type: 'hunt', target: 'eiskraken', amount: 1, reward: { resources: { coins: 14000 } } },
      { id: 'c4_2', title: 'Runenkunde', text: 'Setze in 2 Ausrüstungsteile eine Rune ein (Ausrüstung antippen).', type: 'runes', amount: 2, reward: { mats: { tiefenkristall: 20 } } },
      { id: 'c4_3', title: 'Hundert Arme', text: 'Erlege den Eiskraken 5-mal.', type: 'hunt', target: 'eiskraken', amount: 5, reward: { chests: { aeltesten: 2 } } },
    ],
    reward: { decor: 'runenstein', mats: { tiefenkristall: 25 }, resources: { coins: 16000 } },
  },
  {
    id: 5, title: 'Das Nichts', icon: '👁️', opens: [2027, 0, 22], monster: 'leerenfresser',
    story: 'In der Grollenden Tiefe öffnet sich ein Riss. Was herauskommt, frisst Licht und Klang. Die Jäger nennen es den Leerenfresser. Um ihm zu folgen, muss man tiefer hinab als je zuvor.',
    feature: 'Neu: Leerenschlund – das Urwesen wartet tief in der Grollenden Tiefe; seine Ausrüstung braucht Abgrund-Funde.',
    quests: [
      { id: 'c5_1', title: 'Der Riss', text: 'Erreiche Ebene 30 der Grollenden Tiefe.', type: 'depthBest', amount: 30, reward: { mats: { abgrundsplitter: 5 } } },
      { id: 'c5_2', title: 'Das hungrige Nichts', text: 'Erlege den Leerenfresser.', type: 'hunt', target: 'leerenfresser', amount: 1, reward: { resources: { coins: 16000 } } },
      { id: 'c5_3', title: 'Sense der Leere', text: 'Schmiede die Leerensense.', type: 'ownGear', target: 'leerensense', amount: 1, reward: { chests: { aeltesten: 3 } } },
    ],
    reward: { companions: { leerenluchs: 1 }, decor: 'sternenportal', resources: { coins: 18000 } },
  },
  {
    id: 6, title: 'Der Weltenbrecher', icon: '☄️', opens: [2027, 1, 2], monster: 'weltenbrecher',
    story: 'Am Weltenrand fällt ein Stern – und steht wieder auf. Der Weltenbrecher, der erste aller Drachen, ist das letzte Urwesen. Allein ist er kaum zu bezwingen. Doch jede Woche zieht er gegen das Tal, und jeder Trupp kann ihm Wunden schlagen.',
    feature: 'Neu: Weltboss – ein gemeinsamer Lebensbalken für die ganze Woche; jeder Angriff zählt.',
    quests: [
      { id: 'c6_1', title: 'Der erste Drache', text: 'Erlege den Weltenbrecher.', type: 'hunt', target: 'weltenbrecher', amount: 1, reward: { resources: { coins: 20000 } } },
      { id: 'c6_2', title: 'Gemeinsam stark', text: 'Bezwinge den Weltboss einmal (🏹 Jagd → Weltboss).', type: 'raidKills', amount: 1, reward: { chests: { aeltesten: 3 } } },
      { id: 'c6_3', title: 'Weltenspalter', text: 'Schmiede den Weltenspalter.', type: 'ownGear', target: 'weltenspalter', amount: 1, reward: { chests: { aeltesten: 3 } } },
    ],
    reward: { decor: 'drachenthron', fame: 20, resources: { coins: 30000 } },
  },
];

export const chapterById = (id) => CHAPTERS.find((c) => c.id === id) || null;
