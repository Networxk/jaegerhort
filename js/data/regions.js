// Gebiete für Erkundungen. Neues Gebiet = neuer Eintrag.
//
// Felder:
//   name, icon, desc   Anzeige
//   monster   Monster aus data/monsters.js: liefert Stufe, Materialien und Gefahr.
//             Das Gebiet ist frei, sobald dieses Monster gejagt werden kann.
//   critters  kleinere Tiere, auf die Erkunder treffen (für den Text)
//   sights    Stimmungstexte ohne Fund ({n} = Name des Jägers)
//   companions Jungtiere, die sich auf Erkundungen anschließen können (data/companions.js)
//   finds     optional: Gewichte der Fundarten überschreiben (siehe EXPLORE_FINDS)
//   map       Weltkarte: Lage x/y in Prozent (Dorf unten bei 52/92), Farbe der Landschaft, Deko-Symbole.
//             Der Pfad verbindet die Gebiete in der Reihenfolge ihrer Stufe.

export const REGIONS = {
  fluesterwald: {
    name: 'Flüsterwald', icon: '🌲', monster: 'dornenhauer', companions: ['frischling', 'waldkatze'],
    map: { x: 25, y: 84, color: '#3f7a3a', deco: ['🌲', '🌳', '🍄'] },
    desc: 'Dichter Mischwald direkt vor dem Dorf. Viele Kräuter, wenig Gefahr – ideal für den Anfang.',
    critters: ['eine Rotte Frischlinge', 'ein wütender Dachs', 'ein Schwarm Dornfinken'],
    sights: [
      '{n} hört das Flüstern der Blätter und folgt einem alten Wildpfad.',
      'Nebel hängt zwischen den Stämmen. {n} legt eine kurze Rast an einer Quelle ein.',
      '{n} entdeckt frische Keilerspuren – der Dornenhauer ist nicht weit.',
    ],
    finds: { forage: 7, food: 5 },
  },
  rotsand: {
    name: 'Rotsandsteppe', icon: '🏜️', monster: 'schnappechse', companions: ['jagdhund'],
    map: { x: 73, y: 78, color: '#d0803c', deco: ['🌵', '🌵', '🦴'] },
    desc: 'Heiße Weiten aus rotem Sand. Unter der Oberfläche liegen alte Verstecke und Erz.',
    critters: ['ein Rudel Sandflitzer', 'ein Stachelskorpion', 'zwei hungrige Aasgeier'],
    sights: [
      'Die Hitze flimmert über dem Sand. {n} wandert im Schatten einer Felsnadel.',
      'Ein Sandsturm zieht auf – {n} wartet ihn in einer Senke ab.',
      '{n} findet die Knochen eines riesigen Tieres, längst vom Wind blank geschliffen.',
    ],
    finds: { ore: 6, coins: 5 },
  },
  nebelsumpf: {
    name: 'Nebelsumpf', icon: '🌫️', monster: 'sumpfschlund', companions: ['eule'],
    map: { x: 28, y: 70, color: '#4f7a6a', deco: ['🌾', '🪷', '💧'] },
    desc: 'Moor und Nebel, so weit das Auge reicht. Seltene Heilpflanzen – und tückische Löcher.',
    critters: ['eine Moorkröte so groß wie ein Hund', 'ein Schwarm Stechmücken', 'ein Schlammaal'],
    sights: [
      'Irrlichter tanzen über dem Wasser. {n} bleibt lieber auf dem Pfad.',
      '{n} watet knietief durch braunes Wasser und flucht leise.',
      'Etwas Großes bewegt sich im Schilf … dann ist es wieder still.',
    ],
    finds: { forage: 6, rare: 3, trap: 4 },
  },
  splitterschlucht: {
    name: 'Splitterschlucht', icon: '⛰️', monster: 'klingenkralle', companions: ['falke'],
    map: { x: 71, y: 62, color: '#8a6a4a', deco: ['⛰️', '🪨', '🌄'] },
    desc: 'Scharfkantige Felsen und enge Pässe. Raptoren jagen hier in Rudeln.',
    critters: ['zwei junge Raptoren', 'ein Felsenlauerer', 'ein Rudel Klippenratten'],
    sights: [
      '{n} klettert über einen schmalen Grat. Tief unten rauscht ein Fluss.',
      'Kratzspuren an den Wänden – hier hat ein Rudel gejagt.',
      '{n} entdeckt eine verlassene Jägerhütte mit verkohltem Herd.',
    ],
    finds: { fight: 6, ore: 5 },
  },
  weisshorn: {
    name: 'Weißhorn-Gletscher', icon: '🏔️', monster: 'frostmaehne', companions: ['frostwolf'],
    map: { x: 26, y: 55, color: '#9cc6e4', deco: ['❄️', '🏔️', '❄️'] },
    desc: 'Ewiges Eis und klirrende Kälte. Im Gletscher schimmern Kristalle.',
    critters: ['ein Schneeluchs', 'ein Eisbock', 'ein Rudel Frostwölfe'],
    sights: [
      'Der Wind heult über das Eis. {n} zieht die Kapuze tief ins Gesicht.',
      '{n} sieht Nordlichter über dem Gipfel tanzen.',
      'Eine Gletscherspalte versperrt den Weg – {n} sucht einen Umweg.',
    ],
    finds: { rare: 4, trap: 4 },
  },
  donnerklippen: {
    name: 'Donnerklippen', icon: '🪨', monster: 'felskoloss', companions: ['frischling', 'falke'],
    map: { x: 73, y: 48, color: '#6a5f7a', deco: ['🪨', '⛰️', '🪨'] },
    desc: 'Steile Klippen, auf denen ständig Steinschlag droht. Reich an Erz und Edelsteinen.',
    critters: ['ein Steinpanzer-Käfer', 'ein Klippenadler', 'ein junger Panzerriese'],
    sights: [
      'Der Boden bebt. Irgendwo in der Ferne läuft der Felskoloss.',
      '{n} rastet in einer Höhle mit uralten Wandmalereien.',
      'Steine poltern den Hang hinab. {n} presst sich an die Wand.',
    ],
    finds: { ore: 8, rare: 3 },
  },
  aschegipfel: {
    name: 'Aschegipfel', icon: '🌋', monster: 'glutschwinge', companions: ['glutdrache'],
    map: { x: 33, y: 40, color: '#c0442a', deco: ['🔥', '🌋', '🔥'] },
    desc: 'Ein rauchender Vulkan. Die Hitze ist mörderisch, die Beute wertvoll.',
    critters: ['eine Glutechse', 'ein Schwarm Funkenmotten', 'ein Lavakriecher'],
    sights: [
      'Asche rieselt wie grauer Schnee. {n} bindet sich ein Tuch vor den Mund.',
      'Am Himmel kreist ein Schatten mit brennenden Schwingen.',
      '{n} findet ein Ei, so heiß, dass man es nicht anfassen kann – und lässt es liegen.',
    ],
    finds: { fight: 6, coins: 5, trap: 4 },
  },
  wolkenthron: {
    name: 'Wolkenthron', icon: '🌩️', monster: 'himmelsfuerst', companions: ['glutdrache', 'frostwolf'],
    map: { x: 66, y: 33, color: '#8090c0', deco: ['☁️', '🌩️', '☁️'] },
    desc: 'Gipfel über den Wolken, umtost von ewigen Gewittern. Nur die Besten kehren zurück.',
    critters: ['ein Sturmgreif', 'ein Blitzfalke', 'ein Wolkenwurm'],
    sights: [
      'Blitze schlagen rings um {n} in die Felsen. Die Haare stehen zu Berge.',
      '{n} steht über den Wolken. Unten, winzig klein, liegt die ganze Welt.',
      'Ein uraltes Brüllen rollt über die Gipfel. {n} hält den Atem an.',
    ],
    finds: { rare: 5, chest: 2 },
  },
  // ── Endgame: hinter dem Wolkenthron ──
  schattenforst: {
    name: 'Schattenforst', icon: '🌑', monster: 'nachtreisser', companions: ['frostwolf', 'eule'],
    map: { x: 30, y: 23, color: '#3a2a4a', deco: ['🌲', '🦇', '🌲'] },
    desc: 'Ein Wald, in den nie Licht fällt. Wer hier erkundet, braucht Mut und gute Augen.',
    critters: ['ein Rudel Schattenwölfe', 'eine Riesenfledermaus', 'ein Dämmerluchs'],
    sights: [
      '{n} hört Flügelschlag über den Wipfeln – und sieht nichts.',
      'Leuchtende Pilze weisen {n} den Weg durch die Finsternis.',
      'Irgendwo knackt ein Ast. {n} hält still, bis die Augen in der Dunkelheit verschwinden.',
    ],
    finds: { rare: 5, fight: 6 },
  },
  kristallgrotten: {
    name: 'Kristallgrotten', icon: '💎', monster: 'kristallwurm', companions: ['falke', 'frostwolf'],
    map: { x: 66, y: 16.5, color: '#5a8ab8', deco: ['💎', '🔷', '💎'] },
    desc: 'Höhlen aus reinem Kristall. Wunderschön – und voller Gänge, aus denen Wyrme brechen.',
    critters: ['ein junger Kristallwurm', 'ein Schwarm Glasfalter', 'ein Höhlenkrebs'],
    sights: [
      'Das Licht von {n}s Fackel bricht sich in tausend Farben.',
      'Tief unten singt der Kristall, wenn {n} dagegen klopft.',
      '{n} findet Kratzspuren, so breit wie ein Fuhrwerk.',
    ],
    finds: { ore: 8, rare: 5 },
  },
  urzeitkluft: {
    name: 'Urzeitkluft', icon: '🦴', monster: 'urherrscher', companions: ['glutdrache', 'frostwolf'],
    map: { x: 40, y: 5, color: '#8a5a2a', deco: ['🦴', '🌋', '🦴'] },
    desc: 'Eine Schlucht aus der Zeit vor allen Zeiten. Hier herrscht das Älteste aller Monster.',
    critters: ['ein urzeitlicher Raubvogel', 'ein Panzerläufer', 'eine Riesenlibelle'],
    sights: [
      '{n} steht zwischen Knochen, groß wie Türme.',
      'Der Boden bebt im Rhythmus eines gewaltigen Herzschlags.',
      'Farne, höher als Häuser, verbergen {n} vor neugierigen Augen.',
    ],
    finds: { rare: 6, chest: 2, fight: 6 },
  },
  glutschlund: {
    name: 'Glutschlund', icon: '♨️', monster: 'magmawyrm', companions: ['glutdrache'],
    map: { x: 77, y: 4.5, color: '#b8401a', deco: ['🔥', '♨️', '🔥'] },
    desc: 'Ein Schlund aus glühendem Gestein unter der Urzeitkluft. Die Luft flimmert, die Stiefel qualmen.',
    critters: ['eine Feuerechse', 'ein Schwarm Glutkäfer', 'ein Aschegeier'],
    sights: [
      'Lava blubbert neben {n} und spuckt glühende Tropfen in die Luft.',
      '{n} sieht einen gewaltigen Leib unter der Lavakruste vorbeigleiten.',
      'Die Hitze lässt die Luft flimmern – {n} kneift die Augen zusammen.',
    ],
    finds: { ore: 8, rare: 6, fight: 6, trap: 4 },
  },
  frostgipfel: {
    name: 'Frostgipfel', icon: '🧊', monster: 'frostbehemoth', companions: ['frostwolf'],
    map: { x: 14, y: 10, color: '#8ac4ee', deco: ['❄️', '🧊', '❄️'] },
    desc: 'Der höchste Gipfel der Welt, umtost von ewigem Schneesturm. Selbst das Licht scheint hier zu frieren.',
    critters: ['ein Rudel Eiswölfe', 'ein Schneegreif', 'ein Frostfuchs'],
    sights: [
      'Der Sturm reißt {n} fast von den Füßen. Eiskristalle stechen wie Nadeln.',
      '{n} findet Pfotenabdrücke im Schnee – jeder so groß wie ein Wagenrad.',
      'Unter dem Eis schimmert etwas Blaues, uralt und kalt.',
    ],
    finds: { forage: 2, rare: 6, fight: 6, trap: 4 },
  },
};

