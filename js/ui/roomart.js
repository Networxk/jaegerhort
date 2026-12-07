// Rauminnenräume als Vektorgrafik (SVG), je Modul eine Szene (viewBox 120×90). Die Szenen sind
// halbtransparent gezeichnet, damit Raumfarbe, Jäger und Text gut sichtbar bleiben.
// Animierte Teile: ra-fire (Flackern), ra-steam (Dampf), ra-glow (Glühen), ra-glint (Funkeln), ra-sway (Wiegen).
// Neuer Raum ohne eigene Szene: das Raumsymbol bleibt als großes Hintergrund-Emoji.

const D = 'rgba(20,12,6,.55)';   // dunkle Teile
const M = 'rgba(40,24,12,.4)';   // mittlere Teile
const L = 'rgba(255,240,215,.28)'; // helle Kanten
const floor = `<rect x="0" y="82" width="120" height="8" fill="rgba(0,0,0,.28)"/><path d="M0 82 H120" stroke="${L}" stroke-width="1"/>`;
const flame = (x, y, s = 1) => `<g class="ra-fire" style="transform-origin:${x}px ${y}px"><path d="M${x} ${y} q${-4 * s} ${-6 * s} 0 ${-13 * s} q${4 * s} ${7 * s} 0 ${13 * s}Z" fill="#ffb03a"/><path d="M${x} ${y} q${-2 * s} ${-3 * s} 0 ${-7 * s} q${2 * s} ${4 * s} 0 ${7 * s}Z" fill="#fff0a0"/></g>`;

