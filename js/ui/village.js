// Querschnitt des Dorfs: Oberfläche (mit Tageszeit, Wolken, Vögeln), Ebenen, Räume, Bauplätze.
import { game } from '../game.js';
import { CONFIG } from '../config.js';
import { ROOMS } from '../data/rooms.js';
import { RESOURCES } from '../data/resources.js';
import { GEAR } from '../data/items.js';
import { MONSTERS } from '../data/monsters.js';
import { getRoom, getHunter, roomAt, roomCapacity } from '../core/state.js';
import { on } from '../core/bus.js';
import { collectRoom, collectAll } from '../systems/production.js';
import { digStatus, digFloor, canMoveTo, moveRoom } from '../systems/rooms.js';
import { canWork } from '../systems/hunters.js';
import { companionOf } from '../systems/companions.js';
import { COMPANIONS } from '../data/companions.js';
import { h, costView, amountsView, flyText } from './dom.js';
import { toast, openSheet, sheetOpen, isModalOpen } from './overlays.js';
import { DECOR } from '../data/decor.js';
import { isDamaged } from '../systems/bonuses.js';
import { neighborBonus } from '../systems/neighbors.js';
import { initParallax } from './parallax.js';
import { rankOf, rankTitle } from '../systems/rank.js';
import { rankView } from './panels/rank.js';
import { decorView } from './panels/decor.js';
import { wondersView } from './panels/wonders.js';
import { WONDERS } from '../data/wonders.js';
import { updateLive } from './live.js';
import { flyIcons } from './fx.js';
import { play } from './sound.js';
import { hudChip, bumpRes } from './hud.js';
import { openRoomSheet } from './panels/room.js';
import { openBuildSheet } from './panels/build.js';
import { openHuntSheet } from './panels/hunt.js';
import { openTraderSheet } from './panels/trader.js';
import { roomArtHtml, hasRoomArt } from './roomart.js';
import { figureEl } from './figures.js';
import { traderAvailable, traderState } from '../systems/trader.js';
import { trophiesOf, trophyCount, trophyTotal } from '../systems/trophies.js';
import { currentSeason } from '../systems/bonuses.js';
import { openQuestsTab } from './panels/quests.js';
import { festivalView, festivalSky } from './panels/festival.js';
import { festivalInfo } from '../systems/festival.js';

const roomEls = new Map();
let moving = null; // uid des Raums, der gerade verschoben wird
let moveBar = null;

// Verschiebe-Modus: freie, passende Plätze leuchten; ein Tipp setzt den Raum dort ab.
export function startMove(uid) {
  moving = uid;
  const room = getRoom(game.state, uid);
  moveBar?.remove();
  moveBar = h('div', { class: 'move-bar' },
    h('span', { class: 'grow' }, `↔️ Neuen Platz für ${ROOMS[room.type].icon} ${ROOMS[room.type].name} wählen`),
    h('button', { class: 'btn secondary small', onClick: () => stopMove() }, 'Abbrechen'));
  document.body.append(moveBar);
  renderVillage();
}

function stopMove() {
  moving = null;
  moveBar?.remove();
  moveBar = null;
  renderVillage();
}
const prevRooms = new Map(); // Stand der letzten Darstellung: erkennt neue Räume, Ausbauten, neue Arbeiter
let firstRender = true;

// 2,5D-Oberfläche: Ebenen von fern nach nah (js/ui/parallax.js verschiebt sie unterschiedlich stark).
// Hintere Ebenen sind 120 % breit (viewBox 480), damit beim Verschieben keine Ränder sichtbar werden;
// der Vordergrund (Boden, Torbogen) steht fest – an ihm hängen Fackeln, Dekoration und Läufer.
const svg = (body, vb = '0 0 480 150') => `<svg viewBox="${vb}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${body}</svg>`;
const PINE = (x, y, w, hgt) => `<path d="M${x} ${y} l${w / 2} -${hgt} l${w / 2} ${hgt}z"/>`;
const LAYER_FAR = svg(`
  <path class="m-far" d="M0 100 L30 72 L55 86 L92 44 L122 72 L152 58 L186 30 L222 64 L252 52 L286 78 L322 38 L356 68 L392 48 L432 74 L480 54 V150 H0Z"/>
  <g class="m-snow">
    <path d="M83 53 L92 44 L101 53 L96 50 L92 55 L88 50Z"/><path d="M175 41 L186 30 L197 41 L191 38 L186 44 L181 38Z"/>
    <path d="M312 48 L322 38 L332 48 L327 45 L322 50 L317 45Z"/><path d="M384 56 L392 48 L400 56 L396 54 L392 58 L388 54Z"/>
  </g>`);
