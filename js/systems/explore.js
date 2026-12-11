// Erkundungen: 1–2 Jäger ziehen für längere Zeit in ein Gebiet, erleben unterwegs Funde
// und Abenteuer (Tagebuch) und bringen alles bei der Rückkehr mit. Gebiete in data/regions.js.
import { CONFIG } from '../config.js';
import { REGIONS, EXPLORE_FINDS } from '../data/regions.js';
import { MONSTERS } from '../data/monsters.js';
import { MATERIALS } from '../data/items.js';
import { RESOURCES } from '../data/resources.js';
import { CHESTS } from '../data/chests.js';
import { nextUid, getHunter, clamp, randInt, pick, weightedPick } from '../core/state.js';
import { addResource } from './economy.js';
import { addMat } from './inventory.js';
import { addChest } from './chests.js';
import { attackPower, defensePower, maxHp, statValue, addXp, unassignHunter, assignHunter } from './hunters.js';
import { isUnlocked } from './expeditions.js';
import { weaponElement, armorElement, elementMult, armorMult } from './elements.js';
import { bonus, specBonus } from './bonuses.js';
import { rankPerk } from './rank.js';
import { contentOpen } from './chapteropen.js';
import { emit } from '../core/bus.js';
import { COMPANIONS } from '../data/companions.js';
import { partyBonus, companionBonus, companionGainXp, withPet, addCompanion, petScarcity } from './companions.js';

const E = () => CONFIG.explore;

export const regionTier = (id) => MONSTERS[REGIONS[id].monster].tier;
export const exploreMax = (state) => E().maxParty + rankPerk(state, 'exploreParty');
export const regionUnlocked = (state, id) => isUnlocked(state, REGIONS[id].monster);
export const getExploration = (state, uid) => state.explorations.find((e) => e.uid === uid) || null;
export const partyOf = (state, exp) => exp.party.map((uid) => getHunter(state, uid)).filter(Boolean);
export const unseenExploreReports = (state) => state.exploreReports.filter((r) => !r.seen).length;

export function markExploreReportsSeen(state) {
  for (const r of state.exploreReports) r.seen = true;
  emit('structure');
}

export function regionList(state) {
  return Object.entries(REGIONS).filter(([, r]) => contentOpen(state, r.chapter))
    .map(([id, r]) => ({ id, ...r, tier: regionTier(id), unlocked: regionUnlocked(state, id) }));
}

// Kleinere Tiere im Gebiet: abgeschwächte Form des Gebietsmonsters.
function critterOf(regionId) {
  const m = MONSTERS[REGIONS[regionId].monster];
  return { hp: m.hp * 0.08, atk: m.atk * 0.5 * (m.hits || 1), def: m.def, weak: m.weak, element: m.element };
}

// Kurzer Kampf. Mit rng = () => 0.5 ergibt sich ein Durchschnittswert für die Vorschau.
export function critterFight(state, hunters, regionId, rng = Math.random) {
  const c = critterOf(regionId);
  const dps = hunters.reduce((s, h) => s + Math.max(1, attackPower(state, h) * elementMult(weaponElement(state, h), c) * (0.85 + rng() * 0.3) - c.def), 0);
  const rounds = Math.ceil(c.hp / dps);
  const won = rounds <= 6;
  const target = hunters[Math.floor(rng() * hunters.length)];
  const def = defensePower(state, target);
  const dmg = Math.round(Math.min(rounds, 6) * c.atk * (0.8 + rng() * 0.4) * (1 - def / (def + 50)) * armorMult(armorElement(state, target), c));
  return { won, dmg, target };
}

// Gefahr (0 gering … 3 sehr hoch) und erwartete Zahl an Ereignissen.
export function explorePreview(state, regionId, hunterUids, durationSec) {
  const hunters = hunterUids.map((uid) => getHunter(state, uid)).filter(Boolean);
  if (!hunters.length) return null;
  const f = critterFight(state, hunters, regionId, () => 0.5);
  const ratio = f.dmg / Math.min(...hunters.map((h) => maxHp(state, h)));
  const level = !f.won ? 3 : ratio < 0.18 ? 0 : ratio < 0.35 ? 1 : 2;
  return { level, label: ['gering', 'mittel', 'hoch', 'sehr hoch'][level], events: Math.max(1, Math.round(durationSec / E().eventSec)) };
}

