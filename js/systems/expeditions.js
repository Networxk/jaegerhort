// Jagden: Monster freischalten, Trupp losschicken, Kampf simulieren, Beute verteilen.
import { CONFIG } from '../config.js';
import { MONSTERS } from '../data/monsters.js';
import { nextUid, getHunter, clamp, randInt, weightedPick } from '../core/state.js';
import { addResource } from './economy.js';
import { addMat } from './inventory.js';
import { attackPower, defensePower, maxHp, moraleFactor, addXp, unassignHunter, assignHunter } from './hunters.js';
import { emit } from '../core/bus.js';
import { companionBonus, companionGainXp, withPet } from './companions.js';
import { MATERIALS } from '../data/items.js';
import { addChest } from './chests.js';
import { weaponElement, armorElement, elementMult, armorMult } from './elements.js';
import { bonus, specBonus } from './bonuses.js';
import { REGIONS } from '../data/regions.js';
import { regionOfMonster } from './worldmap.js';
import { addCompanion, petScarcity } from './companions.js';
import { trophyBonus, trophiesOf } from './trophies.js';
import { rankPerk } from './rank.js';
import { activeSet } from './gear.js';
import { bestiaryBonus } from './bestiary.js';
import { alphaActive } from './alpha.js';
import { contentOpen } from './chapteropen.js';
import { applyElixir, elixirEffect, useElixir } from './elixirs.js';
import { runeBonus } from './runes.js';
import { raidState, raidHit, raidOpen, RAID_MONSTER } from './raid.js';
import { newTraitState, incomingDamage, hitLands, tryRevive, rageMult, regenPerRound, broodHits, bloodMult, isSwarm, T } from './traits.js';
import { bountyOnHunt } from './bounties.js';
import { heroAura } from './heroaura.js';
import { outpostOnHunt } from './outposts.js';

// Trupp-Größe: Grundwert + Jägerrang.
export const huntPartyMax = (state) => CONFIG.hunt.maxParty + rankPerk(state, 'partySize') + Math.floor(bonus(state, 'partySize'));
// Jagddauer (Kriegsrat: kürzer)
export const huntDuration = (state, m) => Math.round(m.huntSec * (1 - Math.min(0.5, bonus(state, 'huntTime'))));

export function isUnlocked(state, monsterId) {
  const m = MONSTERS[monsterId];
  if (!m || !contentOpen(state, m.chapter)) return false; // Urwesen erst mit ihrem Chronik-Kapitel
  return !m.requires || (state.stats.hunts[m.requires] || 0) > 0;
}
// In Listen sichtbar? (Urwesen aus noch nicht offenen Kapiteln bleiben verborgen)
export const isVisible = (state, monsterId) => contentOpen(state, MONSTERS[monsterId]?.chapter);

// Veteran: stärkere Version, frei nach CONFIG.veteran.unlockKills Erlegungen.
export const vetUnlocked = (state, id) => (state.stats.hunts[id] || 0) >= CONFIG.veteran.unlockKills;
// Meister (★★): Jägerrang 8 und CONFIG.master.unlockVet Veteranen-Erlegungen. veteran = 'master' steht für Meister.
export const masterUnlocked = (state, id) => rankPerk(state, 'master') > 0 && (state.stats.vetHunts?.[id] || 0) >= CONFIG.master.unlockVet;
export const masterKills = (state, id) => state.stats.masterHunts?.[id] || 0;
// Legende (★★★): Jägerrang 25 und CONFIG.legend.unlockMaster Meister-Erlegungen. veteran = 'legend'.
export const legendUnlocked = (state, id) => rankPerk(state, 'legend') > 0 && masterKills(state, id) >= CONFIG.legend.unlockMaster;
export const legendKills = (state, id) => state.stats.legendHunts?.[id] || 0;
export const legendShards = (tier) => (CONFIG.legend.shards.find(([t]) => tier >= t) || [0, 0])[1];
// Varianten, die wie Veteranen zählen (Beute, Kisten, Bosskampf)
const STRONG = ['master', 'alpha', 'raid', 'legend'];
export const vetKills = (state, id) => state.stats.vetHunts?.[id] || 0;

