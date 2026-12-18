// Materialien (Beute von Monstern) und Ausrüstung (wird in der Schmiede hergestellt).
//
// Material:  name, icon, rarity (1 häufig – 3 selten), value (Verkaufswert in Münzen)
// Ausrüstung: name, icon, slot ('weapon' | 'armor'), atk / def, bonus (Wert-Boni), element (data/elements.js),
//             recipe: { cost (Ressourcen), mats (Materialien), craftSec, forgeLevel }
import { CONFIG } from '../config.js';

export const MATERIALS = {
  dorn_borste:     { name: 'Dornenborste',      icon: '🌵', rarity: 1, value: 8 },
  keiler_hauer:    { name: 'Keilerhauer',       icon: '🦴', rarity: 1, value: 10 },
  waldjuwel:       { name: 'Waldjuwel',         icon: '💚', rarity: 3, value: 60 },
  echsen_schuppe:  { name: 'Echsenschuppe',     icon: '🟩', rarity: 1, value: 12 },
  gift_druese:     { name: 'Giftdrüse',         icon: '🫧', rarity: 2, value: 20 },
  sandperle:       { name: 'Sandperle',         icon: '🟡', rarity: 3, value: 80 },
  schlund_haut:    { name: 'Schlundhaut',       icon: '🟫', rarity: 1, value: 16 },
  schleim_sack:    { name: 'Schleimsack',       icon: '🫙', rarity: 2, value: 26 },
  moorperle:       { name: 'Moorperle',         icon: '🔮', rarity: 3, value: 110 },
  klingen_klaue:   { name: 'Klingenklaue',      icon: '🔪', rarity: 1, value: 22 },
  raptor_feder:    { name: 'Raptorfeder',       icon: '🪶', rarity: 2, value: 34 },
  alphazahn:       { name: 'Alphazahn',         icon: '🦷', rarity: 3, value: 140 },
  frost_fell:      { name: 'Frostfell',         icon: '❄️', rarity: 1, value: 30 },
  eiszahn:         { name: 'Eiszahn',           icon: '🧊', rarity: 2, value: 45 },
  nordlicht:       { name: 'Nordlichtkristall', icon: '💠', rarity: 3, value: 180 },
  fels_platte:     { name: 'Felsplatte',        icon: '🧱', rarity: 1, value: 38 },
  koloss_horn:     { name: 'Kolosshorn',        icon: '🔺', rarity: 2, value: 60 },
  erdherz:         { name: 'Erdherz',           icon: '🟤', rarity: 3, value: 230 },
  glut_schuppe:    { name: 'Glutschuppe',       icon: '🔥', rarity: 1, value: 50 },
  flammen_beutel:  { name: 'Flammenbeutel',     icon: '🌋', rarity: 2, value: 75 },
  feuerherz:       { name: 'Feuerherz',         icon: '❤️‍🔥', rarity: 3, value: 300 },
  sturm_schuppe:   { name: 'Sturmschuppe',      icon: '🌩️', rarity: 1, value: 70 },
  himmels_horn:    { name: 'Himmelshorn',       icon: '🌀', rarity: 2, value: 110 },
  aeltesten_juwel: { name: 'Ältestenjuwel',     icon: '🌟', rarity: 3, value: 500 },
  // Endgame
  schattenfell:    { name: 'Schattenfell',      icon: '🖤', rarity: 1, value: 90 },
  nachtkralle:     { name: 'Nachtkralle',       icon: '🌑', rarity: 2, value: 140 },
  mondauge:        { name: 'Mondauge',          icon: '🌕', rarity: 3, value: 650 },
  kristallschuppe: { name: 'Kristallschuppe',   icon: '💎', rarity: 1, value: 110 },
  frostkern:       { name: 'Frostkern',         icon: '🔷', rarity: 2, value: 170 },
  urkristall:      { name: 'Urkristall',        icon: '🧿', rarity: 3, value: 800 },
  urpanzer:        { name: 'Urpanzer',          icon: '🗿', rarity: 1, value: 130 },
  donnerhorn:      { name: 'Donnerhorn',        icon: '📯', rarity: 2, value: 210 },
  herrscherherz:   { name: 'Herrscherherz',     icon: '💜', rarity: 3, value: 1000 },
  // Magmawyrm (Glutschlund)
  magmaschuppe:    { name: 'Magmaschuppe',      icon: '🟠', rarity: 1, value: 150 },
  glutzahn:        { name: 'Glutzahn',          icon: '🦷', rarity: 2, value: 240 },
  urflamme:        { name: 'Urflamme',          icon: '🔥', rarity: 3, value: 1200 },
  // Frostbehemoth (Frostgipfel)
  polarfell:       { name: 'Polarfell',         icon: '🤍', rarity: 1, value: 150 },
  eishauer:        { name: 'Eishauer',          icon: '🦴', rarity: 2, value: 240 },
  ewigeis:         { name: 'Ewiges Eis',        icon: '🧊', rarity: 3, value: 1200 },
  // Chronik: Urwesen
  wolkenhaut:      { name: 'Wolkenhaut',        icon: '🩶', rarity: 1, value: 180 },
  sturmbarte:      { name: 'Sturmbarte',        icon: '🎐', rarity: 2, value: 290 },
  donnerperle:     { name: 'Donnerperle',       icon: '⚪', rarity: 3, value: 1500 },
  rankenfaser:     { name: 'Rankenfaser',       icon: '🌿', rarity: 1, value: 200 },
  giftsporen:      { name: 'Giftsporen',        icon: '🟢', rarity: 2, value: 320 },
  bluetenherz:     { name: 'Blütenherz',        icon: '🌺', rarity: 3, value: 1700 },
  sonnenfeder:     { name: 'Sonnenfeder',       icon: '🪶', rarity: 1, value: 220 },
  glutkralle:      { name: 'Glutkralle',        icon: '🔶', rarity: 2, value: 350 },
  phoenixasche:    { name: 'Phönixasche',       icon: '⚱️', rarity: 3, value: 1900 },
  krakententakel:  { name: 'Krakententakel',    icon: '🐙', rarity: 1, value: 240 },
  eistinte:        { name: 'Eistinte',          icon: '💧', rarity: 2, value: 380 },
  tiefseeperle:    { name: 'Tiefseeperle',      icon: '🫧', rarity: 3, value: 2100 },
  leerenschuppe:   { name: 'Leerenschuppe',     icon: '⬛', rarity: 1, value: 260 },
  schattenauge:    { name: 'Schattenauge',      icon: '👁️‍🗨️', rarity: 2, value: 410 },
  nichtsherz:      { name: 'Nichtsherz',        icon: '🌑', rarity: 3, value: 2400 },
  sternenschuppe:  { name: 'Sternenschuppe',    icon: '✨', rarity: 1, value: 300 },
  kometenhorn:     { name: 'Kometenhorn',       icon: '🔱', rarity: 2, value: 460 },
  weltenkern:      { name: 'Weltenkern',        icon: '🌍', rarity: 3, value: 3000 },
  // Die Wilde Jagd (neue Bewohner, v0.25)
  falterstaub:     { name: 'Falterstaub',       icon: '✨', rarity: 1, value: 95 },
  funkenfluegel:   { name: 'Funkenflügel',      icon: '🪽', rarity: 2, value: 150 },
  irrlichtkern:    { name: 'Irrlichtkern',      icon: '💡', rarity: 3, value: 680 },
  krebspanzer:     { name: 'Krebspanzer',       icon: '🦞', rarity: 1, value: 115 },
  scherenstachel:  { name: 'Scherenstachel',    icon: '📌', rarity: 2, value: 175 },
  grottenperle:    { name: 'Glutperle',         icon: '🟠', rarity: 3, value: 820 },
  gebeinsplitter:  { name: 'Gebeinsplitter',    icon: '🦴', rarity: 1, value: 135 },
  mammutzahn:      { name: 'Mammutstoßzahn',    icon: '🦷', rarity: 2, value: 215 },
  seelenfeuer:     { name: 'Seelenfeuer',       icon: '👻', rarity: 3, value: 1020 },
  tigerfell:       { name: 'Tigerfell',         icon: '🟧', rarity: 1, value: 135 },
  blutzahn:        { name: 'Blutzahn',          icon: '🩸', rarity: 2, value: 215 },
  mondrubin:       { name: 'Mondrubin',         icon: '🔴', rarity: 3, value: 1020 },
  boeenfeder:      { name: 'Böenfeder',         icon: '🪶', rarity: 1, value: 150 },
  adlerklaue:      { name: 'Adlerklaue',        icon: '🦅', rarity: 2, value: 240 },
  gewitterauge:    { name: 'Gewitterauge',      icon: '🌩️', rarity: 3, value: 1200 },
  moosborke:       { name: 'Moosborke',         icon: '🟩', rarity: 1, value: 150 },
  urwurzel:        { name: 'Urwurzel',          icon: '🌱', rarity: 2, value: 240 },
  smaragdherz:     { name: 'Smaragdherz',       icon: '💚', rarity: 3, value: 1200 },
  haihaut:         { name: 'Haihaut',           icon: '🩵', rarity: 1, value: 185 },
  reisszahn:       { name: 'Reißzahn',          icon: '🔻', rarity: 2, value: 295 },
  blutperle:       { name: 'Blutperle',         icon: '🔴', rarity: 3, value: 1550 },
  spinnenseide:    { name: 'Spinnenseide',      icon: '🕸️', rarity: 1, value: 205 },
  giftklaue:       { name: 'Giftklaue',         icon: '🟣', rarity: 2, value: 325 },
  schattenei:      { name: 'Schattenei',        icon: '🥚', rarity: 3, value: 1750 },
  // Von legendären Monstern (★★★), der Arena und dem Marken-Laden – Verbessern über +10
  legendensplitter: { name: 'Legendensplitter', icon: '🌠', rarity: 3, value: 3000, special: true },
  // Aus der Grollenden Tiefe (systems/depth.js) – special: von keinem Monster
  tiefenkristall:  { name: 'Tiefenkristall',    icon: '🔹', rarity: 3, value: 150, special: true },  // Verbessern über +5
  abgrundsplitter: { name: 'Abgrundsplitter',   icon: '🟣', rarity: 3, value: 400, special: true },  // Abgrund-Ausrüstung
  leerenherz:      { name: 'Leerenherz',        icon: '🖤', rarity: 3, value: 1500, special: true },
  sternenstahl:    { name: 'Sternenstahl',      icon: '✴️', rarity: 3, value: 2000, special: true },
  // Von der Wandernden Bestie (Alpha) – nur dort zu bekommen
  alphaklaue:      { name: 'Alpha-Klaue',       icon: '🐾', rarity: 3, value: 2500, special: true },
  bestienherz:     { name: 'Bestienherz',       icon: '❤️‍🔥', rarity: 3, value: 6000, special: true },
};

