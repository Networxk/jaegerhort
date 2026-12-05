// Querschnitt des Dorfs: Oberfläche, Ebenen, Räume, Bauplätze.
import { game } from '../game.js';
import { CONFIG } from '../config.js';
import { ROOMS } from '../data/rooms.js';
import { RESOURCES } from '../data/resources.js';
import { GEAR } from '../data/items.js';
import { MONSTERS } from '../data/monsters.js';
import { getRoom, getHunter, roomAt, roomCapacity } from '../core/state.js';
import { collectRoom } from '../systems/production.js';
import { digStatus, digFloor } from '../systems/rooms.js';
import { h, costView, amountsView, flyText } from './dom.js';
import { toast } from './overlays.js';
import { updateLive } from './live.js';
import { openRoomSheet } from './panels/room.js';
import { openBuildSheet } from './panels/build.js';

const roomEls = new Map();

const SURFACE_SVG = `
<svg viewBox="0 0 400 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <circle cx="305" cy="66" r="20" fill="#ffd28a" opacity=".85"/>
  <path d="M0 112 L40 72 L70 96 L112 50 L150 92 L190 62 L232 102 L270 66 L312 99 L352 58 L400 96 V150 H0Z" fill="#5b4560" opacity=".75"/>
  <path d="M0 126 L30 106 L62 118 L96 92 L132 121 L170 101 L210 124 L250 104 L290 122 L332 98 L370 118 L400 108 V150 H0Z" fill="#3e2c36"/>
  <g fill="#2b2a1e">
    <path d="M18 140 l8 -22 l8 22z"/><path d="M34 140 l6 -16 l6 16z"/><path d="M350 140 l8 -24 l8 24z"/>
    <path d="M368 140 l6 -15 l6 15z"/><path d="M226 140 l7 -18 l7 18z"/>
  </g>
  <path d="M0 138 H400 V150 H0Z" fill="#3a2a20"/>
  <path d="M8 138 h30 v-14 a15 15 0 0 1 30 0 v14" fill="none" stroke="#6d4c41" stroke-width="5"/>
</svg>`;

export function renderVillage() {
  const s = game.state;
  const root = document.getElementById('village');
  const scroll = root.scrollTop;
  roomEls.clear();

  const surface = h('div', { class: 'surface' });
  surface.innerHTML = SURFACE_SVG;
  surface.append(h('h1', {}, CONFIG.gameTitle), h('div', { class: 'sub' }, 'Jägerdorf am Rand der Wildnis'));

  const floors = [];
  for (let f = 0; f < s.floors; f++) {
    const row = h('div', { class: 'floor' }, h('div', { class: 'lift' }, String(f)));
    for (let slot = 0; slot < CONFIG.slotsPerFloor; slot++) {
      const room = roomAt(s, f, slot);
      if (room) {
        if (room.slot === slot) row.append(renderRoom(room));
      } else {
        row.append(h('button', {
          class: 'slot-empty', style: { gridColumn: `${slot + 2}` }, 'aria-label': 'Bauen',
          onClick: () => openBuildSheet(f, slot),
        }, '+'));
      }
    }
    floors.push(row);
  }

  const dig = digStatus(s);
  const digRow = h('div', { class: 'dig-row' }, dig.max ? null : h('button', {
    class: 'btn secondary block',
    onClick: () => { const r = digFloor(game.state); if (!r.ok) toast(r.reason, 'warn'); },
  }, '⛏️ Neue Ebene graben ', costView(s, dig.cost)));

  root.replaceChildren(surface, ...floors, digRow, h('div', { class: 'bedrock' }));
  root.scrollTop = scroll;
  updateVillage();
}

