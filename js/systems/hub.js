// Dorfzentrale: sammelt aus allen Systemen, was abzuholen ist, was sich jetzt lohnt und was gerade läuft.
// Reine Logik (testbar); Oberfläche in ui/panels/hub.js. Neues System = Eintrag in SOURCES bzw. hubActions.
import { ROOMS } from '../data/rooms.js';
import { CARAVANS } from '../data/caravans.js';
import { RESEARCH } from '../data/research.js';
import { MATERIALS } from '../data/items.js';
import { CHESTS } from '../data/chests.js';
import { COMPANIONS } from '../data/companions.js';
import { DECOR } from '../data/decor.js';
import { RESOURCES } from '../data/resources.js';
import { ELIXIRS } from '../data/elixirs.js';
import { MONSTERS } from '../data/monsters.js';
import { WONDERS } from '../data/wonders.js';
import { quietly, emit } from '../core/bus.js';
import { claimLogin, claimMission, claimMissionBonus, missionViews, allMissionsClaimed, claimableDailyCount } from './daily.js';
import { activeQuests, isComplete, claimQuest, claimableCount } from './quests.js';
import { currentChapter, chapterQuests, claimChapterQuest, chapterClaimable, nextChapter, chapterDate } from './chapters.js';
import { ACHIEVEMENTS } from '../data/achievements.js';
import { isAchieved, isClaimed, claimAchievement, claimableAchievements } from './achievements.js';
import { claimAllSeason, seasonClaimable as levelsClaimable, seasonInfo } from './huntseason.js';
import { claimSeasonGoal, seasonClaimable as goalClaimable } from './seasonal.js';
import { bountyClaimable, claimContract, claimWeekly as claimBountyWeekly, contractDone } from './bounties.js';
import { weeklyRewards, claimWeekly, weeklyClaimable } from './depth.js';
import { collectAll, readyCount, trainableIdle } from './production.js';
import { totalChests } from './chests.js';
import { readySquads } from './squads.js';
import { injuredHunters, canWork, maxHp } from './hunters.js';
import { alphaActive } from './alpha.js';
import { archiveLevel, researchStatus, researchRemaining } from './research.js';
import { caravanStatus, caravanSlots } from './caravans.js';
import { isForgeIdle, craftDuration } from './crafting.js';
import { wondersAvailable, wonderCurrent } from './wonders.js';
import { mergeableCount } from './companions.js';
import { openSpecCount } from './specs.js';
import { isDamaged } from './bonuses.js';
import { repairCost, upgradeStatus, buildStatus } from './rooms.js';
import { upgradeGearStatus } from './gear.js';
import { arenaOpen, ticketsLeft, arenaState } from './arena.js';
import { maxDefeatedTier } from './expeditions.js';
import { rankInfo } from './rank.js';
import { RANK_PERKS } from '../data/ranks.js';
import { REGIONS } from '../data/regions.js';
import { readyOutposts, collectOutposts, outpostStatus, getOutpost } from './outposts.js';