// Nachtjagd: zwischen CONFIG.night.from und .to Uhr (Ortszeit des Geräts)
export function isNight(ms) {
  const hr = new Date(ms).getHours();
  const N = CONFIG.night;
  return N.from > N.to ? hr >= N.from || hr < N.to : hr >= N.from && hr < N.to;
}

function nightify(m) {
  const N = CONFIG.night;
  return {
    ...m, night: true, name: `🌙 ${m.name}`,
    hp: Math.round(m.hp * N.hp), atk: Math.round(m.atk * N.atk),
    coins: m.coins.map((c) => Math.round(c * N.coins)), xp: Math.round(m.xp * N.xp),
    drops: m.drops.map((d) => (MATERIALS[d.item]?.rarity >= 3 ? { ...d, w: d.w * N.rareWeight } : d)),
  };
}

// Werte eines Monsters: Varianten veteran = false | true (★) | 'master' (★★) | 'alpha' (Wandernde Bestie),
// nachts zusätzlich verstärkt.
export function monsterStats(id, veteran = false, { night = false } = {}) {
  const base = variantStats(id, veteran);
  return night && base ? nightify(base) : base;
}

function variantStats(id, veteran) {
  const m = MONSTERS[id];
  if (!veteran || !m) return m;
  if (veteran === 'raid') {
    // Weltboss: Werte wie normal, etwas wütender; das Leben kommt aus dem Wochen-Lebensbalken (systems/raid.js)
    return { ...m, raid: true, name: `Weltboss: ${m.name}`, atk: Math.round(m.atk * 1.1) };
  }
  if (veteran === 'alpha') {
    const v = variantStats(id, true);
    const X = CONFIG.alpha;
    return {
      ...v, alpha: true, name: `Alpha-${m.name}`,
      hp: Math.round(v.hp * X.hp), atk: Math.round(v.atk * X.atk), def: Math.round(v.def * X.def), huntSec: Math.round(v.huntSec * X.time),
      coins: v.coins.map((c) => Math.round(c * X.coins)), xp: Math.round(v.xp * X.xp),
    };
  }
  if (veteran === 'master') {
    const v = variantStats(id, true);
    const X = CONFIG.master;
    return {
      ...v, master: true, name: `${m.name} ★★`,
      hp: Math.round(v.hp * X.hp), atk: Math.round(v.atk * X.atk), def: Math.round(v.def * X.def), huntSec: Math.round(v.huntSec * X.time),
      coins: v.coins.map((c) => Math.round(c * X.coins)), xp: Math.round(v.xp * X.xp),
    };
  }
  if (veteran === 'legend') {
    const v = variantStats(id, 'master');
    const X = CONFIG.legend;
    return {
      ...v, master: false, legend: true, name: `${m.name} ★★★`,
      hp: Math.round(v.hp * X.hp), atk: Math.round(v.atk * X.atk), def: Math.round(v.def * X.def), huntSec: Math.round(v.huntSec * X.time),
      coins: v.coins.map((c) => Math.round(c * X.coins)), xp: Math.round(v.xp * X.xp),
    };
  }
  const V = CONFIG.veteran;
  return {
    ...m, veteran: true, name: `${m.name} ★`,
    hp: Math.round(m.hp * V.hp), atk: Math.round(m.atk * V.atk), def: Math.round(m.def * V.def),
    huntSec: Math.round(m.huntSec * V.time), coins: m.coins.map((c) => Math.round(c * V.coins)), xp: Math.round(m.xp * V.xp),
    drops: m.drops.map((d) => (MATERIALS[d.item]?.rarity >= 3 ? { ...d, w: d.w * V.rareWeight } : d)),
  };
}

