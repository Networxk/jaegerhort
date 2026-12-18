// Weltkarte: Reihenfolge der Gebiete, Pfad vom Dorf, Position laufender Trupps.
// Reine Rechnungen (ohne DOM), damit sie testbar sind. Lage der Gebiete in data/regions.js → map.
import { REGIONS } from '../data/regions.js';
import { MONSTERS } from '../data/monsters.js';

export const MAP_ASPECT = 3 / 9;              // Breite : Höhe der Karte (lang: Endgame und Chronik oben)
export const VILLAGE_POS = { x: 52, y: 94.6 }; // Dorf unten in der Mitte (Prozent)

const clamp01 = (v) => Math.max(0, Math.min(1, v));

// Gebiete in Pfad-Reihenfolge (nach Monsterstufe).
export const regionOrder = () => Object.keys(REGIONS)
  .sort((a, b) => MONSTERS[REGIONS[a].monster].tier - MONSTERS[REGIONS[b].monster].tier);

export const regionOfMonster = (monsterId) => Object.keys(REGIONS).find((id) => REGIONS[id].monster === monsterId)
  || Object.keys(REGIONS).find((id) => REGIONS[id].rivals?.includes(monsterId)) || null; // neue Bewohner (data/regions.js → rivals)

// Vorgänger-Gebiet: das Gebiet des Monsters, das zum Freischalten erlegt werden muss (null = direkt vom Dorf).
// So entstehen Abzweigungen, z. B. Glutschlund und Frostgipfel beide nach der Urzeitkluft.
export function parentRegion(regionId) {
  const req = MONSTERS[REGIONS[regionId]?.monster]?.requires;
  return req ? regionOfMonster(req) : null;
}

// Wegpunkte vom Dorf über die Vorgänger-Gebiete bis zum Ziel.
export function routePoints(regionId) {
  if (!REGIONS[regionId]) return [VILLAGE_POS];
  const chain = [];
  for (let id = regionId, i = 0; id && i < 30; id = parentRegion(id), i++) chain.unshift(REGIONS[id].map);
  return [VILLAGE_POS, ...chain];
}

// Punkt bei Anteil f (0 = Dorf, 1 = Ziel). Strecken werden im echten Seitenverhältnis gemessen.
export function pointAlong(points, f) {
  if (points.length < 2) return { ...points[0] };
  const P = points.map((p) => ({ x: p.x * MAP_ASPECT, y: p.y }));
  const lens = P.slice(1).map((p, i) => Math.hypot(p.x - P[i].x, p.y - P[i].y));
  let rest = clamp01(f) * lens.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lens.length; i++) {
    if (rest <= lens[i] || i === lens.length - 1) {
      const k = lens[i] ? Math.min(1, rest / lens[i]) : 1;
      return { x: (P[i].x + (P[i + 1].x - P[i].x) * k) / MAP_ASPECT, y: P[i].y + (P[i + 1].y - P[i].y) * k };
    }
    rest -= lens[i];
  }
  return { ...points[points.length - 1] };
}

// Jagd: hin (40 %), Kampf vor Ort (35 %), zurück (25 %).
export function huntTravel(exp, now) {
  const p = clamp01((now - exp.startedAt) / Math.max(1, exp.endsAt - exp.startedAt));
  if (p < 0.4) return { f: p / 0.4, phase: 'out' };
  if (p < 0.75) return { f: 1, phase: 'fight' };
  return { f: 1 - (p - 0.75) / 0.25, phase: 'back' };
}

// Erkundung: Hinweg (bis 10 min), suchen vor Ort, Heimweg am Ende bzw. nach dem Zurückrufen.
export function exploreTravel(exp, now) {
  if (exp.returning) {
    const p = clamp01((now - exp.returnFrom) / Math.max(1, exp.returnAt - exp.returnFrom));
    return { f: 1 - p, phase: 'back' };
  }
  const total = exp.endsAt - exp.startedAt;
  const way = Math.min(total * 0.12, 600e3);
  if (now - exp.startedAt < way) return { f: (now - exp.startedAt) / way, phase: 'out' };
  if (exp.endsAt - now < way) return { f: clamp01((exp.endsAt - now) / way), phase: 'back' };
  return { f: 1, phase: 'search' };
}