export const GEAR = {
  // ── Waffen ─────────────────────────────────────────────
  knochenklinge: {
    name: 'Knochenklinge', icon: '🗡️', slot: 'weapon', atk: 4,
    recipe: { cost: { coins: 60, ore: 10 }, mats: {}, craftSec: 30, forgeLevel: 1 },
  },
  hauerschwert: {
    name: 'Hauerschwert', icon: '⚔️', slot: 'weapon', atk: 9, bonus: { STR: 1 },
    recipe: { cost: { coins: 150, ore: 20 }, mats: { keiler_hauer: 3, dorn_borste: 4 }, craftSec: 60, forgeLevel: 1 },
  },
  echsenbogen: {
    name: 'Echsenbogen', icon: '🏹', slot: 'weapon', atk: 13, element: 'gift', bonus: { DEX: 1 },
    recipe: { cost: { coins: 260, ore: 30 }, mats: { echsen_schuppe: 4, gift_druese: 2 }, craftSec: 90, forgeLevel: 1 },
  },
  schlundhammer: {
    name: 'Schlundhammer', icon: '🔨', slot: 'weapon', atk: 19, element: 'gift', bonus: { STR: 2 },
    recipe: { cost: { coins: 500, ore: 50 }, mats: { schlund_haut: 4, schleim_sack: 3 }, craftSec: 150, forgeLevel: 2 },
  },
  funkenaxt: {
    name: 'Funkenaxt', icon: '🪓', slot: 'weapon', atk: 17, element: 'feuer',
    recipe: { cost: { coins: 420, ore: 45 }, mats: { schleim_sack: 3, echsen_schuppe: 3 }, craftSec: 130, forgeLevel: 1 },
  },
  blitzspeer: {
    name: 'Blitzspeer', icon: '🗡️', slot: 'weapon', atk: 23, element: 'donner',
    recipe: { cost: { coins: 700, ore: 60 }, mats: { raptor_feder: 3, klingen_klaue: 3 }, craftSec: 170, forgeLevel: 2 },
  },
  frostbeil: {
    name: 'Frostbeil', icon: '⛏️', slot: 'weapon', atk: 15, element: 'eis',
    recipe: { cost: { coins: 380, ore: 40 }, mats: { schleim_sack: 2, schlund_haut: 3, gift_druese: 1 }, craftSec: 120, forgeLevel: 1 },
  },
  klauensichel: {
    name: 'Klauensichel', icon: '🪃', slot: 'weapon', atk: 25, bonus: { DEX: 2 },
    recipe: { cost: { coins: 750, ore: 60 }, mats: { klingen_klaue: 4, raptor_feder: 3 }, craftSec: 180, forgeLevel: 2 },
  },
  frostlanze: {
    name: 'Frostlanze', icon: '🔱', slot: 'weapon', atk: 32, element: 'eis', bonus: { END: 2 },
    recipe: { cost: { coins: 1100, ore: 80 }, mats: { frost_fell: 4, eiszahn: 3 }, craftSec: 240, forgeLevel: 2 },
  },
  kolossaxt: {
    name: 'Kolossaxt', icon: '🪓', slot: 'weapon', atk: 41, bonus: { STR: 3 },
    recipe: { cost: { coins: 1600, ore: 120 }, mats: { fels_platte: 5, koloss_horn: 3 }, craftSec: 300, forgeLevel: 3 },
  },
  glutklinge: {
    name: 'Glutklinge', icon: '☄️', slot: 'weapon', atk: 54, element: 'feuer', bonus: { STR: 2, DEX: 2 },
    recipe: { cost: { coins: 2400, ore: 160 }, mats: { glut_schuppe: 5, flammen_beutel: 3, feuerherz: 1 }, craftSec: 420, forgeLevel: 3 },
  },
  sturmklinge: {
    name: 'Sturmfürstklinge', icon: '⚡', slot: 'weapon', atk: 75, element: 'donner', bonus: { STR: 2, DEX: 2, END: 2 },
    recipe: { cost: { coins: 4000, ore: 250 }, mats: { sturm_schuppe: 6, himmels_horn: 3, aeltesten_juwel: 1 }, craftSec: 600, forgeLevel: 3 },
  },

  schattenklinge: {
    name: 'Schattenklinge', icon: '🗡️', slot: 'weapon', atk: 90, element: 'gift', bonus: { DEX: 3, STR: 1 },
    recipe: { cost: { coins: 5500, ore: 320 }, mats: { schattenfell: 6, nachtkralle: 3, mondauge: 1 }, craftSec: 720, forgeLevel: 3 },
  },
  kristallspeer: {
    name: 'Kristallspeer', icon: '🔱', slot: 'weapon', atk: 104, element: 'eis', bonus: { STR: 2, END: 2 },
    recipe: { cost: { coins: 7000, ore: 400 }, mats: { kristallschuppe: 6, frostkern: 3, urkristall: 1 }, craftSec: 840, forgeLevel: 3 },
  },
  urzeitaxt: {
    name: 'Urzeitaxt', icon: '🪓', slot: 'weapon', atk: 122, element: 'donner', bonus: { STR: 4, END: 1 },
    recipe: { cost: { coins: 9000, ore: 500 }, mats: { urpanzer: 7, donnerhorn: 3, herrscherherz: 1 }, craftSec: 960, forgeLevel: 3 },
  },

  // ── Rüstungen ──────────────────────────────────────────
  lederwams: {
    name: 'Lederwams', icon: '🦺', slot: 'armor', def: 3,
    recipe: { cost: { coins: 60, ore: 5 }, mats: {}, craftSec: 30, forgeLevel: 1 },
  },
  borstenwams: {
    name: 'Borstenwams', icon: '🧥', slot: 'armor', def: 6, bonus: { END: 1 },
    recipe: { cost: { coins: 140, ore: 15 }, mats: { dorn_borste: 5, keiler_hauer: 2 }, craftSec: 60, forgeLevel: 1 },
  },
  schuppenharnisch: {
    name: 'Schuppenharnisch', icon: '🥋', slot: 'armor', def: 10, element: 'gift', bonus: { DEX: 1 },
    recipe: { cost: { coins: 250, ore: 30 }, mats: { echsen_schuppe: 5, gift_druese: 1 }, craftSec: 90, forgeLevel: 1 },
  },
  moorpanzer: {
    name: 'Moorpanzer', icon: '🛡️', slot: 'armor', def: 15, bonus: { END: 1 },
    recipe: { cost: { coins: 480, ore: 50 }, mats: { schlund_haut: 5, schleim_sack: 2 }, craftSec: 150, forgeLevel: 2 },
  },
  federmantel: {
    name: 'Federmantel', icon: '🧣', slot: 'armor', def: 19, element: 'donner', bonus: { DEX: 2 },
    recipe: { cost: { coins: 700, ore: 60 }, mats: { raptor_feder: 4, klingen_klaue: 2 }, craftSec: 180, forgeLevel: 2 },
  },
  frostmantel: {
    name: 'Frostmantel', icon: '🥼', slot: 'armor', def: 24, element: 'eis', bonus: { END: 2 },
    recipe: { cost: { coins: 1050, ore: 80 }, mats: { frost_fell: 5, eiszahn: 2 }, craftSec: 240, forgeLevel: 2 },
  },
  kolosspanzer: {
    name: 'Kolosspanzer', icon: '🪖', slot: 'armor', def: 31, bonus: { END: 3 },
    recipe: { cost: { coins: 1500, ore: 120 }, mats: { fels_platte: 6, koloss_horn: 2 }, craftSec: 300, forgeLevel: 3 },
  },
  glutpanzer: {
    name: 'Glutpanzer', icon: '🎽', slot: 'armor', def: 40, element: 'feuer', bonus: { STR: 2, END: 2 },
    recipe: { cost: { coins: 2300, ore: 160 }, mats: { glut_schuppe: 6, flammen_beutel: 2 }, craftSec: 420, forgeLevel: 3 },
  },
  himmelsruestung: {
    name: 'Himmelsrüstung', icon: '👑', slot: 'armor', def: 55, element: 'donner', bonus: { STR: 2, DEX: 2, END: 2 },
    recipe: { cost: { coins: 3800, ore: 250 }, mats: { sturm_schuppe: 6, himmels_horn: 3, aeltesten_juwel: 1 }, craftSec: 600, forgeLevel: 3 },
  },
};