export function monsterList(state) {
  return Object.entries(MONSTERS).filter(([id]) => isVisible(state, id)).map(([id, m]) => ({
    id, ...m, unlocked: isUnlocked(state, id), kills: state.stats.hunts[id] || 0,
    vetUnlocked: vetUnlocked(state, id), vetKills: vetKills(state, id),
  })).sort((a, b) => a.tier - b.tier); // nach Stufe (neue Bewohner reihen sich ein)
}

export function maxDefeatedTier(state) {
  let tier = 0;
  for (const [id, m] of Object.entries(MONSTERS)) if ((state.stats.hunts[id] || 0) > 0) tier = Math.max(tier, m.tier);
  return tier;
}

export function fightersFor(state, hunterUids) {
  const hunters = hunterUids.map((uid) => getHunter(state, uid)).filter(Boolean);
  // Trupp-weite Effekte: Anführer (+Angriff für alle), Kräuterkundiger (stärkere Tränke für alle)
  // … und die Auren der Helden im Trupp (data/heroes.js)
  const aura = 1 + Math.max(0, ...hunters.map((h) => specBonus(h, 'partyAtk'))) + heroAura(state, hunters, 'atk');
  const heal = bonus(state, 'heal') + Math.max(0, ...hunters.map((h) => specBonus(h, 'heal'))) + heroAura(state, hunters, 'heal');
  const auraDef = 1 + heroAura(state, hunters, 'def'); const pet = heroAura(state, hunters, 'pet');
  const atkR = 1 + bonus(state, 'huntAtk'); const defR = 1 + bonus(state, 'huntDef'); // Forschung Trupptaktik / Panzerkunde
  return hunters.map((h) => ({
    uid: h.uid, name: h.name, hp: h.hp, maxHp: maxHp(state, h),
    atk: (attackPower(state, h) + (pet && pet * companionBonus(state, h, 'atk'))) * aura * atkR,
    def: (defensePower(state, h) + (pet && pet * companionBonus(state, h, 'def'))) * defR * auraDef, mf: moraleFactor(h), faints: 0,
    wElem: weaponElement(state, h), aElem: armorElement(state, h), heal,
  }));
}

// Trupp gegen ein bestimmtes Monster: Trophäen der Halle erhöhen den Schaden.
export function partyFor(state, hunterUids, monsterId) {
  const mult = 1 + trophyBonus(state, monsterId, 'dmg');
  // Set aus Teilen genau dieses Monsters: zusätzlich mehr Schaden gegen es
  return fightersFor(state, hunterUids).map((f) => {
    const h = getHunter(state, f.uid);
    const vs = h && activeSet(state, h) === monsterId ? CONFIG.gearSets.vsMonster : 0;
    return { ...f, atk: f.atk * (mult + vs) };
  });
}

