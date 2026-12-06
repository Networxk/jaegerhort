// Fahrender Händler: täglich wechselnde Angebote – gegen Münzen oder im Tausch gegen Material
// und Vorräte. Angebotsarten in data/trader.js. Erscheint, sobald ein Handelsposten steht.
import { CONFIG } from '../config.js';
import { OFFER_POOL } from '../data/trader.js';
import { MONSTERS } from '../data/monsters.js';
import { MATERIALS, GEAR } from '../data/items.js';
import { RESOURCES } from '../data/resources.js';
import { CHESTS } from '../data/chests.js';
import { COMPANIONS } from '../data/companions.js';
import { ELEMENTS } from '../data/elements.js';
import { randInt, pick, weightedPick } from '../core/state.js';
import { canAfford, pay, addResource, capOf } from './economy.js';
import { addMat, addGear, gearValue, removeMats, hasMats } from './inventory.js';
import { addChest, rewardScale } from './chests.js';
import { addCompanion, randomCompanionId } from './companions.js';
import { isUnlocked, maxDefeatedTier } from './expeditions.js';
import { dayKey } from './daily.js';
import { bonus } from './bonuses.js';
import { emit } from '../core/bus.js';

export const traderAvailable = (state) => state.rooms.some((r) => r.type === 'trade');

const unlocked = (state) => Object.keys(MONSTERS).filter((id) => isUnlocked(state, id));
const commonOf = (id) => MONSTERS[id].drops.filter((d) => MATERIALS[d.item].rarity < 3).map((d) => d.item);
const rareOf = (id) => MONSTERS[id].drops.find((d) => MATERIALS[d.item].rarity >= 3)?.item || null;

// Ausrüstung, deren Materialien von bereits freigeschalteten Monstern stammen – die stärksten drei.
function gearOptions(state) {
  const have = new Set(unlocked(state).flatMap((id) => MONSTERS[id].drops.map((d) => d.item)));
  return Object.entries(GEAR)
    .filter(([, g]) => g.recipe && Object.keys(g.recipe.mats).every((m) => have.has(m)))
    .sort((a, b) => (b[1].atk || b[1].def) - (a[1].atk || a[1].def))
    .slice(0, 3).map(([id]) => id);
}

const coins = (n, discount) => ({ res: { coins: Math.max(1, Math.round(n * (1 - discount))) } });
const petTier = (tier) => (tier >= 5 ? 3 : tier >= 3 ? 2 : 1);

function makeOffer(state, def) {
  const tier = maxDefeatedTier(state);
  const scale = rewardScale(state);
  const discount = bonus(state, 'traderDiscount');
  const qty = randInt(def.qty[0], def.qty[1]);
  const base = { kind: def.kind, qty };
  const open = unlocked(state);
  switch (def.kind) {
    case 'mats': {
      const item = pick(commonOf(pick(open)));
      return { ...base, item, cost: coins(MATERIALS[item].value * qty * def.price, discount) };
    }
    case 'rareMat': {
      const rares = open.map(rareOf).filter(Boolean);
      if (!rares.length) return null;
      const item = pick(rares);
      return { ...base, item, cost: coins(MATERIALS[item].value * qty * def.price, discount) };
    }
    case 'chest': return { ...base, item: def.chest, cost: coins(def.price * scale, discount) };
    case 'potions': return { ...base, item: 'potions', cost: coins(def.price * qty * Math.sqrt(scale), discount) };
    case 'resource': return { ...base, item: def.res, cost: coins(def.price * qty, discount) };
    case 'companion': {
      const item = randomCompanionId(petTier(tier));
      return { ...base, item, cost: coins(def.price * COMPANIONS[item].rarity * Math.sqrt(scale), discount) };
    }
    case 'gear': {
      const options = gearOptions(state);
      if (!options.length) return null;
      const item = pick(options);
      return { ...base, item, cost: coins(gearValue(item) * def.price, discount) };
    }
    // ── Tauschhandel ──
    case 'swapRare': {
      const id = pick(open);
      const rare = rareOf(id);
      if (!rare) return null;
      const give = commonOf(id)[0];
      return { ...base, item: rare, cost: { mats: { [give]: def.pay } }, swap: true };
    }
    case 'swapMats': {
      if (open.length < 2) return null;
      const newest = open[open.length - 1];
      const older = pick(open.slice(0, -1));
      const item = pick(commonOf(newest));
      const give = pick(commonOf(older));
      return { ...base, item, cost: { mats: { [give]: qty * def.pay } }, swap: true };
    }
    case 'swapPotions': return { ...base, item: 'potions', cost: { res: { herbs: qty * def.pay } }, swap: true };
    case 'swapChest': return { ...base, item: 'jagd', cost: { res: { ...def.pay } }, swap: true };
    case 'swapPet': return { ...base, item: randomCompanionId(petTier(tier)), cost: { res: { ...def.pay } }, swap: true };
    default: return null;
  }
}

