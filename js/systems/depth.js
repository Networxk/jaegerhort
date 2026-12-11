// Grollende Tiefe: endlose Ebenen unter dem Dorf. Ein Trupp steigt Ebene für Ebene hinab (je CONFIG.depth.floorSec),
// kämpft automatisch, Lebenspunkte und Tränke tragen sich weiter. Alle 5 Ebenen wartet ein Wächter.
// Bestmarke, Kontrollpunkte (alle 5 Ebenen) und eine wechselnde Wochenregel. Läuft auch offline.
// Belohnungen: Münzen, Monster-Material und Tiefenkristalle (für Ausrüstung über +5).
import { CONFIG } from '../config.js';
import { MONSTERS } from '../data/monsters.js';
import { DEPTH_RULES, DEPTH_ROTATION, DEPTH_WEEKLY } from '../data/depth.js';
import { nextUid, getHunter, clamp, weightedPick } from '../core/state.js';
import { maxHp, addXp, unassignHunter, assignHunter, canWork } from './hunters.js';
import { addResource } from './economy.js';
import { addMat } from './inventory.js';
import { applyEffects } from './effects.js';
import { partyFor, simulateCombat, huntPartyMax } from './expeditions.js';
import { bonus, dayNumber } from './bonuses.js';
import { withPet } from './companions.js';
import { activeSet } from './gear.js';
import { addChest } from './chests.js';
import { MATERIALS } from '../data/items.js';
import { contentOpen } from './chapteropen.js';
import { applyElixir, useElixir } from './elixirs.js';
import { emit } from '../core/bus.js';

const D = () => CONFIG.depth;
const ALL = Object.keys(MONSTERS).sort((a, b) => MONSTERS[a].tier - MONSTERS[b].tier);
// Monster der Tiefe nach Stärke – Urwesen erst, wenn ihr Chronik-Kapitel offen ist
const orderFor = (state) => (state ? ALL.filter((id) => contentOpen(state, MONSTERS[id].chapter)) : ALL.filter((id) => !MONSTERS[id].chapter));

export const depthState = (state) => (state.depth ||= { best: 0, run: null, week: null, lastReport: null, runs: 0 });

// ── Woche ──
export const weekNumber = (ms) => Math.floor((dayNumber(ms) + 3) / 7); // Wochen beginnen montags
export const weekRuleId = (ms) => DEPTH_ROTATION[((weekNumber(ms) % DEPTH_ROTATION.length) + DEPTH_ROTATION.length) % DEPTH_ROTATION.length];
export const weekRule = (state) => DEPTH_RULES[weekRuleId(state.time)];
export function weekInfo(state) {
  const d = depthState(state);
  const id = weekNumber(state.time);
  if (d.week?.id !== id) d.week = { id, best: 0, claimed: [] };
  return d.week;
}
export const weekEndsAt = (state) => (weekNumber(state.time) + 1) * 7 * 864e5 - 3 * 864e5 + new Date(state.time).getTimezoneOffset() * 60e3;

// ── Ebenen ──
export const isBossFloor = (f) => f % D().bossEvery === 0;
export const floorMonsterId = (f, state = null) => { const o = orderFor(state); return o[Math.min(o.length - 1, Math.floor((f - 1) / 2))]; };

export function floorStats(state, f) {
  const id = floorMonsterId(f, state);
  const m = MONSTERS[id];
  const rule = weekRule(state);
  const g = f - 1;
  const boss = isBossFloor(f);
  return {
    ...m, id, boss, floor: f, name: boss ? `Wächter: ${m.name}` : m.name,
    hp: Math.round(m.hp * (1 + D().hpGrowth * g) * (rule.hp || 1) * (boss ? D().bossHp : 1)),
    atk: Math.round(m.atk * (1 + D().atkGrowth * g) * (rule.atk || 1) * (boss ? D().bossAtk : 1)),
    def: Math.round(m.def * (1 + D().defGrowth * g)),
  };
}

