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
  // v9 → v10: Jagdsaisons und Ruhm
  9: (data) => {
    data.huntSeason ??= null;
    data.fame ||= { past: 0, history: [] };
  },
  // v10 → v11: Chronik (Kapitel), Elixiere, Weltboss
  10: (data) => {
    data.chapters ||= { done: [], claimed: [], seen: [] };
    data.elixirs ||= {};
    data.raid ??= null;
  },
  // v11 → v12: Dorfwunder, Ansturm der Urwesen
  11: (data) => {
    data.wonders ||= { built: [], current: null };
    data.chapters ||= { done: [], claimed: [], seen: [] };
    data.chapters.sieges ||= [];
    data.chapters.siegeTry ||= {};
  },
  // v12 → v13: Legenden ★★★, Kopfgeldbrett, Bestienarena
  12: (data) => {
    data.stats.legendHunts ||= {};
    data.bounties ||= { list: [], nextAt: 0, marks: 0, done: 0, weekly: null, bought: [] };
    data.arena ||= { day: null, used: 0, best: 0, week: null, weekBest: 0, runs: 0, run: null };
  },
  // v13 → v14: Helden, Außenposten, Jahresfeste, Zähler der selbst gesteuerten Jagd
  13: (data) => {
    data.outposts ||= { list: {}, plague: null, plagueAt: 0 };
    data.heroes ||= { saga: null, steps: {}, stars: {}, seen: [] };
    data.festival ??= null;
    for (const k of ['fieldWins', 'partsBroken', 'perfectDodges', 'dodges', 'plagues', 'outpostHauls']) data.stats[k] ??= 0;
    data.stats.selfWins ??= data.stats.bossWins || 0;
    data.news = '1.0'; // einmal „Neu in dieser Version“ zeigen (ui/news.js)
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

// ── Spielstand-Schutz ──
// Sicherungen: alle CONFIG.backup.everyMin Minuten wird eine Kopie abgelegt (die letzten CONFIG.backup.keep).
// Kann der Hauptspielstand nicht geladen werden, wird er NIE automatisch überschrieben (siehe main.js).
const key = (suffix) => `${CONFIG.saveKey}-${suffix}`;
const BK = () => CONFIG.backup;
let saveBlocked = false; // nach einem Ladefehler: nichts überschreiben, bis der Nutzer entscheidet
export const blockSaving = (on = true) => { saveBlocked = on; };
export const savingBlocked = () => saveBlocked;

// Plausibel genug zum Speichern? (schützt vor dem Überschreiben mit einem kaputten Zustand)
export const looksValid = (s) => !!s && typeof s === 'object' && Array.isArray(s.rooms) && Array.isArray(s.hunters)
  && s.rooms.length > 0 && Number.isFinite(s.time) && typeof s.resources === 'object';

function readBackups() {
  try { return JSON.parse(localStorage.getItem(key('backups')) || '[]'); } catch { return []; }
}

// Liste der Sicherungen (neueste zuerst): [{ at, version, game, size }]
export function listBackups() {
  return readBackups().map((b, i) => ({ index: i, at: b.at, version: b.version, game: b.game, size: b.data?.length || 0 }));
}

export function makeBackup(state, { reason = 'auto', raw = null } = {}) {
  try {
    const data = raw ?? JSON.stringify(state);
    const list = readBackups();
    list.unshift({ at: Date.now(), version: CONFIG.version, game: reason, data });
    while (list.length > BK().keep) list.pop();
    localStorage.setItem(key('backups'), JSON.stringify(list));
    localStorage.setItem(key('lastBackup'), String(Date.now()));
    return true;
  } catch (err) {
    // Speicher voll: älteste Sicherung opfern und einmal erneut versuchen
    try {
      const list = readBackups();
      list.pop();
      localStorage.setItem(key('backups'), JSON.stringify(list));
    } catch { /* nichts zu retten */ }
    console.warn('Sicherung fehlgeschlagen', err);
    return false;
  }
}

export function restoreBackup(index) {
  const b = readBackups()[index];
  if (!b) throw new Error('Sicherung nicht gefunden');
  return migrate(JSON.parse(b.data));
}

export function saveGame(state) {
  if (saveBlocked || !looksValid(state)) return false;
  try {
    localStorage.setItem(CONFIG.saveKey, JSON.stringify(state));
    const last = Number(localStorage.getItem(key('lastBackup')) || 0);
    if (Date.now() - last >= BK().everyMin * 60e3) makeBackup(state);
    return true;
  } catch (err) {
    console.warn('Speichern fehlgeschlagen', err);
    return false;
  }
}

// Laden mit Fehlerbericht: { state, error, raw }. state = null ohne Spielstand oder bei Fehler.
export function loadGameDetailed() {
  const raw = localStorage.getItem(CONFIG.saveKey);
  if (!raw) return { state: null, error: null, raw: null };
  try {
    const data = JSON.parse(raw);
    // Vor einer Umstellung auf ein neues Format: unveränderte Kopie ablegen
    if ((data.version || 1) < CONFIG.saveVersion) makeBackup(null, { reason: `vor Umstellung v${data.version || 1}→v${CONFIG.saveVersion}`, raw });
    const state = migrate(data);
    if (!looksValid(state)) throw new Error('Spielstand unvollständig');
    return { state, error: null, raw };
  } catch (err) {
    console.error('Spielstand defekt', err);
    try { localStorage.setItem(key('broken'), raw); } catch { /* Speicher voll */ }
    return { state: null, error: err.message || String(err), raw };
  }
}

export function loadGame() {
  return loadGameDetailed().state;
}

// Beim Neubeginn bleiben die Sicherungen erhalten (falls es ein Versehen war).
export function deleteSave() {
  try { const raw = localStorage.getItem(CONFIG.saveKey); if (raw) makeBackup(null, { reason: 'vor Neubeginn', raw }); } catch { /* egal */ }
  localStorage.removeItem(CONFIG.saveKey);
}

// Roher Text eines Spielstands (z. B. aus einer Sicherung) als Export-Text
export function rawToExport(raw) {
  const bytes = new TextEncoder().encode(raw);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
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
