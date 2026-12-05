// Fahrender Händler: täglich wechselnde Angebote gegen Münzen. Angebotsarten in data/trader.js.
// Erscheint, sobald ein Handelsposten steht.
import { CONFIG } from '../config.js';
import { OFFER_POOL } from '../data/trader.js';
import { MONSTERS } from '../data/monsters.js';
import { MATERIALS, GEAR } from '../data/items.js';
import { RESOURCES } from '../data/resources.js';
import { CHESTS } from '../data/chests.js';
import { COMPANIONS } from '../data/companions.js';
import { ELEMENTS } from '../data/elements.js';
import { randInt, pick, weightedPick } from '../core/state.js';
import { pay, addResource, capOf } from './economy.js';
import { addMat, addGear, gearValue } from './inventory.js';
import { addChest, rewardScale } from './chests.js';
import { addCompanion, randomCompanionId } from './companions.js';
import { isUnlocked, maxDefeatedTier } from './expeditions.js';
import { dayKey } from './daily.js';
import { emit } from '../core/bus.js';

export const traderAvailable = (state) => state.rooms.some((r) => r.type === 'trade');

const unlockedMonsters = (state) => Object.keys(MONSTERS).filter((id) => isUnlocked(state, id));

// Ausrüstung, deren Materialien von bereits freigeschalteten Monstern stammen – die stärksten drei.
function gearOptions(state) {
  const have = new Set(unlockedMonsters(state).flatMap((id) => MONSTERS[id].drops.map((d) => d.item)));
  return Object.entries(GEAR)
    .filter(([, g]) => g.recipe && Object.keys(g.recipe.mats).every((m) => have.has(m)))
    .sort((a, b) => (b[1].atk || b[1].def) - (a[1].atk || a[1].def))
    .slice(0, 3).map(([id]) => id);
}

function makeOffer(state, def) {
  const tier = maxDefeatedTier(state);
  const scale = rewardScale(state);
  const qty = randInt(def.qty[0], def.qty[1]);
  const base = { kind: def.kind, qty };
  switch (def.kind) {
    case 'mats': {
      const m = MONSTERS[pick(unlockedMonsters(state))];
      const item = pick(m.drops.filter((d) => MATERIALS[d.item].rarity < 3)).item;
      return { ...base, item, price: Math.round(MATERIALS[item].value * qty * def.price) };
    }
    case 'rareMat': {
      const rares = unlockedMonsters(state).flatMap((id) => MONSTERS[id].drops.map((d) => d.item)).filter((i) => MATERIALS[i].rarity >= 3);
      if (!rares.length) return null;
      const item = pick(rares);
      return { ...base, item, price: Math.round(MATERIALS[item].value * qty * def.price) };
    }
    case 'chest':
      return { ...base, item: def.chest, price: Math.round(def.price * scale) };
    case 'potions':
      return { ...base, item: 'potions', price: Math.round(def.price * qty * Math.sqrt(scale)) };
    case 'resource':
      return { ...base, item: def.res, price: Math.round(def.price * qty) };
    case 'companion': {
      const id = randomCompanionId(tier >= 5 ? 3 : tier >= 3 ? 2 : 1);
      return { ...base, item: id, price: Math.round(def.price * COMPANIONS[id].rarity * Math.sqrt(scale)) };
    }
    case 'gear': {
      const options = gearOptions(state);
      if (!options.length) return null;
      const id = pick(options);
      return { ...base, item: id, price: Math.round(gearValue(id) * def.price) };
    }
    default:
      return null;
  }
}

export function generateOffers(state) {
  const tier = maxDefeatedTier(state);
  const pool = OFFER_POOL.filter((d) => (d.minTier || 0) <= tier);
  const offers = [];
  const counts = new Map();
  for (let guard = 0; offers.length < CONFIG.trader.offers && guard < 60; guard++) {
    const def = weightedPick(pool);
    if (def.max && (counts.get(def) || 0) >= def.max) continue;
    const offer = makeOffer(state, def);
    if (!offer || offers.some((o) => o.item === offer.item)) continue; // keine doppelten Waren
    counts.set(def, (counts.get(def) || 0) + 1);
    offers.push({ ...offer, sold: false });
  }
  return offers;
}

