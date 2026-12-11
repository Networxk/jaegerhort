// Monster-Porträts als Vektorgrafik (SVG), im Code gezeichnet. Klassen p-eye, p-breath, p-glow,
// p-wing werden per CSS animiert (Blinzeln, Atmen, Leuchten, Flügelschlag).
// Neues Monster ohne eigenes Porträt: fällt auf das Emoji zurück.
import { MONSTERS } from '../data/monsters.js';

const eye = (x, y, r = 5, color = '#ffdf5a') =>
  `<g class="p-eye"><circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/><circle cx="${x + r * 0.2}" cy="${y}" r="${r * 0.45}" fill="#1a0e08"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.35}" r="${r * 0.22}" fill="#fff"/></g>`;

const BODIES = {
  // Keilerbestie: massiger Körper, Dornenborsten, Hauer
  dornenhauer: `
    <g class="p-breath">
      <path d="M40 130 Q38 92 78 82 Q120 70 150 92 Q172 108 166 136 Q160 156 120 158 L70 158 Q42 154 40 130Z" fill="#6b4329"/>
      <path d="M62 86 l8 -24 l8 22 l8 -28 l9 26 l8 -30 l9 28 l8 -26 l8 24 l8 -20 l6 22" fill="#3b2416" stroke="#2a180e" stroke-width="2" stroke-linejoin="round"/>
      <path d="M128 104 Q170 96 176 122 Q178 140 156 144 Q132 146 124 128Z" fill="#7d5134"/>
      <ellipse cx="170" cy="128" rx="10" ry="8" fill="#d39a7a"/><circle cx="167" cy="127" r="1.8" fill="#4a2a1a"/><circle cx="173" cy="127" r="1.8" fill="#4a2a1a"/>
      <path d="M158 136 Q172 150 184 140 Q174 146 164 132Z" fill="#f4ecd8"/>
      <path d="M150 138 Q156 156 168 156 Q158 150 156 136Z" fill="#f4ecd8"/>
      <path d="M58 156 v16 h12 v-16 M136 154 v18 h12 v-18" fill="#4a2c1a"/>
    </g>${eye(146, 114, 5, '#ff5a3a')}`,
  // Raubechse: flacher Körper, aufgerissenes Maul, Schwanz
  schnappechse: `
    <g class="p-breath">
      <path d="M22 150 Q30 120 70 120 Q100 116 120 108 Q150 96 176 104 Q190 110 184 122 Q170 132 140 132 Q118 136 100 146 Q70 162 22 150Z" fill="#5f8f3a"/>
      <path d="M22 150 Q8 140 16 126 Q24 116 34 124" fill="none" stroke="#5f8f3a" stroke-width="10" stroke-linecap="round"/>
      <path d="M150 100 Q184 88 196 100 L176 108 Q160 106 150 104Z" fill="#6fa346"/>
      <path d="M150 112 Q184 124 194 114 L176 110Z" fill="#6fa346"/>
      <path d="M178 101 l3 6 l3 -6 l3 6 l3 -6 M176 113 l3 -5 l3 5 l3 -5 l3 5" stroke="#fff" stroke-width="2" fill="none"/>
      <path d="M182 108 Q192 109 198 112" stroke="#c43a4a" stroke-width="3" fill="none"/>
      <circle cx="90" cy="130" r="5" fill="#d9c25a"/><circle cx="110" cy="124" r="4" fill="#d9c25a"/><circle cx="72" cy="136" r="4" fill="#d9c25a"/>
      <path d="M70 148 l-6 18 M104 140 l4 20 M130 132 l6 16" stroke="#4a7030" stroke-width="7" stroke-linecap="round"/>
    </g>${eye(160, 98, 4.5, '#f6e04a')}`,
  // Moorschlinger: breiter Frosch mit Glupschaugen und Zunge
  sumpfschlund: `
    <g class="p-breath">
      <ellipse cx="100" cy="128" rx="74" ry="46" fill="#55703a"/>
      <ellipse cx="100" cy="142" rx="56" ry="26" fill="#a3b46a"/>
      <circle cx="66" cy="86" r="20" fill="#55703a"/><circle cx="134" cy="86" r="20" fill="#55703a"/>
      <path d="M40 120 Q100 150 160 120" stroke="#2c3a1c" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M100 136 Q104 170 128 176 Q140 178 138 168" stroke="#d6586a" stroke-width="7" fill="none" stroke-linecap="round"/>
      <circle cx="86" cy="112" r="4" fill="#3c5226"/><circle cx="120" cy="108" r="5" fill="#3c5226"/><circle cx="60" cy="130" r="5" fill="#3c5226"/><circle cx="146" cy="132" r="4" fill="#3c5226"/>
    </g>${eye(66, 84, 11, '#e8e070')}${eye(134, 84, 11, '#e8e070')}`,
  // Raptor-Alpha: aufrecht, Federkamm, Sichelkralle
  klingenkralle: `
    <g class="p-breath">
      <path d="M60 170 Q66 128 92 112 Q110 100 118 72 Q124 50 148 48 Q172 50 174 66 Q174 80 156 82 L140 84 Q134 110 120 130 Q108 150 112 172Z" fill="#5a5f8f"/>
      <path d="M118 60 l-8 -18 l14 10 l-2 -20 l12 16 l2 -18 l8 18" fill="#c46a3a"/>
      <path d="M150 70 L176 72 L170 78 L152 78Z" fill="#fff" opacity=".9"/>
      <path d="M60 170 Q30 160 14 130" stroke="#5a5f8f" stroke-width="12" fill="none" stroke-linecap="round"/>
      <path d="M118 118 Q140 124 146 112" stroke="#4a4f7a" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M146 112 q8 -4 10 4 M146 112 q6 2 4 10" stroke="#eee" stroke-width="3" fill="none"/>
      <path d="M86 168 l-8 14 h16 M108 170 l4 12 q-10 2 -4 -8" stroke="#3c3f60" stroke-width="7" stroke-linecap="round" fill="none"/>
      <path d="M100 176 q10 -10 18 2" stroke="#f0f0f0" stroke-width="4" fill="none" stroke-linecap="round"/>
    </g>${eye(152, 62, 4.5, '#ffd23a')}`,
  // Eisbestie: Wolfskopf mit Eismähne, Frostatem
  frostmaehne: `
    <g class="p-breath">
      <path d="M30 120 l14 -40 l12 30 l10 -44 l14 38 l12 -46 l14 44 l14 -38 l10 44 l12 -30 l14 42 Q140 168 100 172 Q54 170 30 120Z" fill="#cfe6f6"/>
      <path d="M64 108 Q100 70 136 108 Q150 130 136 150 Q118 168 100 168 Q82 168 64 150 Q50 130 64 108Z" fill="#eef6fb"/>
      <path d="M70 92 l-10 -30 l24 18Z M130 92 l10 -30 l-24 18Z" fill="#b7d3e8"/>
      <path d="M86 140 Q100 158 114 140 Q100 150 86 140Z" fill="#3a4a5a"/>
      <ellipse cx="100" cy="134" rx="8" ry="6" fill="#2a3440"/>
      <path d="M90 150 l4 8 l4 -8 M102 150 l4 8 l4 -8" fill="#fff"/>
    </g>
    <g class="p-glow" opacity=".7"><path d="M110 160 Q140 176 176 168" stroke="#bfe6ff" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="170" cy="164" r="4" fill="#fff"/><circle cx="156" cy="174" r="3" fill="#fff"/></g>
    ${eye(84, 118, 6, '#7fd0ff')}${eye(116, 118, 6, '#7fd0ff')}`,
  // Panzerriese: Felsplatten, Horn, glühende Risse
  felskoloss: `
    <g class="p-breath">
      <path d="M26 150 Q24 104 70 92 Q120 82 156 100 Q184 116 180 148 Q176 170 140 172 L60 172 Q28 170 26 150Z" fill="#6f6a72"/>
      <path d="M58 100 L84 88 L96 108 L70 118Z M100 90 L132 92 L130 112 L102 112Z M136 98 L162 108 L154 126 L134 116Z" fill="#8a8590" stroke="#4e4a54" stroke-width="2"/>
      <path d="M150 118 Q186 116 192 138 Q192 156 170 158 Q148 156 146 138Z" fill="#7a7580"/>
      <path d="M178 120 Q190 96 186 78 Q196 98 192 124Z" fill="#e6dccb"/>
      <g class="p-glow"><path d="M60 140 l12 -8 l8 10 l14 -6 M110 150 l10 -10 l12 6 M150 146 l8 -6" stroke="#ff8a2a" stroke-width="3" fill="none"/></g>
      <path d="M50 170 v12 h18 v-12 M132 170 v12 h18 v-12" fill="#55505a"/>
    </g>${eye(168, 134, 4.5, '#ffb03a')}`,
  // Feuer-Wyvern: ausgebreitete Schwingen, Flammen
  glutschwinge: `
    <g class="p-wing"><path d="M98 110 Q60 40 10 50 Q36 70 30 96 Q52 92 60 112 Q74 104 98 120Z" fill="#9a2a1a"/><path d="M30 96 l-10 4 M60 112 l-6 8" stroke="#6a1a10" stroke-width="3"/></g>
    <g class="p-wing p-wing-r"><path d="M102 110 Q140 40 190 50 Q164 70 170 96 Q148 92 140 112 Q126 104 102 120Z" fill="#9a2a1a"/></g>
    <g class="p-breath">
      <path d="M80 170 Q76 130 92 112 Q100 104 108 112 Q124 130 120 170Z" fill="#c4442a"/>
      <path d="M92 116 Q96 80 104 68 Q114 60 124 66 Q130 74 120 84 Q110 92 108 116Z" fill="#d4562e"/>
      <path d="M118 66 l12 -10 l-2 12 M110 66 l2 -14 l6 12" fill="#f0c060"/>
      <path d="M86 140 Q100 150 114 140 Q100 160 86 140Z" fill="#f0a040"/>
    </g>
    <g class="p-glow"><path d="M126 76 Q150 70 164 84 Q150 82 146 92 Q140 80 126 80Z" fill="#ffb03a"/><path d="M140 78 Q156 80 160 88" stroke="#fff3a0" stroke-width="2" fill="none"/></g>
    ${eye(118, 72, 4, '#fff060')}`,
  // Ältester Sturmdrache: geschwungener Leib, Hörner, Blitz
  himmelsfuerst: `
    <g class="p-breath">
      <path d="M20 160 Q40 120 80 140 Q120 160 130 120 Q138 90 110 80" stroke="#4a5aa8" stroke-width="26" fill="none" stroke-linecap="round"/>
      <path d="M20 160 Q40 120 80 140 Q120 160 130 120 Q138 90 110 80" stroke="#7d8ee0" stroke-width="8" fill="none" stroke-linecap="round" stroke-dasharray="2 10"/>
      <path d="M96 84 Q104 50 140 46 Q172 46 178 66 Q178 84 154 88 L120 96 Q102 98 96 84Z" fill="#5868b8"/>
      <path d="M130 50 Q120 24 100 18 Q122 30 124 52 M150 46 Q156 20 176 12 Q160 28 158 48" stroke="#e6dccb" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M160 74 L182 76 L176 82 L160 82Z" fill="#fff"/>
      <path d="M140 92 Q150 110 136 124 M156 88 Q170 104 160 118" stroke="#9aa8f0" stroke-width="3" fill="none"/>
    </g>
    <g class="p-glow"><path d="M60 40 l-12 28 h12 l-10 26 l26 -34 h-12 l10 -20Z" fill="#ffe066"/></g>
    ${eye(150, 64, 5, '#9ff0ff')}`,
};