export function exploreStatus(state, regionId, hunterUids, potions = 0) {
  if (!REGIONS[regionId]) return { ok: false, reason: 'Unbekanntes Gebiet' };
  if (!regionUnlocked(state, regionId)) return { ok: false, reason: 'Gebiet noch nicht entdeckt' };
  if (!hunterUids.length) return { ok: false, reason: 'Wähle mindestens einen Jäger' };
  if (hunterUids.length > exploreMax(state)) return { ok: false, reason: `Höchstens ${exploreMax(state)} Jäger` };
  for (const uid of hunterUids) {
    const h = getHunter(state, uid);
    if (!h) return { ok: false, reason: 'Jäger nicht gefunden' };
    if (h.expUid) return { ok: false, reason: `${h.name} ist schon unterwegs` };
    if (h.down) return { ok: false, reason: `${h.name} ist ohnmächtig` };
    if (h.hp < maxHp(state, h) * E().minHpPct) return { ok: false, reason: `${h.name} ist zu verletzt` };
  }
  if (potions > state.resources.potions) return { ok: false, reason: 'Nicht genug Heiltränke' };
  return { ok: true };
}

function addLog(exp, t, text) {
  exp.log.push({ t, text });
  if (exp.log.length > E().maxLog) exp.log.splice(1, 1); // Aufbruch bleibt stehen
}

const names = (hunters) => hunters.map((h) => h.name).join(' und ');

export function startExploration(state, regionId, hunterUids, durationSec, potions = 0) {
  const status = exploreStatus(state, regionId, hunterUids, potions);
  if (!status.ok) return status;
  if (!E().durations.includes(durationSec)) return { ok: false, reason: 'Ungültige Dauer' };
  const exp = {
    uid: nextUid(state), regionId, party: [...hunterUids], potions,
    startedAt: state.time, endsAt: state.time + durationSec * 1000,
    nextEventAt: state.time + E().firstEventSec * 1000,
    returning: false, returnAt: null, reason: null,
    loot: { resources: {}, mats: {}, chests: {}, companions: [] }, xp: 0, finds: 0, log: [], prevRooms: {},
  };
  const hunters = partyOf(state, exp);
  for (const h of hunters) {
    exp.prevRooms[h.uid] = h.roomUid;
    unassignHunter(state, h.uid, { silent: true });
    if (state.incident) state.incident.helpers = state.incident.helpers.filter((x) => x !== h.uid);
    h.expUid = exp.uid;
  }
  state.resources.potions -= potions;
  state.explorations.push(exp);
  addLog(exp, state.time, `🚪 ${names(hunters)} ${hunters.length > 1 ? 'brechen' : 'bricht'} in den ${REGIONS[regionId].name} auf.`);
  emit('depart', { avatars: hunters.map((h) => withPet(state, h)) });
  emit('structure');
  emit('toast', { text: `🧭 ${names(hunters)} ${hunters.length > 1 ? 'ziehen' : 'zieht'} los: ${REGIONS[regionId].name}` });
  return { ok: true, exp };
}

export function startReturn(state, exp, t = state.time, reason = null) {
  if (exp.returning) return;
  const elapsed = (t - exp.startedAt) / 1000;
  exp.returning = true;
  exp.reason = reason;
  const way = clamp(elapsed * E().returnShare, E().returnMinSec, E().returnMaxSec) * 1000;
  exp.returnFrom = t;
  exp.returnAt = Math.min(t + way, Math.max(t, exp.endsAt));
  addLog(exp, t, `🏠 ${reason || 'Der Trupp macht sich auf den Heimweg.'}`);
  emit('structure');
}

export function recallExploration(state, uid) {
  const exp = getExploration(state, uid);
  if (!exp) return { ok: false, reason: 'Nicht gefunden' };
  if (exp.returning) return { ok: false, reason: 'Schon auf dem Heimweg' };
  startReturn(state, exp, state.time, 'Zurückgerufen – auf dem Heimweg.');
  emit('structure');
  return { ok: true };
}

export function tickExplorations(state) {
  for (const exp of [...state.explorations]) {
    while (!exp.returning && exp.nextEventAt <= Math.min(state.time, exp.endsAt)) {
      const t = exp.nextEventAt;
      rollFind(state, exp, t);
      exp.nextEventAt = t + E().eventSec * 1000 * (0.6 + Math.random() * 0.8);
    }
    if (state.time >= (exp.returning ? exp.returnAt : exp.endsAt)) finishExploration(state, exp);
  }
}

// ── Ein Ereignis unterwegs ───────────────────────────────
function give(exp, res, n) { exp.loot.resources[res] = (exp.loot.resources[res] || 0) + n; }
function giveMat(exp, id, n) { exp.loot.mats[id] = (exp.loot.mats[id] || 0) + n; }

function hurt(state, exp, h, dmg, t, after) {
  const mh = maxHp(state, h);
  h.hp = Math.max(1, h.hp - dmg);
  if (h.hp < mh * E().potionThreshold && exp.potions > 0) {
    exp.potions -= 1;
    h.hp = Math.min(mh, h.hp + mh * 0.5);
    after.push(`🧪 ${h.name} trinkt einen Heiltrank.`);
  }
  if (h.hp < mh * E().retreatHpPct) after.push({ retreat: `${h.name} ist verletzt – der Trupp kehrt um.` });
}

