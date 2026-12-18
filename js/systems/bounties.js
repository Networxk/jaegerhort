// Kopfgeldbrett: Verträge mit Bedingungen (Variante, kleiner Trupp, ohne Tränke, Bosskampf, Nacht, Tiefe, Arena …),
// Lohn in Münzen und Jagdmarken 🎖️. Neue Verträge kommen alle paar Stunden (auch offline), offene verfallen nach 24 h.
// Dazu ein Wochen-Kopfgeld und der Marken-Laden. Inhalte in data/bounties.js.
import { CONFIG } from '../config.js';
import { MONSTERS } from '../data/monsters.js';
import { ELIXIRS } from '../data/elixirs.js';
import { BOUNTY_KINDS, WEEKLY_KINDS, BOUNTY_SHOP } from '../data/bounties.js';
import { nextUid } from '../core/state.js';
import { isUnlocked, maxDefeatedTier, vetUnlocked, masterUnlocked, legendUnlocked } from './expeditions.js';
import { rankPerk } from './rank.js';
import { applyEffects } from './effects.js';
import { addElixirs, elixirsOpen } from './elixirs.js';
import { canAfford, pay } from './economy.js';
import { weekNumber } from './depth.js';
import { arenaOpen } from './arena.js';
import { emit } from '../core/bus.js';

const B = () => CONFIG.bounty;
const HOUR = 3600e3;

export const bountyState = (state) => (state.bounties ||= { list: [], nextAt: 0, marks: 0, done: 0, weekly: null, bought: [] });
export const bountiesOpen = (state) => maxDefeatedTier(state) >= 3;
export const bountySlots = (state) => B().slots + rankPerk(state, 'bountySlots');
export const marksOf = (state) => state.bounties?.marks || 0;

// Zielmonster: schon einmal erlegt, höchstens tierRange Stufen unter dem stärksten
function targets(state) {
  const top = maxDefeatedTier(state);
  return Object.keys(MONSTERS).filter((id) => isUnlocked(state, id) && (state.stats.hunts[id] || 0) > 0 && MONSTERS[id].tier >= top - B().tierRange);
}

export function makeContract(state, rng = Math.random) {
  const b = bountyState(state);
  const taken = new Set(b.list.map((c) => c.monsterId).filter(Boolean));
  let pool = targets(state).filter((id) => !taken.has(id));
  if (!pool.length) pool = targets(state);
  const top = maxDefeatedTier(state);
  const pickOne = (list) => list[Math.floor(rng() * list.length)];
  const options = [];
  const add = (kind, make) => options.push({ kind, w: BOUNTY_KINDS[kind].w, make });

  if (pool.length) {
    add('hunt', () => ({ monsterId: pickOne(pool), n: 2 + Math.floor(rng() * 3) }));
    const variants = [];
    for (const id of pool) {
      if (legendUnlocked(state, id)) variants.push([id, 'legend']);
      else if (masterUnlocked(state, id)) variants.push([id, 'master']);
      else if (vetUnlocked(state, id)) variants.push([id, 'vet']);
    }
    if (variants.length) add('variant', () => { const [id, v] = pickOne(variants); return { monsterId: id, variant: v, n: v === 'vet' ? 2 : 1 }; });
    add('small', () => { const id = pickOne(pool); return { monsterId: id, maxParty: MONSTERS[id].tier >= top - 1 ? 3 : 2, n: 1 }; });
    add('nopotion', () => ({ monsterId: pickOne(pool), n: 1 }));
    const vets = pool.filter((id) => vetUnlocked(state, id));
    if (vets.length) add('boss', () => ({ monsterId: pickOne(vets), n: 1 }));
    add('night', () => ({ monsterId: pickOne(pool), n: 1 }));
  }
  if ((state.stats.depthFloors || 0) > 0) add('depth', () => ({ n: 8 + Math.floor(rng() * 8), base: state.stats.depthFloors || 0 }));
  if (arenaOpen(state)) add('arena', () => ({ n: Math.max(3, Math.min(25, (state.arena?.best || 0) + (rng() < 0.5 ? 0 : 1))) }));
  if (state.hunters.length >= CONFIG.incidents.minPop) add('defend', () => ({ n: 1 + Math.floor(rng() * 2), base: state.stats.incidentsWon || 0 }));
  if (!options.length) return null;

  // Abwechslung: dieselbe Art (außer „Jagd“) nicht doppelt auf dem Brett
  const kinds = new Set(b.list.map((c) => c.kind));
  let opts = options.filter((o) => o.kind === 'hunt' || !kinds.has(o.kind));
  if (!opts.length) opts = options;
  let r = rng() * opts.reduce((a, o) => a + o.w, 0);
  const choice = opts.find((o) => (r -= o.w) <= 0) || opts[opts.length - 1];
  const c = { uid: nextUid(state), kind: choice.kind, got: 0, ...choice.make() };
  c.marks = BOUNTY_KINDS[c.kind].marks + (c.variant === 'legend' ? 2 : c.variant === 'master' ? 1 : 0);
  const tier = c.monsterId ? MONSTERS[c.monsterId].tier : Math.max(1, top);
  c.coins = Math.round((B().coinsPerTier * tier * (1 + c.marks * 0.5)) / 50) * 50;
  if (c.marks >= 3 && rng() < 0.5) c.chest = 'aeltesten';
  c.createdAt = state.time;
  c.expiresAt = state.time + B().lastHours * HOUR;
  return c;
}

