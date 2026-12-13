// Belagerung: Eine Horde greift in mehreren Wellen das Jagdtor an. Bis zu CONFIG.siege.maxDefenders Jäger
// verteidigen automatisch; zwischen den Wellen ist kurz Zeit zum Heilen und für Verstärkung.
// Fällt das Tor, plündert die Horde einen Teil der Vorräte. Läuft nur, solange die App offen ist.
import { CONFIG } from '../config.js';
import { MONSTERS } from '../data/monsters.js';
import { ROOMS } from '../data/rooms.js';
import { getHunter, pick, randInt, weightedPick } from '../core/state.js';
import { attackPower, defensePower, addXp, canWork } from './hunters.js';
import { addResource, population } from './economy.js';
import { addMat } from './inventory.js';
import { addChest } from './chests.js';
import { maxDefeatedTier, monsterStats } from './expeditions.js';
import { weaponElement, armorElement, elementMult, armorMult } from './elements.js';
import { bonus } from './bonuses.js';
import { emit } from '../core/bus.js';
import { chapterById } from '../data/chapters.js';
import { chapterOpen } from './chapteropen.js';
import { damageRooms } from './rooms.js';

const S = () => CONFIG.siege;
const H = 3600e3;

const gateRoom = (state) => state.rooms.find((r) => r.type === 'gate');
export const gateMaxHp = (state) => Math.round((S().gateHp[(gateRoom(state)?.level || 1) - 1] || S().gateHp[0]) * (1 + bonus(state, 'siegeGate')));
export const siegeCooldownLeft = (state) => Math.max(0, ((state.siegeLast || 0) + S().cooldownHours * H - state.time) / 1000);

export function siegeStatus(state) {
  if (state.siege) return { ok: false, reason: 'Die Belagerung läuft schon' };
  if (!gateRoom(state)) return { ok: false, reason: 'Kein Jagdtor' };
  if (maxDefeatedTier(state) < 2) return { ok: false, reason: 'Erst Monster der Stufe 2 erlegen' };
  if (population(state) < S().minPop) return { ok: false, reason: `Ab ${S().minPop} Einwohnern` };
  if (state.incident) return { ok: false, reason: 'Erst den Überfall abwehren' };
  if (siegeCooldownLeft(state) > 0) return { ok: false, reason: 'Die Horde sammelt sich noch', cooldown: true };
  return { ok: true };
}

// Ansturm eines Chronik-Kapitels: Brut des Urwesens in jeder Welle, zuletzt das Urwesen selbst
export const chapterSiegeWon = (state, id) => (state.chapters?.sieges || []).includes(id);
export function chapterSiegeStatus(state, id) {
  if (!chapterById(id) || !chapterOpen(state, id)) return { ok: false, reason: 'Kapitel noch nicht offen' };
  if (chapterSiegeWon(state, id)) return { ok: false, reason: 'Schon abgewehrt', done: true };
  if (state.siege) return { ok: false, reason: 'Eine Belagerung läuft schon' };
  if (state.incident) return { ok: false, reason: 'Erst den Überfall abwehren' };
  if (!gateRoom(state)) return { ok: false, reason: 'Kein Jagdtor' };
  const left = Math.max(0, ((state.chapters?.siegeTry?.[id] || 0) + S().cooldownHours * H - state.time) / 1000);
  if (left > 0) return { ok: false, reason: 'Die Brut sammelt sich neu', cooldown: true, left };
  return { ok: true };
}

function chapterWave(state, si, wave) {
  const CC = S().chapter;
  const id = chapterById(si.chapter).monster;
  const m = monsterStats(id, false);
  const grow = 1 + S().waveGrowth * (wave - 1);
  const count = 1 + Math.ceil(wave / 2);
  const list = [];
  for (let i = 0; i < count; i++) {
    const boss = wave === si.waves && i === 0;
    const hp = Math.round(m.hp * (boss ? CC.bossHp : CC.minionHp * grow));
    list.push({ monsterId: id, boss, name: boss ? m.name : `Brut: ${m.name}`, icon: boss ? m.icon : '👾', hp, maxHp: hp,
      atk: m.atk * (boss ? CC.bossAtk : CC.minionAtk * grow), def: m.def * (boss ? 1 : 0.6), hits: m.hits || 1, element: m.element, weak: m.weak,
      coins: m.coins, xp: m.xp, drops: m.drops });
  }
  return list;
}

