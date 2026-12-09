// Tierbegleiter: besitzen, einem Jäger zuordnen, Boni berechnen, Erfahrung sammeln.
// Daten in data/companions.js. Bewusst ohne Abhängigkeit zu hunters.js (die nutzt diese Datei).
import { CONFIG } from '../config.js';
import { COMPANIONS, PET_NAMES } from '../data/companions.js';
import { nextUid, pick, weightedPick } from '../core/state.js';
import { emit } from '../core/bus.js';
import { researchBonus } from './bonuses.js';

const C = () => CONFIG.companions;

export const getCompanion = (state, uid) => state.companions.find((c) => c.uid === uid) || null;
export const companionOf = (state, h) => (h && state.companions ? state.companions.find((c) => c.hunterUid === h.uid) || null : null);
export const companionFactor = (c) => 1 + C().growthPerLevel * (c.level - 1);
export const companionXpToNext = (level) => C().xpBase * level;

// Bonus eines Jägers durch seinen Begleiter (0, wenn keiner).
export function companionBonus(state, h, key) {
  const c = companionOf(state, h);
  return c ? (COMPANIONS[c.id]?.bonus?.[key] || 0) * companionFactor(c) * (1 + researchBonus(state, 'petPower')) : 0;
}

// Je mehr Begleiter man schon hat, desto seltener schließt sich ein neues Jungtier an.
export const petScarcity = (state) => 1 / (1 + (state.companions?.length || 0) / C().scarcity);

// Für Trupps: der beste Begleiter-Bonus zählt (z. B. Funde auf Erkundung).
export const partyBonus = (state, hunters, key) => Math.max(0, ...hunters.map((h) => companionBonus(state, h, key)));

// Avatar mit Begleiter, z. B. "🧔🐕" (für Läufer und Wegleisten).
export function withPet(state, h) {
  const c = companionOf(state, h);
  return `${h.avatar}${c ? COMPANIONS[c.id]?.icon || '' : ''}`;
}

export function addCompanion(state, id) {
  if (!COMPANIONS[id]) return null;
  const used = new Set(state.companions.map((c) => c.name));
  let name = pick(PET_NAMES);
  for (let i = 0; i < 20 && used.has(name); i++) name = pick(PET_NAMES);
  const c = { uid: nextUid(state), id, name, level: 1, xp: 0, hunterUid: null };
  state.companions.push(c);
  emit('companion', c);
  emit('structure');
  return c;
}

// Zufälliger Begleiter passend zum Fortschritt (für Kisten).
export function randomCompanionId(maxRarity = 1) {
  const pool = Object.entries(COMPANIONS).filter(([, d]) => d.rarity <= maxRarity)
    .map(([id, d]) => ({ id, w: 4 - d.rarity }));
  return weightedPick(pool).id;
}

export function assignCompanion(state, compUid, hunter) {
  const c = getCompanion(state, compUid);
  if (!c || !hunter) return { ok: false, reason: 'Nicht gefunden' };
  if (hunter.expUid) return { ok: false, reason: `${hunter.name} ist unterwegs.` };
  const owner = state.hunters.find((h) => h.uid === c.hunterUid);
  if (owner?.expUid) return { ok: false, reason: `${c.name} ist mit ${owner.name} unterwegs.` };
  const previous = companionOf(state, hunter);
  if (previous) previous.hunterUid = null;
  c.hunterUid = hunter.uid;
  emit('structure');
  return { ok: true };
}

export function unassignCompanion(state, compUid) {
  const c = getCompanion(state, compUid);
  if (!c) return { ok: false, reason: 'Nicht gefunden' };
  const owner = state.hunters.find((h) => h.uid === c.hunterUid);
  if (owner?.expUid) return { ok: false, reason: `${c.name} ist mit ${owner.name} unterwegs.` };
  c.hunterUid = null;
  emit('structure');
  return { ok: true };
}

export function releaseCompanion(state, compUid) {
  const r = unassignCompanion(state, compUid);
  if (!r.ok) return r;
  state.companions = state.companions.filter((c) => c.uid !== compUid);
  emit('structure');
  return { ok: true };
}

// Erfahrung für den Begleiter eines Jägers. Gibt die Zahl der Stufenaufstiege zurück.
export function companionGainXp(state, h, amount) {
  const c = companionOf(state, h);
  if (!c || c.level >= C().maxLevel) return 0;
  c.xp += amount;
  let ups = 0;
  while (c.level < C().maxLevel && c.xp >= companionXpToNext(c.level)) {
    c.xp -= companionXpToNext(c.level);
    c.level += 1;
    ups += 1;
  }
  if (ups) emit('toast', { text: `🐾 ${COMPANIONS[c.id].icon} ${c.name} erreicht Stufe ${c.level}!` });
  return ups;
}

const LABELS = {
  atk: (v) => `⚔️ +${Math.round(v)} Angriff`,
  def: (v) => `🛡️ +${Math.round(v)} Schutz`,
  hp: (v) => `❤️ +${Math.round(v)} Lebenspunkte`,
  xp: (v) => `⭐ +${Math.round(v * 100)} % Erfahrung`,
  loot: (v) => `🎲 ${Math.round(Math.min(1, v) * 100)} % Extrabeute (Jagd)`,
  finds: (v) => `🔍 +${Math.round(v * 100)} % Funde (Erkundung)`,
  rare: (v) => `✨ +${Math.round(v * 100)} % Seltenes (Erkundung)`,
};

// Boni als Textliste, z. B. ["⚔️ +3 Angriff", "🎲 25 % Extrabeute (Jagd)"].
export function bonusLines(id, level = 1) {
  const f = 1 + C().growthPerLevel * (level - 1);
  return Object.entries(COMPANIONS[id]?.bonus || {}).map(([k, v]) => LABELS[k]?.(v * f) || k);
}