function rollFind(state, exp, t) {
  const region = REGIONS[exp.regionId];
  const monster = MONSTERS[region.monster];
  const tier = monster.tier;
  const hunters = partyOf(state, exp);
  if (!hunters.length) { startReturn(state, exp, t); return; }

  const best = (stat) => Math.max(...hunters.map((h) => statValue(state, h, stat)));
  const weights = { ...EXPLORE_FINDS, ...region.finds };
  weights.rare *= (1 + best('INT') * 0.1) * (1 + partyBonus(state, hunters, 'rare'));
  // Höchstens ein Jungtier pro Erkundung
  weights.companion = region.companions?.length && !exp.loot.companions?.length
    ? CONFIG.companions.findWeight * (1 + bonus(state, 'petFind')) * petScarcity(state) : 0;
  const kind = weightedPick(Object.entries(weights).map(([k, w]) => ({ k, w }))).k;
  const n = pick(hunters).name;
  const scale = (1 + 0.6 * (tier - 1)) * (1 + 0.5 * (hunters.length - 1)) * (1 + (best('DEX') - 5) * 0.05)
    * (1 + partyBonus(state, hunters, 'finds'))
    * (1 + bonus(state, 'exploreFinds') + Math.max(...hunters.map((x) => specBonus(x, 'exploreFinds'))));
  const amt = (min, max) => Math.max(1, Math.round(randInt(min, max) * scale));
  const common = monster.drops.filter((d) => MATERIALS[d.item].rarity < 3);
  const after = [];
  let text;

  switch (kind) {
    case 'forage': { const v = amt(6, 14); give(exp, 'herbs', v); text = `🌿 ${n} sammelt ${v} Kräuter.`; break; }
    case 'food': { const v = amt(8, 18); give(exp, 'food', v); text = `🍖 ${n} erlegt Kleinwild: ${v} Proviant.`; break; }
    case 'ore': { const v = amt(5, 12); give(exp, 'ore', v); text = `🪨 ${n} stößt auf eine Erzader: ${v} Erz.`; break; }
    case 'coins': { const v = amt(15, 40); give(exp, 'coins', v); text = `🪙 ${n} entdeckt ein altes Versteck mit ${v} Münzen.`; break; }
    case 'mats': {
      const item = weightedPick(common).item;
      const v = randInt(1, 2);
      giveMat(exp, item, v);
      text = `${MATERIALS[item].icon} ${n} findet ${v}× ${MATERIALS[item].name}.`;
      break;
    }
    case 'rare': {
      const rare = monster.drops.find((d) => MATERIALS[d.item].rarity >= 3)?.item;
      if (rare && Math.random() < 0.35 + best('INT') * 0.04) {
        giveMat(exp, rare, 1);
        text = `✨ ${n} erkennt etwas Besonderes: 1× ${MATERIALS[rare].name}!`;
      } else {
        const v = amt(10, 20);
        give(exp, 'herbs', v);
        text = `🔍 ${n} folgt seltsamen Spuren und findet ${v} seltene Kräuter.`;
      }
      break;
    }
    case 'fight': {
      const f = critterFight(state, hunters, exp.regionId);
      const critter = pick(region.critters);
      if (f.won) {
        const item = weightedPick(common).item;
        giveMat(exp, item, 1);
        exp.xp += 6 * tier;
        text = `⚔️ ${n} besiegt ${critter} (+1 ${MATERIALS[item].icon}, ${f.target.name} −${f.dmg} ❤️).`;
      } else {
        text = `💢 ${critter} ist zu stark – der Trupp flieht (${f.target.name} −${f.dmg} ❤️).`;
      }
      hurt(state, exp, f.target, f.dmg, t, after);
      break;
    }
    case 'trap': {
      const target = pick(hunters);
      const end = statValue(state, target, 'END');
      const dmg = Math.round(maxHp(state, target) * randInt(8, 18) / 100 * clamp(1 - end * 0.04, 0.5, 1) * (1 + (tier - 1) * 0.08)
        * (1 - specBonus(target, 'trapReduce')));
      text = `🕳️ ${target.name} stürzt in eine Senke (−${dmg} ❤️).`;
      hurt(state, exp, target, dmg, t, after);
      break;
    }
    case 'trader': {
      const cha = best('CHA');
      if (Math.random() < 0.4) {
        const v = cha >= 6 ? 2 : 1;
        give(exp, 'potions', v);
        text = `🧳 Ein fahrender Händler schenkt ${n} ${v} Heiltrank${v > 1 ? 'e' : ''}.`;
      } else {
        const v = Math.round(amt(10, 25) * (1 + cha * 0.08));
        give(exp, 'coins', v);
        text = `🧳 ${n} feilscht mit einem Reisenden: +${v} Münzen.`;
      }
      break;
    }
    case 'companion': {
      const id = pick(region.companions);
      (exp.loot.companions ||= []).push(id);
      text = `🐾 Ein junges Tier – ${COMPANIONS[id].icon} ${COMPANIONS[id].name} – fasst Vertrauen zu ${n} und folgt dem Trupp!`;
      break;
    }
    case 'chest': {
      const id = tier >= 5 && Math.random() < 0.3 ? 'aeltesten' : 'jagd';
      exp.loot.chests[id] = (exp.loot.chests[id] || 0) + 1;
      text = `${CHESTS[id].icon} ${n} findet eine ${CHESTS[id].name}!`;
      break;
    }
    default:
      text = `👣 ${pick(region.sights).replaceAll('{n}', n)}`;
  }

  exp.xp += E().xpPerFind * tier;
  if (kind !== 'sight') exp.finds += 1;
  addLog(exp, t, text);
  for (const line of after) {
    if (typeof line === 'string') addLog(exp, t, line);
    else startReturn(state, exp, t, line.retreat);
  }
}