export function contractProgress(state, c) {
  if (c.kind === 'depth') return Math.max(0, Math.min(c.n, (state.stats.depthFloors || 0) - c.base));
  if (c.kind === 'defend') return Math.max(0, Math.min(c.n, (state.stats.incidentsWon || 0) - c.base));
  return Math.min(c.n, c.got || 0);
}
export const contractDone = (state, c) => contractProgress(state, c) >= c.n;
export const contractText = (c) => BOUNTY_KINDS[c.kind]?.text(c, MONSTERS[c.monsterId] || null) || '';

function matches(c, exp, report) {
  switch (c.kind) {
    case 'hunt': return true;
    case 'variant': return c.variant === 'vet' ? exp.veteran === true : exp.veteran === c.variant;
    case 'small': return exp.party.length <= c.maxParty;
    case 'nopotion': return (report.potionsUsed || 0) === 0;
    case 'boss': return !!report.manual && ['A', 'S'].includes(report.grade);
    case 'night': return !!exp.night;
    default: return false;
  }
}

function weeklyMatches(w, exp) {
  const m = MONSTERS[exp.monsterId];
  if (w.kind === 'weeklyLegend') return exp.veteran === 'legend';
  if (w.kind === 'weeklyMaster') return (exp.veteran === 'master' || exp.veteran === 'legend') && m.tier >= w.minTier;
  return m.tier >= w.minTier && exp.veteran !== 'raid';
}

// Nach jeder erfolgreichen Jagd (systems/expeditions.js → resolveHunt): passende Verträge zählen hoch
export function bountyOnHunt(state, { exp, report }) {
  const b = state.bounties;
  if (!b) return null;
  const done = [];
  for (const c of b.list) {
    if (c.monsterId !== exp.monsterId || contractDone(state, c) || !matches(c, exp, report)) continue;
    c.got = (c.got || 0) + 1;
    if (contractDone(state, c)) { done.push(c.uid); emit('toast', { text: `🎯 Kopfgeld erfüllt: ${contractText(c)} Belohnung am Brett abholen!` }); }
  }
  const w = b.weekly;
  if (w && !w.claimed && w.got < w.n && weeklyMatches(w, exp)) w.got += 1;
  return done.length ? done : null;
}

// Nach einem Arena-Lauf (systems/arena.js): beste Runde zählt
export function bountyOnArena(state, rounds) {
  for (const c of state.bounties?.list || []) if (c.kind === 'arena') c.got = Math.max(c.got || 0, rounds);
}

export function claimContract(state, uid) {
  const b = bountyState(state);
  const c = b.list.find((x) => x.uid === uid);
  if (!c || !contractDone(state, c)) return { ok: false, reason: 'Noch nicht erfüllt' };
  b.list = b.list.filter((x) => x !== c);
  const log = applyEffects(state, { resources: { coins: c.coins }, marks: c.marks, ...(c.chest ? { chests: { [c.chest]: 1 } } : {}) });
  b.done = (b.done || 0) + 1;
  state.stats.bounties = (state.stats.bounties || 0) + 1;
  emit('toast', { text: `🎯 Kopfgeld kassiert: ${log.join(', ')}` });
  emit('structure');
  return { ok: true, log };
}

export const rerollCost = (state) => ({ coins: B().rerollBase * Math.max(1, maxDefeatedTier(state)) });

export function rerollContract(state, uid) {
  const b = bountyState(state);
  const i = b.list.findIndex((x) => x.uid === uid);
  if (i < 0) return { ok: false, reason: 'Nicht gefunden' };
  if (contractDone(state, b.list[i])) return { ok: false, reason: 'Schon erfüllt – abholen!' };
  const cost = rerollCost(state);
  if (!canAfford(state, cost)) return { ok: false, reason: 'Zu wenig Münzen' };
  const old = b.list.splice(i, 1)[0];
  const c = makeContract(state);
  if (!c) { b.list.splice(i, 0, old); return { ok: false, reason: 'Kein anderer Vertrag verfügbar' }; }
  pay(state, cost);
  b.list.splice(i, 0, c);
  emit('structure');
  return { ok: true, contract: c };
}