function waveMonsters(state, wave) {
  if (state.siege?.chapter) return chapterWave(state, state.siege, wave);
  const top = Math.max(1, maxDefeatedTier(state));
  const pool = Object.entries(MONSTERS).filter(([id, m]) => m.tier <= top && m.tier >= top - 2 && (state.stats.hunts[id] || 0) > 0).map(([id]) => id);
  const ids = pool.length ? pool : ['dornenhauer'];
  const count = 1 + Math.ceil(wave / 2);
  const grow = 1 + S().waveGrowth * (wave - 1);
  const list = [];
  for (let i = 0; i < count; i++) {
    // Letzte Welle: angeführt vom Veteranen des stärksten Monsters
    const boss = wave === (state.siege?.waves || S().waves) && i === 0;
    const id = boss ? Object.keys(MONSTERS).filter((x) => MONSTERS[x].tier === top && (state.stats.hunts[x] || 0) > 0)[0] || pick(ids) : pick(ids);
    const m = monsterStats(id, boss);
    const hp = Math.round(m.hp * S().hpFactor * grow * (boss ? 0.6 : 1));
    list.push({ monsterId: id, boss, name: m.name, icon: m.icon, hp, maxHp: hp, atk: m.atk * grow * (boss ? 0.85 : 1), def: m.def, hits: m.hits || 1, element: m.element, weak: m.weak, coins: m.coins, xp: m.xp, drops: m.drops });
  }
  return list;
}

export function startSiege(state, { warn = false, chapter = null } = {}) {
  const st = chapter ? chapterSiegeStatus(state, chapter) : siegeStatus(state);
  if (!st.ok && !(warn && st.cooldown)) return st;
  if (state.siege || state.incident) return { ok: false, reason: 'Gerade nicht möglich' };
  const gate = gateMaxHp(state);
  state.siege = {
    phase: 'warn', timer: warn ? S().warnSec : 8, wave: 0, waves: chapter ? S().chapter.waves : S().waves, enemies: [], defenders: [], chapter,
    gateHp: gate, gateMax: gate, rewards: { coins: 0, mats: {} }, startedAt: state.time, xp: 0,
  };
  emit('siege', { phase: 'warn', warn });
  emit('structure');
  return { ok: true };
}

// Die stärksten verfügbaren Jäger stellen sich ans Tor.
function pickDefenders(state, max) {
  const si = state.siege;
  const have = new Set(si.defenders);
  const cands = state.hunters.filter((h) => canWork(h) && !have.has(h.uid)).sort((a, b) => attackPower(state, b) - attackPower(state, a));
  let added = 0;
  for (const h of cands) {
    if (si.defenders.length >= max) break;
    si.defenders.push(h.uid);
    added += 1;
  }
  return added;
}

export const siegeDefenders = (state) => (state.siege?.defenders || []).map((uid) => getHunter(state, uid)).filter((h) => h && canWork(h));

// Verstärkung: bis zu 4 weitere über die Grenze hinaus.
export function reinforceSiege(state) {
  if (!state.siege) return 0;
  // Ohnmächtige/Abwesende verlassen die Liste, damit Platz für Frische ist
  state.siege.defenders = state.siege.defenders.filter((uid) => { const h = getHunter(state, uid); return h && canWork(h); });
  const n = pickDefenders(state, S().maxDefenders + 4);
  if (n) emit('structure');
  return n;
}

function nextWave(state) {
  const si = state.siege;
  si.wave += 1;
  si.enemies = waveMonsters(state, si.wave);
  si.phase = 'fight';
  if (si.wave === 1) pickDefenders(state, S().maxDefenders);
  emit('siege', { phase: 'wave', wave: si.wave, waves: si.waves });
  emit('structure');
}

export function tickSiege(state, dt) {
  const si = state.siege;
  if (!si) return;
  if (si.phase === 'warn' || si.phase === 'break') {
    si.timer -= dt;
    if (si.timer <= 0) nextWave(state);
    return;
  }
  const C = S();
  const defs = siegeDefenders(state);
  const alive = si.enemies.filter((e) => e.hp > 0);
  if (!alive.length) { waveWon(state); return; }
  if (defs.length) {
    // Verteidiger konzentrieren sich auf den vordersten Gegner, Überschaden geht weiter
    let dmg = 0;
    const front = alive[0];
    for (const h of defs) dmg += Math.max(1, attackPower(state, h) * elementMult(weaponElement(state, h), front) - front.def) * C.dmgFactor;
    dmg *= 1 + bonus(state, 'defense') + bonus(state, 'huntAtk');
    dmg += ROOMS.gate.defense?.[(gateRoom(state)?.level || 1) - 1] || 0;
    let pool = dmg * dt;
    for (const e of alive) {
      if (pool <= 0) break;
      const d = Math.min(e.hp, pool);
      e.hp -= d;
      pool -= d;
    }
    // Gegner schlagen zurück
    for (const e of alive) {
      if (e.hp <= 0) continue;
      const targets = siegeDefenders(state);
      if (!targets.length) break;
      const t = targets[Math.floor(Math.random() * targets.length)];
      const def = defensePower(state, t) * (1 + bonus(state, 'huntDef'));
      t.hp -= e.atk * e.hits * C.dmgFactor * (1 - def / (def + 50)) * armorMult(armorElement(state, t), e) * dt;
      if (t.hp <= 0) {
        t.hp = 0;
        t.down = true;
        emit('toast', { text: `💫 ${t.name} fällt am Tor!`, type: 'warn' });
        emit('structure');
      }
    }
  } else {
    // Niemand hält das Tor: es nimmt Schaden
    si.gateHp -= alive.reduce((n, e) => n + e.atk * e.hits * C.dmgFactor * C.gateDps, 0) * dt;
    if (si.gateHp <= 0) { endSiege(state, false); return; }
  }
  if (si.enemies.every((e) => e.hp <= 0)) waveWon(state);
}