// Endgame-Rüstungen (eigener Block, damit die Liste oben übersichtlich bleibt)
Object.assign(GEAR, {
  schattenmantel: {
    name: 'Schattenmantel', icon: '🧥', slot: 'armor', def: 64, element: 'gift', bonus: { DEX: 3, END: 1 },
    recipe: { cost: { coins: 5200, ore: 300 }, mats: { schattenfell: 7, nachtkralle: 2 }, craftSec: 720, forgeLevel: 3 },
  },
  kristallpanzer: {
    name: 'Kristallpanzer', icon: '🛡️', slot: 'armor', def: 74, element: 'eis', bonus: { END: 3, STR: 1 },
    recipe: { cost: { coins: 6800, ore: 380 }, mats: { kristallschuppe: 7, frostkern: 2 }, craftSec: 840, forgeLevel: 3 },
  },
  herrscherruestung: {
    name: 'Herrscherrüstung', icon: '👑', slot: 'armor', def: 86, element: 'donner', bonus: { STR: 2, END: 3 },
    recipe: { cost: { coins: 8800, ore: 480 }, mats: { urpanzer: 8, donnerhorn: 2 }, craftSec: 960, forgeLevel: 3 },
  },
});

// Feuer-Set vom Magmawyrm (Glutschlund, Stufe 12)
Object.assign(GEAR, {
  magmaklinge: {
    name: 'Magmaklinge', icon: '🗡️', slot: 'weapon', atk: 140, element: 'feuer', bonus: { STR: 4, DEX: 1 },
    recipe: { cost: { coins: 11000, ore: 600 }, mats: { magmaschuppe: 7, glutzahn: 3, urflamme: 1 }, craftSec: 1080, forgeLevel: 3 },
  },
  magmapanzer: {
    name: 'Magmapanzer', icon: '🛡️', slot: 'armor', def: 98, element: 'feuer', bonus: { END: 3, STR: 2 },
    recipe: { cost: { coins: 10500, ore: 580 }, mats: { magmaschuppe: 8, glutzahn: 3 }, craftSec: 1080, forgeLevel: 3 },
  },
});

