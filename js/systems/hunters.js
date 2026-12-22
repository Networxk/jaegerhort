// Jäger: Erzeugung, Werte, Kampfkraft, Erfahrung, Zuweisung zu Räumen, Stimmung und Heilung.
import { CONFIG } from '../config.js';
import { STAT_ORDER } from '../data/resources.js';
import { FIRST_NAMES, AVATARS } from '../data/names.js';
import { GEAR } from '../data/items.js';
import { ROOMS } from '../data/rooms.js';
import { nextUid, getRoom, getHunter, roomCapacity, clamp, pick, randInt } from '../core/state.js';
import { population, populationCap } from './economy.js';
import { companionBonus, companionOf } from './companions.js';
import { gearAtk, gearDef, setBonus } from './gear.js';
import { runeBonus } from './runes.js';
import { bonus, specBonus } from './bonuses.js';
import { emit } from '../core/bus.js';
import { seenPerk } from './rank.js';

// ── Erzeugung ────────────────────────────────────────────
export function createHunter(state, { level = 1, statTotal = randInt(12, 17) } = {}) {
  const stats = Object.fromEntries(STAT_ORDER.map((s) => [s, 1]));
  let points = statTotal - STAT_ORDER.length;
  while (points > 0) {
    const s = pick(STAT_ORDER);
    if (stats[s] < 6) { stats[s] += 1; points -= 1; }
  }
  const used = new Set(state.hunters.map((h) => h.name));
  let name = pick(FIRST_NAMES);
  for (let i = 0; i < 30 && used.has(name); i++) name = pick(FIRST_NAMES);
  if (used.has(name)) name = `${name} ${state.nextUid}`;

  const h = {
    uid: nextUid(state), name, avatar: pick(AVATARS), level, xp: 0, stats,
    hp: 0, morale: CONFIG.morale.start, roomUid: null, expUid: null,
    down: false, weapon: null, armor: null, train: 0, spec: null,
  };
  h.hp = maxHp(state, h);
  return h;
}

export function recruitHunter(state, opts) {
  if (population(state) >= populationCap(state)) return null;
  const avgLevel = state.hunters.reduce((s, x) => s + x.level, 0) / Math.max(1, state.hunters.length);
  const h = createHunter(state, { level: randInt(1, Math.max(1, Math.floor(avgLevel / 2))), ...opts });
  state.hunters.push(h);
  state.stats.recruited += 1;
  emit('structure');
  emit('toast', { text: `${h.avatar} ${h.name} schließt sich dem Dorf an!` });
  return h;
}

export function dismissHunter(state, uid) {
  const h = getHunter(state, uid);
  if (!h || h.expUid) return { ok: false, reason: 'Gerade nicht möglich' };
  if (h.hero) return { ok: false, reason: 'Helden bleiben' };
  unassignHunter(state, uid, { silent: true });
  const pet = companionOf(state, h);
  if (pet) pet.hunterUid = null; // Begleiter bleibt im Dorf
  state.hunters = state.hunters.filter((x) => x !== h);
  if (state.incident) state.incident.helpers = state.incident.helpers.filter((x) => x !== uid);
  emit('structure');
  return { ok: true };
}

// ── Werte und Kampfkraft ─────────────────────────────────
export const gearOf = (state, gearUid) => (gearUid ? state.inventory.gear.find((g) => g.uid === gearUid) || null : null);

export function gearBonus(state, h, stat) {
  let bonus = 0;
  for (const slot of ['weapon', 'armor']) {
    const g = gearOf(state, h[slot]);
    if (g) bonus += GEAR[g.id]?.bonus?.[stat] || 0;
  }
  return bonus;
}

export const statValue = (state, h, stat) => h.stats[stat] + gearBonus(state, h, stat);
export const moraleFactor = (h) => 0.75 + h.morale / 200;
export const canWork = (h) => !h.expUid && !h.down;

export function workPower(state, h, stat) {
  if (!h || !canWork(h)) return 0;
  return statValue(state, h, stat) * moraleFactor(h) * (1 + specBonus(h, 'work'));
}

// Elite-Stufen (über CONFIG.elite.from): prozentualer Bonus auf Angriff, Schutz und Leben.
export const eliteBonus = (h) => Math.max(0, h.level - CONFIG.elite.from) * CONFIG.elite.perLevel;
export const isElite = (h) => h.level > CONFIG.elite.from;

export function maxHp(state, h) {
  return Math.round((60 + h.level * 8 + statValue(state, h, 'END') * 6 + companionBonus(state, h, 'hp'))
    * (1 + specBonus(h, 'hp') + eliteBonus(h) + runeBonus(state, h, 'hp')));
}