export function floorReward(state, f, mult = 1) {
  const m = floorStats(state, f);
  const rule = weekRule(state);
  const C = D().crystals;
  const crystals = Math.round((C.base + Math.floor(f / C.perFloors) + (m.boss ? C.boss : 0)) * (rule.crystals || 1) * (1 + bonus(state, 'depthCrystals')) * mult);
  const coins = Math.round(((m.coins[0] + m.coins[1]) / 2) * D().coinShare * (1 + D().hpGrowth * (f - 1)) * (rule.coins || 1) * mult);
  return { coins, crystals, xp: Math.round(m.xp * 0.5 * mult) };
}

// ── Zufall: Jede Ebene wird beim Betreten ausgewürfelt ──
// Elite-Eigenschaften: verändern Werte des Gegners
export const AFFIXES = {
  zaeh: { name: 'Zäh', icon: '🪨', hp: 1.5 },
  wuetend: { name: 'Wütend', icon: '💢', atk: 1.3 },
  gepanzert: { name: 'Gepanzert', icon: '🛡️', def: 1.7 },
  flink: { name: 'Flink', icon: '💨', hits: 1, atk: 0.8 },
  riese: { name: 'Riesig', icon: '⛰️', hp: 1.3, atk: 1.15 },
  verflucht: { name: 'Verflucht', icon: '🧿', elementShift: true },
};
export const FLOOR_TYPES = {
  fight: { name: 'Kampf', icon: '⚔️' }, elite: { name: 'Elite', icon: '💀' }, horde: { name: 'Horde', icon: '👹' },
  treasure: { name: 'Schatzkammer', icon: '💰' }, spring: { name: 'Quelle', icon: '⛲' }, trap: { name: 'Falle', icon: '🪤' },
  boss: { name: 'Wächter', icon: '👑' },
};
const ELEMS = ['feuer', 'eis', 'gift', 'donner'];
const WEAKNESS = { feuer: 'eis', eis: 'feuer', gift: 'donner', donner: 'gift' };
const pickW = (obj, rng) => { const tot = Object.values(obj).reduce((a, b) => a + b, 0); let r = rng() * tot; for (const [k, w] of Object.entries(obj)) { r -= w; if (r <= 0) return k; } return Object.keys(obj)[0]; };

export function makeFloor(state, f, rng = Math.random) {
  const ORDER = orderFor(state);
  const band = Math.min(ORDER.length - 1, Math.floor((f - 1) / 2));
  const type = isBossFloor(f) ? 'boss' : f <= 2 ? 'fight' : pickW(D().floorTypes, rng);
  // Aussehen/Element: Monster aus der Nähe des Bandes (auch mal ein stärkeres), Stärke bleibt an die Ebene gebunden
  const lo = Math.max(0, band - 3);
  const hi = Math.min(ORDER.length - 1, band + (rng() < 0.15 ? 1 : 0));
  const monsterId = type === 'boss' ? ORDER[band] : ORDER[lo + Math.floor(rng() * (hi - lo + 1))];
  const affixes = [];
  const want = type === 'elite' ? (f >= 15 ? 2 : 1) : type === 'boss' && f >= 10 ? 1 : 0;
  const keys = Object.keys(AFFIXES);
  while (affixes.length < want) { const k = keys[Math.floor(rng() * keys.length)]; if (!affixes.includes(k)) affixes.push(k); }
  const [v0, v1] = D().variance;
  return { floor: f, type, monsterId, affixes, variance: +(v0 + rng() * (v1 - v0)).toFixed(3), shift: ELEMS[Math.floor(rng() * 4)] };
}

