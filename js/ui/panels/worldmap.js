// Weltkarte: Pergament-Karte mit Gebieten, Pfad, Nebel und live laufenden Trupps.
import { game } from '../../game.js';
import { REGIONS } from '../../data/regions.js';
import { MONSTERS } from '../../data/monsters.js';
import { ELEMENTS } from '../../data/elements.js';
import { getHunter } from '../../core/state.js';
import { regionUnlocked } from '../../systems/explore.js';
import { vetUnlocked, isUnlocked } from '../../systems/expeditions.js';
import { TRAITS } from '../../systems/traits.js';
import { alphaActive } from '../../systems/alpha.js';
import { contentOpen } from '../../systems/chapteropen.js';
import { withPet } from '../../systems/companions.js';
import {
  regionOrder, regionOfMonster, routePoints, pointAlong, huntTravel, exploreTravel, VILLAGE_POS, parentRegion,
} from '../../systems/worldmap.js';
import { h, btn, fmtDuration } from '../dom.js';
import { pushView, toast } from '../overlays.js';
import { registerLive } from '../live.js';
import { monsterPlanView } from './hunt.js';
import { regionPlanView } from './explore.js';
import { outpostCard, outpostsView } from './outposts.js';
import { postInfo, outpostCount, outpostSlots } from '../../systems/outposts.js';

const W = 300;
const H = 900; // höher seit der Chronik (oben „Hinter dem Horizont“)
const px = (p) => ({ x: (p.x / 100) * W, y: (p.y / 100) * H });

// ── Hintergrund als SVG ──────────────────────────────────
function curve(a, b, bend) {
  const A = px(a); const B = px(b);
  const mx = (A.x + B.x) / 2; const my = (A.y + B.y) / 2;
  const len = Math.hypot(B.x - A.x, B.y - A.y) || 1;
  const cx = mx + (-(B.y - A.y) / len) * bend; const cy = my + ((B.x - A.x) / len) * bend;
  return `M${A.x.toFixed(1)} ${A.y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${B.x.toFixed(1)} ${B.y.toFixed(1)}`;
}

