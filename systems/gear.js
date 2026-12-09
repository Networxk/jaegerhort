// Ausrüstungswerte und Verbessern (+1 … +5). Ohne Abhängigkeit zu hunters.js, damit beide sie nutzen können.
import { CONFIG } from '../config.js';
import { GEAR, MATERIALS } from '../data/items.js';
import { MONSTERS } from '../data/monsters.js';
import { canAfford, pay } from './economy.js';
import { emit } from '../core/bus.js';
import { researchBonus } from './bonuses.js';
import { rankPerk } from './rank.js';

const U = () => CONFIG.gearUpgrade;
const boost = (base, plus) => (plus ? Math.max(base + plus, Math.round(base * (1 + U().statPerPlus * plus))) : base);

export const gearPlus = (g) => g?.plus || 0;
export const gearAtk = (g, plus = gearPlus(g)) => boost(GEAR[g.id]?.atk || 0, plus);
export const gearDef = (g, plus = gearPlus(g)) => boost(GEAR[g.id]?.def || 0, plus);
export const gearPower = (g) => gearAtk(g) || gearDef(g);
export const gearName = (g) => `${GEAR[g.id]?.name || g.id}${gearPlus(g) ? ` +${gearPlus(g)}` : ''}`;

// Seltenes Material des Monsters, aus dessen Teilen die Ausrüstung besteht.
function rareFor(id) {
  const mat = Object.keys(GEAR[id].recipe?.mats || {}).find((m) => MATERIALS[m].rarity < 3);
  if (!mat) return null;
  const monster = Object.values(MONSTERS).find((m) => m.drops.some((d) => d.item === mat));
  return monster?.drops.find((d) => MATERIALS[d.item].rarity >= 3)?.item || null;
}

// Höchste Stufe: +5, ab Jägerrang 6 bis +10.
export const maxPlusFor = (state) => U().maxPlus + (state ? rankPerk(state, 'gearPlus') : 0);

// Kosten für die nächste Stufe (oder null am Maximum). Mit state wirkt die Forschung „Schmiedekunst“.
export function upgradeCost(g, state = null) {
  const target = gearPlus(g) + 1;
  if (target > maxPlusFor(state)) return null;
  const r = GEAR[g.id].recipe || { cost: { coins: 60, ore: 10 }, mats: {} };
  const share = U().costShare * target * (1 - (state ? researchBonus(state, 'upgradeDiscount') : 0));
  const cost = { coins: Math.round((r.cost.coins || 60) * share), ore: Math.max(5, Math.round((r.cost.ore || 10) * share)) };
  const mats = {};
  const G = CONFIG.gearGrind;
  for (const [id, n] of Object.entries(r.mats || {})) if (MATERIALS[id].rarity < 3) mats[id] = Math.ceil(n * target * G.upgradeMatsPerLevel);
  // Ab +4 seltene Teile: Zielstufe − 2 (+4: 2, +5: 3 … +10: 8)
  const rare = target >= U().rareFrom ? rareFor(g.id) : null;
  if (rare) mats[rare] = (mats[rare] || 0) + Math.max(1, target - 2);
  // Über +5 zusätzlich Tiefenkristalle aus der Grollenden Tiefe
  if (target > 5) mats.tiefenkristall = (target - 5) * G.crystalsPerLevel;
  return { cost, mats, forgeLevel: U().forgeLevel[target - 1] ?? 3, target };
}

// ── Ausrüstungs-Sets: Waffe und Rüstung aus Teilen desselben Monsters ──
export function gearSet(id) {
  const mat = Object.keys(GEAR[id]?.recipe?.mats || {}).find((m) => MATERIALS[m].rarity < 3);
  if (!mat) return null;
  return Object.keys(MONSTERS).find((mid) => MONSTERS[mid].drops.some((d) => d.item === mat)) || null;
}

// Aktives Set eines Jägers (Monster-ID) oder null.
export function activeSet(state, h) {
  const w = h.weapon && state.inventory.gear.find((g) => g.uid === h.weapon);
  const a = h.armor && state.inventory.gear.find((g) => g.uid === h.armor);
  if (!w || !a) return null;
  const sw = gearSet(w.id);
  return sw && sw === gearSet(a.id) ? sw : null;
}

export const setBonus = (state, h, key) => (activeSet(state, h) ? CONFIG.gearSets[key] || 0 : 0);

export const bestForgeLevel = (state) => Math.max(0, ...state.rooms.filter((r) => r.type === 'forge').map((r) => r.level));

export function upgradeGearStatus(state, g) {
  const c = upgradeCost(g, state);
  if (!c) return { ok: false, reason: 'Höchste Stufe erreicht', max: true };
  const forge = bestForgeLevel(state);
  if (!forge) return { ok: false, reason: 'Erst eine Schmiede bauen', cost: c };
  if (forge < c.forgeLevel) return { ok: false, reason: `Schmiede Stufe ${c.forgeLevel} nötig`, cost: c };
  if (!canAfford(state, c.cost)) return { ok: false, reason: 'Zu wenig Münzen oder Erz', cost: c };
  if (!Object.entries(c.mats).every(([id, n]) => (state.inventory.mats[id] || 0) >= n)) return { ok: false, reason: 'Materialien fehlen', cost: c };
  return { ok: true, cost: c };
}

export function upgradeGear(state, gearUid) {
  const g = state.inventory.gear.find((x) => x.uid === gearUid);
  if (!g) return { ok: false, reason: 'Nicht gefunden' };
  const status = upgradeGearStatus(state, g);
  if (!status.ok) return status;
  pay(state, status.cost.cost);
  for (const [id, n] of Object.entries(status.cost.mats)) {
    state.inventory.mats[id] -= n;
    if (state.inventory.mats[id] <= 0) delete state.inventory.mats[id];
  }
  g.plus = status.cost.target;
  state.stats.gearUpgrades = (state.stats.gearUpgrades || 0) + 1;
  emit('structure');
  emit('toast', { text: `🔨 ${GEAR[g.id].icon} ${gearName(g)} – stärker geschmiedet!` });
  return { ok: true, plus: g.plus };
}