// Gegnerwerte einer ausgewürfelten Ebene (null bei Ebenen ohne Kampf).
export function floorFoe(state, fl) {
  if (['treasure', 'spring', 'trap'].includes(fl.type)) return null;
  const base = floorStats(state, fl.floor); // Stärke des Bandes (inkl. Wächter-Faktor und Wochenregel)
  const look = MONSTERS[fl.monsterId];
  const foe = { ...look, id: fl.monsterId, boss: fl.type === 'boss', floor: fl.floor, hp: base.hp, atk: base.atk, def: base.def, hits: base.hits || 1, coins: base.coins, xp: base.xp };
  foe.hp *= fl.variance; foe.atk *= fl.variance;
  if (fl.type === 'horde') { foe.hp *= 1.7; foe.atk *= 1.2; }
  for (const k of fl.affixes) {
    const a = AFFIXES[k];
    if (a.hp) foe.hp *= a.hp;
    if (a.atk) foe.atk *= a.atk;
    if (a.def) foe.def *= a.def;
    if (a.hits) foe.hits += a.hits;
    if (a.elementShift) { foe.element = fl.shift; foe.weak = WEAKNESS[fl.shift]; }
  }
  foe.hp = Math.round(foe.hp); foe.atk = Math.round(foe.atk); foe.def = Math.round(foe.def);
  const prefix = fl.affixes.map((k) => AFFIXES[k].name).join(', ');
  foe.name = `${fl.type === 'boss' ? 'Wächter: ' : fl.type === 'horde' ? 'Horde: ' : ''}${look.name}${prefix ? ` (${prefix})` : ''}`;
  return foe;
}

export function floorLabel(fl) {
  const t = FLOOR_TYPES[fl.type];
  return `${t.icon} ${t.name}${fl.affixes.length ? ` · ${fl.affixes.map((k) => AFFIXES[k].icon).join('')}` : ''}`;
}

// Seltene Funde für eine Ebene würfeln
function rollFinds(state, fl, rng = Math.random) {
  const out = {};
  for (const [id, F] of Object.entries(D().finds)) {
    if (fl.floor < F.from) continue;
    let p = Math.min(F.max, F.chance + F.perFloor * (fl.floor - F.from));
    if (fl.type === 'elite') p += F.elite || 0;
    if (fl.type === 'horde') p += F.horde || 0;
    if (fl.type === 'treasure') p += F.treasure || 0;
    if (fl.type === 'boss') p = Math.max(p, F.boss || 0);
    if (['spring', 'trap'].includes(fl.type)) p = 0;
    let n = 0;
    while (p > 0 && n < 4) { if (rng() < Math.min(1, p)) n += 1; else break; p -= 1; }
    if (fl.type === 'boss' && id === 'abgrundsplitter') n = Math.max(n, 1 + Math.floor(fl.floor / 10));
    if (n) out[id] = n;
  }
  return out;
}

// Erreichbare Startebenen: 1 und jeder Kontrollpunkt (1, 6, 11, …) bis knapp über der Bestmarke.
export function checkpoints(state) {
  const best = depthState(state).best;
  const every = D().checkpointEvery;
  const out = [1];
  for (let f = every + 1; f - 1 <= best; f += every) out.push(f);
  return out;
}

export const depthPartyMax = (state) => Math.min(huntPartyMax(state), weekRule(state).maxParty || 99);

export function depthStatus(state, party, potions = 0, startFloor = 1) {
  const d = depthState(state);
  if (d.run) return { ok: false, reason: 'Ein Trupp ist schon in der Tiefe' };
  if (!party.length) return { ok: false, reason: 'Wähle mindestens einen Jäger' };
  if (party.length > depthPartyMax(state)) return { ok: false, reason: `Höchstens ${depthPartyMax(state)} Jäger${weekRule(state).maxParty ? ' (Wochenregel)' : ''}` };
  for (const uid of party) {
    const h = getHunter(state, uid);
    if (!h || !canWork(h)) return { ok: false, reason: `${h?.name || 'Jäger'} ist nicht bereit` };
    if (h.hp < maxHp(state, h) * 0.5) return { ok: false, reason: `${h.name} ist zu verletzt` };
  }
  if (potions > 0 && weekRule(state).noPotions) return { ok: false, reason: 'Diese Woche keine Tränke erlaubt' };
  if (potions > state.resources.potions) return { ok: false, reason: 'Nicht genug Heiltränke' };
  if (!checkpoints(state).includes(startFloor)) return { ok: false, reason: 'Diese Ebene ist noch nicht erreicht' };
  return { ok: true };
}