// Kartenausbau (Chronik): Die bisherigen Gebiete rücken ins untere Drittel bis ganz unten,
// oben entsteht „Hinter dem Horizont“ für die Urwesen. (Karte ist dafür höher, siehe systems/worldmap.js)
for (const r of Object.values(REGIONS)) r.map.y = Math.round((22.2 + r.map.y * 0.778) * 10) / 10;

// ── Chronik: Gebiete der Urwesen (chapter = erscheint erst mit dem Kapitel) ──
const chapterRegion = (chapter, name, icon, monster, x, y, color, deco, companions, desc, critters, sights) => ({
  chapter, name, icon, monster, companions, map: { x, y, color, deco }, desc, critters, sights, finds: { rare: 7, fight: 7, chest: 2, trap: 3 },
});
Object.assign(REGIONS, {
  wolkenmeer: chapterRegion(1, 'Wolkenmeer', '🌥️', 'sturmwal', 24, 17, '#9ab8e0', ['☁️', '⚡', '☁️'], ['blitzfuchs', 'falke'],
    'Ein Meer aus Wolken über dem Frostgipfel. Wer hier steht, sieht unter sich nur Weiß – und manchmal einen Schatten.',
    ['ein Schwarm Wolkenrochen', 'ein Sturmfalke', 'ein Blitzfuchs'],
    ['{n} springt von Wolke zu Wolke – unter den Füßen nur Nebel.', 'Ein Gesang wie von tausend Glocken rollt durch die Wolken.', 'Blitze zucken unter {n} durch das Weiß.']),
  faulgarten: chapterRegion(2, 'Fauler Garten', '🍄', 'faulbluete', 72, 15, '#7aa04a', ['🍄', '🌿', '🍄'], ['waldkatze', 'eule'],
    'Ein Garten, in dem alles zu schnell wächst. Die Luft ist süß und schwer, die Ranken bewegen sich.',
    ['ein Rankenkriecher', 'ein Sporenkäfer', 'eine Riesenmotte'],
    ['Eine Ranke tastet nach {n}s Stiefel.', 'Pollen tanzen golden im Licht – {n} hält den Atem an.', 'Blüten öffnen sich, als {n} vorbeigeht.']),
  sonnenschmiede: chapterRegion(3, 'Sonnenschmiede', '☀️', 'phoenix', 42, 11, '#f0a040', ['🔥', '☀️', '🔥'], ['phoenixkueken', 'glutdrache'],
    'Ein Tal aus glühendem Gold, in dem es nie Nacht wird. Die Steine sind warm wie Brot.',
    ['ein Feuersalamander', 'ein Glutvogel', 'ein Sonnenkäfer'],
    ['Der Himmel brennt orange, obwohl es Mitternacht ist.', '{n} findet eine Feder, die noch glüht.', 'Ein Schrei wie Feuer hallt durch das Tal.']),
  eismeer: chapterRegion(4, 'Gefrorenes Meer', '🌊', 'eiskraken', 16, 6.5, '#6aa8d8', ['🧊', '🌊', '🧊'], ['frostwolf'],
    'Ein Meer, das mitten in der Welle gefroren ist. Unter dem Eis bewegen sich Schatten.',
    ['ein Eisaal', 'ein Robbenrudel', 'ein Frostkrebs'],
    ['Das Eis knackt unter {n}s Füßen – tief unten leuchtet etwas.', 'Ein Arm, dicker als ein Baum, gleitet unter dem Eis vorbei.', '{n} sieht Runen im Eis, wie mit Tinte gezeichnet.']),
  leerenschlund: chapterRegion(5, 'Leerenschlund', '🌀', 'leerenfresser', 74, 5.5, '#4a3a6a', ['🌀', '👁️', '🌀'], ['leerenluchs', 'eule'],
    'Ein Riss in der Welt, tiefer als die Grollende Tiefe. Hier gibt es keinen Klang und kaum Licht.',
    ['ein Schattenwurm', 'ein Leerenfalter', 'ein Echo ohne Körper'],
    ['{n} ruft – und hört nichts, nicht einmal die eigene Stimme.', 'Die Fackel brennt, aber sie wirft kein Licht.', 'Irgendwo blinzelt ein riesiges Auge.']),
  weltenrand: chapterRegion(6, 'Weltenrand', '✨', 'weltenbrecher', 46, 3.2, '#c8a8f0', ['✨', '☄️', '✨'], ['phoenixkueken', 'leerenluchs'],
    'Der Rand der Welt. Dahinter nur Sterne. Hier ist der erste Drache gelandet.',
    ['ein Sternenhirsch', 'ein Kometenfalke', 'ein Funkenwesen'],
    ['Sterne fallen wie Schnee um {n} herum.', 'Ein Krater, so groß wie ein See, glüht noch.', 'Der Boden summt wie eine Glocke.']),
});
// Die Wilde Jagd (v0.25): neue Bewohner bekannter Gebiete – zusätzlich zum Gebietsmonster (rivals)
const RIVALS = {
  schattenforst: ['funkenfalter', 'schattenweberin'], kristallgrotten: ['riffbrecher'], urzeitkluft: ['knochenmammut'],
  aschegipfel: ['blutmondtiger'], wolkenthron: ['sturmadler'], nebelsumpf: ['moosriese'], wolkenmeer: ['schlundhai'],
};
for (const [id, list] of Object.entries(RIVALS)) REGIONS[id].rivals = list;

// Fundarten und ihre Grundgewichte. Logik in systems/explore.js.
export const EXPLORE_FINDS = {
  forage: 5,   // Kräuter
  food: 4,     // Proviant (Beeren, Wild)
  ore: 3,      // Erz
  coins: 3,    // Versteck mit Münzen
  mats: 4,     // Monster-Materialien des Gebiets
  rare: 1,     // seltenes Material (Wissen hilft)
  fight: 4,    // Kampf gegen ein kleineres Tier (Angriff entscheidet)
  trap: 2,     // Falle oder Sturz (Ausdauer schützt)
  trader: 2,   // fahrender Händler (Charisma bringt Münzen oder Tränke)
  chest: 0.6,  // Beutekiste
  sight: 4,    // nur Stimmung, kein Fund
};
