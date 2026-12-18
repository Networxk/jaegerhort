// Herkunft eines Materials (für die Legende in Schmiede, Verbessern, Runen, Alchemie, Werkstätten).
// Liefert Monster mit Drop-Chance und Sonderquellen (Tiefe, Bestie, Weltboss, Kisten).
import { MONSTERS } from '../data/monsters.js';
import { MATERIALS } from '../data/items.js';
import { REGIONS } from '../data/regions.js';
import { CONFIG } from '../config.js';
import { regionOfMonster } from './worldmap.js';
import { isUnlocked, isVisible } from './expeditions.js';

// Sonderquellen ohne Monster-Beutetabelle
const SPECIAL = {
  tiefenkristall: ['🕳️ Grollende Tiefe (jede Ebene, Wächter mehr)', '🌍 Weltboss-Sieg', '🏅 Jagdsaison'],
  abgrundsplitter: ['🕳️ Grollende Tiefe ab Ebene 5 (Elite, Horden, Schätze)'],
  leerenherz: ['🕳️ Grollende Tiefe: Wächter ab Ebene 15'],
  sternenstahl: ['🕳️ Grollende Tiefe ab Ebene 20', '🌍 Weltboss-Sieg'],
  alphaklaue: ['🐾 Wandernde Bestie (1–2 je Erlegung)', '🏅 Jagdsaison Stufe 30'],
  bestienherz: ['🐾 Wandernde Bestie (Chance je Erlegung, mehr bei Wertung S)', '🎖️ Marken-Laden (25 Marken)'],
  legendensplitter: ['★★★ Legendäre Monster (ab Stufe 6: 1–3 je Erlegung)', '🏟️ Bestienarena ab Runde 12', '🎖️ Marken-Laden (8 Marken)', '🎖️ Jägerrang: jeder 5. Aufstieg ab Rang 25'],
};

export function materialSources(state, id) {
  const monsters = [];
  for (const [mid, m] of Object.entries(MONSTERS)) {
    const total = m.drops.reduce((a, d) => a + d.w, 0);
    const d = m.drops.find((x) => x.item === id);
    if (!d) continue;
    const region = REGIONS[regionOfMonster(mid)];
    monsters.push({
      id: mid, name: m.name, icon: m.icon, tier: m.tier, chance: d.w / total,
      region: region ? `${region.icon} ${region.name}` : m.region,
      unlocked: isUnlocked(state, mid), visible: isVisible(state, mid),
    });
  }
  monsters.sort((a, b) => b.chance - a.chance || a.tier - b.tier);
  const special = [...(SPECIAL[id] || [])];
  if (Object.keys(CONFIG.raid?.killMats || {}).includes(id) && !special.some((s) => s.includes('Weltboss'))) special.push('🌍 Weltboss-Sieg');
  return { mat: MATERIALS[id], monsters, special };
}