const LAYER_MID = svg(`
  <path class="m-mid" d="M0 98 L40 112 L80 72 L110 96 L152 50 L190 92 L230 62 L272 102 L310 66 L352 99 L392 58 L440 96 L480 80 V150 H0Z"/>
  <path class="m-ridge" d="M152 50 L162 64 L150 78 M310 66 L318 80 M392 58 L384 74" fill="none" stroke-width="2"/>`);
const LAYER_NEAR = svg(`
  <path class="m-near" d="M0 120 L40 126 L70 106 L102 118 L136 92 L172 121 L210 101 L250 124 L290 104 L330 122 L372 98 L410 118 L440 108 L480 120 V150 H0Z"/>
  <g class="m-tree">
    ${PINE(58, 140, 16, 22)}${PINE(74, 140, 12, 16)}${PINE(120, 128, 10, 13)}${PINE(131, 128, 8, 10)}${PINE(266, 140, 14, 18)}
    ${PINE(300, 126, 9, 12)}${PINE(390, 140, 16, 24)}${PINE(408, 140, 12, 15)}${PINE(440, 134, 10, 14)}${PINE(8, 136, 12, 16)}
  </g>`);
const LAYER_FG = svg(`
  <path class="m-ground" d="M0 138 Q100 134 200 138 T400 137 V150 H0Z"/>
  <g class="m-grass"><path d="M90 138 l2 -5 l2 5 M96 138 l1 -4 l2 4 M180 137 l2 -5 l2 5 M300 137 l2 -6 l2 6 M306 137 l1 -4 l2 4"/></g>
  <path d="M8 138 h30 v-14 a15 15 0 0 1 30 0 v14" fill="none" stroke="#6d4c41" stroke-width="5"/>
  <path d="M8 138 h30 v-14 a15 15 0 0 1 30 0 v14" fill="none" stroke="#8a6248" stroke-width="1.5" opacity=".6"/>`, '0 0 400 150');

const BIRDS_SVG = `<svg viewBox="0 0 44 16" width="44" height="16" aria-hidden="true">
  <path class="wing" d="M2 9 q5 -6 10 0 q5 -6 10 0" fill="none" stroke="#2a1d25" stroke-width="1.6" stroke-linecap="round"/>
  <path class="wing w2" d="M26 4 q4 -5 8 0 q4 -5 8 0" fill="none" stroke="#2a1d25" stroke-width="1.4" stroke-linecap="round"/>
</svg>`;

// ── Oberfläche ───────────────────────────────────────────
// Bleibt über Neuzeichnungen hinweg bestehen, damit Wolken, Vögel und Läufer nicht springen.
const sky = {};

function skyPhase(hour) {
  if (hour >= 21 || hour < 5) return 'night';
  if (hour < 8) return 'dawn';
  if (hour < 17) return 'day';
  return 'dusk';
}