// Eis-Set vom Frostbehemoth (Frostgipfel, Stufe 12) – das Gegenstück zum Feuer-Set
Object.assign(GEAR, {
  gletscherspalter: {
    name: 'Gletscherspalter', icon: '🪓', slot: 'weapon', atk: 140, element: 'eis', bonus: { STR: 3, END: 2 },
    recipe: { cost: { coins: 11000, ore: 600 }, mats: { polarfell: 7, eishauer: 3, ewigeis: 1 }, craftSec: 1080, forgeLevel: 3 },
  },
  polarpanzer: {
    name: 'Polarpanzer', icon: '🛡️', slot: 'armor', def: 100, element: 'eis', bonus: { END: 4, STR: 1 },
    recipe: { cost: { coins: 10500, ore: 580 }, mats: { polarfell: 8, eishauer: 3 }, craftSec: 1080, forgeLevel: 3 },
  },
});

// Chronik-Sets der Urwesen (Waffe + Rüstung je Kapitel)
const chapterGear = (w, a, wv, av, elem, mats, cost, extra = {}) => ({
  [w.id]: { name: w.name, icon: w.icon, slot: 'weapon', atk: wv, element: elem, bonus: w.bonus,
    recipe: { cost, mats: { ...mats.w, ...(extra.w || {}) }, craftSec: 1200, forgeLevel: 3 } },
  [a.id]: { name: a.name, icon: a.icon, slot: 'armor', def: av, element: elem, bonus: a.bonus,
    recipe: { cost, mats: { ...mats.a, ...(extra.a || {}) }, craftSec: 1200, forgeLevel: 3 } },
});
Object.assign(GEAR,
  chapterGear({ id: 'sturmharpune', name: 'Sturmharpune', icon: '🔱', bonus: { DEX: 3, STR: 2 } }, { id: 'walhautpanzer', name: 'Walhautpanzer', icon: '🛡️', bonus: { END: 4, DEX: 1 } },
    150, 106, 'donner', { w: { wolkenhaut: 7, sturmbarte: 3, donnerperle: 1 }, a: { wolkenhaut: 8, sturmbarte: 3 } }, { coins: 12000, ore: 700 }),
  chapterGear({ id: 'rankengeissel', name: 'Rankengeißel', icon: '🪢', bonus: { DEX: 4, INT: 1 } }, { id: 'bluetenpanzer', name: 'Blütenpanzer', icon: '🥋', bonus: { END: 3, INT: 2 } },
    160, 112, 'gift', { w: { rankenfaser: 7, giftsporen: 3, bluetenherz: 1 }, a: { rankenfaser: 8, giftsporen: 3 } }, { coins: 14000, ore: 800 }),
  chapterGear({ id: 'phoenixklinge', name: 'Phönixklinge', icon: '🗡️', bonus: { STR: 3, DEX: 3 } }, { id: 'flammenmantel', name: 'Flammenmantel', icon: '🧥', bonus: { END: 4, CHA: 2 } },
    170, 120, 'feuer', { w: { sonnenfeder: 7, glutkralle: 3, phoenixasche: 1 }, a: { sonnenfeder: 8, glutkralle: 3 } }, { coins: 16000, ore: 900 }),
  chapterGear({ id: 'tiefseedreizack', name: 'Tiefseedreizack', icon: '🔱', bonus: { STR: 4, END: 2 } }, { id: 'krakenpanzer', name: 'Krakenpanzer', icon: '🛡️', bonus: { END: 5 } },
    182, 128, 'eis', { w: { krakententakel: 7, eistinte: 3, tiefseeperle: 1 }, a: { krakententakel: 8, eistinte: 3 } }, { coins: 18000, ore: 1000 }),
  chapterGear({ id: 'leerensense', name: 'Leerensense', icon: '⚔️', bonus: { DEX: 4, INT: 2 } }, { id: 'schattenharnisch', name: 'Schattenharnisch', icon: '🥋', bonus: { END: 4, DEX: 2 } },
    192, 136, 'gift', { w: { leerenschuppe: 7, schattenauge: 3, nichtsherz: 1 }, a: { leerenschuppe: 8, schattenauge: 3 } }, { coins: 20000, ore: 1100 },
    { w: { abgrundsplitter: 4 }, a: { abgrundsplitter: 4 } }),
  chapterGear({ id: 'weltenspalter', name: 'Weltenspalter', icon: '⚔️', bonus: { STR: 3, DEX: 3, END: 3, INT: 3, CHA: 3 } }, { id: 'sternenpanzer', name: 'Sternenpanzer', icon: '👑', bonus: { END: 4, STR: 3, DEX: 3, INT: 2, CHA: 2 } },
    208, 146, null, { w: { sternenschuppe: 7, kometenhorn: 3, weltenkern: 1 }, a: { sternenschuppe: 8, kometenhorn: 3 } }, { coins: 26000, ore: 1400 },
    { w: { sternenstahl: 1 }, a: { sternenstahl: 1 } }),
);
for (const id of ['weltenspalter', 'sternenpanzer']) delete GEAR[id].element; // ohne Element

