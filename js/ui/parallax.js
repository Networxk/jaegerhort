// 2,5D-Tiefeneffekt: Die Ebenen der Dorf-Oberfläche (village.js) verschieben sich unterschiedlich stark.
// Eingaben: Scrollen (hintere Ebenen bleiben zurück), Wischen/Ziehen über den Himmel, Maus (Desktop)
// und optional das Neigen des iPhones. Auch der Fels hinter den Räumen scrollt langsamer.
// Rein optisch: setzt nur CSS-Variablen (--px, --py, --scroll auf .surface, --rockY auf #village).
import { settings } from './settings.js';

const S = { tx: 0, ty: 0, x: 0, y: 0, scroll: -1, raf: 0, surface: null, village: null, tilt: null, base: null };
const clamp = (v) => Math.max(-1, Math.min(1, v));
const reduced = () => !settings.motion || !settings.depth || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function apply() {
  const { surface, village } = S;
  if (!surface) return;
  surface.style.setProperty('--px', S.x.toFixed(4));
  surface.style.setProperty('--py', S.y.toFixed(4));
  const sc = reduced() ? 0 : Math.min(village.scrollTop, surface.offsetHeight + 40);
  if (sc !== S.scroll) {
    S.scroll = sc;
    surface.style.setProperty('--scroll', sc.toFixed(1));
  }
  // Der Fels-Hintergrund steht relativ zum Kasten still (background-attachment: scroll);
  // mit 65 % mitschieben → er läuft langsamer als die Räume, wirkt also weiter hinten.
  const rock = reduced() ? 0 : -village.scrollTop * 0.65; // ohne Tiefeneffekt: wie bisher stehender Fels
  if (rock !== S.rock) {
    S.rock = rock;
    village.style.setProperty('--rockY', rock.toFixed(1));
  }
}

// Weich nachziehen; läuft nur, solange sich etwas bewegt.
function frame() {
  S.raf = 0;
  const target = reduced() ? [0, 0] : [S.tx, S.ty];
  S.x += (target[0] - S.x) * 0.14;
  S.y += (target[1] - S.y) * 0.14;
  if (Math.abs(target[0] - S.x) < 0.002) S.x = target[0];
  if (Math.abs(target[1] - S.y) < 0.002) S.y = target[1];
  apply();
  if (S.x !== target[0] || S.y !== target[1]) schedule();
}
function schedule() {
  if (S.raf) return;
  // requestAnimationFrame ist im Hintergrund gedrosselt – Zeitgeber als Ersatz
  S.raf = window.requestAnimationFrame ? requestAnimationFrame(frame) : setTimeout(frame, 16);
}
const setTarget = (x, y) => { S.tx = clamp(x); S.ty = clamp(y); schedule(); };

export function initParallax(surface, village) {
  S.surface = surface;
  S.village = village;
  village.addEventListener('scroll', apply, { passive: true }); // setzt nur zwei Variablen – günstig

  // Wischen über den Himmel: Ebenen folgen dem Finger, beim Loslassen federn sie zurück.
  let start = null;
  surface.addEventListener('touchstart', (e) => { start = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
  surface.addEventListener('touchmove', (e) => {
    if (!start || S.tilt) return;
    const w = surface.offsetWidth || 1;
    setTarget((e.touches[0].clientX - start.x) / (w * 0.45), (e.touches[0].clientY - start.y) / 160);
  }, { passive: true });
  const release = () => { start = null; if (!S.tilt) setTarget(0, 0); };
  surface.addEventListener('touchend', release, { passive: true });
  surface.addEventListener('touchcancel', release, { passive: true });

  // Desktop: Maus über dem Himmel
  surface.addEventListener('mousemove', (e) => {
    if (S.tilt) return;
    const r = surface.getBoundingClientRect();
    setTarget(((e.clientX - r.left) / r.width - 0.5) * 2, ((e.clientY - r.top) / r.height - 0.5) * 1.2);
  });
  surface.addEventListener('mouseleave', () => { if (!S.tilt) setTarget(0, 0); });

  if (settings.tilt) enableTilt(false);
  apply();
}

function onOrient(e) {
  if (e.gamma == null) return;
  if (S.base == null) S.base = e.beta; // Haltung beim Einschalten = Ruhelage
  setTarget(e.gamma / 22, (e.beta - S.base) / 22);
}

// Neigen: Auf iOS muss der Zugriff nach einem Tipp erlaubt werden (askPermission = true im Klick).
export async function enableTilt(askPermission = true) {
  const DOE = window.DeviceOrientationEvent;
  if (!DOE) return { ok: false, reason: 'Dieses Gerät meldet keine Neigung.' };
  if (askPermission && typeof DOE.requestPermission === 'function') {
    try {
      if (await DOE.requestPermission() !== 'granted') return { ok: false, reason: 'Zugriff auf die Bewegungssensoren wurde nicht erlaubt.' };
    } catch { return { ok: false, reason: 'Zugriff auf die Bewegungssensoren nicht möglich.' }; }
  }
  if (!S.tilt) { S.tilt = onOrient; S.base = null; window.addEventListener('deviceorientation', onOrient); }
  return { ok: true };
}

export function disableTilt() {
  if (S.tilt) window.removeEventListener('deviceorientation', S.tilt);
  S.tilt = null;
  setTarget(0, 0);
}

// Nach Umschalten der Einstellungen neu anwenden
export function refreshParallax() { S.scroll = -1; S.rock = null;setTarget(S.tilt ? S.tx : 0, S.tilt ? S.ty : 0); apply(); }
