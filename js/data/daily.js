// Täglicher Login-Bonus und Tagesmissionen.
//
// LOGIN_REWARDS: Belohnung für Tag 1–7 einer Login-Serie (danach beginnt der Kalender von vorn).
//   Format wie Ereignis-Effekte (siehe data/events.js), zusätzlich chests: { kistenId: Anzahl }.
//   Ressourcen wachsen mit dem Spielfortschritt.
//
// MISSION_POOL: Jeden Tag werden CONFIG.daily.missionCount Missionen daraus gezogen.
//   id, icon, title
//   text(n)     Beschreibung mit der Zielmenge n
//   type        Zähler aus systems/quests.js → QUEST_TYPES (muss ein fortlaufender Zähler sein:
//               collect, hunt, craft, upgrade, train, recruit, builds, explore)
//   target      je nach Typ (z. B. Ressource oder 'any')
//   amount(s)   Zielmenge, abhängig vom Spielstand s
//   condition(s) optional: nur ziehen, wenn erfüllbar
//   reward      Belohnung (Ressourcen wachsen mit dem Spielfortschritt)

const round10 = (n) => Math.max(10, Math.round(n / 10) * 10);
const has = (s, type) => s.rooms.some((r) => r.type === type);

export const LOGIN_REWARDS = [
  { resources: { coins: 100 } },
  { resources: { food: 60, herbs: 40 } },
  { resources: { potions: 2 } },
  { resources: { coins: 250, ore: 40 } },
  { chests: { jagd: 1 } },
  { resources: { coins: 400, potions: 3 } },
  { chests: { aeltesten: 1 } },
];

