// Ausrüstungswerte und Verbessern (+1 … +5). Ohne Abhängigkeit zu hunters.js, damit beide sie nutzen können.
import { CONFIG } from '../config.js';
import { GEAR, MATERIALS } from '../data/items.js';
import { MONSTERS } from '../data/monsters.js';
import { canAfford, pay } from './economy.js';
import { emit, quietly } from '../core/bus.js';
import { bonus } from './bonuses.js';
import { rankPerk } from './rank.js';

const U = () => CONFIG.gearUpgrade;
const boost = (base, plus) => (plus ? Math.max(base + plus, Math.round(base * (1 + U().statPerPlus * plus))) : base);

export const gearPlus = (g) => g?.plus || 0;
export const gearAtk = (g, plus = gearPlus(g)) => boost(GEAR[g.id]?.atk || 0, plus);
export const gearDef = (g, plus = gearPlus(g)) => boost(GEAR[g.id]?.def || 0, plus);
// Stärke eines Teils: Angriff bei Waffen, Schutz bei Rüstungen (nach Platz, nicht nach „irgendein Wert > 0“)
export const gearPower = (g) => (GEAR[g.id]?.slot === 'armor' ? gearDef(g) : gearAtk(g));
export const gearName = (g) => `${GEAR[g.id]?.name || g.id}${gearPlus(g) ? ` +${gearPlus(g)}` : ''}`;

// Seltenes Material des Monsters, aus dessen Teilen die Ausrüstung besteht.
function rareFor(id) {
  const mat = Object.keys(GEAR[id].recipe?.mats || {}).find((m) => MATERIALS[m].rarity < 3);
  if (!mat) return null;
  const monster = Object.values(MONSTERS).find((m) => m.drops.some((d) => d.item === mat));
  return monster?.drops.find((d) => MATERIALS[d.item].rarity >= 3)?.item || null;
}

// Höchste Stufe: +5, ab Jägerrang 6 bis +10, ab 30 bis +12, ab 40 bis +15.
export const maxPlusFor = (state) => U().maxPlus + (state ? rankPerk(state, 'gearPlus') : 0);

// Kosten für die nächste Stufe (oder null am Maximum). Mit state wirkt die Forschung „Schmiedekunst“.
export function upgradeCost(g, state = null, { ignoreMax = false } = {}) {
  const target = gearPlus(g) + 1;
  if (!ignoreMax && target > maxPlusFor(state)) return null;
  const r = GEAR[g.id].recipe || { cost: { coins: 60, ore: 10 }, mats: {} };
  const share = U().costShare * target * (1 - (state ? Math.min(0.6, bonus(state, 'upgradeDiscount')) : 0));
  const cost = { coins: Math.round((r.cost.coins || 60) * share), ore: Math.max(5, Math.round((r.cost.ore || 10) * share)) };
  const mats = {};
  const G = CONFIG.gearGrind;
  for (const [id, n] of Object.entries(r.mats || {})) if (MATERIALS[id].rarity < 3) mats[id] = Math.ceil(n * target * G.upgradeMatsPerLevel);
  // Ab +4 seltene Teile: Zielstufe − 2 (+4: 2, +5: 3 … +10: 8)
  const rare = target >= U().rareFrom ? rareFor(g.id) : null;
  if (rare) mats[rare] = (mats[rare] || 0) + Math.max(1, target - 2);
  // Abgrund-Ausrüstung: ab +4 Abgrundsplitter statt Monster-Seltenem
  if (GEAR[g.id].set === 'abgrund' && target >= U().rareFrom) mats.abgrundsplitter = target - 2;
  // Alpha-Ausrüstung: ab +4 Alpha-Klauen, ab +8 zusätzlich ein Bestienherz
  if (GEAR[g.id].set === 'alpha' && target >= U().rareFrom) { mats.alphaklaue = Math.ceil((target - 2) / 2); if (target >= 8) mats.bestienherz = 1; }
  // Über +5 zusätzlich Tiefenkristalle aus der Grollenden Tiefe
  if (target > 5) mats.tiefenkristall = (target - 5) * G.crystalsPerLevel;
  // Über +10 (Jägerrang 30/40): Legendensplitter von legendären Monstern ★★★, der Arena und dem Marken-Laden
  if (target > 10) mats.legendensplitter = (target - 10) * 2;
  return { cost, mats, forgeLevel: U().forgeLevel[target - 1] ?? 3, target };
}

