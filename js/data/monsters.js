// Monster für Jagden und Überfälle. Neues Monster = neuer Eintrag.
//
// Felder:
//   name, title, icon, region, desc   Anzeige
//   tier      Stärkestufe (bestimmt auch, welche Monster das Dorf überfallen)
//   element   eigene Angriffsart und Widerstand, weak = Schwäche (siehe data/elements.js)
//   hp, atk, def   Lebenspunkte, Angriff pro Treffer, Rüstung
//   hits      Angriffe pro Runde (Standard 1)
//   huntSec   Dauer der Jagd in Echtzeit
//   coins     [min, max] Belohnung
//   xp        Erfahrung pro Jäger
//   requires  Monster, das vorher erlegt sein muss (null = von Anfang an)
//   drops     Beutetabelle: item (aus data/items.js) und Gewicht w

export const MONSTERS = {
  dornenhauer: {
    name: 'Dornenhauer', title: 'Keilerbestie', icon: '🐗', region: 'Flüsterwald', tier: 1, weak: 'feuer',
    desc: 'Ein Keiler so groß wie ein Ochse, der Rücken voller Dornenborsten. Stürmt blind auf alles los.',
    hp: 150, atk: 14, def: 2, huntSec: 90, coins: [40, 80], xp: 30, requires: null,
    drops: [{ item: 'dorn_borste', w: 6 }, { item: 'keiler_hauer', w: 5 }, { item: 'waldjuwel', w: 1 }],
  },
  schnappechse: {
    name: 'Schnappechse', title: 'Raubechse', icon: '🦎', region: 'Rotsandsteppe', tier: 2, element: 'gift', weak: 'eis',
    desc: 'Jagt im Rudel, beißt mit giftigem Speichel und verschwindet blitzschnell im Sand.',
    hp: 420, atk: 26, def: 4, huntSec: 150, coins: [70, 130], xp: 60, requires: 'dornenhauer',
    drops: [{ item: 'echsen_schuppe', w: 6 }, { item: 'gift_druese', w: 3 }, { item: 'sandperle', w: 1 }],
  },
  sumpfschlund: {
    name: 'Sumpfschlund', title: 'Moorschlinger', icon: '🐸', region: 'Nebelsumpf', tier: 3, element: 'gift', weak: 'donner',
    desc: 'Lauert reglos im Schlamm und verschlingt seine Beute mit einem einzigen Zug seiner Zunge.',
    hp: 900, atk: 45, def: 6, huntSec: 240, coins: [120, 200], xp: 100, requires: 'schnappechse',
    drops: [{ item: 'schlund_haut', w: 6 }, { item: 'schleim_sack', w: 3 }, { item: 'moorperle', w: 1 }],
  },
  klingenkralle: {
    name: 'Klingenkralle', title: 'Raptor-Alpha', icon: '🦖', region: 'Splitterschlucht', tier: 4, element: 'donner', weak: 'gift',
    desc: 'Anführer eines Raptorrudels. Seine Krallen schneiden durch Leder wie durch Papier.',
    hp: 1350, atk: 36, hits: 2, def: 9, huntSec: 360, coins: [180, 300], xp: 160, requires: 'sumpfschlund',
    drops: [{ item: 'klingen_klaue', w: 6 }, { item: 'raptor_feder', w: 3 }, { item: 'alphazahn', w: 1 }],
  },
  frostmaehne: {
    name: 'Frostmähne', title: 'Eisbestie', icon: '🐺', region: 'Weißhorn-Gletscher', tier: 5, element: 'eis', weak: 'feuer',
    desc: 'Ein riesiger Wolf, dessen Atem alles in Eis hüllt. Jagt nur bei Schneesturm.',
    hp: 1700, atk: 85, def: 12, huntSec: 480, coins: [260, 420], xp: 240, requires: 'klingenkralle',
    drops: [{ item: 'frost_fell', w: 6 }, { item: 'eiszahn', w: 3 }, { item: 'nordlicht', w: 1 }],
  },
  felskoloss: {
    name: 'Felskoloss', title: 'Panzerriese', icon: '🦏', region: 'Donnerklippen', tier: 6, element: 'feuer', weak: 'donner',
    desc: 'Sein Panzer ist mit dem Gestein verwachsen. Wenn er rennt, bebt das ganze Tal.',
    hp: 2000, atk: 115, def: 18, huntSec: 600, coins: [380, 600], xp: 340, requires: 'frostmaehne',
    drops: [{ item: 'fels_platte', w: 6 }, { item: 'koloss_horn', w: 3 }, { item: 'erdherz', w: 1 }],
  },
  glutschwinge: {
    name: 'Glutschwinge', title: 'Feuer-Wyvern', icon: '🐉', region: 'Aschegipfel', tier: 7, element: 'feuer', weak: 'eis',
    desc: 'Kreist über dem Vulkan und stößt mit brennenden Schwingen auf ihre Beute herab.',
    hp: 2700, atk: 80, hits: 2, def: 22, huntSec: 780, coins: [550, 850], xp: 470, requires: 'felskoloss',
    drops: [{ item: 'glut_schuppe', w: 6 }, { item: 'flammen_beutel', w: 3 }, { item: 'feuerherz', w: 1 }],
  },
  himmelsfuerst: {
    name: 'Himmelsfürst', title: 'Ältester Sturmdrache', icon: '🐲', region: 'Wolkenthron', tier: 8, element: 'donner', weak: 'gift',
    desc: 'Ein uralter Drache, der Gewitter mit sich trägt. Kaum ein Jäger hat ihn je gesehen – und überlebt.',
    hp: 3600, atk: 105, hits: 2, def: 30, huntSec: 900, coins: [900, 1400], xp: 650, requires: 'glutschwinge',
    drops: [{ item: 'sturm_schuppe', w: 6 }, { item: 'himmels_horn', w: 3 }, { item: 'aeltesten_juwel', w: 1 }],
  },

  // ── Endgame: die Urzeitkluft hinter dem Wolkenthron ──
  nachtreisser: {
    name: 'Nachtreißer', title: 'Schattenbestie', icon: '🐆', region: 'Schattenforst', tier: 9, element: 'gift', weak: 'feuer',
    desc: 'Ein lautloser Jäger aus ewiger Dämmerung. Man sieht nur seine Augen – dann ist es zu spät.',
    hp: 4400, atk: 120, hits: 2, def: 34, huntSec: 1000, coins: [1200, 1800], xp: 800, requires: 'himmelsfuerst',
    drops: [{ item: 'schattenfell', w: 6 }, { item: 'nachtkralle', w: 3 }, { item: 'mondauge', w: 1 }],
  },
  kristallwurm: {
    name: 'Kristallwurm', title: 'Höhlenwyrm', icon: '🪱', region: 'Kristallgrotten', tier: 10, element: 'eis', weak: 'donner',
    desc: 'Gräbt sich durch reinen Kristall. Sein Panzer bricht das Licht in tausend Farben.',
    hp: 5600, atk: 140, hits: 2, def: 40, huntSec: 1100, coins: [1500, 2200], xp: 950, requires: 'nachtreisser',
    drops: [{ item: 'kristallschuppe', w: 6 }, { item: 'frostkern', w: 3 }, { item: 'urkristall', w: 1 }],
  },
  urherrscher: {
    name: 'Urherrscher', title: 'Der Uralte', icon: '🦕', region: 'Urzeitkluft', tier: 11, element: 'donner', weak: 'gift',
    desc: 'Älter als alle Legenden. Wenn er brüllt, schweigen selbst die Drachen.',
    hp: 7200, atk: 165, hits: 2, def: 46, huntSec: 1200, coins: [2000, 3000], xp: 1200, requires: 'kristallwurm',
    drops: [{ item: 'urpanzer', w: 6 }, { item: 'donnerhorn', w: 3 }, { item: 'herrscherherz', w: 1 }],
  },
  magmawyrm: {
    name: 'Magmawyrm', title: 'Herr der Lavaströme', icon: '🐍', region: 'Glutschlund', tier: 12, element: 'feuer', weak: 'eis',
    desc: 'Schwimmt durch flüssiges Gestein wie ein Aal durchs Wasser. Wo er auftaucht, schmilzt der Fels.',
    hp: 9200, atk: 190, hits: 2, def: 52, huntSec: 1320, coins: [2600, 3800], xp: 1450, requires: 'urherrscher',
    drops: [{ item: 'magmaschuppe', w: 6 }, { item: 'glutzahn', w: 3 }, { item: 'urflamme', w: 1 }],
  },
  // Gegenstück zum Magmawyrm (ebenfalls nach dem Urherrscher): Eis, schwach gegen Feuer
  frostbehemoth: {
    name: 'Frostbehemoth', title: 'Herr des Ewigen Winters', icon: '🐻‍❄️', region: 'Frostgipfel', tier: 12, element: 'eis', weak: 'feuer',
    desc: 'Ein Bär so groß wie ein Haus, sein Fell aus Raureif. Wo er brüllt, gefriert die Luft zu Nadeln.',
    hp: 9600, atk: 180, hits: 2, def: 58, huntSec: 1320, coins: [2600, 3800], xp: 1450, requires: 'urherrscher',
    drops: [{ item: 'polarfell', w: 6 }, { item: 'eishauer', w: 3 }, { item: 'ewigeis', w: 1 }],
  },
};