function buildSurface() {
  sky.walkers = h('div', { class: 'walkers' });
  sky.away = h('button', { class: 'away-pill hidden', onClick: () => openHuntSheet('map') });
  sky.cartBadge = h('i', { class: 'cart-badge hidden' }, '!');
  sky.seasonText = h('span', {});
  sky.seasonTime = h('b', {});
  sky.season = h('button', { class: 'season-pill hidden', onClick: () => openQuestsTab('daily') }, sky.seasonText, ' · ', sky.seasonTime);
  sky.cart = h('button', { class: 'trader-cart hidden', 'aria-label': 'Fahrender Händler', onClick: () => openTraderSheet() },
    h('span', { class: 'cart-body' }, '🐴🛒'), sky.cartBadge);
  sky.rankNum = h('b', {});
  sky.rank = h('button', { class: 'rank-pill', 'aria-label': 'Jägerrang', onClick: () => openSheet(rankView()) }, '🎖️ ', sky.rankNum);
  sky.fest = h('button', { class: 'fest-spot hidden', 'aria-label': 'Jahresfest', onClick: () => openSheet(festivalView()) }, h('span', {}), h('i', {}, '🎁'));
  sky.festKey = '';
  sky.decor = h('div', { class: 'decor-layer' });
  sky.decorKey = '';
  const birds = h('div', { class: 'birds' });
  birds.innerHTML = BIRDS_SVG;
  // --k: wie stark die Ebene seitlich mitwandert, --sy: wie stark sie beim Scrollen zurückbleibt
  const layer = (cls, k, sy, html, ...kids) => {
    const el = h('div', { class: `lay ${cls}`, style: { '--k': k, '--sy': sy } }, ...kids);
    if (html) el.insertAdjacentHTML('beforeend', html);
    return el;
  };
  sky.el = h('div', { class: 'surface' },
    layer('lay-sky', 1, 0.55, null,
      h('div', { class: 'stars' }), h('div', { class: 'sun' }),
      h('div', { class: 'cloud c1' }), h('div', { class: 'cloud c2' }), h('div', { class: 'cloud c3' }), birds),
    layer('lay-far', 0.8, 0.42, LAYER_FAR),
    h('div', { class: 'haze haze-far' }),
    layer('lay-mid', 0.55, 0.3, LAYER_MID),
    h('div', { class: 'haze haze-mid' }),
    layer('lay-near', 0.3, 0.16, LAYER_NEAR));
  sky.el.insertAdjacentHTML('beforeend', `<div class="lay-fg">${LAYER_FG}</div>`);
  sky.el.append(
    h('span', { class: 'torch t1' }, '🔥'), h('span', { class: 'torch t2' }, '🔥'),
    h('h1', {}, CONFIG.gameTitle), h('div', { class: 'sub' }, 'Jägerdorf am Rand der Wildnis'),
    sky.decor, sky.fest, sky.walkers, sky.cart, sky.away, sky.season, sky.rank);
  sky.phase = null;
  initParallax(sky.el, document.getElementById('village'));
}

function updateSurface() {
  const s = game.state;
  const phase = skyPhase(new Date().getHours());
  if (phase !== sky.phase) {
    sky.el.classList.remove(`sky-${sky.phase}`);
    sky.el.classList.add(`sky-${phase}`);
    sky.phase = phase;
  }
  const hunts = s.expeditions.length;
  const trips = s.explorations.length;
  const cars = s.caravans?.length || 0;
  sky.away.classList.toggle('hidden', !hunts && !trips && !cars);
  const text = [hunts && `🏹 ${hunts}`, trips && `🧭 ${trips}`, cars && `🐫 ${cars}`].filter(Boolean).join('  ');
  const rank = String(rankOf(s));
  if (sky.rankNum.textContent !== rank) {
    sky.rankNum.textContent = rank;
    sky.rank.className = `rank-pill ${rankTitle(Number(rank)).cls}`; // Farbe nach Titel (Bronze … Legende)
  }
  const built = s.wonders?.built || [];
  const decorKey = `${(s.decor || []).join(',')}|${built.join(',')}`;
  if (decorKey !== sky.decorKey) {
    sky.decorKey = decorKey;
    sky.decor.replaceChildren(...(s.decor || []).filter((id) => DECOR[id]).map((id) =>
      h('button', { class: `decor-item d-${id}`, style: { left: `${DECOR[id].x}%` }, title: DECOR[id].name, onClick: () => openSheet(decorView()) }, DECOR[id].icon)),
    // Dorfwunder: groß am Himmel
    ...built.filter((id) => WONDERS[id]).map((id) =>
      h('button', { class: `wonder-item w-${id}`, style: { left: `${WONDERS[id].x}%` }, title: WONDERS[id].name, onClick: () => openSheet(wondersView()) }, WONDERS[id].icon)));
  }
  // Jahresfest: Baum, Feuer oder Laterne im Dorf, dazu Schnee, Blüten …
  const fest = festivalInfo(s);
  const festKey = fest ? `${fest.id}|${fest.ready}` : '';
  if (festKey !== sky.festKey) {
    const root = document.getElementById('village');
    const old = sky.festKey.split('|')[0];
    if (old !== (fest?.id || '')) {
      if (old) root.classList.remove(`fest-${old}`);
      sky.el.querySelector('.fest-sky')?.remove();
      if (fest) { root.classList.add(`fest-${fest.id}`); sky.el.append(festivalSky(fest.id)); sky.fest.firstChild.textContent = fest.def.spot; }
    }
    sky.fest.classList.toggle('hidden', !fest);
    sky.fest.classList.toggle('ready', !!fest?.ready);
    sky.festKey = festKey;
  }
  if (sky.away.textContent !== text) sky.away.textContent = text;
  const season = currentSeason(s);
  sky.season.classList.toggle('hidden', !season);
  if (season && sky.seasonKey !== `${season.id}@${season.startDay}`) {
    sky.seasonKey = `${season.id}@${season.startDay}`;
    sky.seasonText.textContent = `${season.def.icon} ${season.def.name}`;
    sky.seasonTime.dataset.countdown = season.endsAt;
  }
  const trader = traderAvailable(s);
  sky.cart.classList.toggle('hidden', !trader);
  sky.cartBadge.classList.toggle('hidden', !trader || traderState(s).seen);
}