// Die Wilde Jagd: Waffe + Rüstung je neuem Monster (gleiche Logik wie die Chronik-Sets, etwas stärker als Gleichstufige)
const wildGear = (w, a, wv, av, elem, m, cost, sec) => ({
  [w.id]: { name: w.name, icon: w.icon, slot: 'weapon', atk: wv, element: elem, bonus: w.bonus,
    recipe: { cost, mats: { [m[0]]: 7, [m[1]]: 3, [m[2]]: 1 }, craftSec: sec, forgeLevel: 3 } },
  [a.id]: { name: a.name, icon: a.icon, slot: 'armor', def: av, element: elem, bonus: a.bonus,
    recipe: { cost, mats: { [m[0]]: 8, [m[1]]: 3 }, craftSec: sec, forgeLevel: 3 } },
});
Object.assign(GEAR,
  wildGear({ id: 'funkenpeitsche', name: 'Funkenpeitsche', icon: '🪢', bonus: { DEX: 3, INT: 1 } }, { id: 'falterschleier', name: 'Falterschleier', icon: '🧣', bonus: { DEX: 2, END: 2 } },
    93, 66, 'donner', ['falterstaub', 'funkenfluegel', 'irrlichtkern'], { coins: 5600, ore: 320 }, 720),
  wildGear({ id: 'scherenhammer', name: 'Scherenhammer', icon: '🔨', bonus: { STR: 3, END: 1 } }, { id: 'krebsharnisch', name: 'Krebsharnisch', icon: '🛡️', bonus: { END: 4 } },
    106, 78, 'feuer', ['krebspanzer', 'scherenstachel', 'grottenperle'], { coins: 7000, ore: 400 }, 840),
  wildGear({ id: 'stosszahnlanze', name: 'Stoßzahnlanze', icon: '🔱', bonus: { STR: 3, END: 2 } }, { id: 'gebeinharnisch', name: 'Gebeinharnisch', icon: '🦴', bonus: { END: 4, STR: 1 } },
    124, 88, 'eis', ['gebeinsplitter', 'mammutzahn', 'seelenfeuer'], { coins: 9000, ore: 500 }, 960),
  wildGear({ id: 'blutmondkrallen', name: 'Blutmondkrallen', icon: '🐾', bonus: { DEX: 4, STR: 2 } }, { id: 'tigerfellmantel', name: 'Tigerfellmantel', icon: '🧥', bonus: { DEX: 3, END: 2 } },
    127, 86, 'feuer', ['tigerfell', 'blutzahn', 'mondrubin'], { coins: 9000, ore: 500 }, 960),
  wildGear({ id: 'boeenbogen', name: 'Böenbogen', icon: '🏹', bonus: { DEX: 4, INT: 1 } }, { id: 'adlerschwingen', name: 'Adlerschwingen', icon: '🪽', bonus: { DEX: 3, END: 2 } },
    143, 99, 'donner', ['boeenfeder', 'adlerklaue', 'gewitterauge'], { coins: 11000, ore: 600 }, 1080),
  wildGear({ id: 'wurzelkeule', name: 'Wurzelkeule', icon: '🪵', bonus: { STR: 4, END: 1 } }, { id: 'moospanzer', name: 'Moospanzer', icon: '🛡️', bonus: { END: 5 } },
    141, 104, 'gift', ['moosborke', 'urwurzel', 'smaragdherz'], { coins: 11000, ore: 600 }, 1080),
  wildGear({ id: 'haizahnklinge', name: 'Haizahnklinge', icon: '🗡️', bonus: { STR: 3, DEX: 3 } }, { id: 'haihautpanzer', name: 'Haihautpanzer', icon: '🛡️', bonus: { END: 4, DEX: 2 } },
    153, 107, 'eis', ['haihaut', 'reisszahn', 'blutperle'], { coins: 12500, ore: 720 }, 1200),
  wildGear({ id: 'weberinnensichel', name: 'Weberinnensichel', icon: '🪃', bonus: { DEX: 5, INT: 1 } }, { id: 'seidenmantel', name: 'Seidenmantel', icon: '🧥', bonus: { END: 4, DEX: 2 } },
    163, 114, 'gift', ['spinnenseide', 'giftklaue', 'schattenei'], { coins: 14500, ore: 820 }, 1200),
);

