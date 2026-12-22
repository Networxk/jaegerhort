// Jäger als eigene Figuren (SVG) statt Emoji. Das Aussehen folgt dem Avatar-Emoji des Jägers
// (Haarfarbe, Frisur, Bart) und seiner Ausrüstung (Waffe, Rüstung, Element); Hautton und Kleidung
// werden aus der Kennung abgeleitet, damit jeder Jäger immer gleich aussieht.
import { GEAR } from '../data/items.js';
import { HEROES } from '../data/heroes.js';

const SKIN = ['#f6d7ba', '#eebf96', '#d9a074', '#b97c50', '#8e5a34', '#f2caa6'];
const BROWN = ['#2e1c10', '#4a2e18', '#6a4426', '#3a2416'];
const TUNIC = ['#4f6f3a', '#3f5f8a', '#8a3f34', '#6a4f8a', '#8a6a34', '#3a6a6a', '#7a4a2a'];
const ELEMENT_COLOR = { feuer: '#ff8a3a', eis: '#8fd4ff', gift: '#8ad04a', donner: '#ffe066' };
const ARMOR_COLOR = { feuer: '#9a3a1e', eis: '#5a8ab0', gift: '#4a7a3a', donner: '#8a7a2a' };

const hash = (n, salt) => { let x = (n * 2654435761 + salt * 97) >>> 0; x ^= x >>> 13; x = Math.imul(x, 1274126177) >>> 0; return x; };
const pick = (arr, n, salt) => arr[hash(n, salt) % arr.length];

function looks(h) {
  if (h.hero && HEROES[h.hero]) return HEROES[h.hero].look; // Helden haben ihr festes Aussehen
  const a = h.avatar || '';
  const female = a.includes('👩') || a.includes('♀');
  let hair = pick(BROWN, h.uid, 1);
  let style = female ? 'long' : 'short';
  if (a.includes('🦰')) hair = '#b8482a';
  if (a.includes('🦳')) hair = '#dcdcdc';
  if (a.includes('👱')) hair = '#e2b85c';
  if (a.includes('🦱')) style = 'curly';
  if (a.startsWith('🧑') && !a.includes('🦱')) style = hash(h.uid, 2) % 2 ? 'bun' : 'short';
  const beard = a.includes('🧔');
  return { hair, style, beard, skin: pick(SKIN, h.uid, 3), tunic: pick(TUNIC, h.uid, 4) };
}

function gearOf(state, uid) { return uid && state ? state.inventory.gear.find((g) => g.uid === uid) : null; }

const HAIR = {
  short: (c) => `<path d="M12 14 Q11 4 20 4 Q29 4 28 14 Q25 9 20 9 Q15 9 12 14Z" fill="${c}"/>`,
  long: (c) => `<path d="M11 15 Q10 3 20 3 Q30 3 29 15 L30 26 Q27 24 27 16 Q24 9 20 9 Q16 9 13 16 Q13 24 10 26Z" fill="${c}"/>`,
  bun: (c) => `<circle cx="20" cy="3.5" r="3.5" fill="${c}"/><path d="M12 14 Q11 5 20 5 Q29 5 28 14 Q25 9 20 9 Q15 9 12 14Z" fill="${c}"/>`,
  curly: (c) => `<g fill="${c}">${[[13, 9], [16, 6], [20, 5], [24, 6], [27, 9], [12, 13], [28, 13]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6"/>`).join('')}</g>`,
};

// Kopfbedeckungen der Helden (data/heroes.js → look.head)
const HEAD = {
  hood: (c) => `<path d="M9 21 Q7.5 1.5 20 1.5 Q32.5 1.5 31 21 Q29.5 9.5 20 9 Q10.5 9.5 9 21Z" fill="${c}"/><path d="M9 21 Q7.5 1.5 20 1.5 Q14 6 12 14Z" fill="rgba(0,0,0,.18)"/>`,
  helm: (c) => `<path d="M11 14 Q10.5 2.5 20 2.5 Q29.5 2.5 29 14 L26.5 11.5 L13.5 11.5Z" fill="${c}"/><rect x="18.9" y="9" width="2.2" height="8" rx="1" fill="${c}"/><path d="M12 12 H28" stroke="rgba(0,0,0,.35)" stroke-width="1.2"/><path d="M20 2.6 V-1.5" stroke="#d8a840" stroke-width="2.4" stroke-linecap="round"/>`,
  wreath: (c) => `<g>${[[12.5, 9, '#7ab04a'], [15, 6.6, c], [18.2, 5.2, '#7ab04a'], [21.6, 5.2, c], [24.8, 6.6, '#7ab04a'], [27.4, 9, c]].map(([x, y, k]) => `<circle cx="${x}" cy="${y}" r="2.1" fill="${k}"/>`).join('')}</g>`,
  antlers: (c) => `<g stroke="${c}" stroke-width="1.7" fill="none" stroke-linecap="round"><path d="M14.5 6 Q9 2 8.5 -3 M11 2.4 Q7 2.5 5 .5 M25.5 6 Q31 2 31.5 -3 M29 2.4 Q33 2.5 35 .5"/></g><path d="M12.4 9.6 Q20 6.6 27.6 9.6" stroke="#6a8a3a" stroke-width="1.8" fill="none"/>`,
  circlet: (c) => `<path d="M12.3 10.4 Q20 7.4 27.7 10.4" stroke="${c}" stroke-width="1.8" fill="none"/><path d="M20 6.4 L21.8 9 L20 11.4 L18.2 9Z" fill="#8ee8ff"/>`,
  band: (c) => `<path d="M12.2 10.6 Q20 7.8 27.8 10.6" stroke="${c}" stroke-width="2.6" fill="none"/><path d="M27.6 10.4 Q32 11 33.4 15 M27.6 10.8 Q31 13 31.4 17" stroke="${c}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
};

