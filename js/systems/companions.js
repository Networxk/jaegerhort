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
export const starFactor = (stars = 0) => 1 + C().starBonus * stars;
export const companionFactor = (c) => (1 + C().growthPerLevel * (c.level - 1)) * starFactor(c.stars || 0);
export const companionMaxLevel = (c) => C().maxLevel + C().levelsPerStar * (c.stars || 0);
export const companionXpToNext = (level) => C().xpBase * level;

// Bonus eines Jägers durch seinen Begleiter (0, wenn keiner).
// Saison-Begleiter: zusätzlich je Ruhmesstufe stärker
export function fameFactor(state, id) {
  // Rang-Begleiter (Goldlöwe): je Jägerrang über 35 stärker (gemeldeter Rang – günstig)
  const rs = COMPANIONS[id]?.rankScale;
  if (rs) return 1 + rs * Math.max(0, (state.rankSeen || 0) - 35);
  const per = COMPANIONS[id]?.fameScale;
  if (!per) return 1;
  const H = CONFIG.huntSeason;
  const fame = (state.fame?.past || 0) + (state.huntSeason?.lvl || 0);
  return 1 + per * Math.min(H.fameMaxRank, Math.floor(fame / H.famePerRank));
}

export function companionBonus(state, h, key) {
  const c = companionOf(state, h);
  return c ? (COMPANIONS[c.id]?.bonus?.[key] || 0) * companionFactor(c) * (1 + researchBonus(state, 'petPower')) * fameFactor(state, c.id) : 0;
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
  if (!c || c.level >= companionMaxLevel(c)) return 0;
  c.xp += amount;
  let ups = 0;
  while (c.level < companionMaxLevel(c) && c.xp >= companionXpToNext(c.level)) {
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

// ── Verschmelzen: zwei gleiche Tiere mit gleich vielen Sternen werden zu einem mit +1 Stern ──
export function mergeCandidates(state, uid) {
  const c = getCompanion(state, uid);
  if (!c || (c.stars || 0) >= C().maxStars) return [];
  return state.companions.filter((x) => x.uid !== uid && x.id === c.id && (x.stars || 0) === (c.stars || 0));
}

export function mergeCompanions(state, keepUid, feedUid) {
  const keep = getCompanion(state, keepUid);
  const feed = getCompanion(state, feedUid);
  if (!keep || !feed || keep === feed) return { ok: false, reason: 'Nicht gefunden' };
  if (keep.id !== feed.id) return { ok: false, reason: 'Nur gleiche Tierarten lassen sich verschmelzen' };
  if ((keep.stars || 0) !== (feed.stars || 0)) return { ok: false, reason: 'Beide brauchen gleich viele Sterne' };
  if ((keep.stars || 0) >= C().maxStars) return { ok: false, reason: 'Schon höchste Sternstufe' };
  for (const x of [keep, feed]) {
    const owner = state.hunters.find((hh) => hh.uid === x.hunterUid);
    if (owner?.expUid) return { ok: false, reason: `${x.name} ist mit ${owner.name} unterwegs.` };
  }
  keep.stars = (keep.stars || 0) + 1;
  if (feed.level > keep.level || (feed.level === keep.level && feed.xp > keep.xp)) { keep.level = feed.level; keep.xp = feed.xp; }
  state.companions = state.companions.filter((x) => x !== feed);
  state.stats.petMerges = (state.stats.petMerges || 0) + 1;
  emit('toast', { text: `✨ ${COMPANIONS[keep.id].icon} ${keep.name} ist jetzt ${'★'.repeat(keep.stars)} – deutlich stärker!` });
  emit('structure');
  return { ok: true, companion: keep };
}

// Boni als Textliste, z. B. ["⚔️ +3 Angriff", "🎲 25 % Extrabeute (Jagd)"].
export function bonusLines(id, level = 1, stars = 0) {
  const f = (1 + C().growthPerLevel * (level - 1)) * starFactor(stars);
  return Object.entries(COMPANIONS[id]?.bonus || {}).map(([k, v]) => LABELS[k]?.(v * f) || k);
}