// Ultimative Abgrund-Ausrüstung: nur aus Materialien der Grollenden Tiefe. Eigenes Set „abgrund“
// (Waffe + Rüstung: Set-Bonus und zusätzlich mehr Schaden in der Tiefe).
Object.assign(GEAR, {
  abgrundklinge: {
    name: 'Abgrundklinge', icon: '⚔️', slot: 'weapon', atk: 210, bonus: { STR: 3, DEX: 3, END: 3 }, set: 'abgrund', ultimate: true,
    recipe: { cost: { coins: 25000, ore: 1500 }, mats: { tiefenkristall: 40, abgrundsplitter: 12, leerenherz: 3, sternenstahl: 2, herrscherherz: 1 }, craftSec: 1800, forgeLevel: 3 },
  },
  abgrundpanzer: {
    name: 'Abgrundpanzer', icon: '🛡️', slot: 'armor', def: 148, bonus: { END: 4, STR: 2, DEX: 2 }, set: 'abgrund', ultimate: true,
    recipe: { cost: { coins: 24000, ore: 1500 }, mats: { tiefenkristall: 40, abgrundsplitter: 12, leerenherz: 3, sternenstahl: 2, urflamme: 1 }, craftSec: 1800, forgeLevel: 3 },
  },
});

// Ultimative Alpha-Ausrüstung: die stärkste im Spiel. Braucht Teile vieler Wandernder Bestien
// (erscheinen nur etwa einmal am Tag) und Funde aus der Grollenden Tiefe. Eigenes Set „alpha“.
Object.assign(GEAR, {
  alphaklinge: {
    name: 'Bestienfänger', icon: '🗡️', slot: 'weapon', atk: 255, bonus: { STR: 4, DEX: 4, END: 4, INT: 2, CHA: 2 }, set: 'alpha', ultimate: true,
    recipe: { cost: { coins: 40000, ore: 2500 }, mats: { alphaklaue: 8, bestienherz: 2, sternenstahl: 2, leerenherz: 2, tiefenkristall: 30 }, craftSec: 2700, forgeLevel: 3 },
  },
  alphapanzer: {
    name: 'Bestienhaut', icon: '🛡️', slot: 'armor', def: 180, bonus: { END: 5, STR: 3, DEX: 3, INT: 2, CHA: 2 }, set: 'alpha', ultimate: true,
    recipe: { cost: { coins: 38000, ore: 2500 }, mats: { alphaklaue: 8, bestienherz: 2, sternenstahl: 2, leerenherz: 2, tiefenkristall: 30 }, craftSec: 2700, forgeLevel: 3 },
  },
});

// Längerer Grind: häufige/mittlere Materialien und Schmiedezeit aller Rezepte zentral strecken
// (CONFIG.gearGrind). Seltene Teile (Seltenheit 3) bleiben bei 1.
for (const g of Object.values(GEAR)) {
  if (!g.recipe) continue;
  for (const [m, n] of Object.entries(g.recipe.mats)) if (MATERIALS[m].rarity < 3) g.recipe.mats[m] = Math.ceil(n * CONFIG.gearGrind.recipeMats);
  g.recipe.craftSec = Math.round(g.recipe.craftSec * CONFIG.gearGrind.craftTime);
}


export const SLOT_NAMES ={ weapon: 'Waffe', armor: 'Rüstung' };