// SVG-Text einer Figur. state ist optional (ohne: keine Ausrüstung sichtbar).
export function figureSvg(h, state = null, { pose = '' } = {}) {
  const L = looks(h);
  const armor = gearOf(state, h.armor);
  const weapon = gearOf(state, h.weapon);
  const armorEl = armor && GEAR[armor.id]?.element;
  const tunic = armor ? (ARMOR_COLOR[armorEl] || '#7a6a5a') : L.tunic;
  const blade = weapon ? (ELEMENT_COLOR[GEAR[weapon.id]?.element] || '#d8dde4') : null;
  const isBow = weapon && GEAR[weapon.id]?.icon === '🏹';
  return `<svg class="figure ${pose}" viewBox="0 0 40 50" aria-hidden="true">
    <ellipse cx="20" cy="48" rx="10" ry="2" fill="rgba(0,0,0,.3)"/>
    ${L.cape ? `<path d="M11 22 Q20 17.5 29 22 L34.5 42 Q27 46.5 20 44.5 Q13 46.5 5.5 42Z" fill="${L.cape}"/><path d="M11 22 L5.5 42 Q9 44.6 12.5 45Z" fill="rgba(0,0,0,.2)"/>` : ''}
    <rect x="14.5" y="36" width="4.5" height="10" rx="1.5" fill="#3a2616"/><rect x="21" y="36" width="4.5" height="10" rx="1.5" fill="#3a2616"/>
    <path d="M12 22 Q20 19 28 22 L30.5 38 Q20 40.5 9.5 38Z" fill="${tunic}"/>
    <rect x="10.5" y="31" width="19" height="3" fill="rgba(40,24,10,.6)"/><rect x="18.5" y="31" width="3" height="3" fill="#d8b860"/>
    <rect x="7" y="23" width="4.5" height="12" rx="2" fill="${tunic}"/><rect x="28.5" y="23" width="4.5" height="12" rx="2" fill="${tunic}"/>
    <rect x="7" y="23" width="4.5" height="12" rx="2" fill="rgba(0,0,0,.15)"/>
    <circle cx="9.2" cy="36" r="2.4" fill="${L.skin}"/><circle cx="30.8" cy="36" r="2.4" fill="${L.skin}"/>
    ${armor ? `<ellipse cx="11" cy="23" rx="4" ry="2.6" fill="rgba(200,200,210,.7)"/><ellipse cx="29" cy="23" rx="4" ry="2.6" fill="rgba(200,200,210,.7)"/>` : ''}
    ${L.style === 'long' ? HAIR.long(L.hair) : ''}
    <circle cx="20" cy="14" r="8" fill="${L.skin}"/>
    ${L.style !== 'long' ? HAIR[L.style](L.hair) : `<path d="M12 14 Q12 6 20 6 Q28 6 28 14 Q25 10 20 10 Q15 10 12 14Z" fill="${L.hair}"/>`}
    ${L.beard ? `<path d="M13 15 Q13.5 24 20 24.5 Q26.5 24 27 15 Q24 19.5 20 19.5 Q16 19.5 13 15Z" fill="${L.hair}"/>` : ''}
    ${L.head ? HEAD[L.head](L.headColor) : ''}${L.cape ? '<circle cx="20" cy="22.6" r="1.7" fill="#ffd86a" stroke="#7a5a1a" stroke-width=".5"/>' : ''}
    <circle cx="17" cy="14.5" r="1.1" fill="#2a1a10"/><circle cx="23" cy="14.5" r="1.1" fill="#2a1a10"/>
    ${blade ? (isBow
      ? `<path d="M34 22 Q40 31 34 40" stroke="#8a5a2a" stroke-width="1.8" fill="none"/><path d="M34 22 V40" stroke="${blade}" stroke-width=".8"/>`
      : `<path d="M31.5 35 L36 15" stroke="${blade}" stroke-width="2.2" stroke-linecap="round"/><path d="M29.5 31.5 L34.5 33" stroke="#8a6a3a" stroke-width="2" stroke-linecap="round"/>`) : ''}
  </svg>`;
}

// Als DOM-Element (span), z. B. für Listen.
export function figureEl(h, state, cls = '') {
  const el = document.createElement('span');
  el.className = `fig ${cls}`;
  el.innerHTML = figureSvg(h, state);
  return el;
}
