// Anmeldestelle der Dorfzentrale: Bereiche wie Helden oder Außenposten tragen hier ihre Kachel und ihre Aktionen ein.
// Eigene Datei ohne Abhängigkeiten, damit sich ui/panels/hub.js und die Bereiche nicht gegenseitig brauchen.
export const TILES = [];
export function registerTile(fn) { TILES.push(fn); }   // fn(state) → { icon, name, sub, open, badge } oder null
export const RUN = {};
export function registerRun(id, fn) { RUN[id] = fn; }  // fn(aktion, ereignis) – hinter Vorschlägen und Zielen