// Jäger laufen durchs Tor hinaus (out) oder kommen heim (in).
function spawnWalkers(avatars, dir) {
  if (!sky.walkers || !avatars?.length) return;
  const el = h('div', { class: `walker ${dir}` }, h('span', { class: 'trail-step' }, avatars.join('')));
  sky.walkers.append(el);
  setTimeout(() => el.remove(), 6500);
}
// Garküche liefert von selbst: Proviant fliegt sichtbar in die Leiste.
on('autoCollect', ({ roomUid, got }) => {
  const refs = roomEls.get(roomUid);
  if (!refs || document.hidden || sheetOpen() || isModalOpen()) return; // nicht über offene Menüs fliegen
  const r = refs.el.getBoundingClientRect();
  if (r.bottom < 0 || r.top > window.innerHeight) return; // nicht sichtbar
  flyGains(got, { x: r.left + r.width * 0.75, y: r.top + r.height * 0.4 });
});
on('depart', ({ avatars }) => spawnWalkers(avatars, 'out'));
on('arrive', ({ avatars }) => spawnWalkers(avatars, 'in'));

// ── Dorf zeichnen ────────────────────────────────────────
export function renderVillage() {
  const s = game.state;
  const root = document.getElementById('village');
  const scroll = root.scrollTop;
  roomEls.clear();
  if (!sky.el) buildSurface();

  const floors = [];
  for (let f = 0; f < s.floors; f++) {
    const row = h('div', { class: 'floor' }, h('div', { class: 'lift' }, String(f)));
    for (let slot = 0; slot < CONFIG.slotsPerFloor; slot++) {
      const room = roomAt(s, f, slot);
      if (room) {
        if (room.slot === slot) row.append(renderRoom(room));
      } else {
        const target = moving && canMoveTo(s, getRoom(s, moving), f, slot);
        row.append(h('button', {
          class: `slot-empty ${moving ? (target ? 'move-ok' : 'move-no') : ''}`, style: { gridColumn: `${slot + 2}` }, 'aria-label': moving ? 'Hierher verschieben' : 'Bauen',
          onClick: () => {
            if (!moving) { openBuildSheet(f, slot); return; }
            if (!target) { toast('Hier ist nicht genug Platz.', 'warn'); return; }
            const r = moveRoom(game.state, moving, f, slot);
            if (!r.ok) toast(r.reason, 'warn');
            stopMove();
          },
        }, moving ? (target ? '⤵' : '') : '+'));
      }
    }
    floors.push(row);
  }

  const dig = digStatus(s);
  const digRow = h('div', { class: 'dig-row' }, dig.max ? null : h('button', {
    class: 'btn secondary block',
    onClick: () => { const r = digFloor(game.state); if (!r.ok) toast(r.reason, 'warn'); },
  }, '⛏️ Neue Ebene graben ', costView(s, dig.cost)));

  root.replaceChildren(sky.el, ...floors, digRow, h('div', { class: 'bedrock' }));
  root.scrollTop = scroll;

  prevRooms.clear();
  for (const room of s.rooms) prevRooms.set(room.uid, { level: room.level, width: room.width, workers: new Set(room.workers) });
  firstRender = false;
  updateSurface();
  updateVillage();
}