// ── Abholen ──────────────────────────────────────────────
// Jede Quelle: wie viel liegt bereit, und wie holt man alles ab?
const SOURCES = [
  { id: 'daily', icon: '🌅', name: 'Login und Tagesmissionen', count: claimableDailyCount, claim: (s) => {
    claimLogin(s);
    for (const m of missionViews(s)) if (m.done && !m.claimed) claimMission(s, m.id);
    if (allMissionsClaimed(s)) claimMissionBonus(s);
  } },
  { id: 'quests', icon: '📜', name: 'Aufträge', count: claimableCount, claim: (s) => {
    for (let i = 0; i < 80; i++) { const q = activeQuests(s).find((x) => isComplete(s, x)); if (!q || !claimQuest(s, q.id).ok) break; }
  } },
  { id: 'chapter', icon: '📖', name: 'Chronik', count: chapterClaimable, claim: (s) => {
    for (let i = 0; i < 12; i++) {
      const ch = currentChapter(s);
      const q = ch && chapterQuests(s, ch.id).find((x) => x.complete && !x.claimed && !x.locked);
      if (!q || !claimChapterQuest(s, q.id).ok) break;
    }
  } },
  { id: 'achievements', icon: '🏅', name: 'Erfolge', count: claimableAchievements, claim: (s) => {
    for (const a of ACHIEVEMENTS) if (!isClaimed(s, a) && isAchieved(s, a)) claimAchievement(s, a.id);
  } },
  { id: 'season', icon: '🍂', name: 'Jagdsaison', count: levelsClaimable, claim: (s) => { claimAllSeason(s); } },
  { id: 'event', icon: '🎪', name: 'Ereignis', count: goalClaimable, claim: (s) => { claimSeasonGoal(s); } },
  { id: 'bounties', icon: '🎯', name: 'Kopfgelder', count: bountyClaimable, claim: (s) => {
    for (const c of [...(s.bounties?.list || [])]) if (contractDone(s, c)) claimContract(s, c.uid);
    claimBountyWeekly(s);
  } },
  { id: 'depth', icon: '🕳️', name: 'Tiefe (Woche)', count: weeklyClaimable, claim: (s) => {
    for (const r of weeklyRewards(s)) if (r.reached && !r.claimed) claimWeekly(s, r.floor);
  } },
  { id: 'outposts', icon: '🛖', name: 'Außenposten', count: readyOutposts, claim: (s) => { collectOutposts(s); } },
  { id: 'rooms', icon: '🧺', name: 'Ernte', count: readyCount, claim: (s) => { collectAll(s); } },
];
// Weitere Quellen (Helden, Außenposten, Feste) melden sich selbst an – so bleibt diese Datei frei von Kreisen.
export function registerSource(src) { if (!SOURCES.some((x) => x.id === src.id)) SOURCES.push(src); }

export const claimables = (state) => SOURCES.map((x) => ({ id: x.id, icon: x.icon, name: x.name, n: x.count(state) || 0 })).filter((x) => x.n > 0);
export const claimableTotal = (state, { rooms = true } = {}) => claimables(state).reduce((n, x) => n + (rooms || x.id !== 'rooms' ? x.n : 0), 0);

// Bestand festhalten, um danach zu zeigen, was dazugekommen ist
function snapshot(s) {
  return {
    res: { ...s.resources }, chests: { ...s.inventory.chests }, mats: { ...s.inventory.mats }, marks: s.bounties?.marks || 0,
    pets: new Set(s.companions.map((c) => c.uid)), decor: new Set(s.decor || []), elixirs: { ...(s.elixirs || {}) }, hunters: s.hunters.length,
  };
}
function gains(before, s) {
  const out = [];
  const add = (icon, name, n, rank) => { if (n > 0) out.push({ icon, name, n, rank }); };
  for (const c of s.companions) if (!before.pets.has(c.uid)) out.push({ icon: COMPANIONS[c.id].icon, name: `${COMPANIONS[c.id].name} (Begleiter)`, n: 1, rank: 0 });
  for (const id of s.decor || []) if (!before.decor.has(id)) out.push({ icon: DECOR[id]?.icon, name: DECOR[id]?.name, n: 1, rank: 0 });
  for (const [id, n] of Object.entries(s.inventory.chests || {})) add(CHESTS[id]?.icon, CHESTS[id]?.name, n - (before.chests[id] || 0), 1);
  add('🎖️', 'Jagdmarken', (s.bounties?.marks || 0) - before.marks, 2);
  for (const [id, n] of Object.entries(s.inventory.mats)) add(MATERIALS[id]?.icon, MATERIALS[id]?.name, n - (before.mats[id] || 0), MATERIALS[id]?.rarity >= 3 ? 2 : 4);
  for (const [id, n] of Object.entries(s.elixirs || {})) add(ELIXIRS[id]?.icon, ELIXIRS[id]?.name, n - (before.elixirs[id] || 0), 3);
  for (const [res, n] of Object.entries(s.resources)) add(RESOURCES[res]?.icon, RESOURCES[res]?.name, Math.floor(n - (before.res[res] || 0)), 5);
  add('🧑', 'Neue Jäger', s.hunters.length - before.hunters, 1);
  return out.sort((a, b) => a.rank - b.rank || b.n - a.n);
}

// Alles abholen, was irgendwo bereitliegt. Liefert { n, gains: [{icon, name, n}], from: [Quellen] }.
export function claimEverything(state) {
  const from = claimables(state);
  if (!from.length) return { n: 0, gains: [], from };
  const before = snapshot(state);
  quietly(() => {
    // zwei Runden: Abgeholtes (z. B. Münzen, Marken) kann weitere Aufträge und Erfolge erfüllen
    for (let round = 0; round < 3; round++) {
      const open = SOURCES.filter((x) => (x.count(state) || 0) > 0);
      if (!open.length) break;
      for (const x of open) x.claim(state);
    }
  });
  emit('structure');
  return { n: from.reduce((a, x) => a + x.n, 0), gains: gains(before, state), from };
}