// Reine Funktion: berechnet einen Kampf. Wird für die Jagd und für die Erfolgsvorschau genutzt.
export function simulateCombat(fighters, monster, potions = 0, rng = Math.random, withLog = false) {
  const H = CONFIG.hunt;
  const party = fighters.map((f) => ({ ...f, faints: 0 }));
  const log = [];
  const say = (t) => { if (withLog) log.push(t); };
  const reduction = (def) => def / (def + 50);
  let hp = monster.hp;
  let faints = 0;
  let potionsLeft = potions;
  let round = 0;
  let enraged = false;
  const ts = newTraitState(); // Kampf-Eigenschaft des Monsters (systems/traits.js)

  while (round < H.maxRounds && faints < H.faintLimit) {
    round += 1;
    let dmg = 0;
    const [s0, s1] = H.dmgSpread;
    for (const f of party) {
      const crit = rng() < H.critChance ? H.critMult : 1;
      if (!hitLands(monster, rng)) continue; // Flink: Hieb geht ins Leere
      dmg += Math.max(1, f.atk * elementMult(f.wElem, monster) * (s0 + rng() * (s1 - s0)) * crit - monster.def) * f.mf;
    }
    const wasBroken = ts.broken;
    dmg = incomingDamage(monster, ts, dmg, hp);
    if (ts.broken && !wasBroken) say(`💥 Der Panzer von ${monster.name} bricht!`);
    hp -= dmg;
    if (hp <= 0) {
      const again = tryRevive(monster, ts);
      if (again == null) break;
      hp = again;
      say(`💀 ${monster.name} erhebt sich noch einmal!`);
    }
    const regen = regenPerRound(monster);
    if (regen) hp = Math.min(monster.hp, hp + regen);
    if (!enraged && hp < monster.hp * 0.4) { enraged = true; say(`💢 ${monster.name} gerät in Raserei!`); }

    const brood = broodHits(monster, ts, round);
    const hits = (monster.hits || 1) + (enraged && round % 3 === 0 ? 1 : 0) + brood;
    const atk = monster.atk * rageMult(monster, round);
    for (let i = 0; i < hits && faints < H.faintLimit; i++) {
      // Schwarm: trifft alle (schwächer), sonst einen zufälligen Jäger
      const targets = isSwarm(monster) ? party.filter((p) => p.hp > 0) : [party[Math.floor(rng() * party.length)]];
      const share = isSwarm(monster) ? T.swarmShare : 1;
      for (const target of targets) {
        if (faints >= H.faintLimit) break;
        const hit = atk * share * (0.8 + rng() * 0.4) * (1 - reduction(target.def)) * armorMult(target.aElem, monster) * bloodMult(monster, target);
        target.hp -= hit;
        if (target.hp <= 0) {
          faints += 1;
          target.faints += 1;
          say(`💫 ${target.name} wird ohnmächtig und ins Lager getragen (${faints}/${H.faintLimit}).`);
          if (faints < H.faintLimit) target.hp = target.maxHp * 0.5;
        } else if (target.hp < target.maxHp * H.potionThreshold && potionsLeft > 0) {
          potionsLeft -= 1;
          target.hp = Math.min(target.maxHp, target.hp + target.maxHp * H.potionHeal * (1 + (target.heal || 0)));
          say(`🧪 ${target.name} trinkt einen Heiltrank.`);
        }
      }
    }
  }

  const success = hp <= 0;
  const outcome = success ? 'success' : faints >= H.faintLimit ? 'fainted' : 'timeout';
  if (success) say(`🏆 ${monster.name} wurde nach ${round} Runden erlegt!`);
  else if (outcome === 'fainted') say('❌ Zu viele Ohnmachten – der Trupp kehrt geschlagen zurück.');
  else say(`⌛ ${monster.name} ist entkommen.`);
  return { success, outcome, rounds: round, faints, potionsUsed: potions - potionsLeft, party, log, dealt: monster.hp - Math.max(0, hp) };
}

// Kämpfer für eine Jagd: Trupp gegen das Monster, ggf. mit Elixier
export const huntFighters = (state, hunterUids, monsterId, elixir = null) => applyElixir(partyFor(state, hunterUids, monsterId), elixir);

export function huntPreview(state, monsterId, hunterUids, potions = 0, veteran = false, elixir = null) {
  if (!hunterUids.length) return null;
  const fighters = huntFighters(state, hunterUids, monsterId, elixir);
  const runs = CONFIG.hunt.previewRuns;
  let wins = 0;
  const m = monsterStats(monsterId, veteran, { night: isNight(state.time) });
  for (let i = 0; i < runs; i++) if (simulateCombat(fighters, m, potions).success) wins += 1;
  return wins / runs;
}