// ── Wochen-Kopfgeld ──
function makeWeekly(state, week) {
  const ids = Object.keys(MONSTERS);
  const top = maxDefeatedTier(state);
  if (ids.some((id) => legendUnlocked(state, id))) return { week, kind: 'weeklyLegend', n: 3, got: 0, claimed: false };
  const masters = ids.filter((id) => masterUnlocked(state, id));
  if (masters.length) {
    const mt = Math.max(...masters.map((id) => MONSTERS[id].tier));
    return { week, kind: 'weeklyMaster', n: 5, minTier: Math.max(1, mt - 2), got: 0, claimed: false };
  }
  return { week, kind: 'weeklyTier', n: 15, minTier: Math.max(1, top - 2), got: 0, claimed: false };
}
export const weeklyText = (w) => WEEKLY_KINDS[w.kind]?.text(w) || '';
export const weeklyReward = (state, w) => ({
  marks: WEEKLY_KINDS[w.kind].marks, chests: { aeltesten: WEEKLY_KINDS[w.kind].chests },
  resources: { coins: Math.round((B().coinsPerTier * Math.max(1, maxDefeatedTier(state)) * 6) / 100) * 100 },
});

export function claimWeekly(state) {
  const w = bountyState(state).weekly;
  if (!w || w.claimed || w.got < w.n) return { ok: false, reason: 'Noch nicht erfüllt' };
  w.claimed = true;
  const log = applyEffects(state, weeklyReward(state, w));
  state.stats.bounties = (state.stats.bounties || 0) + 1;
  emit('toast', { text: `🏆 Wochen-Kopfgeld: ${log.join(', ')}` });
  emit('structure');
  return { ok: true, log };
}

export const bountyClaimable = (state) => (state.bounties?.list || []).filter((c) => contractDone(state, c)).length
  + (state.bounties?.weekly && !state.bounties.weekly.claimed && state.bounties.weekly.got >= state.bounties.weekly.n ? 1 : 0);

// Brett auffüllen, Verfallenes entfernen, Woche wechseln (auch offline)
export function tickBounties(state) {
  if (!bountiesOpen(state)) return;
  const b = bountyState(state);
  const week = weekNumber(state.time);
  if (!b.weekly || b.weekly.week !== week) {
    if (b.weekly && !b.weekly.claimed && b.weekly.got >= b.weekly.n) claimWeekly(state); // Erfülltes nicht verfallen lassen
    b.weekly = makeWeekly(state, week);
  }
  const before = b.list.length;
  b.list = b.list.filter((c) => c.expiresAt > state.time || contractDone(state, c));
  if (!b.filled) {
    while (b.list.length < bountySlots(state)) { const c = makeContract(state); if (!c) break; b.list.push(c); }
    b.filled = true;
    b.nextAt = state.time + B().newEveryHours * HOUR;
  } else if (b.list.length < bountySlots(state) && state.time >= b.nextAt) {
    const c = makeContract(state);
    if (c) { b.list.push(c); b.nextAt = state.time + B().newEveryHours * HOUR; }
  }
  if (b.list.length !== before) emit('structure');
}

// ── Marken-Laden ──
export function shopStatus(state, id) {
  const item = BOUNTY_SHOP.find((x) => x.id === id);
  if (!item) return { ok: false, reason: 'Unbekannt' };
  if (item.once && bountyState(state).bought.includes(id)) return { ok: false, reason: 'Schon gekauft', owned: true };
  if (item.needs === 'elixirs' && !elixirsOpen(state)) return { ok: false, reason: 'Ab Chronik-Kapitel 2', locked: true };
  if (marksOf(state) < item.price) return { ok: false, reason: `${item.price} 🎖️ nötig` };
  return { ok: true };
}

export function buyShop(state, id, rng = Math.random) {
  const st = shopStatus(state, id);
  if (!st.ok) return st;
  const item = BOUNTY_SHOP.find((x) => x.id === id);
  const b = bountyState(state);
  b.marks -= item.price;
  if (item.once) b.bought.push(id);
  const { elixir, ...give } = item.give;
  const log = applyEffects(state, give);
  if (elixir) {
    const ids = Object.keys(ELIXIRS);
    const map = {};
    for (let i = 0; i < elixir; i++) { const e = ids[Math.floor(rng() * ids.length)]; map[e] = (map[e] || 0) + 1; }
    log.push(...addElixirs(state, map));
  }
  emit('toast', { text: `🎖️ Gekauft: ${log.join(', ')}` });
  emit('structure');
  return { ok: true, log };
}
