// Spielschleife: rechnet den Zustand um eine Zeitspanne weiter – live und nach Abwesenheit.
import { CONFIG } from '../config.js';
import { tickHunters } from '../systems/hunters.js';
import { tickRooms } from '../systems/production.js';
import { tickExpeditions } from '../systems/expeditions.js';
import { tickExplorations } from '../systems/explore.js';
import { tickResearch } from '../systems/research.js';
import { tickCaravans } from '../systems/caravans.js';
import { tickIncident, maybeStartIncident } from '../systems/incidents.js';
import { maybeTriggerEvent } from '../systems/events.js';
import { tickDepth } from '../systems/depth.js';
import { tickAlpha } from '../systems/alpha.js';
import { tickSquads } from '../systems/squads.js';
import { tickSiege, maybeStartSiege } from '../systems/siege.js';
import { tickWonders } from '../systems/wonders.js';
import { tickRoomDamage } from '../systems/rooms.js';
import { tickBounties } from '../systems/bounties.js';
import { tickOutposts } from '../systems/outposts.js';
import { setMuted } from './bus.js';

// Neue Systeme mit einer tick-Funktion hier einhängen.
export function simulate(state, seconds, { offline = false } = {}) {
  const step = offline ? CONFIG.offlineStepSec : 1;
  let remaining = seconds;
  while (remaining > 1e-6) {
    const dt = Math.min(step, remaining);
    state.time += dt * 1000;
    tickHunters(state, dt);
    tickRooms(state, dt);
    tickExpeditions(state);
    tickExplorations(state);
    tickResearch(state, dt);
    tickCaravans(state);
    tickDepth(state);
    tickAlpha(state);
    tickSquads(state);
    tickWonders(state);
    tickRoomDamage(state);
    tickBounties(state);
    tickOutposts(state);
    if (!offline) {
      tickIncident(state, dt);
      tickSiege(state, dt);
      maybeTriggerEvent(state, dt);
      maybeStartIncident(state, dt);
      maybeStartSiege(state, dt);
    }
    remaining -= dt;
  }
}

// Nach Abwesenheit nachrechnen (gedeckelt). Liefert eine Zusammenfassung für die Willkommensmeldung.
export function catchUp(state, now = Date.now()) {
  const elapsed = Math.max(0, (now - state.time) / 1000);
  const simulated = Math.min(elapsed, CONFIG.offlineMaxHours * 3600);
  const before = { ...state.resources };
  const reportsBefore = state.reports.length ? state.reports[0].uid : 0;
  const exploreBefore = state.exploreReports.length ? state.exploreReports[0].uid : 0;
  const overflowBefore = state.stats.overflowCoins || 0;
  const caravansBefore = state.stats.caravans || 0;
  const squadRunsBefore = state.stats.squadRuns || 0;
  const depthBefore = state.depth?.lastReport;
  setMuted(true);
  try {
    simulate(state, simulated, { offline: true });
  } finally {
    setMuted(false);
  }
  state.time = now;
  const gained = {};
  for (const [res, v] of Object.entries(state.resources)) gained[res] = Math.round(v - (before[res] || 0));
  const newReports = state.reports.filter((r) => r.uid > reportsBefore);
  const newExplorations = state.exploreReports.filter((r) => r.uid > exploreBefore);
  const overflowCoins = Math.round((state.stats.overflowCoins || 0) - overflowBefore);
  const caravansBack = (state.stats.caravans || 0) - caravansBefore;
  const squadRuns = (state.stats.squadRuns || 0) - squadRunsBefore;
  const depthReport = state.depth?.lastReport !== depthBefore ? state.depth.lastReport : null;
  return { elapsed, simulated, gained, newReports, newExplorations, overflowCoins, caravansBack, squadRuns, depthReport };
}