export function attackPower(state, h) {
  const w = gearOf(state, h.weapon);
  return ((w ? gearAtk(w) : 1) + statValue(state, h, 'STR') * 1.5 + statValue(state, h, 'DEX') + h.level * 1.5
    + companionBonus(state, h, 'atk')) * (1 + specBonus(h, 'atk') + setBonus(state, h, 'atk') + eliteBonus(h) + runeBonus(state, h, 'atk'));
}

export function defensePower(state, h) {
  const a = gearOf(state, h.armor);
  return ((a ? gearDef(a) : 0) + statValue(state, h, 'END') * 0.8 + companionBonus(state, h, 'def'))
    * (1 + specBonus(h, 'def') + setBonus(state, h, 'def') + eliteBonus(h) + runeBonus(state, h, 'def'));
}

export const bestStat = (h) => STAT_ORDER.reduce((a, b) => (h.stats[b] > h.stats[a] ? b : a));

// ── Erfahrung ────────────────────────────────────────────
export const xpToNext = (level) => Math.round(CONFIG.xpBase * Math.pow(level, CONFIG.xpExponent));
// Höchststufe: 80, mit Jägerrang 26/34 bis 90/100 (Elite-Bonus wächst weiter)
export const levelCap = (state) => CONFIG.maxLevel + seenPerk(state, 'maxLevel');

export function addXp(state, h, amount) {
  const cap = levelCap(state);
  if (h.level >= cap) return 0;
  h.xp += amount;
  let ups = 0;
  while (h.level < cap && h.xp >= xpToNext(h.level)) {
    h.xp -= xpToNext(h.level);
    h.level += 1;
    ups += 1;
  }
  if (ups) {
    h.hp = Math.min(maxHp(state, h), h.hp + 8 * ups);
    emit('toast', { text: `⭐ ${h.name} erreicht Stufe ${h.level}!` });
    emit('levelup', { uid: h.uid, level: h.level });
    if (h.level >= CONFIG.specs.unlockLevel && h.level - ups < CONFIG.specs.unlockLevel && !h.spec) {
      emit('toast', { text: `✨ ${h.name} kann sich jetzt spezialisieren (Jäger → ${h.name}).` });
    }
    if (h.level > CONFIG.elite.from && h.level - ups <= CONFIG.elite.from) {
      emit('toast', { text: `🌟 ${h.name} erreicht die Elite-Stufen: ab jetzt +${Math.round(CONFIG.elite.perLevel * 1000) / 10} % Kampfkraft je Stufe!` });
    }
  }
  return ups;
}

// ── Zuweisung ────────────────────────────────────────────
export function assignHunter(state, hunterUid, roomUid, { silent = false } = {}) {
  const h = getHunter(state, hunterUid);
  const room = getRoom(state, roomUid);
  if (!h || !room) return { ok: false, reason: 'Nicht gefunden' };
  if (h.expUid) return { ok: false, reason: `${h.name} ist unterwegs.` };
  if (h.down) return { ok: false, reason: `${h.name} ist ohnmächtig und muss sich erholen.` };
  if (h.roomUid === roomUid) return { ok: true };
  if (room.workers.length >= roomCapacity(room)) return { ok: false, reason: 'Der Raum ist voll.' };
  unassignHunter(state, hunterUid, { silent: true });
  room.workers.push(hunterUid);
  h.roomUid = roomUid;
  h.train = 0;
  if (!silent) emit('structure');
  return { ok: true };
}

export function unassignHunter(state, hunterUid, { silent = false } = {}) {
  const h = getHunter(state, hunterUid);
  if (!h || !h.roomUid) return;
  const room = getRoom(state, h.roomUid);
  if (room) room.workers = room.workers.filter((x) => x !== hunterUid);
  h.roomUid = null;
  h.train = 0;
  if (!silent) emit('structure');
}

// Einen Jäger in den passendsten Produktionsraum mit freiem Platz setzen (nach bestem Wert).
export function autoAssignOne(state, h) {
  let best = null;
  let bestScore = -Infinity;
  for (const room of state.rooms) {
    const def = ROOMS[room.type];
    if (def.kind !== 'production' || !def.stat) continue;
    if (room.workers.length >= roomCapacity(room)) continue;
    let score = h.stats[def.stat];
    if (def.produces?.food && state.resources.food < 60) score += 6;
    if (score > bestScore) { bestScore = score; best = room; }
  }
  return !!best && assignHunter(state, h.uid, best.uid, { silent: true }).ok;
}

// Untätige Jäger in Produktionsräume mit freien Plätzen setzen, passend zum besten Wert.
export function autoAssign(state) {
  let count = 0;
  for (const h of state.hunters.filter((x) => !x.roomUid && canWork(x))) if (autoAssignOne(state, h)) count += 1;
  if (count) emit('structure');
  return count;
}