export function startDepth(state, party, potions = 0, startFloor = 1, { elixir = null } = {}) {
  const st = depthStatus(state, party, potions, startFloor);
  if (!st.ok) return st;
  const d = depthState(state);
  const run = {
    uid: nextUid(state), party: [...party], potionsLeft: potions, potionsTaken: potions, floor: startFloor, startFloor,
    startedAt: state.time, nextAt: state.time + D().floorSec * 1000, cleared: 0,
    loot: { coins: 0, crystals: 0, mats: {}, xp: 0 }, log: [], prevRooms: {}, rule: weekRuleId(state.time),
    elixir: elixir && useElixir(state, elixir) ? elixir : null,
  };
  for (const uid of party) {
    const h = getHunter(state, uid);
    run.prevRooms[uid] = h.roomUid;
    unassignHunter(state, uid, { silent: true });
    if (state.incident) state.incident.helpers = state.incident.helpers.filter((x) => x !== uid);
    h.expUid = run.uid;
  }
  state.resources.potions -= potions;
  run.next = makeFloor(state, startFloor);
  d.run = run;
  d.runs = (d.runs || 0) + 1;
  emit('depart', { avatars: party.map((uid) => getHunter(state, uid)).filter(Boolean).map((x) => withPet(state, x)) });
  emit('structure');
  emit('toast', { text: `🕳️ Der Trupp steigt in die Grollende Tiefe – Ebene ${startFloor}.` });
  return { ok: true, run };
}

// Wochenregel „Element“: passende Waffen stärker, andere schwächer. Abgrund-Set: +20 % in der Tiefe.
function ruleFighters(state, run, monsterId) {
  const rule = DEPTH_RULES[run.rule] || {};
  return applyElixir(partyFor(state, run.party.filter((uid) => getHunter(state, uid)), monsterId), run.elixir).map((f) => {
    const h = getHunter(state, f.uid);
    const abyss = h && activeSet(state, h) === 'abgrund' ? 1.2 : 1;
    return { ...f, atk: f.atk * abyss * (rule.element ? (f.wElem === rule.element ? 1.3 : 0.9) : 1) };
  });
}

const addLoot = (run, mats) => { for (const [id, n] of Object.entries(mats)) run.loot.mats[id] = (run.loot.mats[id] || 0) + n; };