// Endgame-Monster
Object.assign(BODIES, {
  // Schattenbestie: geschmeidige Raubkatze, violette Augen, Schattenschwaden
  nachtreisser: `
    <g class="p-glow" opacity=".5"><path d="M10 150 Q40 120 30 90 M190 140 Q160 120 176 88" stroke="#7a4aa8" stroke-width="10" fill="none" stroke-linecap="round"/></g>
    <g class="p-breath">
      <path d="M30 150 Q34 118 70 112 Q110 104 140 112 Q170 120 172 146 Q170 164 140 166 L70 166 Q34 166 30 150Z" fill="#241a30"/>
      <path d="M140 112 Q150 80 176 82 Q196 86 192 108 Q188 124 168 126 Q150 126 140 112Z" fill="#2c2038"/>
      <path d="M160 84 l4 -14 l8 12 M180 86 l8 -12 l2 14" fill="#2c2038"/>
      <path d="M176 112 l6 6 l4 -6 M168 114 l4 8 l4 -8" stroke="#eee" stroke-width="2" fill="none"/>
      <path d="M30 150 Q8 140 14 112" stroke="#241a30" stroke-width="9" fill="none" stroke-linecap="round"/>
      ${[[60, 128], [90, 122], [118, 128], [76, 146], [106, 146]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#3a2a4a"/>`).join('')}
      <path d="M58 164 v14 h12 v-14 M130 164 v14 h12 v-14" fill="#1a1222"/>
    </g>${eye(168, 100, 4.5, '#c88aff')}${eye(184, 100, 4, '#c88aff')}`,
  // Höhlenwyrm: gewundener Kristallleib, Kristallzacken, Maul
  kristallwurm: `
    <g class="p-breath">
      <path d="M20 170 Q30 120 80 130 Q130 140 130 100 Q130 70 100 60" stroke="#5a8ab8" stroke-width="34" fill="none" stroke-linecap="round"/>
      <path d="M20 170 Q30 120 80 130 Q130 140 130 100 Q130 70 100 60" stroke="#9fd0f0" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="4 14"/>
      <g class="p-glint">${[[46, 128], [80, 116], [116, 124], [138, 92], [124, 66]].map(([x, y]) => `<path d="M${x} ${y} l6 -18 l6 18Z" fill="#c8ecff" opacity=".9"/>`).join('')}</g>
      <circle cx="96" cy="56" r="24" fill="#4a7aa8"/>
      <path d="M78 64 Q96 86 114 64 Q96 74 78 64Z" fill="#1a2a3a"/>
      <path d="M82 66 l4 8 l4 -8 l4 8 l4 -8 l4 8 l4 -8" stroke="#fff" stroke-width="2" fill="none"/>
    </g>
    <g class="p-glow"><circle cx="96" cy="56" r="30" fill="none" stroke="#bfe6ff" stroke-width="2" opacity=".6"/></g>
    ${eye(88, 48, 4.5, '#e0f6ff')}${eye(106, 48, 4.5, '#e0f6ff')}`,
  // Der Uralte: riesiger Langhals-Saurier mit Donnerhörnern
  urherrscher: `
    <g class="p-breath">
      <path d="M20 160 Q24 120 70 112 Q120 104 150 120 Q176 136 172 160 Q168 176 130 176 L60 176 Q22 176 20 160Z" fill="#6a4a2a"/>
      <path d="M140 118 Q150 70 140 40 Q136 22 150 18 Q170 16 176 30 Q182 46 166 52 Q158 80 160 120Z" fill="#7a5632"/>
      <path d="M154 22 Q148 4 136 2 M166 20 Q172 2 186 0" stroke="#ffe066" stroke-width="5" fill="none" stroke-linecap="round"/>
      ${[[50, 112], [74, 106], [98, 104], [122, 108]].map(([x, y]) => `<path d="M${x} ${y} l8 -14 l8 14Z" fill="#8a6a3a"/>`).join('')}
      <path d="M20 160 Q2 150 6 126" stroke="#6a4a2a" stroke-width="12" fill="none" stroke-linecap="round"/>
      <path d="M44 174 v14 h18 v-14 M128 174 v14 h18 v-14" fill="#4a321c"/>
    </g>
    <g class="p-glow"><path d="M30 60 l-8 18 h8 l-6 16 l18 -22 h-8 l6 -12Z" fill="#ffe066"/></g>
    ${eye(166, 30, 4, '#ffd23a')}`,
  // Magmawyrm: Schlangenleib aus Lava, glühende Risse, Kopf mit Hörnern über einem Lavasee
  magmawyrm: `
    <g class="p-glow"><ellipse cx="100" cy="176" rx="86" ry="14" fill="#ff7a1a" opacity=".55"/></g>
    <g class="p-breath">
      <path d="M24 170 Q20 130 56 128 Q92 126 92 100 Q92 70 122 64 Q150 58 160 40" stroke="#5a1e0e" stroke-width="30" fill="none" stroke-linecap="round"/>
      <path d="M24 170 Q20 130 56 128 Q92 126 92 100 Q92 70 122 64 Q150 58 160 40" stroke="#ff8a2a" stroke-width="4" fill="none" stroke-dasharray="6 14" opacity=".9"/>
      <path d="M146 26 Q164 14 184 22 Q196 30 190 46 Q182 58 162 56 Q146 52 142 40 Q140 32 146 26Z" fill="#6a2410"/>
      <path d="M156 22 Q150 6 138 4 M176 18 Q182 4 196 6" stroke="#2a0e06" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M170 50 l4 6 l4 -6 M182 46 l4 6 l3 -7" stroke="#ffe0a0" stroke-width="2" fill="none"/>
    </g>
    <g class="p-glow"><circle cx="40" cy="160" r="5" fill="#ffb03a"/><circle cx="150" cy="168" r="4" fill="#ffb03a"/><circle cx="96" cy="172" r="3" fill="#ffd36a"/></g>
    ${eye(172, 34, 4.5, '#ffd23a')}`,
  // Frostbehemoth: riesiger Eisbär mit Raureif-Fell und Eiszapfen auf dem Rücken
  frostbehemoth: `
    <g class="p-glint">${[[40, 20], [150, 30], [96, 12], [176, 70]].map(([x, y]) => `<path d="M${x} ${y} l3 -6 l3 6 l-3 6z" fill="#e8f6ff"/>`).join('')}</g>
    <g class="p-breath">
      <path d="M22 168 Q18 116 64 104 Q104 94 140 104 Q178 116 176 160 Q174 180 140 180 L56 180 Q24 180 22 168Z" fill="#e6eef6"/>
      ${[[60, 102], [84, 96], [108, 96], [132, 100]].map(([x, y]) => `<path d="M${x} ${y} l7 -18 l7 18Z" fill="#9ad0f0"/>`).join('')}
      <path d="M128 108 Q132 70 160 66 Q188 64 192 90 Q194 112 172 120 Q148 126 128 108Z" fill="#f2f6fa"/>
      <circle cx="146" cy="70" r="8" fill="#e6eef6"/><circle cx="182" cy="70" r="7" fill="#e6eef6"/>
      <ellipse cx="184" cy="100" rx="9" ry="7" fill="#2a3442"/>
      <path d="M170 112 l4 7 l4 -7 M180 112 l4 7 l4 -7" stroke="#fff" stroke-width="2" fill="none"/>
      <path d="M48 178 v12 h22 v-12 M128 178 v12 h22 v-12" fill="#c8d6e4"/>
    </g>
    <g class="p-glow"><path d="M20 140 Q6 120 18 100 M184 150 Q196 132 186 116" stroke="#bfe6ff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/></g>
    ${eye(160, 86, 4, '#5ac8ff')}${eye(176, 86, 3.5, '#5ac8ff')}`,
});

const BACK = {
  nachtreisser: ['#4a3a6a', '#0e0816'], kristallwurm: ['#7ab0e0', '#142438'], urherrscher: ['#b08050', '#2a1a0a'], magmawyrm: ['#e05a1a', '#2a0804'], frostbehemoth: ['#9ad4f4', '#14283e'],
  dornenhauer: ['#4f7a3a', '#22351a'], schnappechse: ['#d39a5a', '#6a3a1a'], sumpfschlund: ['#5f7a6a', '#1e2c26'],
  klingenkralle: ['#9a7a5a', '#3a2a1e'], frostmaehne: ['#a9d4ee', '#2a4a6a'], felskoloss: ['#8a7a8a', '#2e2834'],
  glutschwinge: ['#e0603a', '#3a0e08'], himmelsfuerst: ['#8a9ae0', '#1a2050'],
};

// SVG-Text eines Porträts; veteran = violetter Schimmer.
export function portraitSvg(id, { veteran = false } = {}) {
  const body = BODIES[id];
  if (!body) return null;
  const [a, b] = BACK[id] || ['#6a5a4a', '#2a1e14'];
  const master = veteran === 'master';
  const alpha = veteran === 'alpha';
  return `<svg class="portrait ${veteran ? 'vet' : ''} ${master ? 'master' : ''} ${alpha ? 'alpha' : ''}" viewBox="0 0 200 200" aria-label="${MONSTERS[id]?.name || ''}">
    <defs><radialGradient id="pb-${id}" cx=".5" cy=".42" r=".65"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs>
    <rect width="200" height="200" rx="28" fill="url(#pb-${id})"/>
    <ellipse cx="100" cy="184" rx="80" ry="10" fill="#000" opacity=".25"/>
    ${body}
    ${veteran ? `<rect width="200" height="200" rx="28" fill="none" stroke="${alpha ? '#ff7a4a' : master ? '#ffcf5a' : '#c88aff'}" stroke-width="${master ? 8 : 6}" opacity=".9"/>` : ''}
  </svg>`;
}

// Als DOM-Element (Porträt oder Emoji als Ersatz).
export function portraitEl(id, opts = {}) {
  const el = document.createElement('div');
  el.className = `portrait-wrap ${opts.cls || ''}`;
  const svg = portraitSvg(id, opts);
  if (svg) el.innerHTML = svg;
  else { el.textContent = MONSTERS[id]?.icon || '❔'; el.classList.add('emoji'); }
  return el;
}