const SCENES = {
  gate: `
    <path d="M58 82 V44 A26 26 0 0 1 110 44 V82" fill="${D}" stroke="${L}" stroke-width="2"/>
    <g stroke="rgba(160,140,110,.6)" stroke-width="2.5">${[64, 72, 80, 88, 96, 104].map((x) => `<path d="M${x} 32 V82"/>`).join('')}<path d="M60 52 H108 M60 66 H108"/></g>
    <rect x="44" y="50" width="4" height="12" fill="${M}"/>${flame(46, 50, 0.9)}
    <rect x="112" y="50" width="4" height="12" fill="${M}"/>${flame(114, 50, 0.9)}
    ${floor}`,
  kitchen: `
    <rect x="6" y="18" width="34" height="3" fill="${M}"/><rect x="9" y="9" width="7" height="9" rx="2" fill="rgba(200,120,60,.5)"/><rect x="20" y="11" width="6" height="7" rx="2" fill="rgba(120,160,80,.5)"/><rect x="30" y="8" width="7" height="10" rx="2" fill="rgba(220,200,140,.5)"/>
    <path d="M62 82 V60 H112 V82" fill="${D}"/><path d="M66 60 V40 H108 V60" fill="${M}"/>
    <g class="ra-steam"><path d="M80 34 q-4 -6 0 -12 q4 -6 0 -12" stroke="rgba(255,255,255,.55)" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M92 36 q4 -6 0 -12 q-4 -6 0 -12" stroke="rgba(255,255,255,.45)" stroke-width="3" fill="none" stroke-linecap="round"/></g>
    <ellipse cx="87" cy="52" rx="17" ry="11" fill="rgba(30,30,34,.75)"/><ellipse cx="87" cy="44" rx="15" ry="4" fill="rgba(200,150,90,.6)"/>
    ${flame(80, 70)}${flame(88, 70, 1.2)}${flame(96, 70)}
    ${floor}`,
  garden: `
    <rect x="4" y="66" width="52" height="16" rx="2" fill="${M}"/><rect x="62" y="66" width="52" height="16" rx="2" fill="${M}"/>
    <g class="ra-sway">${[10, 22, 34, 46, 68, 80, 92, 104].map((x, i) => `<path d="M${x} 66 q-6 -10 -2 -${18 + (i % 3) * 4} M${x} 66 q6 -8 3 -${14 + (i % 2) * 6} M${x} 66 v-${20 + (i % 3) * 3}" stroke="rgba(130,200,90,.65)" stroke-width="3" fill="none" stroke-linecap="round"/>`).join('')}</g>
    ${[16, 40, 86].map((x) => `<circle cx="${x}" cy="44" r="3" fill="rgba(255,220,120,.6)"/>`).join('')}
    <rect x="6" y="10" width="108" height="3" fill="${M}"/><path d="M20 13 v8 M60 13 v6 M100 13 v9" stroke="rgba(130,200,90,.5)" stroke-width="3"/>
    ${floor}`,
  mine: `
    <path d="M70 82 L74 30 L96 14 L120 18 V82Z" fill="${D}"/>
    <g class="ra-glint">${[[88, 38], [104, 30], [96, 58], [110, 50]].map(([x, y]) => `<path d="M${x} ${y} l4 -6 l4 6 l-4 6Z" fill="rgba(140,210,255,.75)"/>`).join('')}</g>
    <path d="M8 78 H62 M8 82 H62" stroke="rgba(120,100,80,.7)" stroke-width="2"/>
    <path d="M14 76 L18 60 H50 L54 76Z" fill="${M}" stroke="${L}"/><circle cx="22" cy="78" r="4" fill="${D}"/><circle cx="46" cy="78" r="4" fill="${D}"/>
    <path d="M20 60 q6 -8 12 -2 q6 -8 14 2" fill="rgba(160,170,180,.6)"/>
    <path d="M60 30 l-10 40" stroke="rgba(140,100,60,.7)" stroke-width="3"/><path d="M50 30 q12 -6 20 4" stroke="rgba(180,180,190,.7)" stroke-width="4" fill="none"/>
    ${floor}`,
  trade: `
    <rect x="10" y="56" width="100" height="26" fill="${M}" stroke="${L}"/><rect x="10" y="52" width="100" height="6" fill="${D}"/>
    <path d="M60 52 V22 M44 24 H76" stroke="rgba(220,190,120,.7)" stroke-width="2.5"/><path d="M44 24 l-6 14 h12Z M76 24 l-6 14 h12Z" fill="rgba(220,190,120,.55)"/>
    ${[[22, 48], [28, 46], [25, 42]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="2.5" fill="rgba(255,210,90,.75)"/>`).join('')}
    <path d="M86 52 q-6 -16 6 -18 q12 2 6 18Z" fill="rgba(170,130,80,.6)"/><path d="M98 52 q-4 -12 4 -13 q8 1 4 13Z" fill="rgba(150,110,70,.6)"/>
    ${floor}`,
  quarters: `
    <rect x="8" y="30" width="56" height="6" fill="${M}"/><rect x="8" y="64" width="56" height="6" fill="${M}"/>
    <path d="M8 22 V82 M64 22 V82" stroke="${D}" stroke-width="4"/>
    <rect x="12" y="24" width="48" height="7" rx="3" fill="rgba(110,150,210,.55)"/><rect x="12" y="58" width="48" height="7" rx="3" fill="rgba(210,110,110,.5)"/>
    <ellipse cx="18" cy="26" rx="5" ry="3" fill="rgba(255,250,240,.6)"/><ellipse cx="18" cy="60" rx="5" ry="3" fill="rgba(255,250,240,.6)"/>
    <rect x="92" y="60" width="16" height="22" fill="${M}"/><path d="M100 60 V44" stroke="${D}" stroke-width="2"/><circle cx="100" cy="40" r="6" fill="rgba(255,210,120,.55)" class="ra-glow"/>
    ${floor}`,
  storage: `
    ${[[8, 60], [32, 60], [20, 38], [84, 60]].map(([x, y]) => `<rect x="${x}" y="${y}" width="22" height="22" fill="${M}" stroke="${L}"/><path d="M${x} ${y} l22 22 M${x + 22} ${y} l-22 22" stroke="${D}" stroke-width="1.5"/>`).join('')}
    ${[64, 76].map((x) => `<ellipse cx="${x}" cy="70" rx="7" ry="12" fill="rgba(150,100,60,.55)"/><path d="M${x - 7} 64 H${x + 7} M${x - 7} 76 H${x + 7}" stroke="${D}" stroke-width="1.5"/>`).join('')}
    <path d="M90 38 q8 -10 16 0 v22 h-16Z" fill="rgba(200,180,140,.5)"/>
    ${floor}`,
  infirmary: `
    <rect x="50" y="14" width="18" height="18" fill="rgba(255,255,255,.4)"/><path d="M59 17 V29 M53 23 H65" stroke="rgba(220,60,60,.8)" stroke-width="4"/>
    <rect x="8" y="62" width="44" height="8" rx="2" fill="rgba(240,240,240,.45)"/><path d="M10 70 v12 M50 70 v12" stroke="${D}" stroke-width="3"/><ellipse cx="16" cy="60" rx="7" ry="4" fill="rgba(255,255,255,.55)"/>
    <rect x="74" y="36" width="40" height="3" fill="${M}"/><rect x="74" y="56" width="40" height="3" fill="${M}"/>
    <g class="ra-glow">${[[78, 'rgba(120,230,140,.75)'], [88, 'rgba(240,100,120,.7)'], [98, 'rgba(120,180,255,.7)'], [107, 'rgba(250,210,90,.7)']].map(([x, c]) => `<rect x="${x}" y="26" width="6" height="10" rx="2" fill="${c}"/><rect x="${x}" y="46" width="6" height="10" rx="2" fill="${c}"/>`).join('')}</g>
    ${floor}`,
  forge: `
    <path d="M72 82 V40 L84 24 H104 L116 40 V82Z" fill="${D}"/><rect x="80" y="54" width="28" height="18" rx="4" fill="rgba(30,10,4,.7)"/>
    <g class="ra-glow"><rect x="82" y="58" width="24" height="12" rx="3" fill="rgba(255,120,40,.85)"/></g>
    ${flame(88, 60)}${flame(96, 60, 1.3)}${flame(103, 60)}
    <path d="M14 66 H50 L44 72 H38 V80 H28 V72 H20Z" fill="rgba(60,60,66,.8)"/><path d="M14 66 H50" stroke="${L}"/>
    <path d="M40 40 l14 18" stroke="rgba(140,100,60,.8)" stroke-width="3"/><rect x="32" y="34" width="14" height="8" rx="1" fill="rgba(110,110,120,.85)" transform="rotate(35 39 38)"/>
    <g class="ra-glint">${[[30, 58], [36, 54], [26, 54]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5" fill="#ffd36a"/>`).join('')}</g>
    ${floor}`,
  arena: `
    <path d="M30 82 V50 M22 54 H38" stroke="rgba(140,100,60,.75)" stroke-width="4"/><ellipse cx="30" cy="44" rx="8" ry="10" fill="rgba(210,180,120,.6)"/><rect x="22" y="54" width="16" height="16" rx="3" fill="rgba(200,170,110,.55)"/>
    <path d="M76 30 H112 M76 60 H112" stroke="${M}" stroke-width="4"/>
    ${[82, 92, 102].map((x, i) => `<path d="M${x} 26 V${i === 1 ? 64 : 60}" stroke="rgba(190,190,200,.75)" stroke-width="3"/><path d="M${x - 4} 34 H${x + 4}" stroke="rgba(140,100,60,.8)" stroke-width="3"/>`).join('')}
    <circle cx="60" cy="72" r="8" fill="none" stroke="${L}" stroke-width="2"/>
    ${floor}`,
  climb: `
    <path d="M20 82 L28 6 H100 L108 82Z" fill="${M}"/>
    ${[[36, 70, '#e05a3a'], [50, 58, '#f0c040'], [44, 44, '#60b0e0'], [62, 34, '#80d060'], [74, 50, '#e05a3a'], [86, 30, '#f0c040'], [80, 66, '#60b0e0'], [94, 46, '#80d060'], [58, 18, '#e05a3a']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="${c}" opacity=".75"/>`).join('')}
    <g class="ra-sway" style="transform-origin:66px 6px"><path d="M66 6 V74" stroke="rgba(230,210,160,.7)" stroke-width="2.5"/></g>
    ${floor}`,
  trail: `
    <path d="M0 76 H120 M0 68 H120" stroke="${L}" stroke-width="1.5" stroke-dasharray="6 4"/>
    ${[24, 62, 100].map((x) => `<path d="M${x - 8} 82 V64 M${x + 8} 82 V64 M${x - 9} 64 H${x + 9}" stroke="rgba(240,240,240,.55)" stroke-width="3"/>`).join('')}
    <path d="M110 22 V60" stroke="${D}" stroke-width="2"/><g class="ra-sway" style="transform-origin:110px 22px"><path d="M110 22 L92 28 L110 34Z" fill="rgba(230,90,60,.7)"/></g>
    ${floor}`,
  archive: `
    ${[8, 64].map((x0) => `<rect x="${x0}" y="10" width="48" height="72" fill="${D}"/>${[22, 44, 66].map((y) => `<rect x="${x0}" y="${y}" width="48" height="3" fill="${M}"/>${Array.from({ length: 7 }, (_, i) => `<rect x="${x0 + 3 + i * 6.3}" y="${y - 10}" width="5" height="10" fill="${['rgba(180,70,60,.7)', 'rgba(70,110,170,.7)', 'rgba(200,170,90,.7)', 'rgba(90,140,90,.7)'][(i + y) % 4]}"/>`).join('')}`).join('')}`).join('')}
    <rect x="57" y="70" width="6" height="12" fill="rgba(240,230,200,.7)"/>${flame(60, 70, 0.7)}
    ${floor}`,
  tavern: `
    ${[14, 30].map((x) => `<ellipse cx="${x}" cy="70" rx="8" ry="12" fill="rgba(150,100,60,.6)"/><path d="M${x - 8} 64 H${x + 8} M${x - 8} 76 H${x + 8}" stroke="${D}" stroke-width="1.5"/>`).join('')}
    <rect x="58" y="60" width="50" height="5" fill="${M}"/><path d="M64 65 V82 M102 65 V82" stroke="${D}" stroke-width="3"/>
    ${[68, 82, 96].map((x) => `<rect x="${x}" y="50" width="8" height="10" rx="1" fill="rgba(230,190,90,.7)"/><path d="M${x + 8} 53 q4 2 0 5" stroke="rgba(230,190,90,.7)" stroke-width="2" fill="none"/><rect x="${x}" y="48" width="8" height="3" fill="rgba(255,255,255,.7)"/>`).join('')}
    <path d="M84 6 V22" stroke="${D}" stroke-width="1.5"/><circle cx="84" cy="26" r="6" class="ra-glow" fill="rgba(255,200,100,.65)"/>
    ${floor}`,
  trophy: `
    <path d="M8 16 H112" stroke="${M}" stroke-width="3"/>
    ${[[24, 'rgba(200,140,80,.6)'], [60, 'rgba(220,220,230,.6)'], [96, 'rgba(255,210,100,.65)']].map(([x, c]) => `<path d="M${x - 12} 22 H${x + 12} V40 Q${x} 54 ${x - 12} 40Z" fill="${c}" stroke="${L}"/>`).join('')}
    <path d="M40 82 L80 50 M80 82 L40 50" stroke="rgba(170,140,100,.6)" stroke-width="3"/>
    ${floor}`,
};

// SVG für einen Raum der Breite width (Szene je Modul) oder null, wenn es keine gibt.
export function roomArtHtml(type, width = 1) {
  const scene = SCENES[type];
  if (!scene) return null;
  const one = `<svg viewBox="0 0 120 90" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${scene}</svg>`;
  return one.repeat(width);
}

export const hasRoomArt = (type) => !!SCENES[type];