function resolveFloor(state) {
  const d = depthState(state);
  const run = d.run;
  const f = run.floor;
  const fl = run.next || makeFloor(state, f);
  const hunters = run.party.map((uid) => getHunter(state, uid)).filter(Boolean);
  if (!hunters.length) { endDepth(state, 'retreat'); return; }
  const finds = rollFinds(state, fl);
  const findText = Object.entries(finds).map(([id, n]) => ` ${n}× ${MATERIALS[id].icon}`).join('');
  const m = floorFoe(state, fl);
  if (!m) {
    // Ebene ohne Kampf
    if (fl.type === 'treasure') {
      const rw = floorReward(state, f, 2.5);
      run.loot.coins += rw.coins;
      run.loot.crystals += rw.crystals;
      addLoot(run, finds);
      if (Math.random() < 0.4) { run.loot.chests = run.loot.chests || {}; const c = f >= 15 ? 'aeltesten' : 'jagd'; run.loot.chests[c] = (run.loot.chests[c] || 0) + 1; }
      run.log.unshift(`💰 Ebene ${f}: Schatzkammer! +${rw.coins} 🪙, +${rw.crystals} 🔹${findText}`);
    } else if (fl.type === 'spring') {
      for (const h of hunters) h.hp = Math.min(maxHp(state, h), h.hp + maxHp(state, h) * D().springHeal);
      run.potionsLeft += 1;
      run.log.unshift(`⛲ Ebene ${f}: Eine Quelle – der Trupp erholt sich und füllt einen Trank ab.`);
    } else {
      for (const h of hunters) h.hp = Math.max(1, h.hp - maxHp(state, h) * D().trapDamage);
      run.log.unshift(`🪤 Ebene ${f}: Eine Falle! Alle werden verletzt.`);
    }
  } else {
    const result = simulateCombat(ruleFighters(state, run, m.id), m, run.potionsLeft);
    run.potionsLeft -= result.potionsUsed;
    hunters.forEach((h, i) => { h.hp = Math.max(0, Math.round(result.party[i].hp)); });
    if (!result.success) {
      run.log.unshift(`❌ Ebene ${f}: ${m.name} war zu stark.`);
      endDepth(state, 'defeat');
      return;
    }
    // Ebene geschafft: Beute (Elite und Horde lohnen mehr)
    const mult = fl.type === 'elite' ? 1.6 : fl.type === 'horde' ? 1.5 : 1;
    const rw = floorReward(state, f, mult);
    run.loot.coins += rw.coins;
    run.loot.crystals += rw.crystals;
    run.loot.xp += rw.xp;
    const rolls = D().matRolls + (fl.type === 'boss' ? 2 : 0) + (fl.type === 'elite' ? 1 : 0) + (fl.type === 'horde' ? 2 : 0);
    for (let i = 0; i < rolls; i++) addLoot(run, { [weightedPick(m.drops).item]: 1 });
    addLoot(run, finds);
    const icon = { boss: '👑', elite: '💀', horde: '👹' }[fl.type] || '✅';
    run.log.unshift(`${icon} Ebene ${f}: ${m.name} besiegt (+${rw.crystals} 🔹${findText})`);
    if (fl.type === 'boss') emit('depthBoss', { floor: f, name: m.name });
  }
  run.cleared += 1;
  d.best = Math.max(d.best, f);
  const wk = weekInfo(state);
  wk.best = Math.max(wk.best, f);
  run.log.length = Math.min(run.log.length, 40);
  if (Object.keys(finds).length) run.rareFinds = (run.rareFinds || 0) + Object.values(finds).reduce((a, b) => a + b, 0);
  // kurze Rast: etwas Heilung
  for (const h of hunters) h.hp = Math.min(maxHp(state, h), h.hp + maxHp(state, h) * D().restHeal);
  // erschöpft und keine Tränke mehr → sicherer Rückzug
  const avg = hunters.reduce((a, h) => a + h.hp / maxHp(state, h), 0) / hunters.length;
  if (avg < D().retreatHp && run.potionsLeft <= 0) {
    run.log.unshift('🏳️ Erschöpft – der Trupp kehrt mit der Beute um.');
    endDepth(state, 'retreat');
    return;
  }
  run.floor += 1;
  run.next = makeFloor(state, run.floor);
  run.nextAt += D().floorSec * 1000;
  emit('structure');
}

export function tickDepth(state) {
  const run = state.depth?.run;
  if (run && state.time >= run.nextAt) resolveFloor(state);
}

export function recallDepth(state) {
  if (!state.depth?.run) return { ok: false, reason: 'Niemand ist in der Tiefe' };
  state.depth.run.log.unshift('📯 Zurückgerufen.');
  return { ok: true, report: endDepth(state, 'recall') };
}

