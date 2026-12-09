// Zufallsereignisse mit Auswahlmöglichkeiten. Neues Ereignis = neuer Eintrag.
//
// Felder:
//   id, icon, title, text   Anzeige
//   weight      Häufigkeit im Verhältnis zu anderen Ereignissen
//   condition   optional: (state, api) => true/false. api: population, freePop, maxTier
//   choices     [{ label, requires?, effects }]
//     requires  Ressourcen, die für diese Wahl nötig sind
//     effects   resources: {…}   Ressourcen ändern (negativ = abziehen)
//               mats: {…}        Materialien erhalten
//               chests: {…}      Kisten erhalten;  companions: {…}  Tierbegleiter erhalten
//               morale: n        Stimmung aller Jäger ändern
//               recruit: n       neue Jäger (wenn Platz)
//               randomStat: n    zufälliger Jäger bekommt +n auf einen Wert
//               heal: true       alle Jäger vollständig heilen
//               incident: true   ein Monster greift das Dorf an
//               run: (state) => {}  beliebiger eigener Code

export const EVENTS = [
  // Fahrende Händler am Tor – jedes Mal mit anderer Ware (zusammen so häufig wie früher der eine Erzhändler)
  {
    id: 'haendler', icon: '🧳', title: 'Fahrender Händler', weight: 0.5,
    text: 'Ein Händler mit schwer beladenem Packesel macht am Jagdtor Rast. Er hat Erz aus den Donnerklippen dabei.',
    condition: (s) => s.resources.coins >= 150,
    choices: [
      { label: '40 Erz für 150 Münzen kaufen', requires: { coins: 150 }, effects: { resources: { coins: -150, ore: 40 } } },
      { label: 'Weiterziehen lassen', effects: {} },
    ],
  },
  {
    id: 'haendler_traenke', icon: '🧳', title: 'Wandernde Heilerin', weight: 0.5,
    text: 'Eine Heilerin mit klirrenden Fläschchen am Gürtel bietet frisch gebraute Heiltränke an.',
    condition: (s) => s.resources.coins >= 180,
    choices: [
      { label: '3 Heiltränke für 180 Münzen', requires: { coins: 180 }, effects: { resources: { coins: -180, potions: 3 } } },
      { label: 'Danke, nein', effects: {} },
    ],
  },
  {
    id: 'haendler_proviant', icon: '🧳', title: 'Bauer aus dem Tal', weight: 0.5,
    text: 'Ein Bauer zieht einen Karren voller Räucherfleisch und Brot den Pass hinauf.',
    condition: (s) => s.resources.coins >= 120,
    choices: [
      { label: '120 Proviant für 120 Münzen', requires: { coins: 120 }, effects: { resources: { coins: -120, food: 120 } } },
      { label: 'Weiterziehen lassen', effects: {} },
    ],
  },
  {
    id: 'haendler_tausch', icon: '🧳', title: 'Tauschhändlerin', weight: 0.5,
    text: 'Eine Händlerin will kein Geld – sie tauscht Erz gegen Heilkräuter.',
    condition: (s) => s.resources.herbs >= 60,
    choices: [
      { label: '60 Kräuter gegen 45 Erz tauschen', requires: { herbs: 60 }, effects: { resources: { herbs: -60, ore: 45 } } },
      { label: '40 Erz gegen 70 Kräuter tauschen', requires: { ore: 40 }, effects: { resources: { ore: -40, herbs: 70 } } },
      { label: 'Kein Tausch', effects: {} },
    ],
  },
  {
    id: 'haendler_kiste', icon: '🎁', title: 'Geheimnisvoller Händler', weight: 0.4,
    text: 'Ein vermummter Händler bietet eine verschlossene Kiste an. Was drin ist, verrät er nicht.',
    condition: (s) => s.resources.coins >= 400,
    choices: [
      { label: 'Jagdkiste für 400 Münzen', requires: { coins: 400 }, effects: { resources: { coins: -400 }, chests: { jagd: 1 } } },
      { label: 'Lieber nicht', effects: {} },
    ],
  },
  {
    id: 'haendler_tier', icon: '🐾', title: 'Tierhändler', weight: 0.3,
    text: 'Ein Tierhändler hat eine junge Waldkatze dabei, die sofort um die Beine deiner Jäger streicht.',
    condition: (s) => s.resources.coins >= 700,
    choices: [
      { label: 'Waldkatze für 700 Münzen', requires: { coins: 700 }, effects: { resources: { coins: -700 }, companions: { waldkatze: 1 } } },
      { label: 'Weiterziehen lassen', effects: {} },
    ],
  },
  {
    id: 'haendler_waffen', icon: '🧳', title: 'Waffenschmied auf Reisen', weight: 0.3,
    text: 'Ein reisender Schmied bietet einen Satz Monster-Materialien und Erz zum Sonderpreis.',
    condition: (s) => s.resources.coins >= 300,
    choices: [
      { label: '6 Dornenborsten, 4 Keilerhauer und 30 Erz für 300 Münzen', requires: { coins: 300 }, effects: { resources: { coins: -300, ore: 30 }, mats: { dorn_borste: 6, keiler_hauer: 4 } } },
      { label: 'Weiterziehen lassen', effects: {} },
    ],
  },
  {
    id: 'kraeuterfrau', icon: '🧺', title: 'Kräuterkundige', weight: 2,
    text: 'Eine alte Kräuterkundige bedankt sich für sicheres Geleit durch den Wald – mit einem Korb frischer Heilkräuter.',
    choices: [{ label: 'Dankend annehmen (+40 Kräuter)', effects: { resources: { herbs: 40 } } }],
  },
  {
    id: 'wanderer', icon: '🧭', title: 'Verirrter Jäger', weight: 2,
    text: 'Ein erschöpfter Jäger steht vor dem Tor. Seine Gruppe wurde von einem Monster zerstreut. Er bittet um Aufnahme.',
    condition: (s, api) => api.freePop(s) > 0,
    choices: [
      { label: 'Aufnehmen', effects: { recruit: 1 } },
      { label: 'Abweisen', effects: { morale: -3 } },
    ],
  },
  {
    id: 'fest', icon: '🎉', title: 'Dorffest', weight: 2,
    text: 'Die Jäger wollen die letzte erfolgreiche Jagdsaison feiern. Das kostet Proviant, hebt aber die Stimmung.',
    condition: (s) => s.resources.food >= 80,
    choices: [
      { label: 'Feiern! (−60 Proviant, +15 Stimmung)', requires: { food: 60 }, effects: { resources: { food: -60 }, morale: 15 } },
      { label: 'Keine Zeit für Feste (−5 Stimmung)', effects: { morale: -5 } },
    ],
  },
  {
    id: 'steinschlag', icon: '🪨', title: 'Steinschlag', weight: 1,
    text: 'Ein Felsrutsch hat Teile des Erzlagers verschüttet.',
    condition: (s) => s.resources.ore >= 30,
    choices: [
      { label: 'Freigraben lassen (−80 Münzen)', requires: { coins: 80 }, effects: { resources: { coins: -80 } } },
      { label: 'Verlust hinnehmen (−25 Erz)', effects: { resources: { ore: -25 } } },
    ],
  },
  {
    id: 'gelehrte', icon: '📜', title: 'Reisende Gelehrte', weight: 1,
    text: 'Eine Gelehrte der Jägergilde bietet an, einen deiner Jäger zu unterrichten.',
    condition: (s) => s.resources.coins >= 200,
    choices: [
      { label: 'Unterricht bezahlen (−200 Münzen)', requires: { coins: 200 }, effects: { resources: { coins: -200 }, randomStat: 1 } },
      { label: 'Ablehnen', effects: {} },
    ],
  },
  {
    id: 'spuren', icon: '👣', title: 'Frische Spuren', weight: 1,
    text: 'Späher melden riesige Spuren direkt vor den Mauern. Etwas schleicht um das Dorf!',
    condition: (s, api) => api.population(s) >= 6 && !s.incident,
    choices: [{ label: 'Zu den Waffen!', effects: { incident: true } }],
  },
  {
    id: 'fund', icon: '🎁', title: 'Verlassenes Lager', weight: 2,
    text: 'Sammler finden ein verlassenes Jägerlager voller Vorräte.',
    choices: [{ label: 'Mitnehmen', effects: { resources: { food: 30, ore: 15, coins: 50 } } }],
  },
  {
    id: 'quelle', icon: '♨️', title: 'Heiße Quelle', weight: 1,
    text: 'In einer Felsspalte ist eine heiße Quelle entsprungen. Ein Bad wirkt Wunder.',
    choices: [{ label: 'Alle baden lassen (alle geheilt)', effects: { heal: true, morale: 5 } }],
  },
];