// ── Vorschläge ───────────────────────────────────────────
// Was lohnt sich jetzt? id → Aktion in ui/panels/hub.js; prio: höher = weiter oben
export const freeHunters = (state) => state.hunters.filter((h) => canWork(h) && h.hp >= maxHp(state, h) * 0.6);

export function bestCaravan(state) {
  if ((state.caravans?.length || 0) >= caravanSlots(state)) return null;
  const ok = Object.keys(CARAVANS).filter((id) => caravanStatus(state, id).ok);
  return ok.sort((a, b) => (CARAVANS[b].minTier || 0) - (CARAVANS[a].minTier || 0) || CARAVANS[b].hours - CARAVANS[a].hours)[0] || null;
}
export const upgradableRooms = (state) => state.rooms.filter((r) => upgradeStatus(state, r).ok);
export const upgradableGear = (state) => {
  const worn = new Set(state.hunters.flatMap((h) => [h.weapon, h.armor]));
  return state.inventory.gear.filter((g) => worn.has(g.uid) && upgradeGearStatus(state, g).ok);
};
export const damagedRooms = (state) => state.rooms.filter((r) => isDamaged(state, r));
export const openResearch = (state) => (archiveLevel(state) && !state.research?.active ? Object.keys(RESEARCH).filter((id) => researchStatus(state, id).ok) : []);
export const buildableWorkshops = (state) => Object.keys(ROOMS).filter((t) => ROOMS[t].unique && ROOMS[t].chapter && !state.rooms.some((r) => r.type === t) && buildStatus(state, t).ok);

const EXTRA = []; // Vorschläge weiterer Systeme (registerAction)
export function registerAction(fn) { if (!EXTRA.includes(fn)) EXTRA.push(fn); }