// Weltboss: erwarteter Schaden je Angriff (Durchschnitt)
export function raidPreview(state, hunterUids, potions = 0, elixir = null) {
  if (!hunterUids.length) return null;
  const m = monsterStats(RAID_MONSTER, 'raid');
  const foe = { ...m, hp: raidState(state).hp || m.hp };
  const fighters = huntFighters(state, hunterUids, RAID_MONSTER, elixir);
  let sum = 0;
  for (let i = 0; i < 60; i++) sum += simulateCombat(fighters, foe, potions).dealt;
  return Math.round(sum / 60);
}

export function huntStatus(state, monsterId, hunterUids, potions = 0, veteran = false) {
  if (!isUnlocked(state, monsterId)) return { ok: false, reason: 'Noch nicht freigeschaltet' };
  if (veteran === 'raid') {
    if (monsterId !== RAID_MONSTER || !raidOpen(state)) return { ok: false, reason: 'Der Weltboss ist noch nicht erschienen' };
    if (raidState(state).hp <= 0) return { ok: false, reason: 'Diese Woche schon bezwungen' };
    if (state.expeditions.some((e) => e.veteran === 'raid')) return { ok: false, reason: 'Ein Trupp greift schon an' };
  } else if (veteran === 'alpha') {
    if (!alphaActive(state, monsterId)) return { ok: false, reason: 'Die Bestie ist weitergezogen' };
    if (state.expeditions.some((e) => e.veteran === 'alpha')) return { ok: false, reason: 'Ein Trupp jagt sie schon' };
  } else {
    if (veteran === 'legend' && !legendUnlocked(state, monsterId)) return { ok: false, reason: `Legende ab Jägerrang 25 und ${CONFIG.legend.unlockMaster} Meister-Erlegungen` };
    if (veteran === 'master' && !masterUnlocked(state, monsterId)) return { ok: false, reason: `Meister ab Jägerrang 8 und ${CONFIG.master.unlockVet} Veteranen` };
    if (veteran && !vetUnlocked(state, monsterId)) return { ok: false, reason: `Veteran ab ${CONFIG.veteran.unlockKills} Erlegungen` };
  }
  if (!hunterUids.length) return { ok: false, reason: 'Wähle mindestens einen Jäger' };
  if (hunterUids.length > huntPartyMax(state)) return { ok: false, reason: `Höchstens ${huntPartyMax(state)} Jäger` };
  for (const uid of hunterUids) {
    const h = getHunter(state, uid);
    if (!h) return { ok: false, reason: 'Jäger nicht gefunden' };
    if (h.expUid) return { ok: false, reason: `${h.name} ist schon unterwegs` };
    if (h.down) return { ok: false, reason: `${h.name} ist ohnmächtig` };
  }
  if (potions > state.resources.potions) return { ok: false, reason: 'Nicht genug Heiltränke' };
  return { ok: true };
}

export function startHunt(state, monsterId, hunterUids, potions = 0, veteran = false, { silent = false, squad = null, elixir = null } = {}) {
  const status = huntStatus(state, monsterId, hunterUids, potions, veteran);
  if (!status.ok) return status;
  const night = isNight(state.time);
  const m = monsterStats(monsterId, veteran, { night });
  const exp = {
    uid: nextUid(state), monsterId, veteran: STRONG.includes(veteran) ? veteran : !!veteran, party: [...hunterUids], potions,
    startedAt: state.time, endsAt: state.time + huntDuration(state, m) * (1 - Math.min(0.5, heroAura(state, hunterUids.map((uid) => getHunter(state, uid)), 'time'))) * 1000, prevRooms: {}, night, squad,
    elixir: elixir && useElixir(state, elixir) ? elixir : null,
  };
  for (const uid of hunterUids) {
    const h = getHunter(state, uid);
    exp.prevRooms[uid] = h.roomUid;
    unassignHunter(state, uid, { silent: true });
    if (state.incident) state.incident.helpers = state.incident.helpers.filter((x) => x !== uid);
    h.expUid = exp.uid;
  }
  state.resources.potions -= potions;
  state.expeditions.push(exp);
  emit('depart', { avatars: hunterUids.map((uid) => getHunter(state, uid)).filter(Boolean).map((x) => withPet(state, x)) });
  emit('structure');
  if (!silent) emit('toast', { text: `🏹 Die Jagd auf ${m.name} beginnt!${night ? ' 🌙 Nachtjagd!' : ''}` });
  return { ok: true, exp };
}

