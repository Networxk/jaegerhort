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

export const REGIONS = {
  fluesterwald: {
    name: 'Flüsterwald', icon: '🌲', monster: 'dornenhauer', companions: ['frischling', 'waldkatze'],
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
    desc: 'Gipfel über den Wolken, umtost von ewigen Gewittern. Nur die Besten kehren zurück.',
    critters: ['ein Sturmgreif', 'ein Blitzfalke', 'ein Wolkenwurm'],
    sights: [
      'Blitze schlagen rings um {n} in die Felsen. Die Haare stehen zu Berge.',
      '{n} steht über den Wolken. Unten, winzig klein, liegt die ganze Welt.',
      'Ein uraltes Brüllen rollt über die Gipfel. {n} hält den Atem an.',
    ],
    finds: { rare: 5, chest: 2 },
  },
};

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
