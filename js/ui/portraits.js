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

// Chronik-Urwesen
Object.assign(BODIES, {
  // Sturmwal: gewaltiger Wal zwischen Gewitterwolken, Blitze an der Flosse
  sturmwal: `
    <g class="p-glow" opacity=".7"><path d="M24 30 Q50 10 84 26 Q110 8 140 24 Q170 14 186 34" stroke="#cfd8ea" stroke-width="12" fill="none" stroke-linecap="round"/></g>
    <g class="p-breath">
      <path d="M14 116 Q30 70 96 68 Q160 66 184 100 Q192 116 178 128 Q150 152 92 150 Q40 148 14 116Z" fill="#3a5276"/>
      <path d="M30 124 Q80 150 150 138 Q176 132 182 120 Q160 142 96 146 Q50 146 30 124Z" fill="#c8d6ea"/>
      ${[0, 1, 2, 3, 4].map((i) => `<path d="M${70 + i * 14} 128 Q${76 + i * 14} 140 ${82 + i * 14} 128" stroke="#8aa0bc" stroke-width="2" fill="none"/>`).join('')}
      <path d="M14 116 Q0 96 6 78 Q14 92 26 100 Q16 80 26 64 Q30 88 34 104Z" fill="#2e4464"/>
      <path d="M110 140 Q104 168 84 178 Q112 172 126 146Z" fill="#2e4464"/>
      <path d="M172 112 Q178 116 186 112" stroke="#1a2638" stroke-width="3" fill="none"/>
    </g>
    <g class="p-glint"><path d="M60 40 l-10 22 h10 l-8 20 l22 -28 h-10 l8 -14Z" fill="#ffe066"/><path d="M150 34 l-6 14 h6 l-5 12 l14 -18 h-6 l5 -8Z" fill="#ffe066"/></g>
    ${eye(162, 98, 5, '#9ff0ff')}`,
  // Faulblüte: riesige Giftblume mit Maul im Kelch und Ranken
  faulbluete: `
    <g class="p-glow" opacity=".6">${[[30, 60], [170, 50], [40, 150], [176, 140]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#b4f06a"/>`).join('')}</g>
    <g class="p-breath">
      <path d="M100 190 Q96 150 100 120" stroke="#3e6a2a" stroke-width="14" fill="none"/>
      <path d="M100 170 Q60 150 30 168 M100 160 Q140 140 172 160" stroke="#3e6a2a" stroke-width="8" fill="none" stroke-linecap="round"/>
      ${[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = (i / 7) * Math.PI * 2; const x = 100 + Math.cos(a) * 46; const y = 84 + Math.sin(a) * 40; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="30" ry="20" transform="rotate(${Math.round((a * 180) / Math.PI)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${i % 2 ? '#7a2a6a' : '#94347e'}"/>`; }).join('')}
      <circle cx="100" cy="84" r="34" fill="#4a1640"/>
      <path d="M74 84 Q100 120 126 84 Q100 98 74 84Z" fill="#1a0614"/>
      <path d="M78 86 l4 8 l4 -8 l4 8 l4 -8 l4 8 l4 -8 l4 8 l4 -8 l4 8" stroke="#e8f0c0" stroke-width="2" fill="none"/>
    </g>
    ${eye(88, 70, 4.5, '#c8ff5a')}${eye(112, 70, 4.5, '#c8ff5a')}`,
  // Sonnenphönix: Feuervogel mit ausgebreiteten Schwingen
  phoenix: `
    <g class="p-glow"><circle cx="100" cy="96" r="60" fill="#ffb03a" opacity=".25"/></g>
    <g class="p-breath">
      <path d="M100 100 Q60 60 14 50 Q34 76 30 96 Q50 92 60 104 Q48 116 52 130 Q76 116 100 120Z" fill="#e0501a"/>
      <path d="M100 100 Q140 60 186 50 Q166 76 170 96 Q150 92 140 104 Q152 116 148 130 Q124 116 100 120Z" fill="#e0501a"/>
      <path d="M100 104 Q70 74 34 64 Q56 84 58 100 Q80 96 100 114Z" fill="#ffa02a"/>
      <path d="M100 104 Q130 74 166 64 Q144 84 142 100 Q120 96 100 114Z" fill="#ffa02a"/>
      <ellipse cx="100" cy="112" rx="18" ry="30" fill="#f06a1a"/>
      <path d="M90 136 Q80 170 70 186 M100 140 Q100 172 100 190 M110 136 Q120 170 130 186" stroke="#ffcf4a" stroke-width="6" fill="none" stroke-linecap="round"/>
      <circle cx="100" cy="72" r="14" fill="#f06a1a"/>
      <path d="M92 60 Q96 42 100 52 Q104 38 108 60" fill="#ffe066"/>
      <path d="M100 76 l12 4 l-12 4Z" fill="#ffd23a"/>
    </g>
    ${eye(96, 70, 3.5, '#fff6a0')}`,
  // Eiskraken: Krake aus der Tiefsee, Eiskristalle auf den Fangarmen
  eiskraken: `
    <g class="p-breath">
      ${[[-1, 0], [-0.6, 1], [-0.2, 2], [0.2, 3], [0.6, 4], [1, 5]].map(([d, i]) => `<path d="M${100 + d * 20} 110 Q${100 + d * 60} ${150 + (i % 2) * 10} ${100 + d * 86} ${176 - (i % 2) * 18}" stroke="${i % 2 ? '#4a6a9a' : '#5a7cb0'}" stroke-width="14" fill="none" stroke-linecap="round"/>`).join('')}
      <path d="M58 104 Q52 40 100 32 Q148 40 142 104 Q130 124 100 124 Q70 124 58 104Z" fill="#5a7cb0"/>
      ${[[76, 60], [100, 48], [122, 62], [88, 84], [114, 86]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#7a9ccc"/>`).join('')}
    </g>
    <g class="p-glint">${[[30, 160], [172, 150], [60, 176], [140, 176]].map(([x, y]) => `<path d="M${x} ${y} l4 -10 l4 10 l-4 10z" fill="#dff4ff"/>`).join('')}</g>
    ${eye(86, 100, 6, '#9ff0ff')}${eye(114, 100, 6, '#9ff0ff')}`,
  // Leerenfresser: schwebendes Auge in einem Riss aus Nichts
  leerenfresser: `
    <g class="p-glow"><ellipse cx="100" cy="96" rx="80" ry="70" fill="none" stroke="#8a4aff" stroke-width="3" opacity=".5"/></g>
    <g class="p-breath">
      <path d="M100 20 Q150 50 160 96 Q150 146 100 176 Q50 146 40 96 Q50 50 100 20Z" fill="#120a1e"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i / 8) * Math.PI * 2; return `<path d="M${(100 + Math.cos(a) * 54).toFixed(1)} ${(96 + Math.sin(a) * 66).toFixed(1)} Q${(100 + Math.cos(a + 0.3) * 80).toFixed(1)} ${(96 + Math.sin(a + 0.3) * 90).toFixed(1)} ${(100 + Math.cos(a + 0.5) * 92).toFixed(1)} ${(96 + Math.sin(a + 0.5) * 86).toFixed(1)}" stroke="#2a1a40" stroke-width="6" fill="none" stroke-linecap="round"/>`; }).join('')}
      <ellipse cx="100" cy="96" rx="40" ry="28" fill="#e8e0f8"/>
      <circle cx="100" cy="96" r="20" fill="#7a2aff"/>
      <ellipse cx="100" cy="96" rx="5" ry="18" fill="#08040e"/>
    </g>
    <g class="p-glint"><circle cx="92" cy="88" r="4" fill="#fff"/></g>`,
  // Weltenbrecher: Koloss aus Stein und Sternen, glühende Risse
  weltenbrecher: `
    <g class="p-glint">${[[24, 24], [60, 14], [150, 18], [180, 50], [16, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.5" fill="#fff"/>`).join('')}</g>
    <g class="p-breath">
      <path d="M40 186 L50 120 Q46 80 70 64 L130 64 Q154 80 150 120 L160 186Z" fill="#3a3248"/>
      <path d="M50 120 Q24 120 16 150 Q14 170 30 176 L44 150Z M150 120 Q176 120 184 150 Q186 170 170 176 L156 150Z" fill="#2e2840"/>
      <path d="M70 64 Q72 30 100 26 Q128 30 130 64Z" fill="#463c58"/>
      <path d="M74 36 L58 12 L84 30 M126 36 L142 12 L116 30" fill="#463c58"/>
      <path d="M72 90 l20 18 l-6 22 l24 20 M130 84 l-14 26 l18 16" stroke="#ff9a3a" stroke-width="4" fill="none" stroke-linecap="round"/>
      <circle cx="100" cy="112" r="12" fill="#ffcf5a"/>
    </g>
    <g class="p-glow"><circle cx="100" cy="112" r="20" fill="#ffcf5a" opacity=".35"/></g>
    ${eye(88, 46, 4.5, '#ff7a3a')}${eye(112, 46, 4.5, '#ff7a3a')}`,
});

// ── Die Wilde Jagd (v0.25) ──
Object.assign(BODIES, {
  // Funkenfalter: riesige Flügel mit Augenflecken, Funkenstaub
  funkenfalter: `
    <g class="p-wing"><path d="M100 96 Q60 30 18 44 Q8 80 40 100 Q14 120 30 150 Q66 156 100 112Z" fill="#5a4a9a"/><circle cx="48" cy="76" r="12" fill="#ffd84a" opacity=".85"/><circle cx="48" cy="76" r="5" fill="#2a1a4a"/><circle cx="46" cy="132" r="8" fill="#9ad4ff" opacity=".8"/></g>
    <g class="p-wing p-wing-r"><path d="M100 96 Q140 30 182 44 Q192 80 160 100 Q186 120 170 150 Q134 156 100 112Z" fill="#5a4a9a"/><circle cx="152" cy="76" r="12" fill="#ffd84a" opacity=".85"/><circle cx="152" cy="76" r="5" fill="#2a1a4a"/><circle cx="154" cy="132" r="8" fill="#9ad4ff" opacity=".8"/></g>
    <g class="p-breath"><ellipse cx="100" cy="112" rx="12" ry="40" fill="#3a2a5a"/><circle cx="100" cy="70" r="13" fill="#3a2a5a"/>
      <path d="M94 60 Q80 36 70 34 M106 60 Q120 36 130 34" stroke="#c8b8f0" stroke-width="3" fill="none" stroke-linecap="round"/></g>
    <g class="p-glint">${[[30, 40], [170, 60], [60, 172], [150, 172], [100, 26]].map(([x, y]) => `<path d="M${x} ${y} l3 -8 l3 8 l-3 8z" fill="#ffe86a"/>`).join('')}</g>
    ${eye(94, 68, 3.5, '#ffe86a')}${eye(106, 68, 3.5, '#ffe86a')}`,
  // Riffbrecher: Krebs mit Eispanzer, zwei Scheren, Stielaugen
  riffbrecher: `
    <g class="p-breath">
      <path d="M36 158 l-16 16 M50 164 l-10 18 M150 164 l10 18 M164 158 l16 16" stroke="#a04a2a" stroke-width="7" stroke-linecap="round"/>
      <path d="M60 116 Q40 76 28 66 Q16 62 18 78 Q22 94 46 110" fill="#a04a2a"/>
      <path d="M28 66 Q8 44 24 30 Q42 26 44 46Z" fill="#e07a4a"/><path d="M28 66 Q14 70 10 56" stroke="#5a1a0a" stroke-width="3" fill="none"/>
      <path d="M140 116 Q160 76 172 66 Q184 62 182 78 Q178 94 154 110" fill="#a04a2a"/>
      <path d="M172 66 Q192 44 176 30 Q158 26 156 46Z" fill="#e07a4a"/><path d="M172 66 Q186 70 190 56" stroke="#5a1a0a" stroke-width="3" fill="none"/>
      <ellipse cx="100" cy="134" rx="66" ry="40" fill="#c05a30"/>
      <path d="M44 124 Q100 86 156 124" stroke="#ffb080" stroke-width="6" fill="none"/>
      <path d="M88 112 v-12 M112 112 v-12" stroke="#a04a2a" stroke-width="4"/>
    </g>
    <g class="p-glint">${[[70, 124], [100, 110], [130, 124], [100, 140]].map(([x, y]) => `<path d="M${x} ${y} l4 -9 l4 9 l-4 9z" fill="#ffd08a"/>`).join('')}</g>
    ${eye(88, 98, 5, '#ffe08a')}${eye(112, 98, 5, '#ffe08a')}`,
  // Gebeinmammut: Knochen, Rippen, Stoßzähne, blaues Seelenlicht
  knochenmammut: `
    <g class="p-breath">
      <path d="M30 150 Q26 90 80 76 Q130 66 160 96 Q176 112 170 150 L150 150 L150 176 L134 176 L132 152 L70 152 L68 176 L52 176 L50 150Z" fill="#c8c0b0"/>
      <path d="M64 100 v40 M80 94 v48 M96 90 v52 M112 90 v52 M128 94 v46" stroke="#6a6050" stroke-width="5" stroke-linecap="round"/>
      <path d="M152 100 Q180 96 182 124 Q184 150 170 168" stroke="#bab2a2" stroke-width="14" fill="none" stroke-linecap="round"/>
      <path d="M158 120 Q198 130 190 162 Q184 174 172 168" stroke="#f0ead8" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M148 124 Q174 142 164 168" stroke="#f0ead8" stroke-width="5" fill="none" stroke-linecap="round"/>
    </g>
    <g class="p-glow"><circle cx="150" cy="104" r="11" fill="#7ad0ff" opacity=".45"/><circle cx="96" cy="118" r="16" fill="#7ad0ff" opacity=".2"/></g>
    ${eye(150, 104, 4.5, '#9ae4ff')}`,
  // Blutmondtiger: Tigerkopf vor rotem Mond
  blutmondtiger: `
    <g class="p-glow"><circle cx="152" cy="42" r="24" fill="#ff3a3a" opacity=".6"/></g>
    <g class="p-breath">
      <path d="M44 92 L56 50 L82 76 Q100 68 118 76 L144 50 L156 92 Q170 132 140 162 Q120 180 100 180 Q80 180 60 162 Q30 132 44 92Z" fill="#e07a2a"/>
      <path d="M58 56 L64 70 L76 74Z M142 56 L136 70 L124 74Z" fill="#f6e6d0"/>
      <path d="M68 150 Q100 178 132 150 Q122 170 100 172 Q78 170 68 150Z" fill="#f6e6d0"/>
      <path d="M58 100 l18 6 M54 118 l18 2 M62 136 l14 -2 M142 100 l-18 6 M146 118 l-18 2 M138 136 l-14 -2 M100 76 v14 M90 80 l4 10 M110 80 l-4 10" stroke="#2a1408" stroke-width="5" stroke-linecap="round"/>
      <path d="M92 138 L100 146 L108 138Z" fill="#3a1a10"/>
      <path d="M90 156 l4 12 l4 -12 M102 156 l4 12 l4 -12" fill="#fff"/>
    </g>${eye(80, 118, 6, '#ffcf3a')}${eye(120, 118, 6, '#ffcf3a')}`,
  // Sturmadler: ausgebreitete Schwingen, weißer Kopf, Blitze
  sturmadler: `
    <g class="p-wing"><path d="M96 104 Q50 50 8 66 Q30 80 24 96 Q44 94 48 108 Q64 104 96 120Z" fill="#5a4a3a"/><path d="M24 96 l-8 6 M48 108 l-6 8" stroke="#3a2a1a" stroke-width="3"/></g>
    <g class="p-wing p-wing-r"><path d="M104 104 Q150 50 192 66 Q170 80 176 96 Q156 94 152 108 Q136 104 104 120Z" fill="#5a4a3a"/><path d="M176 96 l8 6 M152 108 l6 8" stroke="#3a2a1a" stroke-width="3"/></g>
    <g class="p-breath">
      <ellipse cx="100" cy="126" rx="24" ry="38" fill="#6a5a46"/>
      <path d="M86 150 l14 22 l14 -22" fill="#7a6a54"/>
      <circle cx="100" cy="80" r="20" fill="#f4f0e6"/>
      <path d="M106 80 Q128 82 122 100 Q116 94 106 92Z" fill="#f0b83a"/>
      <path d="M88 160 l-6 18 M112 160 l6 18" stroke="#f0b83a" stroke-width="5" stroke-linecap="round"/>
    </g>
    <g class="p-glint"><path d="M150 18 l-10 22 h10 l-8 20" stroke="#ffe86a" stroke-width="4" fill="none" stroke-linejoin="round"/><path d="M42 22 l-8 18 h8 l-6 16" stroke="#ffe86a" stroke-width="3" fill="none" stroke-linejoin="round"/></g>
    ${eye(96, 76, 4, '#ffcf3a')}`,
  // Moosriese: Schildkröte, deren Panzer ein bewaldeter Hügel ist
  moosriese: `
    <g class="p-breath">
      <path d="M44 156 v18 h18 v-18 M138 156 v18 h18 v-18" fill="#5a6a40"/>
      <path d="M20 160 Q30 80 100 70 Q170 80 180 160Z" fill="#4a6a3a"/>
      <path d="M40 152 Q50 102 100 94 Q150 102 160 152Z" fill="#5a7a40"/>
      <path d="M70 122 l14 -10 l14 10 v16 l-14 10 l-14 -10Z M102 122 l14 -10 l14 10 v16 l-14 10 l-14 -10Z" fill="#6a8a48" stroke="#3a5228" stroke-width="2"/>
      <path d="M58 84 l8 -22 l8 22Z M128 80 l8 -24 l8 24Z M96 70 l6 -18 l6 18Z" fill="#2e5a26"/>
      <path d="M160 140 Q186 130 194 150 Q192 166 172 166 Q156 164 156 152Z" fill="#7a8a5a"/>
    </g>
    <g class="p-glow"><circle cx="100" cy="130" r="12" fill="#7aff7a" opacity=".3"/></g>
    ${eye(180, 146, 4, '#c8ff6a')}`,
  // Schlundhai: Hai mit aufgerissenem Maul zwischen Wolken
  schlundhai: `
    <g class="p-breath">
      <path d="M14 110 L0 82 L10 110 L0 138Z" fill="#5a7a98"/>
      <path d="M90 82 L110 38 L126 84Z" fill="#5a7a98"/>
      <path d="M14 110 Q60 70 130 80 Q176 86 194 110 Q176 132 130 138 Q60 146 14 110Z" fill="#6a8aa8"/>
      <path d="M30 116 Q80 140 150 130 Q120 146 70 140Z" fill="#dfeaf2"/>
      <path d="M92 130 L80 162 L110 136Z" fill="#5a7a98"/>
      <path d="M150 112 Q172 118 190 110 Q178 130 150 124Z" fill="#7a1a2a"/>
      <path d="M154 113 l3 5 l3 -5 l3 5 l3 -5 l3 5 l3 -5 l3 5 l3 -5 M156 123 l3 -5 l3 5 l3 -5 l3 5 l3 -5 l3 5" stroke="#fff" stroke-width="1.6" fill="none"/>
      <path d="M126 96 q-4 12 0 24 M118 96 q-4 12 0 24" stroke="#4a6a88" stroke-width="2" fill="none"/>
    </g>
    <g class="p-glint"><ellipse cx="40" cy="170" rx="26" ry="8" fill="#e8eef6" opacity=".5"/><ellipse cx="160" cy="34" rx="22" ry="7" fill="#e8eef6" opacity=".5"/></g>
    ${eye(160, 98, 4, '#ff4a4a')}`,
  // Schattenweberin: Spinne im Netz, viele Augen
  schattenweberin: `
    <g opacity=".35"><path d="M100 0 V200 M0 100 H200 M14 14 L186 186 M186 14 L14 186" stroke="#cfc8e8" stroke-width="1"/><circle cx="100" cy="100" r="42" fill="none" stroke="#cfc8e8"/><circle cx="100" cy="100" r="72" fill="none" stroke="#cfc8e8"/></g>
    <g class="p-breath">
      ${[-1, 1].map((sd) => [0, 1, 2, 3].map((i) => { const y = 96 + i * 14; return `<path d="M${100 + sd * 18} ${y} Q${100 + sd * (60 + i * 6)} ${y - 40 + i * 10} ${100 + sd * (86 + i * 4)} ${y + 30 + i * 8}" stroke="#5a4280" stroke-width="6" fill="none" stroke-linecap="round"/>`; }).join('')).join('')}
      <ellipse cx="100" cy="140" rx="34" ry="38" fill="#4a3468"/>
      <path d="M100 118 l10 16 l-10 16 l-10 -16Z" fill="#8a2aff" opacity=".85"/>
      <ellipse cx="100" cy="94" rx="22" ry="18" fill="#5a4478"/>
      <path d="M92 108 q-2 10 4 12 M108 108 q2 10 -4 12" stroke="#c8f04a" stroke-width="3" fill="none" stroke-linecap="round"/>
    </g>
    ${eye(92, 90, 3.5, '#c8f04a')}${eye(108, 90, 3.5, '#c8f04a')}${eye(86, 82, 2.5, '#c8f04a')}${eye(114, 82, 2.5, '#c8f04a')}${eye(97, 80, 2, '#c8f04a')}${eye(103, 80, 2, '#c8f04a')}`,
});

const BACK = {
  funkenfalter: ['#6a5ab0', '#120a26'], riffbrecher: ['#c06a3a', '#2a0e06'], knochenmammut: ['#7a8a9a', '#141a22'], blutmondtiger: ['#a02a1a', '#1a0606'],
  sturmadler: ['#8a9ac8', '#1a1e36'], moosriese: ['#6a8a4a', '#16200e'], schlundhai: ['#7a9ac0', '#0e1a2a'], schattenweberin: ['#4a2a6a', '#06020c'],
  sturmwal: ['#6a80a8', '#141c2e'], faulbluete: ['#6a8a3a', '#1a1426'], phoenix: ['#ffb04a', '#4a0e06'],
  eiskraken: ['#4a7ab0', '#081428'], leerenfresser: ['#3a1a5a', '#04020a'], weltenbrecher: ['#6a4a7a', '#0a0612'],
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
  const legend = veteran === 'legend'; // ★★★: schillernder Rahmen
  const stroke = legend ? `url(#lf-${id})` : alpha ? '#ff7a4a' : master ? '#ffcf5a' : '#c88aff';
  return `<svg class="portrait ${veteran ? 'vet' : ''} ${master ? 'master' : ''} ${alpha ? 'alpha' : ''} ${legend ? 'legend' : ''}" viewBox="0 0 200 200" aria-label="${MONSTERS[id]?.name || ''}">
    <defs><radialGradient id="pb-${id}" cx=".5" cy=".42" r=".65"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>
    ${legend ? `<linearGradient id="lf-${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe066"/><stop offset=".5" stop-color="#ff6ad5"/><stop offset="1" stop-color="#6ae8ff"/></linearGradient>` : ''}</defs>
    <rect width="200" height="200" rx="28" fill="url(#pb-${id})"/>
    <ellipse cx="100" cy="184" rx="80" ry="10" fill="#000" opacity=".25"/>
    ${body}
    ${veteran ? `<rect width="200" height="200" rx="28" fill="none" stroke="${stroke}" stroke-width="${legend ? 10 : master ? 8 : 6}" opacity=".95"/>` : ''}
  </svg>`;
}

// Nur der Körper, ohne Hintergrund – für die Leinwand der Jagd zum Selbersteuern (ui/fieldart.js)
export const spriteSvg = (id, size = 400) => (BODIES[id]
  ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="${size}" height="${size}">${BODIES[id]}</svg>` : null);

// Als DOM-Element (Porträt oder Emoji als Ersatz).
export function portraitEl(id, opts = {}) {
  const el = document.createElement('div');
  el.className = `portrait-wrap ${opts.cls || ''}`;
  const svg = portraitSvg(id, opts);
  if (svg) el.innerHTML = svg;
  else { el.textContent = MONSTERS[id]?.icon || '❔'; el.classList.add('emoji'); }
  return el;
}
