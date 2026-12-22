// Kleiner Ereignis-Bus: Spiellogik meldet Dinge, die Oberfläche hört zu.
// Ereignisse: 'toast' {text, type}, 'structure' (Dorf neu zeichnen), 'report', 'event', 'incident',
// 'daily', 'reset', 'depart'/'arrive' {avatars} (Trupp zieht los/kehrt heim), 'exploreReport',
// 'companion' (neuer Tierbegleiter), 'incidentWon'

const listeners = {};
let muted = false;

export function on(name, fn) {
  (listeners[name] ||= []).push(fn);
  return () => { listeners[name] = listeners[name].filter((f) => f !== fn); };
}

// Sammel-Aktionen (alles abholen, alle Kisten öffnen …): währenddessen keine Einzelmeldungen, Dialoge und
// Neuzeichnungen. Der Aufrufer meldet danach einmal zusammengefasst (und emit('structure')).
let quiet = 0;
const QUIET = new Set(['toast', 'autoCollect', 'companion', 'levelup', 'structure']);
export function quietly(fn) { quiet += 1; try { return fn(); } finally { quiet -= 1; } }

export function emit(name, data) {
  if (quiet && QUIET.has(name)) return;
  if (muted && (name === 'toast' || name === 'autoCollect')) return;
  for (const fn of listeners[name] || []) fn(data);
}

// Während der Offline-Nachberechnung keine Toasts zeigen (und keine Töne, siehe ui/sound.js).
export function setMuted(value) { muted = value; }
export const isMuted = () => muted;
