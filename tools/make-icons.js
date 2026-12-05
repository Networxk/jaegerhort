// Erzeugt die App-Icons (PNG) ohne externe Pakete: node tools/make-icons.js
// Motiv: drei glühende Krallenspuren vor dunklem Fels.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const outDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'icons');
fs.mkdirSync(outDir, { recursive: true });

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, pixel) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b] = pixel(x / size, y / size, size);
      const i = y * (size * 4 + 1) + 1 + x * 4;
      raw[i] = r; raw[i + 1] = g; raw[i + 2] = b; raw[i + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}

const mix = (a, b, t) => a + (b - a) * t;
const smooth = (e0, e1, x) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

// Drei Krallenspuren als sich verjüngende Striche (Koordinaten 0–1).
const SLASHES = [
  [[0.30, 0.18], [0.16, 0.80]],
  [[0.52, 0.14], [0.38, 0.84]],
  [[0.74, 0.18], [0.60, 0.80]],
];

function pixel(x, y, size) {
  // Hintergrund: warmer, dunkler Verlauf mit Vignette
  const d = Math.hypot(x - 0.5, y - 0.45);
  let r = mix(70, 22, d * 1.6), g = mix(38, 13, d * 1.6), b = mix(24, 9, d * 1.6);
  // Felskante unten
  if (y > 0.86 + Math.sin(x * 18) * 0.012) { r = 40; g = 27; b = 20; }

  let glow = 0, core = 0;
  const px = 1.2 / size;
  for (const [[ax, ay], [bx, by]] of SLASHES) {
    const vx = bx - ax, vy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy)));
    const dist = Math.hypot(x - (ax + vx * t), y - (ay + vy * t));
    const w = 0.055 * Math.pow(Math.sin(Math.PI * t), 0.8);
    core = Math.max(core, 1 - smooth(w - px, w + px, dist));
    glow = Math.max(glow, Math.exp(-Math.pow(dist / 0.09, 2)) * Math.sin(Math.PI * t));
  }
  r = mix(r, 255, glow * 0.45); g = mix(g, 120, glow * 0.45); b = mix(b, 30, glow * 0.45);
  const hot = [mix(255, 255, y), mix(214, 120, y), mix(120, 40, y)];
  r = mix(r, hot[0], core); g = mix(g, hot[1], core); b = mix(b, hot[2], core);
  return [Math.round(r), Math.round(g), Math.round(b)];
}

for (const size of [180, 192, 512]) {
  const file = path.join(outDir, `icon-${size}.png`);
  fs.writeFileSync(file, png(size, pixel));
  console.log('geschrieben:', path.relative(process.cwd(), file));
}