// Rückkehr: Bei einer Niederlage geht ein Teil der Beute verloren.
function endDepth(state, reason) {
  const d = depthState(state);
  const run = d.run;
  const keep = reason === 'defeat' ? 0.7 : 1;
  const coins = Math.round(run.loot.coins * keep);
  const crystals = Math.round(run.loot.crystals * keep);
  addResource(state, 'coins', coins);
  if (crystals) addMat(state, 'tiefenkristall', crystals);
  const mats = {};
  for (const [id, n] of Object.entries(run.loot.mats)) {
    // Seltene Tiefenfunde gehen bei einer Niederlage nicht verloren (sonst zu frustrierend)
    const k = MATERIALS[id]?.special ? n : Math.round(n * keep);
    if (k) { addMat(state, id, k); mats[id] = k; }
  }
  const chests = { ...(run.loot.chests || {}) };
  for (const [id, n] of Object.entries(chests)) addChest(state, id, n);
  addResource(state, 'potions', run.potionsLeft);
  const party = [];
  for (const uid of run.party) {
    const h = getHunter(state, uid);
    if (!h) continue;
    h.expUid = null;
    if (h.hp <= 0) { h.hp = 0; h.down = true; }
    h.morale = clamp(h.morale + (reason === 'defeat' ? -8 : 6), 0, 100);
    const levelUps = addXp(state, h, run.loot.xp);
    party.push({ uid, name: h.name, avatar: h.avatar, levelUps, down: h.down });
    const prev = run.prevRooms[uid];
    if (prev && !h.down) assignHunter(state, uid, prev, { silent: true });
  }
  state.stats.depthFloors = (state.stats.depthFloors || 0) + run.cleared;
  const report = {
    reason, startFloor: run.startFloor, reached: run.floor - (reason === 'defeat' ? 0 : 1), cleared: run.cleared,
    coins, crystals, mats, chests, xp: run.loot.xp, party, log: run.log, time: state.time, rule: run.rule, seen: false,
  };
  state.stats.depthRareFinds = (state.stats.depthRareFinds || 0) + (run.rareFinds || 0);
  d.run = null;
  d.lastReport = report;
  emit('arrive', { avatars: party.map((p) => p.avatar) });
  emit('depthReport', report);
  emit('structure');
  return report;
}

// Schätzung für die Planung: Wie tief kommt dieser Trupp im Schnitt? (mehrere Probeläufe)
export function estimateDepth(state, party, potions = 0, startFloor = 1, trials = 16) {
  if (!party.length) return null;
  const rule = weekRuleId(state.time);
  const reached = [];
  for (let t = 0; t < trials; t++) {
    let fighters = ruleFighters(state, { party, rule }, floorMonsterId(startFloor, state)).map((f) => ({ ...f }));
    let pots = potions;
    let f = startFloor;
    for (; f < startFloor + 80; f++) {
      const m = floorStats(state, f);
      const r = simulateCombat(fighters.map((x) => ({ ...x, hp: Math.max(1, x.hp) })), m, pots);
      if (!r.success) break;
      pots -= r.potionsUsed;
      fighters = fighters.map((x, i) => ({ ...x, hp: Math.min(x.maxHp, r.party[i].hp + x.maxHp * D().restHeal) }));
      const avg = fighters.reduce((a, x) => a + x.hp / x.maxHp, 0) / fighters.length;
      if (avg < D().retreatHp && pots <= 0) { f += 1; break; }
    }
    reached.push(f - 1);
  }
  reached.sort((a, b) => a - b);
  return { median: reached[Math.floor(reached.length / 2)], low: reached[Math.floor(reached.length * 0.2)], high: reached[Math.floor(reached.length * 0.8)] };
}

// Wochen-Belohnungen
export function weeklyRewards(state) {
  const wk = weekInfo(state);
  return Object.entries(DEPTH_WEEKLY).map(([floor, reward]) => ({
    floor: Number(floor), reward, reached: wk.best >= Number(floor), claimed: wk.claimed.includes(Number(floor)),
  }));
}

export function claimWeekly(state, floor) {
  const wk = weekInfo(state);
  const r = weeklyRewards(state).find((x) => x.floor === floor);
  if (!r || !r.reached || r.claimed) return { ok: false, reason: 'Noch nicht erreicht' };
  wk.claimed.push(floor);
  const log = applyEffects(state, r.reward);
  emit('toast', { text: `🕳️ Wochenbelohnung Ebene ${floor}: ${log.join(', ')}` });
  emit('structure');
  return { ok: true, log };
}

export const weeklyClaimable = (state) => weeklyRewards(state).filter((r) => r.reached && !r.claimed).length;
