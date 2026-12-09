// 2,5D-Tiefeneffekt: Die Ebenen der Dorf-Oberfläche (village.js) verschieben sich unterschiedlich stark.
// Eingaben: Scrollen (hintere Ebenen bleiben zurück), Wischen/Ziehen über den Himmel, Maus (Desktop)
// und optional das Neigen des iPhones. Auch der Fels hinter den Räumen scrollt langsamer.
// Rein optisch. Transformationen werden direkt je Ebene gesetzt (robuster in Safari als CSS-Variablen-Rechnungen).
import { settings } from './settings.js';

const AMP_X = 34;   // px seitlich bei voller Auslenkung (Ebene mit --k = 1); Ebenen sind 10 % je Seite breiter
const AMP_Y = 10;   // px senkrecht beim Neigen/Wischen
const S = { tx: 0, ty: 0, x: 0, y: 0, raf: 0, surface: null, village: null, layers: [], tilt: null, base: null, rock: null, lastKey: '' };
const clamp = (v) => Math.max(-1, Math.min(1, v));
const systemReduced = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const reduced = () => !settings.motion || !settings.depth || systemReduced();

// Warum der Effekt gerade (nicht) läuft – für die Anzeige im Menü.
export function parallaxStatus() {
  if (!settings.depth) return 'aus';
  if (!settings.motion) return 'aus, weil „Animationen“ aus sind';
  if (systemReduced()) return 'aus, weil am iPhone „Bewegung reduzieren“ an ist (Einstellungen → Bedienungshilfen → Bewegung)';
  return S.tilt ? 'aktiv · Neigen an' : 'aktiv';
}

function apply() {
  const { village } = S;
  if (!S.surface) return;
  const off = reduced();
  const scroll = off ? 0 : Math.min(village.scrollTop, S.surface.offsetHeight + 40);
  const x = off ? 0 : S.x;
  const y = off ? 0 : S.y;
  const key = `${scroll.toFixed(1)}|${x.toFixed(3)}|${y.toFixed(3)}`;
  if (key !== S.lastKey) {
    S.lastKey = key;
    for (const l of S.layers) {
      l.el.style.transform = `translate3d(${(x * l.k * AMP_X).toFixed(2)}px, ${(scroll * l.sy + y * l.k * AMP_Y).toFixed(2)}px, 0)`;
    }
  }
  // Fels-Hintergrund steht relativ zum Kasten still (background-attachment: scroll);
  // mit 65 % mitschieben → läuft langsamer als die Räume, wirkt also weiter hinten.
  const rock = off ? 0 : -village.scrollTop * 0.65;
  if (rock !== S.rock) {
    S.rock = rock;
    village.style.backgroundPosition = `0 ${rock.toFixed(1)}px`;
  }
}

// Weich nachziehen; läuft nur, solange sich etwas bewegt.
function frame() {
  S.raf = 0;
  S.x += (S.tx - S.x) * 0.16;
  S.y += (S.ty - S.y) * 0.16;
  if (Math.abs(S.tx - S.x) < 0.002) S.x = S.tx;
  if (Math.abs(S.ty - S.y) < 0.002) S.y = S.ty;
  apply();
  if (S.x !== S.tx || S.y !== S.ty) schedule();
}
function schedule() {
  if (S.raf) return;
  S.raf = window.requestAnimationFrame ? requestAnimationFrame(frame) : setTimeout(frame, 16);
}
const setTarget = (x, y) => { S.tx = clamp(x); S.ty = clamp(y); schedule(); };

export function initParallax(surface, village) {
  S.surface = surface;
  S.village = village;
  S.layers = [...surface.querySelectorAll('.lay')].map((el) => ({
    el, k: Number(el.style.getPropertyValue('--k')) || 0, sy: Number(el.style.getPropertyValue('--sy')) || 0,
  }));
  village.addEventListener('scroll', apply, { passive: true });

  // Wischen über den Himmel: Ebenen folgen dem Finger, beim Loslassen federn sie zurück.
  let start = null;
  surface.addEventListener('touchstart', (e) => { start = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
  surface.addEventListener('touchmove', (e) => {
    if (!start || S.tilt) return;
    const w = surface.offsetWidth || 1;
    setTarget((e.touches[0].clientX - start.x) / (w * 0.35), (e.touches[0].clientY - start.y) / 140);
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

  // Neigen: iOS vergisst die Erlaubnis beim Schließen der App und fragt nur nach einem Tipp neu –
  // deshalb beim ersten Tipp nach dem Start erneut anfragen.
  if (settings.tilt) {
    const DOE = window.DeviceOrientationEvent;
    if (DOE && typeof DOE.requestPermission === 'function') {
      const once = () => { document.removeEventListener('touchend', once); document.removeEventListener('click', once); if (settings.tilt) enableTilt(true); };
      document.addEventListener('touchend', once, { passive: true });
      document.addEventListener('click', once);
    } else enableTilt(false);
  }
  apply();
}

function onOrient(e) {
  if (e.gamma == null) return;
  if (S.base == null) S.base = e.beta; // Haltung beim Einschalten = Ruhelage
  setTarget(e.gamma / 20, (e.beta - S.base) / 20);
}

// Neigen: Auf iOS muss der Zugriff in einem Tipp erlaubt werden (askPermission = true).
export async function enableTilt(askPermission = true) {
  const DOE = window.DeviceOrientationEvent;
  if (!DOE) return { ok: false, reason: 'Dieses Gerät meldet keine Neigung.' };
  if (askPermission && typeof DOE.requestPermission === 'function') {
    try {
      if (await DOE.requestPermission() !== 'granted') return { ok: false, reason: 'Zugriff auf Bewegung & Ausrichtung wurde nicht erlaubt.' };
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
export function refreshParallax() { S.lastKey = ''; S.rock = null; if (!S.tilt) setTarget(0, 0); apply(); }