function renderRoom(room) {
  const s = game.state;
  const def = ROOMS[room.type];
  const seats = roomCapacity(room);
  const workers = room.workers.map((uid) => getHunter(s, uid)).filter(Boolean);
  const inc = s.incident?.roomUid === room.uid ? s.incident : null;

  const avatars = workers.map((w) => h('span', { class: `w ${w.down ? 'down' : ''}` }, w.avatar));
  for (let i = workers.length; i < seats; i++) avatars.push(h('span', { class: 'w empty' }, '👤'));
  if (inc) {
    for (const uid of inc.helpers) {
      const helper = getHunter(s, uid);
      if (helper && !room.workers.includes(uid)) avatars.push(h('span', { class: `w ${helper.down ? 'down' : ''}` }, helper.avatar));
    }
  }

  const bubble = h('div', { class: 'bubble hidden', role: 'button', 'aria-label': 'Ernten' });
  const note = h('div', { class: 'room-note' }, roomNote(room, workers));
  const el = h('button', {
    class: `room ${inc ? 'incident' : ''}`,
    style: { '--c': def.color, gridColumn: `${room.slot + 2} / span ${room.width}` },
    dataset: { uid: room.uid },
    onClick: (e) => {
      if (e.target.closest('.bubble')) collect(room.uid, e.target.closest('.bubble'));
      else openRoomSheet(room.uid);
    },
  },
  h('span', { class: 'room-bgicon' }, def.icon),
  h('div', { class: 'room-head' },
    h('span', {}, def.icon),
    h('span', { class: 'nm' }, def.name),
    h('span', { class: 'lv' }, '★'.repeat(room.level))),
  h('div', { class: 'room-workers' }, avatars),
  note,
  inc && h('div', { class: 'monster' }, MONSTERS[inc.monsterId].icon),
  ['production', 'crafting'].includes(def.kind) && h('div', { class: 'room-bar', dataset: { roomProgress: room.uid } }, h('i')),
  inc && h('div', { class: 'room-bar', 'data-inc-hp': '', style: { bottom: '14px' } }, h('i', { style: { background: 'var(--bad)' } })),
  bubble);

  roomEls.set(room.uid, { el, bubble, note });
  return el;
}

function roomNote(room, workers) {
  const def = ROOMS[room.type];
  if (def.kind === 'storage') return `+${def.caps.food * room.width * room.level} Lager`;
  if (def.kind === 'gate') return '';
  if (room.blocked) return `⚠ ${RESOURCES[room.blocked]?.name || room.blocked} fehlt`;
  if (def.kind === 'crafting' && room.craft) return `${GEAR[room.craft.gearId].icon} in Arbeit`;
  if (!workers.length && def.stat) return 'Unbesetzt';
  return '';
}

function bubbleIcon(room) {
  const ready = room.ready;
  if (ready.gear) return GEAR[ready.gear]?.icon || '🎁';
  if (ready.recruit) return '🧑';
  const res = Object.keys(ready)[0];
  return RESOURCES[res]?.icon || '✨';
}

function collect(uid, bubbleEl) {
  const s = game.state;
  const room = getRoom(s, uid);
  if (!room) return;
  const rect = bubbleEl.getBoundingClientRect();
  const got = collectRoom(s, room);
  if (got) {
    const text = got.gear ? `${GEAR[got.gear].icon} fertig` : got.recruit ? '+1 🧑' : amountsView(got);
    flyText(text, rect.left - 4, rect.top);
  }
  updateVillage();
}

// Wird jede Viertelsekunde aufgerufen: Blasen, Fortschritt, Hinweise.
export function updateVillage() {
  const s = game.state;
  for (const [uid, refs] of roomEls) {
    const room = getRoom(s, uid);
    if (!room) continue;
    const show = !!room.ready;
    if (show !== !refs.bubble.classList.contains('hidden')) {
      refs.bubble.classList.toggle('hidden', !show);
      if (show) refs.bubble.textContent = bubbleIcon(room);
    }
    refs.el.classList.toggle('blocked', !!room.blocked);
    const workers = room.workers.map((w) => getHunter(s, w)).filter(Boolean);
    const note = roomNote(room, workers);
    if (refs.note.textContent !== note) refs.note.textContent = note;
  }
  updateLive(document.getElementById('village'));
}

export function scrollToRoom(uid) {
  roomEls.get(uid)?.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