// ── Ausrüstungs-Sets: Waffe und Rüstung aus Teilen desselben Monsters ──
export function gearSet(id) {
  if (GEAR[id]?.set) return GEAR[id].set; // feste Sets (z. B. „abgrund“)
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

export function setBonus(state, h, key) {
  const set = activeSet(state, h);
  return set ? (CONFIG.gearSets[key] || 0) + (SPECIAL_SETS[set]?.extra?.[key] || 0) : 0;
}

// Anzeige eines Sets: Monster-Set oder festes Set. extra = zusätzliche Set-Boni.
export const SPECIAL_SETS = {
  abgrund: { name: 'Abgrund', icon: '🕳️', note: '+20 % Schaden in der Grollenden Tiefe' },
  alpha: { name: 'Bestien', icon: '🐾', note: 'zusätzlich +20 % Angriff und Schutz', extra: { atk: 0.2, def: 0.2 } },
};
export function setLabel(set) {
  if (SPECIAL_SETS[set]) return { name: SPECIAL_SETS[set].name, icon: SPECIAL_SETS[set].icon, vs: SPECIAL_SETS[set].note };
  const m = MONSTERS[set];
  return m ? { name: m.name, icon: m.icon, vs: `+${Math.round(CONFIG.gearSets.vsMonster * 100)} % Schaden gegen ${m.name}` } : { name: set, icon: '🧩', vs: '' };
}

// ── Zerlegen: Ausrüstung in Materialien zurückverwandeln (statt verkaufen) ──
// Zurück kommt ein Teil der Rezept-Materialien und der Materialien, die ins Verbessern geflossen sind.
export function salvagePreview(state, g) {
  const r = GEAR[g.id]?.recipe;
  const S = CONFIG.salvage;
  const mats = {};
  const add = (id, n) => { if (n > 0) mats[id] = (mats[id] || 0) + n; };
  if (r) for (const [id, n] of Object.entries(r.mats)) add(id, Math.floor(n * S.mats));
  // Verbesserungen: Materialien aller bisherigen Stufen
  for (let t = 1; t <= gearPlus(g); t++) {
    const c = upgradeCost({ id: g.id, plus: t - 1 }, null, { ignoreMax: true });
    if (c) for (const [id, n] of Object.entries(c.mats)) add(id, Math.floor(n * S.upgrade));
  }
  // + eingezahltes Erz für die nächste Stufe kommt vollständig zurück
  const ore = Math.round((r?.cost.ore || 5) * S.ore * (1 + gearPlus(g) * 0.5)) + oreDeposited(g);
  return { mats, ore };
}

export function salvageGear(state, gearUid) {
  const g = state.inventory.gear.find((x) => x.uid === gearUid);
  if (!g) return { ok: false, reason: 'Nicht gefunden' };
  if (state.hunters.some((h) => h.weapon === gearUid || h.armor === gearUid)) return { ok: false, reason: 'Erst ablegen' };
  const p = salvagePreview(state, g);
  state.inventory.gear = state.inventory.gear.filter((x) => x !== g);
  for (const [id, n] of Object.entries(p.mats)) state.inventory.mats[id] = (state.inventory.mats[id] || 0) + n;
  state.resources.ore = (state.resources.ore || 0) + p.ore;
  state.stats.salvaged = (state.stats.salvaged || 0) + 1;
  emit('structure');
  emit('toast', { text: `♻️ ${GEAR[g.id].icon} ${gearName(g)} zerlegt: ${Object.entries(p.mats).map(([id, n]) => `${n}× ${MATERIALS[id].icon}`).join(' ')} +${p.ore} Erz` });
  return { ok: true, ...p };
}

export const bestForgeLevel = (state) => Math.max(0, ...state.rooms.filter((r) => r.type === 'forge').map((r) => r.level));

// Erz in Raten: Die Schmiede bewahrt eingezahltes Erz für die nächste Stufe auf (g.oreIn).
// So scheitern große Verbesserungen nicht an der Lagergrenze.
export const oreDeposited = (g) => g?.oreIn || 0;
export const oreStillNeeded = (g, c) => Math.max(0, (c?.cost.ore || 0) - oreDeposited(g));

export function upgradeGearStatus(state, g) {
  const c = upgradeCost(g, state);
  if (!c) return { ok: false, reason: 'Höchste Stufe erreicht', max: true };
  const forge = bestForgeLevel(state);
  if (!forge) return { ok: false, reason: 'Erst eine Schmiede bauen', cost: c };
  if (forge < c.forgeLevel) return { ok: false, reason: `Schmiede Stufe ${c.forgeLevel} nötig`, cost: c };
  if ((state.resources.coins || 0) < (c.cost.coins || 0)) return { ok: false, reason: 'Zu wenig Münzen', cost: c };
  if (!Object.entries(c.mats).every(([id, n]) => (state.inventory.mats[id] || 0) >= n)) return { ok: false, reason: 'Materialien fehlen', cost: c };
  const need = oreStillNeeded(g, c);
  if ((state.resources.ore || 0) < need) {
    return { ok: false, reason: `Noch ${need - Math.floor(state.resources.ore || 0)} Erz – einzahlen`, cost: c, ore: true, canDeposit: (state.resources.ore || 0) >= 1 };
  }
  return { ok: true, cost: c };
}

// Verfügbares Erz (bis zum Bedarf) in der Schmiede für dieses Teil einzahlen
export function depositOre(state, gearUid) {
  const g = state.inventory.gear.find((x) => x.uid === gearUid);
  if (!g) return { ok: false, reason: 'Nicht gefunden' };
  const c = upgradeCost(g, state);
  if (!c) return { ok: false, reason: 'Höchste Stufe erreicht' };
  const n = Math.min(Math.floor(state.resources.ore || 0), oreStillNeeded(g, c));
  if (n < 1) return { ok: false, reason: 'Kein Erz im Lager' };
  state.resources.ore -= n;
  g.oreIn = oreDeposited(g) + n;
  emit('structure');
  emit('toast', { text: `⛏️ ${n} Erz eingezahlt – ${g.oreIn}/${c.cost.ore} für +${c.target}.` });
  return { ok: true, deposited: n };
}

export function upgradeGear(state, gearUid) {
  const g = state.inventory.gear.find((x) => x.uid === gearUid);
  if (!g) return { ok: false, reason: 'Nicht gefunden' };
  const status = upgradeGearStatus(state, g);
  if (!status.ok) return status;
  pay(state, { coins: status.cost.cost.coins || 0, ore: oreStillNeeded(g, status.cost) });
  g.oreIn = 0;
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

// Wie viele Stufen sind mit den Vorräten am Stück möglich? (rechnet auf einer Kopie)
export function reachablePlus(state, g) {
  const copy = { ...g };
  const s = { ...state, resources: { ...state.resources }, stats: { ...state.stats }, inventory: { ...state.inventory, mats: { ...state.inventory.mats }, gear: [copy] } };
  let n = 0;
  quietly(() => { while (n < 20 && upgradeGear(s, copy.uid).ok) n += 1; });
  return copy.plus || 0;
}
export function upgradeAllTheWay(state, gearUid) {
  const g = state.inventory.gear.find((x) => x.uid === gearUid);
  if (!g) return { ok: false, reason: 'Nicht gefunden' };
  const before = gearPlus(g);
  quietly(() => { while (upgradeGear(state, gearUid).ok) { /* weiter bis nichts mehr geht */ } });
  const n = gearPlus(g) - before;
  if (n) { emit('structure'); emit('toast', { text: `🔨 ${GEAR[g.id].icon} ${gearName(g)} – ${n} Stufe${n > 1 ? 'n' : ''} stärker!` }); }
  return n ? { ok: true, plus: g.plus, steps: n } : { ok: false, reason: upgradeGearStatus(state, g).reason };
}
