// Geräte-Einstellungen (nicht im Spielstand): Ton und Animationen.
const KEY = 'jaegerhort-settings';
const DEFAULTS = { sound: true, music: true, motion: true, depth: true, tilt: false, lastExport: 0, backupSnooze: 0 };

function load() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...DEFAULTS }; }
}

export const settings = load();

export function setSetting(key, value) {
  settings[key] = value;
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* privater Modus */ }
  applySettings();
}

// „Animationen aus“ wirkt wie die iOS-Einstellung „Bewegung reduzieren“.
export function applySettings() {
  document.body.classList.toggle('no-motion', !settings.motion);
  document.body.classList.toggle('no-depth', !settings.depth || !settings.motion);
}