const randDelay = () => `${-(Math.random() * 2.4).toFixed(2)}s`;

function renderRoom(room) {
  const s = game.state;
  const def = ROOMS[room.type];
  const seats = roomCapacity(room);
  const workers = room.workers.map((uid) => getHunter(s, uid)).filter(Boolean);
  const inc = s.incident?.roomUid === room.uid ? s.incident : null;
  const prev = prevRooms.get(room.uid);
  const isNew = !firstRender && !prev;
  const grown = prev && (prev.level < room.level || prev.width < room.width);

  const worker = (w) => {
    const pet = companionOf(s, w);
    return h('span', {
      class: `w ${w.down ? 'down' : ''} ${prev && !prev.workers.has(w.uid) ? 'w-new' : ''}`,
      style: { '--d': randDelay() },
    }, figureEl(w, s), pet && h('i', { class: 'pet' }, COMPANIONS[pet.id].icon));
  };
  const avatars = workers.map(worker);
  for (let i = workers.length; i < seats; i++) avatars.push(h('span', { class: 'w empty' }, '👤'));
  if (inc) {
    for (const uid of inc.helpers) {
      const helper = getHunter(s, uid);
      if (helper && !room.workers.includes(uid)) avatars.push(worker(helper));
    }
  }

  const bubble = h('div', { class: 'bubble hidden', role: 'button', 'aria-label': 'Ernten' });
  const note = h('div', { class: 'room-note' }, roomNote(room, workers));
  const el = h('button', {
    class: `room ${isDamaged(s, room) ? 'damaged' : ''} ${inc || (room.type === 'gate' && s.siege?.phase === 'fight') ? 'incident' : ''} ${isNew ? 'room-new' : ''} ${grown ? 'room-up' : ''} ${moving === room.uid ? 'moving' : ''}`,
    style: { '--c': def.color, gridColumn: `${room.slot + 2} / span ${room.width}` },
    dataset: { uid: room.uid, kind: room.type },
    onClick: (e) => {
      if (moving) { if (moving === room.uid) stopMove(); else toast('Tippe auf einen leuchtenden freien Platz.'); return; }
      if (e.target.closest('.bubble')) collect(room.uid, e.target.closest('.bubble'));
      else openRoomSheet(room.uid);
    },
  },
  hasRoomArt(room.type)
    ? (() => { const art = h('div', { class: 'room-art' }); art.innerHTML = roomArtHtml(room.type, room.width); return art; })()
    : h('span', { class: 'room-bgicon' }, def.icon),
  h('div', { class: 'room-head' },
    h('span', {}, def.icon),
    h('span', { class: 'nm' }, def.name),
    neighborBonus(s, room) > 0 && h('span', { class: 'nb', title: 'Nachbar-Bonus' }, '🤝'),
    h('span', { class: 'lv' }, '★'.repeat(room.level))),
  def.kind === 'hall' ? trophyWall(s) : h('div', { class: 'room-workers' }, avatars),
  note,
  inc && h('div', { class: 'monster' }, MONSTERS[inc.monsterId].icon),
  room.type === 'gate' && s.siege?.phase === 'fight' && h('div', { class: 'monster siege-foes-mini' }, s.siege.enemies.filter((e) => e.hp > 0).map((e) => e.icon).join('')),
  ['production', 'crafting'].includes(def.kind) && h('div', { class: 'room-bar', dataset: { roomProgress: room.uid } }, h('i')),
  inc && h('div', { class: 'room-bar', 'data-inc-hp': '', style: { bottom: '14px' } }, h('i', { style: { background: 'var(--bad)' } })),
  grown && h('span', { class: 'sparkle' }, '✨'),
  bubble);

  roomEls.set(room.uid, { el, bubble, note });
  return el;
}