export function tickExpeditions(state) {
  // hold: Der Spieler steuert diese Jagd gerade selbst (ui/field.js) – so lange nicht von selbst auflösen
  for (const exp of [...state.expeditions]) if (state.time >= exp.endsAt && !(exp.hold > state.time)) resolveHunt(state, exp);
}

// override: Ergebnis eines selbst gesteuerten Bosskampfs (systems/bossfight.js) statt der Berechnung.
export function resolveHunt(state, exp, override = null) {
  const m = monsterStats(exp.monsterId, exp.veteran, { night: !!exp.night });
  const lore = (key) => bestiaryBonus(state, exp.monsterId, key); // Bestiarium: Wissen über dieses Monster
  const hunters = exp.party.map((uid) => getHunter(state, uid)).filter(Boolean);
  const isRaid = exp.veteran === 'raid';
  const foe = isRaid ? { ...m, hp: Math.max(1, raidState(state).hp) } : m; // Weltboss: Wochen-Lebensbalken
  const result = override || simulateCombat(huntFighters(state, hunters.map((h) => h.uid), exp.monsterId, exp.elixir), foe, exp.potions, Math.random, true);
  const trophiesBefore = trophiesOf(state, exp.monsterId).length;
  const elix = elixirEffect(exp.elixir);

  const report = {
    uid: nextUid(state), monsterId: exp.monsterId, time: exp.endsAt, outcome: result.outcome,
    success: result.success, rounds: result.rounds, party: [], loot: {}, coins: 0, xp: 0,
    potionsUsed: result.potionsUsed, potionsTaken: exp.potions, log: result.log, seen: false, veteran: exp.veteran || false,
    night: !!exp.night, squad: exp.squad || null, elixir: exp.elixir || null,
  };
  addResource(state, 'potions', exp.potions - result.potionsUsed);
  if (isRaid) report.raid = raidHit(state, result.dealt ?? 0, result.success);

  if (result.success) {
    report.coins = Math.round(randInt(m.coins[0], m.coins[1]) * (1 + bonus(state, 'huntCoins') + trophyBonus(state, exp.monsterId, 'coins') + (elix.coins || 0) + heroAura(state, hunters, 'coins')));
    addResource(state, 'coins', report.coins);
    const isMaster = exp.veteran === 'master';
    const isLegend = exp.veteran === 'legend';
    const isAlpha = exp.veteran === 'alpha';
    let rolls = CONFIG.hunt.rollsBase + hunters.length + (exp.veteran && !isRaid ? CONFIG.veteran.extraRolls : 0) + (isMaster || isLegend ? CONFIG.master.extraRolls : 0)
      + (isLegend ? CONFIG.legend.extraRolls : 0) + (isAlpha ? CONFIG.alpha.extraRolls : 0) + (elix.rolls || 0);
    rolls += bonus(state, 'huntLootRolls') + hunters.reduce((n, h) => n + specBonus(h, 'huntLootRolls'), 0);
    const runeLuck = Math.max(0, ...hunters.map((h) => runeBonus(state, h, 'loot'))); // Glücksrune: beste im Trupp
    if (Math.random() < bonus(state, 'huntLoot') + lore('loot') + runeLuck) rolls += 1;
    const track = heroAura(state, hunters, 'loot'); // Helden: Fährtenleser und Schattenläuferin
    rolls += Math.floor(track) + (Math.random() < track % 1 ? 1 : 0);
    rolls += override?.bonusRolls || 0; // Bosskampf: Bonus für gutes Spiel
    if (override?.bonusChest) { report.bossChest = override.bonusChest; addChest(state, override.bonusChest, 1); }
    for (const h of hunters) if (Math.random() < companionBonus(state, h, 'loot') * (1 + heroAura(state, hunters, 'pet'))) { rolls += 1; report.petLoot = (report.petLoot || 0) + 1; }
    for (let i = 0; i < rolls; i++) {
      const item = weightedPick(m.drops).item;
      addMat(state, item, 1);
      report.loot[item] = (report.loot[item] || 0) + 1;
    }
    // Selbst gejagt: gebrochene Körperteile geben zusätzliche Beute
    for (const [item, n] of Object.entries(override?.extraLoot || {})) { addMat(state, item, n); report.loot[item] = (report.loot[item] || 0) + n; }
    report.firstKill = !exp.veteran && !(state.stats.hunts[exp.monsterId] > 0);
    if (isAlpha) {
      state.stats.alphaKills = (state.stats.alphaKills || 0) + 1;
      if (state.alpha) state.alpha.done = true;
      report.chest = m.tier >= 5 ? 'aeltesten' : 'jagd';
      addChest(state, report.chest, 1);
      report.alpha = true;
      // Teile für die ultimative Alpha-Ausrüstung
      const A = CONFIG.alpha;
      const high = m.tier >= A.highTier;
      const claws = high ? A.clawsHighTier : A.claws;
      addMat(state, 'alphaklaue', claws);
      report.loot.alphaklaue = (report.loot.alphaklaue || 0) + claws;
      if (Math.random() < (high ? A.heartChanceHigh : A.heartChance) + (override?.grade === 'S' ? A.heartBossS : 0)) {
        addMat(state, 'bestienherz', 1);
        report.loot.bestienherz = 1;
      }
    } else if (isLegend) {
      state.stats.legendHunts ||= {};
      state.stats.legendHunts[exp.monsterId] = (state.stats.legendHunts[exp.monsterId] || 0) + 1;
      if (Math.random() < CONFIG.legend.chestChance * (1 + bonus(state, 'vetChest'))) { report.chest = 'aeltesten'; addChest(state, 'aeltesten', 1); }
      const shards = legendShards(m.tier);
      if (shards) { addMat(state, 'legendensplitter', shards); report.loot.legendensplitter = (report.loot.legendensplitter || 0) + shards; }
      report.legend = true;
    } else if (isMaster) {
      state.stats.masterHunts ||= {};
      state.stats.masterHunts[exp.monsterId] = (state.stats.masterHunts[exp.monsterId] || 0) + 1;
      if (Math.random() < CONFIG.master.chestChance * (1 + bonus(state, 'vetChest'))) { report.chest = 'aeltesten'; addChest(state, 'aeltesten', 1); }
    } else if (exp.veteran === true) {
      state.stats.vetHunts ||= {};
      state.stats.vetHunts[exp.monsterId] = (state.stats.vetHunts[exp.monsterId] || 0) + 1;
      state.stats.vetHuntsTotal = (state.stats.vetHuntsTotal || 0) + 1;
      if (Math.random() < CONFIG.veteran.chestChance * (1 + bonus(state, 'vetChest'))) {
        report.chest = m.tier >= 5 ? 'aeltesten' : 'jagd';
        addChest(state, report.chest, 1);
      }
    }
    // Manchmal folgt ein Jungtier aus dem Gebiet dem Trupp nach Hause.
    const pets = REGIONS[regionOfMonster(exp.monsterId)]?.companions || [];
    if (pets.length && Math.random() < CONFIG.companions.huntChance * (1 + bonus(state, 'petFind')) * petScarcity(state)) {
      report.pet = pets[Math.floor(Math.random() * pets.length)];
      addCompanion(state, report.pet);
    }
    state.stats.hunts[exp.monsterId] = (state.stats.hunts[exp.monsterId] || 0) + 1;
    state.stats.huntsTotal += 1;
    report.xp = Math.round(m.xp * (exp.veteran ? 1 + bonus(state, 'vetXp') : 1) * (1 + lore('xp')));
    if (exp.night) state.stats.nightHunts = (state.stats.nightHunts || 0) + 1;
  } else if (isRaid && report.raid?.dealt > 0) {
    // Weltboss ohne Sieg: Lohn nach angerichtetem Schaden
    const share = Math.min(1, report.raid.dealt / m.hp);
    report.coins = Math.round(((m.coins[0] + m.coins[1]) / 2) * share * 0.8);
    addResource(state, 'coins', report.coins);
    const rolls = 1 + Math.floor(share * 3);
    for (let i = 0; i < rolls; i++) { const item = weightedPick(m.drops).item; addMat(state, item, 1); report.loot[item] = (report.loot[item] || 0) + 1; }
    report.xp = Math.round(m.xp * Math.max(0.25, share));
  } else {
    report.xp = Math.round(m.xp * 0.25);
  }

  hunters.forEach((h, i) => {
    const f = result.party[i];
    h.expUid = null;
    h.hp = Math.max(0, Math.round(f.hp));
    if (h.hp <= 0) { h.hp = 0; h.down = true; }
    h.morale = clamp(h.morale + (result.success ? 8 : -10), 0, 100);
    const levelUps = addXp(state, h, Math.round(report.xp * (1 + companionBonus(state, h, 'xp'))));
    companionGainXp(state, h, result.success ? CONFIG.companions.xpPerHunt : Math.round(CONFIG.companions.xpPerHunt / 2));
    report.party.push({ uid: h.uid, name: h.name, avatar: h.avatar, faints: f.faints, levelUps, down: h.down });
    const prev = exp.prevRooms?.[h.uid];
    if (prev && !h.down) assignHunter(state, h.uid, prev, { silent: true });
  });

  if (override) { report.manual = true; report.grade = override.grade; report.mode = override.mode || 'tap'; report.bonusRolls = override.bonusRolls || 0; }
  const trophiesAfter = trophiesOf(state, exp.monsterId);
  if (trophiesAfter.length > trophiesBefore) report.trophy = trophiesAfter[trophiesAfter.length - 1].id;
  state.expeditions = state.expeditions.filter((e) => e !== exp);
  if (result.success) { report.bounties = bountyOnHunt(state, { exp, report, monster: m }); report.freed = outpostOnHunt(state, exp.monsterId); }
  state.reports.unshift(report);
  state.reports.length = Math.min(state.reports.length, 25);
  emit('arrive', { avatars: hunters.map((h) => withPet(state, h)) });
  emit('structure');
  emit('report', report);
  emit('toast', result.success
    ? { text: `🏆 ${m.name} erlegt! Der Trupp kehrt mit Beute zurück.` }
    : { text: `💫 Die Jagd auf ${m.name} ist gescheitert.`, type: 'warn' });
  return report;
}

export const unseenReports = (state) => state.reports.filter((r) => !r.seen).length;

export function markReportsSeen(state) {
  for (const r of state.reports) r.seen = true;
  emit('structure');
}

// „Jagd wiederholen“: gleiches Monster, gleicher Trupp (wer verfügbar ist), gleich viele Tränke (soweit vorhanden).
export function repeatHuntPlan(state, report) {
  const party = report.party.map((p) => getHunter(state, p.uid)).filter((x) => x && !x.expUid && !x.down).map((x) => x.uid);
  const potions = Math.min(report.potionsTaken ?? 0, Math.floor(state.resources.potions));
  return { monsterId: report.monsterId, party, potions, veteran: report.veteran || false, missing: report.party.length - party.length };
}

export function repeatHunt(state, report) {
  const plan = repeatHuntPlan(state, report);
  if (!plan.party.length) return { ok: false, reason: 'Niemand aus dem Trupp ist einsatzbereit' };
  return startHunt(state, plan.monsterId, plan.party, plan.potions, plan.veteran);
}
