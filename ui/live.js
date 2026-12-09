// Live-Werte: Elemente mit data-Attributen werden jede Viertelsekunde aktualisiert,
// ohne die Oberfläche neu aufzubauen (Tippen bleibt zuverlässig).
//   data-countdown="<Zeitpunkt ms>"   Restzeit-Text
//   data-room-progress="<uid>"        Breite eines Fortschrittsbalkens
//   data-hp="<uid>"                   Lebensbalken eines Jägers
//   data-train="<uid>"                Trainingsfortschritt eines Jägers
//   data-inc-hp                       Lebensbalken des angreifenden Monsters
//   data-span="<start>,<ende>"        setzt --p (0–1) für Wegleisten (Jagd, Erkundung)
// Panels können mit registerLive(selector, fn) eigene Live-Werte ergänzen.
import { game } from '../game.js';
import { getRoom, getHunter } from '../core/state.js';
import { ROOMS } from '../data/rooms.js';
import { maxHp } from '../systems/hunters.js';
import { roomProgress, trainDuration } from '../systems/production.js';
import { fmtTime } from './dom.js';

const width = (el, pct) => {
  const i = el.firstElementChild || el;
  i.style.width = `${Math.round(Math.max(0, Math.min(1, pct)) * 100)}%`;
};

const extra = [];
export function registerLive(selector, fn) { extra.push([selector, fn]); }

export function updateLive(root = document) {
  const state = game.state;
  if (!state || !root) return;

  for (const el of root.querySelectorAll('[data-span]')) {
    const [a, b] = el.dataset.span.split(',').map(Number);
    el.style.setProperty('--p', Math.max(0, Math.min(1, (state.time - a) / Math.max(1, b - a))).toFixed(4));
  }
  for (const [selector, fn] of extra) for (const el of root.querySelectorAll(selector)) fn(el, state);

  for (const el of root.querySelectorAll('[data-countdown]')) {
    el.textContent = fmtTime((Number(el.dataset.countdown) - state.time) / 1000);
  }
  for (const el of root.querySelectorAll('[data-room-progress]')) {
    const room = getRoom(state, Number(el.dataset.roomProgress));
    if (room) width(el, roomProgress(state, room));
  }
  for (const el of root.querySelectorAll('[data-hp]')) {
    const hunter = getHunter(state, Number(el.dataset.hp));
    if (!hunter) continue;
    const pct = hunter.hp / maxHp(state, hunter);
    width(el, pct);
    el.classList.toggle('low', pct < 0.35);
  }
  for (const el of root.querySelectorAll('[data-train]')) {
    const hunter = getHunter(state, Number(el.dataset.train));
    const room = hunter && getRoom(state, hunter.roomUid);
    if (room && ROOMS[room.type].kind === 'training') width(el, hunter.train / trainDuration(state, room, hunter));
  }
  for (const el of root.querySelectorAll('[data-inc-hp]')) {
    if (state.incident) width(el, state.incident.hp / state.incident.maxHp);
  }
}
