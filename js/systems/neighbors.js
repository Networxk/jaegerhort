// Raum-Nachbarschaften (data/neighbors.js): direkt angrenzende passende Räume beschleunigen sich gegenseitig.
// Angrenzend = gleiche Ebene Wand an Wand oder direkt darüber/darunter mit überlappenden Plätzen.
import { NEIGHBORS, NEIGHBOR_MAX } from '../data/neighbors.js';

function touches(a, b) {
  if (a === b) return false;
  if (a.floor === b.floor) return a.slot + a.width === b.slot || b.slot + b.width === a.slot;
  if (Math.abs(a.floor - b.floor) !== 1) return false;
  return a.slot < b.slot + b.width && b.slot < a.slot + a.width;
}

export const roomNeighbors = (state, room) => state.rooms.filter((r) => touches(room, r));

// Aktive Paare eines Raums: [{ pair, other }]
export function neighborPairs(state, room) {
  const out = [];
  const seen = new Set();
  for (const other of roomNeighbors(state, room)) {
    for (const pair of NEIGHBORS) {
      const [x, y] = pair.rooms;
      const match = (room.type === x && other.type === y) || (room.type === y && other.type === x);
      if (match && !seen.has(pair.name)) { seen.add(pair.name); out.push({ pair, other }); }
    }
  }
  return out;
}

export const neighborBonus = (state, room) => Math.min(NEIGHBOR_MAX, neighborPairs(state, room).reduce((n, p) => n + p.pair.bonus, 0));