// Kleine Trophäenwand im Raum: Monster mit ihrer besten Trophäe.
function trophyWall(s) {
  const items = Object.keys(MONSTERS).map((id) => ({ id, t: trophiesOf(s, id) })).filter((x) => x.t.length);
  if (!items.length) return h('div', { class: 'trophy-wall empty' }, 'Noch leer');
  return h('div', { class: 'trophy-wall' }, items.map(({ id, t }) => h('span', { class: `trophy t-${t[t.length - 1].id}` }, MONSTERS[id].icon)));
}

function roomNote(room, workers) {
  const def = ROOMS[room.type];
  if (isDamaged(game.state, room)) return '🔥 beschädigt';
  if (def.kind === 'hall') return `🏆 ${trophyCount(game.state)}/${trophyTotal()}`;
  if (def.kind === 'workshop') return `Stufe ${room.level} wirkt`;
  if (def.kind === 'storage') return `+${def.caps.food * room.width * room.level} Lager`;
  if (def.kind === 'gate') return '';
  if (room.blocked === 'beds') return '🛏️ Alle Betten belegt';
  if (room.blocked) return `⚠ ${RESOURCES[room.blocked]?.name || room.blocked} fehlt`;
  if (def.kind === 'crafting' && room.craft) return `${GEAR[room.craft.gearId].icon} in Arbeit`;
  if (!workers.length && def.stat) return 'Unbesetzt';
  return '';
}

function bubbleIcon(room) {
  const ready = room.ready;
  if (ready.gear) return GEAR[ready.gear]?.icon || '🎁';
  if (ready.recruit) return '🧑';
  if (ready.elixir) return '⚗️';
  const res = Object.keys(ready)[0];
  return RESOURCES[res]?.icon || '✨';
}

// Ertrag fliegt als Symbole in die Ressourcenleiste.
function flyGains(got, from) {
  for (const [res, v] of Object.entries(got)) {
    if (!RESOURCES[res] || !(v > 0)) continue;
    flyIcons(RESOURCES[res].icon, from, hudChip(res), Math.min(6, 2 + Math.floor(v / 15)), () => bumpRes(res));
  }
}

const center = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

function collect(uid, bubbleEl) {
  const s = game.state;
  const room = getRoom(s, uid);
  if (!room) return;
  const rect = bubbleEl.getBoundingClientRect();
  const got = collectRoom(s, room);
  if (got) {
    const text = got.gear ? `${GEAR[got.gear].icon} fertig` : got.recruit ? '+1 🧑' : amountsView(got);
    flyText(text, rect.left - 4, rect.top);
    flyGains(got, center(bubbleEl));
    play('collect');
  }
  updateVillage();
}

// Korb „Alles ernten“: aus jeder Blase fliegen die Erträge los.
export function collectAllWithFx() {
  const s = game.state;
  const sources = [];
  for (const [uid, refs] of roomEls) {
    const room = getRoom(s, uid);
    if (room?.ready && !refs.bubble.classList.contains('hidden')) sources.push({ from: center(refs.bubble), ready: { ...room.ready } });
  }
  const got = collectAll(s);
  sources.forEach((src, i) => setTimeout(() => flyGains(src.ready, src.from), i * 90));
  updateVillage();
  return got;
}

// Wird jede Viertelsekunde aufgerufen: Blasen, Arbeits-Animation, Hinweise.
export function updateVillage() {
  const s = game.state;
  for (const [uid, refs] of roomEls) {
    const room = getRoom(s, uid);
    if (!room) continue;
    const def = ROOMS[room.type];
    const show = !!room.ready;
    if (show !== !refs.bubble.classList.contains('hidden')) {
      refs.bubble.classList.toggle('hidden', !show);
      if (show) refs.bubble.textContent = bubbleIcon(room);
    }
    const workers = room.workers.map((w) => getHunter(s, w)).filter(Boolean);
    const busy = workers.some(canWork) && !room.ready && !room.blocked
      && (def.kind === 'production' || def.kind === 'training' || (def.kind === 'crafting' && !!room.craft));
    refs.el.classList.toggle('working', busy);
    refs.el.classList.toggle('blocked', !!room.blocked);
    const note = roomNote(room, workers);
    if (refs.note.textContent !== note) refs.note.textContent = note;
  }
  if (sky.el) updateSurface();
  updateLive(document.getElementById('village'));
}

export function scrollToRoom(uid) {
  roomEls.get(uid)?.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
