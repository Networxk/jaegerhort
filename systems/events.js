// Zufallsereignisse auslösen und auflösen. Inhalte in data/events.js.
import { CONFIG } from '../config.js';
import { EVENTS } from '../data/events.js';
import { randInt, weightedPick } from '../core/state.js';
import { canAfford, population, freePop } from './economy.js';
import { maxDefeatedTier } from './expeditions.js';
import { applyEffects } from './effects.js';
import { emit } from '../core/bus.js';

export const eventApi = { population, freePop, maxTier: maxDefeatedTier };

export function eligibleEvents(state) {
  return EVENTS.filter((e) => !e.condition || e.condition(state, eventApi));
}

export function maybeTriggerEvent(state, dt) {
  if (state.pendingEvent) return;
  state.timers.event -= dt;
  if (state.timers.event > 0) return;
  state.timers.event = randInt(CONFIG.randomEvents.minGapSec, CONFIG.randomEvents.maxGapSec);
  const list = eligibleEvents(state);
  if (!list.length) return;
  const e = weightedPick(list, 'weight');
  state.pendingEvent = e.id;
  emit('event', e);
}

export const currentEvent = (state) => (state.pendingEvent ? EVENTS.find((e) => e.id === state.pendingEvent) || null : null);

export const choiceAvailable = (state, choice) => !choice.requires || canAfford(state, choice.requires);

export function resolveEvent(state, index) {
  const e = currentEvent(state);
  if (!e) { state.pendingEvent = null; return { ok: false }; }
  const choice = e.choices[index];
  if (!choice || !choiceAvailable(state, choice)) return { ok: false, reason: 'Nicht möglich' };
  state.pendingEvent = null;
  const log = applyEffects(state, choice.effects);
  emit('structure');
  return { ok: true, log };
}