export const MISSION_POOL = [
  {
    id: 'food', icon: '🍖', title: 'Volle Vorratskammer',
    text: (n) => `Sammle ${n} Proviant.`,
    type: 'collect', target: 'food', amount: (s) => round10(15 * s.hunters.length),
    reward: { resources: { coins: 150 } },
  },
  {
    id: 'herbs', icon: '🌿', title: 'Kräuterkunde',
    text: (n) => `Sammle ${n} Kräuter.`,
    type: 'collect', target: 'herbs', amount: (s) => round10(8 * s.hunters.length),
    reward: { resources: { coins: 120, potions: 1 } },
  },
  {
    id: 'ore', icon: '🪨', title: 'Erzader',
    text: (n) => `Sammle ${n} Erz.`,
    type: 'collect', target: 'ore', amount: (s) => round10(6 * s.hunters.length),
    condition: (s) => has(s, 'mine'),
    reward: { resources: { coins: 150 } },
  },
  {
    id: 'coins', icon: '🪙', title: 'Gute Geschäfte',
    text: (n) => `Nimm ${n} Münzen im Handelsposten ein.`,
    type: 'collect', target: 'coins', amount: (s) => round10(30 * s.hunters.length),
    condition: (s) => has(s, 'trade'),
    reward: { resources: { ore: 40 } },
  },
  {
    id: 'hunt', icon: '🏹', title: 'Jagdfieber',
    text: (n) => `Schließe ${n} Jagden erfolgreich ab.`,
    type: 'hunt', target: 'any', amount: () => 2,
    reward: { resources: { coins: 250, potions: 1 } },
  },
  {
    id: 'craft', icon: '🔨', title: 'Am Amboss',
    text: (n) => `Stelle ${n} Ausrüstungsteil${n > 1 ? 'e' : ''} her.`,
    type: 'craft', amount: () => 1,
    condition: (s) => has(s, 'forge'),
    reward: { resources: { coins: 200, ore: 30 } },
  },
  {
    id: 'train', icon: '💪', title: 'Schweiß und Schwielen',
    text: (n) => `Trainiere ${n} Wertpunkte.`,
    type: 'train', amount: () => 2,
    condition: (s) => s.rooms.some((r) => ['arena', 'climb', 'trail', 'archive', 'tavern'].includes(r.type)),
    reward: { resources: { coins: 250 } },
  },
  {
    id: 'upgrade', icon: '⬆️', title: 'Baumeister',
    text: () => 'Baue einen Raum aus.',
    type: 'upgrade', amount: () => 1,
    reward: { resources: { coins: 200 } },
  },
  {
    id: 'build', icon: '🏗️', title: 'Neues Fundament',
    text: () => 'Baue einen neuen Raum.',
    type: 'builds', amount: () => 1,
    reward: { resources: { coins: 150, ore: 20 } },
  },
  {
    id: 'recruit', icon: '🧑', title: 'Frisches Blut',
    text: () => 'Wirb einen neuen Jäger an.',
    type: 'recruit', amount: () => 1,
    condition: (s) => has(s, 'quarters'),
    reward: { resources: { coins: 150, food: 50 } },
  },
  {
    id: 'explore', icon: '🧭', title: 'Fernweh',
    text: () => 'Schließe eine Erkundung ab.',
    type: 'explore', amount: () => 1,
    reward: { resources: { coins: 200, herbs: 30 } },
  },
  // v0.25: Spätspiel-Missionen
  {
    id: 'vet', icon: '★', title: 'Veteranenjagd',
    text: () => 'Erlege ein Veteranen-Monster (★, ★★ oder ★★★).',
    type: 'vetTotal', amount: () => 1,
    condition: (s) => (s.stats.vetHuntsTotal || 0) > 0,
    reward: { resources: { coins: 300, potions: 2 } },
  },
  {
    id: 'bounty', icon: '🎯', title: 'Steckbrief',
    text: () => 'Erfülle ein Kopfgeld und hol es am Brett ab.',
    type: 'bounties', amount: () => 1,
    condition: (s) => (s.bounties?.list?.length || 0) > 0,
    reward: { resources: { coins: 300 }, marks: 1 },
  },
  {
    id: 'arena', icon: '🏟️', title: 'In die Arena',
    text: () => 'Bestreite einen Lauf in der Bestienarena.',
    type: 'arenaRuns', amount: () => 1,
    condition: (s) => (s.stats.hunts.klingenkralle || 0) > 0,
    reward: { resources: { coins: 250, potions: 1 } },
  },
  {
    id: 'depth', icon: '🕳️', title: 'Hinab',
    text: (n) => `Schaffe ${n} Ebenen in der Grollenden Tiefe.`,
    type: 'depthFloors', amount: () => 5,
    condition: (s) => (s.stats.depthFloors || 0) > 0,
    reward: { resources: { coins: 300 } },
  },
  // v1.0: selbst jagen, Außenposten
  {
    id: 'selfhunt', icon: '🎮', title: 'Selbst ist der Jäger',
    text: () => 'Gewinne einen selbst gesteuerten Kampf (🎮 Selbst jagen oder Arena).',
    type: 'selfWins', amount: () => 1,
    condition: (s) => s.stats.huntsTotal >= 3,
    reward: { resources: { coins: 300, potions: 2 } },
  },
  {
    id: 'dodge', icon: '🌀', title: 'Leichtfüßig',
    text: (n) => `Weiche ${n} Angriffen aus, wenn du selbst jagst.`,
    type: 'dodges', amount: () => 8,
    condition: (s) => (s.stats.selfWins || 0) > 0,
    reward: { resources: { coins: 250 }, marks: 1 },
  },
  {
    id: 'outposts', icon: '🛖', title: 'Nachschub',
    text: (n) => `Leere ${n}-mal einen Außenposten.`,
    type: 'outpostHauls', amount: (s) => Math.min(4, Object.keys(s.outposts?.list || {}).length),
    condition: (s) => Object.keys(s.outposts?.list || {}).length > 0,
    reward: { resources: { coins: 250, herbs: 40 } },
  },
  {
    id: 'potions', icon: '🧪', title: 'Heiltrankbrauer',
    text: (n) => `Sammle ${n} Heiltränke aus dem Lazarett.`,
    type: 'collect', target: 'potions', amount: () => 3,
    condition: (s) => has(s, 'infirmary'),
    reward: { resources: { coins: 200 } },
  },
];

// Belohnung, wenn alle Tagesmissionen erledigt sind.
export const MISSION_BONUS = { chests: { jagd: 1 } };
