// Waffenarten für die Jagd zum Selbersteuern (systems/field.js). Jede Waffe aus data/items.js gehört zu einer Art.
//   combo   Folge normaler Schläge: [Dauer, Treffer nach, Stärke, Schritt nach vorn (px)]
//   heavy   schwerer Schlag: wind = Ausholen, dur = Schlag, mult = Stärke, range/arc = Reichweite/Winkel, dash = Sturm nach vorn
//   range   Reichweite ab dem Rand des Monsters, arc = Winkel (rad), speed = Lauftempo, poise = Wucht (Umwerfen)
export const WEAPON_CLASSES = {
  blade: {
    name: 'Klinge', icon: '🗡️', hint: 'Ausgewogen: drei schnelle Hiebe, schwer: Rundumschlag.',
    range: 40, arc: 2, speed: 1, poise: 1,
    combo: [[0.34, 0.13, 1, 12], [0.34, 0.13, 1.05, 12], [0.52, 0.22, 1.75, 28]],
    heavy: { wind: 0.5, dur: 0.42, hitAt: 0.12, mult: 3.2, range: 62, arc: 6.3, step: 18 },
  },
  axe: {
    name: 'Wucht', icon: '🪓', hint: 'Langsam, aber gewaltig: wirft Monster am schnellsten um.',
    range: 44, arc: 1.8, speed: 0.92, poise: 1.5,
    combo: [[0.58, 0.28, 1.7, 16], [0.76, 0.38, 2.5, 26]],
    heavy: { wind: 0.85, dur: 0.5, hitAt: 0.14, mult: 4.7, range: 78, arc: 6.3, step: 26 },
  },
  spear: {
    name: 'Stoß', icon: '🔱', hint: 'Große Reichweite; schwer: Sturmangriff quer durchs Revier.',
    range: 84, arc: 0.8, speed: 1, poise: 0.95,
    combo: [[0.36, 0.14, 1.1, 8], [0.32, 0.12, 1.05, 8], [0.5, 0.2, 1.9, 34]],
    heavy: { wind: 0.42, dur: 0.42, hitAt: 0.2, mult: 3.1, range: 84, arc: 1.1, step: 0, dash: 210 },
  },
  claw: {
    name: 'Klauen', icon: '🐾', hint: 'Rasend schnell und flink; schwer: Klingenwirbel mit vier Treffern.',
    range: 32, arc: 2.3, speed: 1.12, poise: 0.8,
    combo: [[0.2, 0.07, 0.68, 16], [0.2, 0.07, 0.68, 16], [0.2, 0.07, 0.72, 16], [0.34, 0.13, 1.5, 30]],
    heavy: { wind: 0.28, dur: 0.56, hitAt: 0.08, mult: 0.92, times: 4, range: 44, arc: 6.3, step: 60 },
  },
  bow: {
    name: 'Bogen', icon: '🏹', hint: 'Sicher aus der Ferne; schwer: Fächer aus fünf Pfeilen.',
    range: 400, arc: 0.5, speed: 1.04, poise: 0.7, shot: true,
    combo: [[0.42, 0.18, 0.9, 0], [0.42, 0.18, 0.9, 0], [0.6, 0.28, 1.6, 0]],
    heavy: { wind: 0.72, dur: 0.36, hitAt: 0.08, mult: 0.95, range: 400, arc: 0.6, step: -20, fan: 5 },
  },
};

const BY_CLASS = {
  blade: ['knochenklinge', 'hauerschwert', 'glutklinge', 'sturmklinge', 'magmaklinge', 'phoenixklinge', 'haizahnklinge', 'abgrundklinge', 'alphaklinge'],
  axe: ['schlundhammer', 'funkenaxt', 'frostbeil', 'kolossaxt', 'urzeitaxt', 'gletscherspalter', 'scherenhammer', 'wurzelkeule', 'leerensense', 'weltenspalter'],
  spear: ['blitzspeer', 'frostlanze', 'kristallspeer', 'sturmharpune', 'tiefseedreizack', 'stosszahnlanze', 'rankengeissel', 'funkenpeitsche'],
  claw: ['klauensichel', 'schattenklinge', 'blutmondkrallen', 'weberinnensichel'],
  bow: ['echsenbogen', 'boeenbogen'],
};
const CLASS_OF = {};
for (const [cls, ids] of Object.entries(BY_CLASS)) for (const id of ids) CLASS_OF[id] = cls;
export const weaponClass = (gearId) => CLASS_OF[gearId] || 'blade';

// Erscheinung und Verhalten der Monster im Revier.
//   size   Radius (px), speed = Lauftempo, agile = springt gern, sig = eigene Spezialattacken (systems/field.js → MOVES)
export const FIELD_STYLE = {
  dornenhauer: { size: 40, speed: 92 }, schnappechse: { size: 38, speed: 104, agile: true }, sumpfschlund: { size: 48, speed: 62, agile: true },
  klingenkralle: { size: 42, speed: 122, agile: true }, frostmaehne: { size: 46, speed: 112, agile: true }, felskoloss: { size: 58, speed: 66 },
  glutschwinge: { size: 54, speed: 96, agile: true }, himmelsfuerst: { size: 58, speed: 98, agile: true }, nachtreisser: { size: 48, speed: 132, agile: true },
  kristallwurm: { size: 56, speed: 82, sig: ['dive'] }, urherrscher: { size: 66, speed: 74, sig: ['quake'] }, magmawyrm: { size: 58, speed: 86, sig: ['meteors'] },
  frostbehemoth: { size: 64, speed: 80, sig: ['quake'] }, funkenfalter: { size: 50, speed: 110, agile: true, sig: ['swarmstorm'] }, riffbrecher: { size: 54, speed: 88, sig: ['sidestep'] },
  knochenmammut: { size: 64, speed: 78, sig: ['quake'] }, blutmondtiger: { size: 50, speed: 134, agile: true }, sturmadler: { size: 52, speed: 126, agile: true, sig: ['gust'] },
  moosriese: { size: 68, speed: 52, sig: ['quake'] }, schlundhai: { size: 56, speed: 118, sig: ['dive'] }, schattenweberin: { size: 58, speed: 96, agile: true, sig: ['web'] },
  sturmwal: { size: 72, speed: 72, sig: ['dive', 'gust'] }, faulbluete: { size: 66, speed: 26, sig: ['roots', 'web'] }, phoenix: { size: 60, speed: 112, agile: true, sig: ['meteors'] },
  eiskraken: { size: 70, speed: 56, sig: ['roots', 'vortex'] }, leerenfresser: { size: 66, speed: 70, sig: ['vortex', 'meteors'] }, weltenbrecher: { size: 78, speed: 74, sig: ['meteors', 'quake', 'vortex'] },
};