// Händlerzustand; um Mitternacht kommt neue Ware.
export function traderState(state) {
  const t = (state.trader ||= { day: null, offers: [], refreshes: 0, seen: false });
  const today = dayKey(state.time);
  if (t.day !== today) {
    t.day = today;
    t.offers = generateOffers(state);
    t.refreshes = 0;
    t.seen = false;
  }
  return t;
}

export const refreshCost = (state) => Math.round(CONFIG.trader.refreshBase * rewardScale(state) * (1 + traderState(state).refreshes));

export function refreshOffers(state) {
  if (!traderAvailable(state)) return { ok: false, reason: 'Erst einen Handelsposten bauen' };
  const cost = refreshCost(state);
  if (state.resources.coins < cost) return { ok: false, reason: 'Zu wenig Münzen' };
  pay(state, { coins: cost });
  const t = traderState(state);
  t.offers = generateOffers(state);
  t.refreshes += 1;
  emit('structure');
  return { ok: true, cost };
}

export function buyStatus(state, index) {
  if (!traderAvailable(state)) return { ok: false, reason: 'Erst einen Handelsposten bauen' };
  const o = traderState(state).offers[index];
  if (!o) return { ok: false, reason: 'Nicht gefunden' };
  if (o.sold) return { ok: false, reason: 'Verkauft' };
  if (state.resources.coins < o.price) return { ok: false, reason: 'Zu wenig Münzen' };
  if (['potions', 'resource'].includes(o.kind) && capOf(state, o.item) - (state.resources[o.item] || 0) < o.qty) {
    return { ok: false, reason: 'Kein Platz im Lager' };
  }
  return { ok: true };
}

export function buyOffer(state, index) {
  const status = buyStatus(state, index);
  if (!status.ok) return status;
  const o = traderState(state).offers[index];
  pay(state, { coins: o.price });
  switch (o.kind) {
    case 'mats': case 'rareMat': addMat(state, o.item, o.qty); break;
    case 'chest': addChest(state, o.item, o.qty); break;
    case 'potions': case 'resource': addResource(state, o.item, o.qty); break;
    case 'companion': addCompanion(state, o.item); break;
    case 'gear': addGear(state, o.item); break;
    default: break;
  }
  o.sold = true;
  state.stats.traderBought = (state.stats.traderBought || 0) + 1;
  emit('structure');
  emit('toast', { text: `🛒 Gekauft: ${offerInfo(o).name}` });
  return { ok: true, offer: o };
}

// Anzeige eines Angebots: Symbol, Name, kurze Beschreibung.
export function offerInfo(o) {
  switch (o.kind) {
    case 'mats': case 'rareMat': return { icon: MATERIALS[o.item].icon, name: `${o.qty}× ${MATERIALS[o.item].name}`, text: o.kind === 'rareMat' ? 'Seltenes Material' : 'Monster-Material', rarity: MATERIALS[o.item].rarity };
    case 'chest': return { icon: CHESTS[o.item].icon, name: CHESTS[o.item].name, text: CHESTS[o.item].desc };
    case 'potions': case 'resource': return { icon: RESOURCES[o.item].icon, name: `${o.qty} ${RESOURCES[o.item].name}`, text: 'Direkt ins Lager' };
    case 'companion': return { icon: COMPANIONS[o.item].icon, name: `Jungtier: ${COMPANIONS[o.item].name}`, text: COMPANIONS[o.item].desc };
    case 'gear': {
      const g = GEAR[o.item];
      const elem = g.element ? ` · ${ELEMENTS[g.element].icon} ${ELEMENTS[g.element].name}` : '';
      return { icon: g.icon, name: g.name, text: (g.slot === 'weapon' ? `Waffe · ⚔️ ${g.atk}` : `Rüstung · 🛡️ ${g.def}`) + elem };
    }
    default: return { icon: '❔', name: o.kind, text: '' };
  }
}