export function hubActions(state) {
  const out = [];
  const add = (prio, id, icon, title, sub, label, data = null) => out.push({ prio, id, icon, title, sub, label, data });
  const potions = Math.floor(state.resources.potions || 0);

  if (state.incident) add(100, 'incident', '⚔️', 'Überfall im Dorf!', `${MONSTERS[state.incident.monsterId].name} wütet gerade.`, 'Hilfe schicken');
  const hurt = injuredHunters(state);
  const down = hurt.filter((h) => h.down).length;
  if (hurt.length && potions) add(down ? 90 : 45, 'heal', '🩹', `${hurt.length} verletzt${down ? `, ${down} ohnmächtig` : ''}`, `${potions} Heiltränke im Lager`, 'Alle heilen');
  if (alphaActive(state) && !state.expeditions.some((e) => e.veteran === 'alpha')) add(88, 'alpha', '🐾', `Alpha-${MONSTERS[state.alpha.monsterId].name} ist da!`, 'Nur für kurze Zeit – Klauen und Herzen für die beste Ausrüstung', 'Jagen', { until: state.alpha.endsAt });
  const plague = state.outposts?.plague;
  if (plague) add(86, 'plague', '⚠️', `${REGIONS[plague.id].name}: Außenposten belagert`, `Jage ${MONSTERS[REGIONS[plague.id].monster].name} – Lohn: Kiste, 2 Jagdmarken, 12 h doppelter Ertrag`, 'Jagen', { id: plague.id });
  const spots = Object.keys(REGIONS).filter((id) => outpostStatus(state, id).ok);
  const fresh = spots.filter((id) => !getOutpost(state, id));
  if (fresh.length) add(65, 'outpost', '🛖', fresh.length > 1 ? `${fresh.length} neue Außenposten möglich` : 'Neuer Außenposten möglich', fresh.slice(0, 3).map((id) => REGIONS[id].name).join(', '), 'Gründen');
  else if (spots.length) add(53, 'outpost', '🛖', `${spots.length} Außenposten ausbaubar`, spots.slice(0, 3).map((id) => REGIONS[id].name).join(', '), 'Ansehen');
  const chests = totalChests(state);
  if (chests) add(80, 'chests', '🎁', `${chests} Kiste${chests > 1 ? 'n' : ''} ungeöffnet`, 'Münzen, Material, Ausrüstung, Jungtiere', 'Öffnen');
  const squads = readySquads(state);
  if (squads) add(76, 'squads', '🚩', `${squads} Trupp${squads > 1 ? 's' : ''} bereit`, 'Alle auf einmal losschicken', 'Los!');
  const dmg = damagedRooms(state);
  if (dmg.length) add(74, 'repair', '🔧', `${dmg.length} ${dmg.length > 1 ? 'Räume' : 'Raum'} beschädigt`, 'Arbeiten nur halb so schnell', 'Reparieren', { cost: dmg.reduce((n, r) => n + repairCost(state, r).coins, 0) });
  const res = openResearch(state);
  if (res.length) add(70, 'research', '📚', 'Das Archiv ruht', `${res.length} Projekt${res.length > 1 ? 'e' : ''} bezahlbar`, 'Forschen');
  const car = bestCaravan(state);
  if (car) add(66, 'caravan', '🐫', 'Eine Karawane wartet', `${CARAVANS[car].icon} ${CARAVANS[car].name} · ${CARAVANS[car].hours} h`, 'Losschicken', { id: car });
  if (isForgeIdle(state)) add(60, 'forge', '🔨', 'Die Schmiede ruht', 'Neue Ausrüstung schmieden oder vormerken', 'Rezepte');
  const gear = upgradableGear(state);
  if (gear.length) add(58, 'gear', '⏫', `${gear.length} getragene${gear.length > 1 ? '' : 's'} Teil${gear.length > 1 ? 'e' : ''} verbesserbar`, 'Alles Nötige liegt im Lager', 'Ansehen');
  const rooms = upgradableRooms(state);
  if (rooms.length) add(54, 'rooms', '⬆️', `${rooms.length} Raum${rooms.length > 1 ? 'ausbauten' : 'ausbau'} bezahlbar`, rooms.slice(0, 3).map((r) => ROOMS[r.type].name).join(', '), 'Ansehen');
  const shops = buildableWorkshops(state);
  if (shops.length) add(56, 'workshop', ROOMS[shops[0]].icon, `${ROOMS[shops[0]].name} baubar`, 'Auf einen freien Platz (+) im Dorf tippen', 'Zum Dorf');
  if (wondersAvailable(state) > 0 && !wonderCurrent(state)) add(64, 'wonder', '🏛️', 'Ein Dorfwunder ist baubar', 'Großprojekt mit dauerhaftem Bonus', 'Ansehen');
  if (arenaOpen(state) && (ticketsLeft(state) > 0 || arenaState(state).run)) add(52, 'arena', '🏟️', arenaState(state).run ? 'Dein Arena-Lauf ist noch offen' : `${ticketsLeft(state)} Arena-Tickets heute`, `Rekord: Runde ${arenaState(state).best || '–'}`, 'In die Arena');
  const merges = mergeableCount(state);
  if (merges) add(50, 'merge', '✨', `${merges} Begleiter-Verschmelzung${merges > 1 ? 'en' : ''}`, 'Gleiche Tiere werden zu einem stärkeren', 'Ansehen');
  const spec = openSpecCount(state);
  if (spec) add(48, 'spec', '🎓', `${spec} Jäger ohne Spezialisierung`, 'Kostenloser Dauerbonus ab Stufe 10', 'Wählen');
  const idle = state.hunters.filter((h) => !h.roomUid && canWork(h)).length;
  if (trainableIdle(state) > 0) add(40, 'train', '💪', `${trainableIdle(state)} Untätige könnten trainieren`, 'Plätze in den Trainingsräumen sind frei', 'Zuweisen');
  else if (idle >= 4) add(36, 'idle', '🧑‍🌾', `${idle} Jäger sind untätig`, 'Auf Jagd schicken, erkunden lassen oder Arbeit geben', 'Zuweisen');
  if (!state.depth?.run && freeHunters(state).length >= 3 && (state.stats.hunts.klingenkralle || 0) > 0) add(38, 'depth', '🕳️', 'Kein Trupp in der Tiefe', `Rekord: Ebene ${state.depth?.best || 0} · läuft auch, wenn die App zu ist`, 'Planen');
  for (const fn of EXTRA) for (const a of fn(state) || []) out.push(a);
  return out.sort((a, b) => b.prio - a.prio);
}

