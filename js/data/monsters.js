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

// ── Chronik: die sechs Urwesen (data/chapters.js). chapter = Kapitel, ab dem sie erscheinen. ──
Object.assign(MONSTERS, {
  sturmwal: {
    name: 'Sturmwal', title: 'Wächter des Himmelsmeers', icon: '🐋', region: 'Wolkenmeer', tier: 13, element: 'donner', weak: 'gift', chapter: 1,
    desc: 'Ein Wal so lang wie das Dorf, der durch die Wolken schwimmt. Wo er taucht, zucken Blitze.',
    hp: 26000, atk: 420, hits: 2, def: 70, huntSec: 1440, coins: [3200, 4600], xp: 1700, requires: 'frostbehemoth',
    drops: [{ item: 'wolkenhaut', w: 6 }, { item: 'sturmbarte', w: 3 }, { item: 'donnerperle', w: 1 }],
  },
  faulbluete: {
    name: 'Faulblüte', title: 'Mutter der Seuche', icon: '🥀', region: 'Fauler Garten', tier: 14, element: 'gift', weak: 'feuer', chapter: 2,
    desc: 'Eine Blume, groß wie ein Turm. Ihre Ranken peitschen, ihr Pollen lähmt die Sinne.',
    hp: 34000, atk: 400, hits: 3, def: 76, huntSec: 1500, coins: [3800, 5400], xp: 2000, requires: 'sturmwal',
    drops: [{ item: 'rankenfaser', w: 6 }, { item: 'giftsporen', w: 3 }, { item: 'bluetenherz', w: 1 }],
  },
  phoenix: {
    name: 'Sonnenphönix', title: 'Die ewige Flamme', icon: '🐦‍🔥', region: 'Sonnenschmiede', tier: 15, element: 'feuer', weak: 'eis', chapter: 3,
    desc: 'Ein Vogel aus reinem Feuer. Er verbrennt und steigt aus seiner Asche wieder auf.',
    hp: 43000, atk: 560, hits: 2, def: 82, huntSec: 1560, coins: [4500, 6400], xp: 2350, requires: 'faulbluete',
    drops: [{ item: 'sonnenfeder', w: 6 }, { item: 'glutkralle', w: 3 }, { item: 'phoenixasche', w: 1 }],
  },
  eiskraken: {
    name: 'Eiskraken', title: 'Der Schläfer unter dem Eis', icon: '🦑', region: 'Gefrorenes Meer', tier: 16, element: 'eis', weak: 'donner', chapter: 4,
    desc: 'Hundert Arme unter dem Eis. Seine Tinte trägt Zeichen, die älter sind als jede Sprache.',
    hp: 54000, atk: 540, hits: 3, def: 88, huntSec: 1620, coins: [5200, 7400], xp: 2700, requires: 'phoenix',
    drops: [{ item: 'krakententakel', w: 6 }, { item: 'eistinte', w: 3 }, { item: 'tiefseeperle', w: 1 }],
  },
  leerenfresser: {
    name: 'Leerenfresser', title: 'Das hungrige Nichts', icon: '👁️', region: 'Leerenschlund', tier: 17, element: 'gift', weak: 'eis', chapter: 5,
    desc: 'Ein Auge im Nichts, umgeben von Schatten, die Licht und Klang verschlingen.',
    hp: 76000, atk: 760, hits: 2, def: 96, huntSec: 1680, coins: [6000, 8600], xp: 3100, requires: 'eiskraken',
    drops: [{ item: 'leerenschuppe', w: 6 }, { item: 'schattenauge', w: 3 }, { item: 'nichtsherz', w: 1 }],
  },
  weltenbrecher: {
    name: 'Weltenbrecher', title: 'Der erste Drache', icon: '☄️', region: 'Weltenrand', tier: 18, chapter: 6,
    desc: 'Der erste aller Drachen, gefallen wie ein Stern. Kein Element schwächt ihn, keines schützt ihn.',
    hp: 98000, atk: 840, hits: 2, def: 102, huntSec: 1800, coins: [8000, 11000], xp: 3600, requires: 'leerenfresser', raid: true,
    drops: [{ item: 'sternenschuppe', w: 6 }, { item: 'kometenhorn', w: 3 }, { item: 'weltenkern', w: 1 }],
  },
});