function backgroundSvg(s, order) {
  const open = (id) => regionUnlocked(s, id);
  const grads = order.map((id) => `<radialGradient id="rg-${id}"><stop offset="0" stop-color="${REGIONS[id].map.color}" stop-opacity=".62"/><stop offset="1" stop-color="${REGIONS[id].map.color}" stop-opacity="0"/></radialGradient>`).join('');
  const blobs = order.map((id) => {
    const c = px(REGIONS[id].map);
    return `<ellipse cx="${c.x}" cy="${c.y}" rx="74" ry="56" fill="url(#${open(id) ? `rg-${id}` : 'rg-fog'})"/>`;
  }).join('');
  const deco = order.map((id) => {
    const c = px(REGIONS[id].map);
    const spots = [[-34, -20], [32, -24], [-26, 26], [36, 22]];
    return (REGIONS[id].map.deco || []).map((d, i) => {
      const [dx, dy] = spots[i % spots.length];
      return `<text x="${c.x + dx}" y="${c.y + dy}" font-size="15" text-anchor="middle" opacity="${open(id) ? 0.85 : 0.18}">${d}</text>`;
    }).join('');
  }).join('');
  // Wege: jedes Gebiet hängt an seinem Vorgänger (Abzweigungen möglich)
  const roads = order.map((id, i) => {
    const from = parentRegion(id) ? REGIONS[parentRegion(id)].map : VILLAGE_POS;
    return `<path class="route ${open(id) ? 'open' : 'closed'}" d="${curve(from, REGIONS[id].map, i % 2 ? 14 : -14)}"/>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="parch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#efdfbb"/><stop offset="1" stop-color="#dcc292"/></linearGradient>
      <radialGradient id="vign" cx=".5" cy=".5" r=".75"><stop offset=".65" stop-color="#5a3a1a" stop-opacity="0"/><stop offset="1" stop-color="#5a3a1a" stop-opacity=".45"/></radialGradient>
      <radialGradient id="rg-fog"><stop offset="0" stop-color="#8a8070" stop-opacity=".55"/><stop offset="1" stop-color="#8a8070" stop-opacity="0"/></radialGradient>
      ${grads}
    </defs>
    <rect width="${W}" height="${H}" fill="url(#parch)"/>
    ${blobs}
    <path class="river" d="M0 720 C 50 690, 90 740, 150 712 S 240 670, 300 690" fill="none" stroke="#6fa6c8" stroke-width="7" stroke-linecap="round" opacity=".55"/>
    <path class="river" d="M0 720 C 50 690, 90 740, 150 712 S 240 670, 300 690" fill="none" stroke="#bfe0f2" stroke-width="2" opacity=".7"/>
    <path d="M0 405 Q150 375 300 410" fill="none" stroke="#5a3a1a" stroke-width="1.5" stroke-dasharray="2 5" opacity=".5"/>
    <text x="292" y="398" font-size="9" text-anchor="end" fill="#5a3a1a" opacity=".7" font-style="italic">Jenseits der Wolken</text>
    <path d="M0 192 Q150 166 300 196" fill="none" stroke="#5a3a1a" stroke-width="1.5" stroke-dasharray="2 5" opacity=".5"/>
    <text x="292" y="186" font-size="9" text-anchor="end" fill="#5a3a1a" opacity=".7" font-style="italic">Hinter dem Horizont · Chronik</text>
    ${roads}
    ${deco}
    <g transform="translate(30 868)" opacity=".7"><circle r="15" fill="none" stroke="#7a4a1e" stroke-width="1.5"/><path d="M0 -13 L4 0 L0 13 L-4 0Z" fill="#7a4a1e"/><text y="-18" font-size="9" text-anchor="middle" fill="#7a4a1e" font-weight="700">N</text></g>
    <rect width="${W}" height="${H}" fill="url(#vign)"/>
  </svg>`;
}

// ── Laufende Trupps ──────────────────────────────────────
function walkerState(s, ref) {
  const [kind, uidText] = ref.split(':');
  const uid = Number(uidText);
  if (kind === 'hunt') {
    const exp = s.expeditions.find((e) => e.uid === uid);
    if (!exp) return null;
    return { exp, region: regionOfMonster(exp.monsterId), ...huntTravel(exp, s.time) };
  }
  const exp = s.explorations.find((e) => e.uid === uid);
  if (!exp) return null;
  return { exp, region: exp.regionId, ...exploreTravel(exp, s.time) };
}

function placeWalker(el, s) {
  const w = walkerState(s, el.dataset.mapWalker);
  if (!w) { el.classList.add('gone'); return; }
  const p = pointAlong(routePoints(w.region), w.f);
  el.style.left = `${p.x}%`;
  el.style.top = `${p.y}%`;
  if (el.dataset.phase !== w.phase) el.dataset.phase = w.phase;
}
registerLive('[data-map-walker]', placeWalker);

function walkers(s) {
  const list = [
    ...s.expeditions.map((e) => ({ ref: `hunt:${e.uid}`, party: e.party })),
    ...s.explorations.map((e) => ({ ref: `explore:${e.uid}`, party: e.party })),
  ];
  return list.map(({ ref, party }) => {
    const avatars = party.map((uid) => getHunter(s, uid)).filter(Boolean).map((x) => withPet(s, x)).join('');
    const el = h('div', { class: 'map-walker', dataset: { mapWalker: ref } }, h('span', { class: 'trail-step' }, avatars));
    placeWalker(el, s);
    return el;
  });
}

// ── Gebiete ──────────────────────────────────────────────
function node(s, id, frontierId) {
  const r = REGIONS[id];
  const m = MONSTERS[r.monster];
  const open = regionUnlocked(s, id);
  const kills = s.stats.hunts[r.monster] || 0;
  const busy = s.expeditions.some((e) => e.monsterId === r.monster || r.rivals?.includes(e.monsterId)) || s.explorations.some((e) => e.regionId === id);
  const cls = ['map-node', open ? '' : 'locked', id === frontierId ? 'frontier' : '', busy ? 'busy' : ''].join(' ');
  return h('button', {
    class: cls, style: { left: `${r.map.x}%`, top: `${r.map.y}%` },
    onClick: () => {
      if (!open) { const req = MONSTERS[m.requires]; toast(req ? `🌫️ Unerforscht – erst ${req.name} erlegen.` : 'Unerforscht'); return; }
      pushView(areaView(id));
    },
  },
  h('div', { class: 'node-icon' }, open ? r.icon : '❔', open && h('span', { class: 'node-monster' }, m.icon)),
  h('div', { class: 'node-label' }, open ? r.name : '???'),
  open && h('div', { class: 'node-meta' },
    `Stf. ${m.tier}`,
    kills > 0 && ` · 🏆${kills}`,
    vetUnlocked(s, r.monster) && ' · ★',
    m.weak && ` · ${ELEMENTS[m.weak].icon}`),
  id === frontierId && h('div', { class: 'node-new' }, 'Neu!'),
  (() => { const p = postInfo(s, id); return p && h('div', { class: `node-post ${p.plagued ? 'bad' : p.ready ? 'ready' : ''}` }, p.plagued ? '⚠️' : `🛖${p.level}`); })(),
  open && rivalsOf(s, id).length > 0 && h('div', { class: 'node-rivals' }, rivalsOf(s, id).map((rid) => (isUnlocked(s, rid) ? MONSTERS[rid].icon : '❔')).join('')),
  (alphaActive(s, r.monster) || (r.rivals || []).some((rid) => alphaActive(s, rid))) && h('div', { class: 'node-alpha' }, '🐾 Alpha!'));
}

// Neue Bewohner eines Gebiets (Wilde Jagd), soweit ihr Kapitel offen ist
const rivalsOf = (s, id) => (REGIONS[id].rivals || []).filter((rid) => contentOpen(s, MONSTERS[rid].chapter));

export function mapTab(s) {
  const order = regionOrder().filter((id) => contentOpen(s, REGIONS[id].chapter)); // Chronik-Gebiete erst mit ihrem Kapitel
  const frontierId = order.find((id) => regionUnlocked(s, id) && !(s.stats.hunts[REGIONS[id].monster] > 0));
  const map = h('div', { class: 'worldmap' });
  map.innerHTML = backgroundSvg(s, order);
  map.append(
    h('div', { class: 'cloud map-cloud mc1' }), h('div', { class: 'cloud map-cloud mc2' }),
    h('div', { class: 'map-node village', style: { left: `${VILLAGE_POS.x}%`, top: `${VILLAGE_POS.y}%` } },
      h('div', { class: 'node-icon' }, '🏡'), h('div', { class: 'node-label' }, 'Jägerhort')),
    ...order.map((id) => node(s, id, frontierId)),
    ...walkers(s));
  const away = s.expeditions.length + s.explorations.length;
  return h('div', {},
    h('div', { class: 'small muted', style: { margin: '0 2px 8px' } },
      away ? `${away} Trupp${away > 1 ? 's' : ''} unterwegs – sie laufen live über die Karte.` : 'Tippe ein Gebiet an, um dort zu jagen oder zu erkunden.'),
    h('button', { class: 'list-item post-link', onClick: () => pushView(outpostsView()) }, h('div', { class: 'avatar' }, '🛖'),
      h('div', { class: 'grow' }, h('b', {}, 'Außenposten'), h('div', { class: 'small muted' }, outpostCount(s) ? `${outpostCount(s)} von ${outpostSlots(s)} besetzt${s.outposts?.plague ? ' · ⚠️ einer wird belagert' : ''}` : 'Eroberte Gebiete liefern dir Nachschub')),
      h('span', { class: 'muted' }, '›')),
    map,
    h('div', { class: 'map-legend small muted' }, '🏆 Erlegungen · ★ Veteran frei · 🔥❄️☠️⚡ Schwäche · 🛖 Außenposten · 🌫️ unerforscht'));
}

// ── Gebietsansicht ───────────────────────────────────────
export function areaView(id) {
  return {
    id: 'area',
    title: () => `${REGIONS[id].icon} ${REGIONS[id].name}`,
    render: () => {
      const s = game.state;
      const r = REGIONS[id];
      const m = MONSTERS[r.monster];
      if (!regionUnlocked(s, id)) return null;
      const kills = s.stats.hunts[r.monster] || 0;
      const hunts = s.expeditions.filter((e) => e.monsterId === r.monster || r.rivals?.includes(e.monsterId));
      const trips = s.explorations.filter((e) => e.regionId === id);
      return h('div', {},
        h('div', { class: 'card area-hero', style: { '--c': r.map.color } },
          h('div', { class: 'area-icon' }, r.icon),
          h('p', { class: 'small', style: { margin: 0 } }, r.desc)),
        h('div', { class: 'card' },
          h('div', { class: 'row' },
            h('span', { class: 'big-icon' }, m.icon),
            h('div', { class: 'grow' }, h('b', {}, m.name), h('div', { class: 'small muted' }, `${m.title} · Stufe ${m.tier} · ${fmtDuration(m.huntSec)}`)),
            kills > 0 && h('span', { class: 'tag good' }, `🏆 ${kills}`),
            vetUnlocked(s, r.monster) && h('span', { class: 'tag vet' }, '★')),
          (m.weak || m.element) && h('div', { class: 'row wrap small elem-row', style: { marginTop: '6px' } },
            m.weak && h('span', { class: 'tag elem-weak' }, `Schwach gegen ${ELEMENTS[m.weak].icon} ${ELEMENTS[m.weak].name}`),
            m.element && h('span', { class: 'tag elem-resist' }, `widersteht ${ELEMENTS[m.element].icon}`)),
          h('div', { class: 'btn-row' }, btn(`🏹 ${m.name} jagen`, () => pushView(monsterPlanView(r.monster))),
            alphaActive(s, r.monster) && btn('🐾 Alpha jagen', () => pushView(monsterPlanView(r.monster, 'alpha')), { cls: 'alpha-start' }))),
        rivalsOf(s, id).map((rid) => {
          const x = MONSTERS[rid];
          const ok = isUnlocked(s, rid);
          const t = TRAITS[x.trait];
          return h('div', { class: 'card rival-card' },
            h('div', { class: 'row' },
              h('span', { class: 'big-icon' }, ok ? x.icon : '❔'),
              h('div', { class: 'grow' }, h('b', {}, ok ? x.name : 'Unbekannte Spuren …'),
                h('div', { class: 'small muted' }, ok ? `${x.title} · Stufe ${x.tier} · neu hier` : `Erst ${MONSTERS[x.requires]?.name} erlegen`)),
              (s.stats.hunts[rid] || 0) > 0 && h('span', { class: 'tag good' }, `🏆 ${s.stats.hunts[rid]}`)),
            ok && t && h('div', { class: 'small trait-note' }, h('b', {}, `${t.icon} ${t.name}: `), t.text),
            ok && h('div', { class: 'btn-row' }, btn(`🏹 ${x.name} jagen`, () => pushView(monsterPlanView(rid))),
              alphaActive(s, rid) && btn('🐾 Alpha jagen', () => pushView(monsterPlanView(rid, 'alpha')), { cls: 'alpha-start' })));
        }),
        outpostCard(s, id),
        h('div', { class: 'card' },
          h('div', { class: 'row' },
            h('span', { class: 'big-icon' }, '🧭'),
            h('div', { class: 'grow' }, h('b', {}, 'Erkunden'), h('div', { class: 'small muted' }, 'Funde, Abenteuer und manchmal ein Jungtier – 15 min bis 8 h.'))),
          h('div', { class: 'btn-row' }, btn('🧭 Erkundung planen', () => pushView(regionPlanView(id)), { cls: 'secondary' }))),
        hunts.length + trips.length > 0 && h('div', { class: 'section-title' }, 'Gerade hier unterwegs'),
        hunts.map((e) => h('div', { class: 'card row small' }, h('span', {}, `🏹 ${e.party.map((uid) => getHunter(s, uid)?.avatar).join('')}`),
          h('span', { class: 'grow' }, e.veteran === 'master' ? 'Meisterjagd' : e.veteran ? 'Veteranenjagd' : 'Jagd'), 'zurück in ', h('b', { dataset: { countdown: e.endsAt } }, ''))),
        trips.map((e) => h('div', { class: 'card row small' }, h('span', {}, `🧭 ${e.party.map((uid) => getHunter(s, uid)?.avatar).join('')}`),
          h('span', { class: 'grow' }, `Erkundung · ${e.finds} Funde`), 'zurück in ', h('b', { dataset: { countdown: e.returning ? e.returnAt : e.endsAt } }, ''))));
    },
  };
}