export function generateOffers(state) {
  const tier = maxDefeatedTier(state);
  const pool = OFFER_POOL.filter((d) => (d.minTier || 0) <= tier);
  const target = CONFIG.trader.offers + bonus(state, 'traderExtra');
  const offers = [];
  const counts = new Map();
  for (let guard = 0; offers.length < target && guard < 80; guard++) {
    const def = weightedPick(pool);
    if (def.max && (counts.get(def) || 0) >= def.max) continue;
    const offer = makeOffer(state, def);
    if (!offer || offers.some((o) => o.item === offer.item && o.kind === offer.kind)) continue; // keine doppelten Waren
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

// Kosten eines Angebots (ältere Angebote kannten nur „price“ in Münzen).
export const offerCost = (o) => o.cost || { res: { coins: o.price || 0 } };

export function buyStatus(state, index) {
  if (!traderAvailable(state)) return { ok: false, reason: 'Erst einen Handelsposten bauen' };
  const o = traderState(state).offers[index];
  if (!o) return { ok: false, reason: 'Nicht gefunden' };
  if (o.sold) return { ok: false, reason: 'Verkauft' };
  const cost = offerCost(o);
  if (!canAfford(state, cost.res || {})) return { ok: false, reason: cost.res?.coins ? 'Zu wenig Münzen' : 'Zu wenig Vorräte' };
  if (!hasMats(state, cost.mats || {})) return { ok: false, reason: 'Material fehlt' };
  const resItem = ['potions', 'resource', 'swapPotions'].includes(o.kind) ? o.item : null;
  if (resItem && capOf(state, resItem) - (state.resources[resItem] || 0) < o.qty) return { ok: false, reason: 'Kein Platz im Lager' };
  return { ok: true };
}

export function buyOffer(state, index) {
  const status = buyStatus(state, index);
  if (!status.ok) return status;
  const o = traderState(state).offers[index];
  const cost = offerCost(o);
  pay(state, cost.res || {});
  removeMats(state, cost.mats || {});
  switch (o.kind) {
    case 'mats': case 'rareMat': case 'swapRare': case 'swapMats': addMat(state, o.item, o.qty); break;
    case 'chest': case 'swapChest': addChest(state, o.item, o.qty); break;
    case 'potions': case 'resource': case 'swapPotions': addResource(state, o.item, o.qty); break;
    case 'companion': case 'swapPet': addCompanion(state, o.item); break;
    case 'gear': addGear(state, o.item); break;
    default: break;
  }
  o.sold = true;
  state.stats.traderBought = (state.stats.traderBought || 0) + 1;
  emit('structure');
  emit('toast', { text: `🛒 ${o.swap ? 'Getauscht' : 'Gekauft'}: ${offerInfo(o).name}` });
  return { ok: true, offer: o };
}

// Kosten als Text, z. B. "450 🪙" oder "10× 🌵 Dornenborste".
export function costLabel(o) {
  const c = offerCost(o);
  const parts = Object.entries(c.res || {}).map(([k, v]) => `${v} ${RESOURCES[k]?.icon || k}`);
  for (const [id, n] of Object.entries(c.mats || {})) parts.push(`${n}× ${MATERIALS[id]?.icon || id}`);
  return parts.join(' + ');
}

// Anzeige eines Angebots: Symbol, Name, kurze Beschreibung.
export function offerInfo(o) {
  const swapText = (t) => (o.swap ? `Tausch · ${t}` : t);
  switch (o.kind) {
    case 'mats': case 'rareMat': case 'swapRare': case 'swapMats':
      return { icon: MATERIALS[o.item].icon, name: `${o.qty}× ${MATERIALS[o.item].name}`, text: swapText(MATERIALS[o.item].rarity >= 3 ? 'Seltenes Material' : 'Monster-Material'), rarity: MATERIALS[o.item].rarity };
    case 'chest': case 'swapChest': return { icon: CHESTS[o.item].icon, name: CHESTS[o.item].name, text: swapText(CHESTS[o.item].desc) };
    case 'potions': case 'resource': case 'swapPotions': return { icon: RESOURCES[o.item].icon, name: `${o.qty} ${RESOURCES[o.item].name}`, text: swapText('Direkt ins Lager') };
    case 'companion': case 'swapPet': return { icon: COMPANIONS[o.item].icon, name: `Jungtier: ${COMPANIONS[o.item].name}`, text: swapText(COMPANIONS[o.item].desc) };
    case 'gear': {
      const g = GEAR[o.item];
      const elem = g.element ? ` · ${ELEMENTS[g.element].icon} ${ELEMENTS[g.element].name}` : '';
      return { icon: g.icon, name: g.name, text: (g.slot === 'weapon' ? `Waffe · ⚔️ ${g.atk}` : `Rüstung · 🛡️ ${g.def}`) + elem };
    }
    default: return { icon: '❔', name: o.kind, text: '' };
  }
}