// ── Läuft gerade ─────────────────────────────────────────
const LIVE = []; // weitere laufende Dinge anderer Systeme
export function registerRunning(fn) { if (!LIVE.includes(fn)) LIVE.push(fn); }
export function running(state) {
  const out = [];
  const T = state.time;
  if (state.expeditions.length) out.push({ icon: '🏹', text: `${state.expeditions.length} Jagd${state.expeditions.length > 1 ? 'en' : ''}`, until: Math.min(...state.expeditions.map((e) => e.endsAt)) });
  if (state.explorations.length) out.push({ icon: '🧭', text: `${state.explorations.length} Erkundung${state.explorations.length > 1 ? 'en' : ''}`, until: Math.min(...state.explorations.map((e) => (e.returning ? e.returnAt : e.endsAt))) });
  for (const c of state.caravans || []) out.push({ icon: CARAVANS[c.id]?.icon || '🐫', text: CARAVANS[c.id]?.name || 'Karawane', until: c.endsAt });
  if (state.research?.active) { const a = state.research.active; out.push({ icon: RESEARCH[a.id].icon, text: `${RESEARCH[a.id].name} ${a.level}`, until: T + researchRemaining(state) * 1000 }); }
  const w = wonderCurrent(state);
  if (w) out.push({ icon: WONDERS[w.id].icon, text: WONDERS[w.id].name, until: w.endsAt });
  for (const r of state.rooms) {
    if (!r.craft) continue;
    const dur = craftDuration(state, r, r.craft.gearId);
    if (Number.isFinite(dur)) out.push({ icon: '🔨', text: 'Schmiede', until: T + (1 - r.craft.progress) * dur * 1000 });
  }
  if (state.depth?.run) out.push({ icon: '🕳️', text: `Tiefe: Ebene ${state.depth.run.floor}`, until: state.depth.run.nextAt || null });
  for (const fn of LIVE) out.push(...(fn(state) || []));
  return out.filter((x) => !x.until || x.until > T).sort((a, b) => (a.until || Infinity) - (b.until || Infinity));
}

// ── Nächste Ziele ────────────────────────────────────────
const GOALS = []; // Ziele weiterer Systeme (Helden …)
export function registerGoal(fn) { if (!GOALS.includes(fn)) GOALS.push(fn); }
const YOUNG = 8; // bis zu dieser erlegten Monsterstufe gilt ein Dorf als jung: Auftrag zuerst, noch keine Chronik
export function goals(state) {
  const young = maxDefeatedTier(state) < YOUNG;
  const out = GOALS.flatMap((fn) => fn(state) || []);
  const quest = activeQuests(state).filter((x) => !isComplete(state, x)).map((q) => ({ id: 'quest', icon: '📜', title: q.title, sub: q.text, quest: q }))[0];
  if (young && quest) out.unshift(quest);
  const r = rankInfo(state);
  if (!r.max) {
    const perk = RANK_PERKS.find((p) => p.rank > r.rank);
    out.push({ id: 'rank', icon: '🎖️', title: `Jägerrang ${r.rank + 1}`, sub: perk ? `Rang ${perk.rank}: ${perk.icon} ${perk.text}` : '', p: r.progress, text: `${Math.round(r.next - r.points)} Punkte fehlen` });
  }
  const ch = !young && currentChapter(state);
  if (young) { /* die Chronik beginnt bei den großen Monstern */ } else if (ch) {
    const q = chapterQuests(state, ch.id).find((x) => !x.claimed);
    if (q) out.push({ id: 'chapter', icon: '📖', title: `Chronik ${ch.id}: ${q.title}`, sub: q.text, p: q.progress / q.amount, text: `${q.progress}/${q.amount}` });
  } else {
    const n = nextChapter(state);
    if (n && chapterDate(n) > state.time) out.push({ id: 'chapter', icon: '📖', title: `Kapitel ${n.id} der Chronik`, sub: n.title || '', until: chapterDate(n), p: null });
  }
  const hs = seasonInfo(state);
  if (hs?.def && hs.level < 30) out.push({ id: 'season', icon: hs.def.icon, title: `Saisonstufe ${hs.level + 1}`, sub: hs.def.name, p: hs.progress, text: `${Math.round(hs.next - hs.points)} Punkte fehlen` });
  if (!young && quest) out.push(quest);
  return out;
}