// ── Rückkehr ─────────────────────────────────────────────
function finishExploration(state, exp) {
  const region = REGIONS[exp.regionId];
  const hunters = partyOf(state, exp);
  const arrived = exp.returning ? exp.returnAt : exp.endsAt;
  const delivered = { resources: {}, mats: { ...exp.loot.mats }, chests: { ...exp.loot.chests } };
  let lost = false;
  for (const [res, v] of Object.entries(exp.loot.resources)) {
    const added = addResource(state, res, v);
    delivered.resources[res] = added;
    if (added < v) lost = true;
  }
  for (const [id, n] of Object.entries(exp.loot.mats)) addMat(state, id, n);
  for (const [id, n] of Object.entries(exp.loot.chests)) addChest(state, id, n);
  delivered.companions = [...(exp.loot.companions || [])];
  for (const id of delivered.companions) addCompanion(state, id);
  addResource(state, 'potions', exp.potions);
  const hours = (arrived - exp.startedAt) / 3600e3;

  const report = {
    uid: nextUid(state), regionId: exp.regionId, startedAt: exp.startedAt, time: arrived,
    loot: delivered, lost, xp: exp.xp, finds: exp.finds, reason: exp.reason, log: exp.log, party: [], seen: false,
  };
  for (const h of hunters) {
    h.expUid = null;
    h.morale = clamp(h.morale + 6, 0, 100);
    const levelUps = addXp(state, h, Math.round(exp.xp * (1 + companionBonus(state, h, 'xp'))));
    companionGainXp(state, h, Math.round(CONFIG.companions.xpPerExploreHour * hours));
    report.party.push({ uid: h.uid, name: h.name, avatar: h.avatar, levelUps, hpPct: h.hp / maxHp(state, h) });
    const prev = exp.prevRooms?.[h.uid];
    if (prev) assignHunter(state, h.uid, prev, { silent: true });
  }
  report.log.push({ t: arrived, text: `🏡 Zurück im Dorf mit ${exp.finds} Funden.` });

  state.explorations = state.explorations.filter((e) => e !== exp);
  state.exploreReports.unshift(report);
  state.exploreReports.length = Math.min(state.exploreReports.length, 10);
  state.stats.explorations = (state.stats.explorations || 0) + 1;
  emit('arrive', { avatars: hunters.map((h) => withPet(state, h)) });
  emit('structure');
  emit('exploreReport', report);
  emit('toast', { text: `🧭 ${names(hunters)} ${hunters.length > 1 ? 'sind' : 'ist'} aus dem ${region.name} zurück: ${exp.finds} Funde!` });
  return report;
}

// Kurzfassung einer Beute, z. B. "+40 🌿  +12 🪨  2× 🌵  🎁".
export function lootSummary(loot) {
  const parts = Object.entries(loot.resources || {}).filter(([, v]) => v > 0).map(([k, v]) => `+${Math.round(v)} ${RESOURCES[k]?.icon || k}`);
  for (const [id, n] of Object.entries(loot.mats || {})) parts.push(`${n}× ${MATERIALS[id]?.icon || id}`);
  for (const [id, n] of Object.entries(loot.chests || {})) parts.push(`${n > 1 ? `${n}× ` : ''}${CHESTS[id]?.icon || id}`);
  for (const id of loot.companions || []) parts.push(`🐾${COMPANIONS[id]?.icon || ''}`);
  return parts.join('  ');
}