export function hunterStatus(state, h) {
  if (h.expUid) {
    if (h.expUid === 'post') return { key: 'post', text: 'Außenposten' };
    if (state.explorations?.some((e) => e.uid === h.expUid)) return { key: 'exploring', text: 'Auf Erkundung' };
    if (state.depth?.run?.uid === h.expUid) return { key: 'hunting', text: 'In der Tiefe' };
    return { key: 'hunting', text: 'Auf der Jagd' };
  }
  if (h.down) return { key: 'down', text: 'Ohnmächtig' };
  if (h.roomUid) {
    const room = getRoom(state, h.roomUid);
    return { key: 'working', text: room ? ROOMS[room.type].name : 'Arbeitet' };
  }
  return { key: 'idle', text: 'Untätig' };
}

// ── Heilung und Stimmung ─────────────────────────────────
export function healWithPotion(state, hunterUid) {
  const h = getHunter(state, hunterUid);
  if (!h || h.expUid) return { ok: false, reason: 'Gerade nicht möglich' };
  if (state.resources.potions < 1) return { ok: false, reason: 'Keine Heiltränke' };
  const mh = maxHp(state, h);
  if (h.hp >= mh) return { ok: false, reason: 'Bereits gesund' };
  state.resources.potions -= 1;
  h.hp = mh;
  h.down = false;
  emit('structure');
  return { ok: true };
}

// Verletzte, die im Dorf sind (nicht unterwegs), Ohnmächtige zuerst, dann die Schwächsten.
export function injuredHunters(state) {
  return state.hunters.filter((h) => !h.expUid && h.hp < maxHp(state, h) - 0.5)
    .sort((a, b) => (b.down - a.down) || a.hp / maxHp(state, a) - b.hp / maxHp(state, b));
}

// Alle (oder nur Ohnmächtige) mit je einem Heiltrank heilen, solange Tränke reichen.
export function healAll(state, { onlyDown = false } = {}) {
  let healed = 0;
  for (const h of injuredHunters(state)) {
    if (onlyDown && !h.down) continue;
    if (state.resources.potions < 1) break;
    state.resources.potions -= 1;
    h.hp = maxHp(state, h);
    h.down = false;
    healed += 1;
  }
  if (healed) emit('structure');
  return { ok: healed > 0, healed, reason: healed ? '' : (state.resources.potions < 1 ? 'Keine Heiltränke' : 'Niemand ist verletzt') };
}

export function tickHunters(state, dt) {
  const min = dt / 60;
  const M = CONFIG.morale;
  state.resources.food = Math.max(0, state.resources.food - state.hunters.length * CONFIG.foodPerHunterPerMin * min);
  const hungry = state.resources.food <= 0;
  if (hungry !== state.hungry) {
    state.hungry = hungry;
    if (hungry) emit('toast', { text: '🍖 Der Proviant ist aufgebraucht! Die Stimmung sinkt.', type: 'danger' });
  }

  for (const h of state.hunters) {
    if (h.expUid && h.expUid !== 'post') continue; // Kommandanten eines Außenpostens erholen sich wie daheim
    const mh = maxHp(state, h);
    if (!hungry && h.hp < mh) {
      // Heilkunde (Forschung) und Kräuterkundige (doppelt so schnell) heilen besser.
      let heal = mh * (CONFIG.hpRegenPctPerMin / 100) * min * (1 + bonus(state, 'heal')) * (1 + 2 * specBonus(h, 'heal'));
      // Kräuter im Lager beschleunigen die Heilung und werden dabei verbraucht.
      const H = CONFIG.herbHealing;
      if (state.resources.herbs > 0) {
        const perHerb = H.hpPerHerb * (1 + bonus(state, 'heal'));
        const extra = Math.min(heal * (H.speed - 1), mh - h.hp - heal);
        const herbs = Math.min(state.resources.herbs, Math.max(0, extra) / perHerb);
        state.resources.herbs -= herbs;
        heal += herbs * perHerb;
      }
      h.hp = Math.min(mh, h.hp + heal);
    }
    if (h.down && h.hp >= mh * CONFIG.downRecoverPct) {
      h.down = false;
      emit('toast', { text: `${h.avatar} ${h.name} ist wieder auf den Beinen.` });
      emit('structure');
    }
    let delta;
    if (hungry) delta = M.hungryPerMin;
    else if (h.roomUid) {
      const room = getRoom(state, h.roomUid);
      const stat = room && ROOMS[room.type].stat;
      delta = stat && stat === bestStat(h) ? M.matchPerMin : M.workPerMin;
    } else delta = M.idlePerMin;
    h.morale = clamp(h.morale + delta * min, 0, 100);
  }
}
