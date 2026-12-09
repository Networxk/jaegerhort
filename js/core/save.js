// Speichern, Laden, Export/Import und Migration alter Spielstände.
import { CONFIG } from '../config.js';

// Wenn sich das Format des Spielstands ändert: CONFIG.saveVersion erhöhen und hier
// eine Funktion ergänzen, die einen Stand von Version n auf n+1 bringt.
const MIGRATIONS = {
  // v1 → v2: Login-Bonus, Tagesmissionen und Kisten
  1: (data) => {
    data.inventory.chests ||= {};
    data.stats.built ??= 0;
    data.stats.chestsOpened ??= 0;
    data.daily ||= { day: null, streak: 0, loginPending: false, missions: [], bonusClaimed: false };
  },
  // v2 → v3: Erkundungen
  2: (data) => {
    data.explorations ||= [];
    data.exploreReports ||= [];
    data.stats.explorations ??= 0;
  },
  // v3 → v4: Tierbegleiter
  3: (data) => {
    data.companions ||= [];
    for (const e of data.explorations || []) e.loot.companions ||= [];
  },
  // v4 → v5: Veteranen-Monster und Erfolge
  4: (data) => {
    data.stats.vetHunts ||= {};
    data.stats.vetHuntsTotal ??= 0;
    data.stats.bestStreak ??= data.daily?.streak || 0;
    data.achievements ||= { claimed: [], notified: [], ready: false };
  },
  // v5 → v6: Ausrüstung verbessern und fahrender Händler
  5: (data) => {
    data.trader ||= null;
    data.stats.traderBought ??= 0;
    data.stats.gearUpgrades ??= 0;
  },
  // v6 → v7: Forschung, Ereignisse, Spezialisierung (hunter.spec)
  6: (data) => {
    data.research ||= { levels: {}, active: null };
    data.season ||= null;
    for (const h of data.hunters) h.spec ??= null;
  },
  // v7 → v8: Karawanen, Dekorationen, Meister-Varianten, Jägerrang
  7: (data) => {
    data.caravans ||= [];
    data.decor ||= [];
    data.stats.masterHunts ||= {};
    data.rankSeen ??= null;
  },
  // v8 → v9: Trupps, Belagerung, Wandernde Bestie, Grollende Tiefe
  8: (data) => {
    data.squads ||= [];
    data.siege ??= null;
    data.siegeLast ??= 0;
    data.siegeReport ??= null;
    data.alpha ??= null;
    data.depth ||= { best: 0, run: null, week: null, lastReport: null, runs: 0 };
  },
};

export function migrate(data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.rooms) || !Array.isArray(data.hunters)) {
    throw new Error('Kein gültiger Spielstand');
  }
  let v = data.version || 1;
  while (v < CONFIG.saveVersion) {
    const step = MIGRATIONS[v];
    if (step) step(data);
    v += 1;
  }
  data.version = CONFIG.saveVersion;
  return data;
}

export function saveGame(state) {
  try {
    localStorage.setItem(CONFIG.saveKey, JSON.stringify(state));
    return true;
  } catch (err) {
    console.warn('Speichern fehlgeschlagen', err);
    return false;
  }
}

export function loadGame() {
  const raw = localStorage.getItem(CONFIG.saveKey);
  if (!raw) return null;
  try {
    return migrate(JSON.parse(raw));
  } catch (err) {
    console.error('Spielstand defekt', err);
    return null;
  }
}

export function deleteSave() {
  localStorage.removeItem(CONFIG.saveKey);
}

// Export als Text (Base64), damit man ihn kopieren und woanders einfügen kann.
export function exportSave(state) {
  const bytes = new TextEncoder().encode(JSON.stringify(state));
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

export function importSave(text) {
  const bin = atob(text.trim());
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return migrate(JSON.parse(new TextDecoder().decode(bytes)));
}
