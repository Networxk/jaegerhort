// Spielzustand: Aufbau und Such-Helfer. Der Zustand ist ein reines JSON-Objekt (speicherbar).
import { CONFIG } from '../config.js';
import { ROOMS } from '../data/rooms.js';

export function createEmptyState(now = Date.now()) {
  return {
    version: CONFIG.saveVersion,
    createdAt: now,
    time: now,                 // Spielzeit in ms, läuft synchron zur echten Zeit
    nextUid: 1,
    resources: { ...CONFIG.startResources },
    floors: CONFIG.startFloors,
    rooms: [],
    hunters: [],
    inventory: { mats: {}, gear: [], chests: {} },
    expeditions: [],
    reports: [],
    explorations: [],
    exploreReports: [],
    companions: [],
    incident: null,
    pendingEvent: null,
    hungry: false,
    timers: { event: CONFIG.randomEvents.firstDelaySec, incident: CONFIG.incidents.firstDelaySec },
    stats: { collected: {}, hunts: {}, huntsTotal: 0, crafted: 0, upgrades: 0, trained: 0, recruited: 0, incidentsWon: 0, built: 0, chestsOpened: 0, explorations: 0, vetHunts: {}, vetHuntsTotal: 0, bestStreak: 0, traderBought: 0, gearUpgrades: 0, masterHunts: {}, legendHunts: {} },
    bounties: { list: [], nextAt: 0, marks: 0, done: 0, weekly: null, bought: [] },
    arena: { day: null, used: 0, best: 0, week: null, weekBest: 0, runs: 0, run: null },
    trader: null,
    research: { levels: {}, active: null },
    season: null,
    caravans: [],
    decor: [],
    rankSeen: null,
    squads: [],
    siege: null,
    siegeLast: 0,
    siegeReport: null,
    alpha: null,
    depth: { best: 0, run: null, week: null, lastReport: null, runs: 0 },
    huntSeason: null,
    fame: { past: 0, history: [] },
    chapters: { done: [], claimed: [], seen: [], sieges: [], siegeTry: {} },
    wonders: { built: [], current: null },
    elixirs: {},
    raid: null,
    outposts: { list: {}, plague: null, plagueAt: 0 },
    heroes: { saga: null, steps: {}, stars: {}, seen: [] },
    festival: null,
    quests: { claimed: [] },
    achievements: { claimed: [], notified: [], ready: false },
    daily: { day: null, streak: 0, loginPending: false, missions: [], bonusClaimed: false },
  };
}

export const nextUid = (state) => state.nextUid++;

export const getRoom = (state, uid) => state.rooms.find((r) => r.uid === uid) || null;
export const getHunter = (state, uid) => state.hunters.find((h) => h.uid === uid) || null;

export function roomAt(state, floor, slot) {
  return state.rooms.find((r) => r.floor === floor && slot >= r.slot && slot < r.slot + r.width) || null;
}

export const roomDef = (room) => ROOMS[room.type];

export function roomCapacity(room) {
  const def = ROOMS[room.type];
  return (def.workersPerModule ?? CONFIG.workersPerModule) * room.width;
}

// Räume in Lesereihenfolge: oben nach unten, links nach rechts.
export function sortedRooms(state) {
  return [...state.rooms].sort((a, b) => a.floor - b.floor || a.slot - b.slot);
}

export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export function weightedPick(list, weightKey = 'w') {
  const total = list.reduce((s, e) => s + (e[weightKey] ?? 1), 0);
  let r = Math.random() * total;
  for (const e of list) {
    r -= e[weightKey] ?? 1;
    if (r <= 0) return e;
  }
  return list[list.length - 1];
}