function waveWon(state) {
  const si = state.siege;
  for (const e of si.enemies) {
    si.rewards.coins += Math.round(randInt(e.coins[0], e.coins[1]) * 0.4);
    const item = weightedPick(e.drops).item;
    si.rewards.mats[item] = (si.rewards.mats[item] || 0) + 1;
    si.xp += Math.round(e.xp * 0.3);
  }
  if (si.wave >= si.waves) { endSiege(state, true); return; }
  si.phase = 'break';
  si.timer = S().breakSec;
  emit('siege', { phase: 'break', wave: si.wave, waves: si.waves });
  emit('structure');
}

// Aufgeben: wie eine Niederlage, aber die Horde plündert nur halb so viel.
export function retreatSiege(state) {
  if (!state.siege) return { ok: false };
  endSiege(state, false, { retreat: true });
  return { ok: true };
}

function endSiege(state, win, { retreat = false } = {}) {
  const si = state.siege;
  const share = win ? 1 : 0.5;
  const coins = Math.round(si.rewards.coins * share);
  addResource(state, 'coins', coins);
  const mats = {};
  for (const [id, n] of Object.entries(si.rewards.mats)) {
    const k = Math.round(n * share);
    if (k > 0) { addMat(state, id, k); mats[id] = k; }
  }
  let chest = null;
  const plundered = {};
  let chapterLoot = null;
  let damaged = [];
  if (win) {
    chest = maxDefeatedTier(state) >= 5 ? 'aeltesten' : 'jagd';
    addChest(state, chest, 1);
    state.stats.siegesWon = (state.stats.siegesWon || 0) + 1;
    if (si.chapter) {
      // Ansturm abgewehrt: Ältestenkisten und Teile des Urwesens
      const CC = S().chapter;
      addChest(state, 'aeltesten', CC.chests);
      chapterLoot = {};
      const drops = MONSTERS[chapterById(si.chapter).monster].drops;
      for (let i = 0; i < CC.mats; i++) { const item = weightedPick(drops).item; addMat(state, item, 1); chapterLoot[item] = (chapterLoot[item] || 0) + 1; }
      (state.chapters ||= { done: [], claimed: [], seen: [] }).sieges ||= [];
      state.chapters.sieges.push(si.chapter);
    }
  } else {
    if (si.chapter) ((state.chapters ||= { done: [], claimed: [], seen: [] }).siegeTry ||= {})[si.chapter] = state.time;
    // Das Tor ist gefallen: Die Horde wütet in einigen Räumen (beim Aufgeben weniger)
    damaged = damageRooms(state, retreat ? 1 : S().damageRooms, S().damageHours).map((r) => ROOMS[r.type].name);
    const p = S().plunder * (retreat ? 0.5 : 1);
    for (const res of ['food', 'herbs', 'ore', 'potions', 'coins']) {
      const share = res === 'coins' ? S().plunderCoins * (retreat ? 0.5 : 1) : p;
      const n = Math.floor((state.resources[res] || 0) * share);
      if (n > 0) { state.resources[res] -= n; plundered[res] = n; }
    }
  }
  const wavesWon = win ? si.waves : si.wave - 1;
  state.stats.siegeWaves = (state.stats.siegeWaves || 0) + Math.max(0, wavesWon);
  state.stats.bestSiege = Math.max(state.stats.bestSiege || 0, wavesWon);
  const xp = Math.round(si.xp * share);
  for (const uid of si.defenders) { const h = getHunter(state, uid); if (h && xp) addXp(state, h, xp); }
  const report = { win, retreat, wavesWon, waves: si.waves, coins, mats, chest, plundered, xp, time: state.time, chapter: si.chapter || null, chapterLoot, damaged };
  state.siege = null;
  if (!report.chapter) state.siegeLast = state.time;
  state.siegeReport = report;
  emit('siegeEnd', report);
  emit('structure');
  return report;
}

// Zufällige Belagerung (nur online): mit Vorwarnung.
export function maybeStartSiege(state, dt) {
  if (state.siege || state.incident) return;
  state.timers.siege ??= randInt(S().randomGapHours[0], S().randomGapHours[1]) * 3600;
  state.timers.siege -= dt;
  if (state.timers.siege > 0) return;
  state.timers.siege = randInt(S().randomGapHours[0], S().randomGapHours[1]) * 3600;
  if (siegeStatus(state).ok || siegeStatus(state).cooldown) startSiege(state, { warn: true });
}
