// Einstieg: Spielstand laden, Abwesenheit nachrechnen, Schleife starten.
import { game } from './game.js';
import { CONFIG } from './config.js';
import { loadGameDetailed, saveGame, listBackups, restoreBackup, blockSaving } from './core/save.js';
import { toast } from './ui/overlays.js';
import { showRescue, maybeRemindBackup } from './ui/backup.js';
import { checkUpdateIntegrity } from './ui/integrity.js';
import { checkHuntSeason } from './systems/huntseason.js';
import { checkChapters } from './systems/chapters.js';
import { createNewGame } from './core/newgame.js';
import { simulate, catchUp } from './core/sim.js';
import { initUI, updateUI, showWelcome, showPendingEvent } from './ui/app.js';
import { rollDay } from './systems/daily.js';
import { checkAchievements } from './systems/achievements.js';
import { checkSeason } from './systems/seasonal.js';
import { checkRank } from './systems/rank.js';
import { showLoginModal } from './ui/panels/daily.js';
import { checkHeroes } from './systems/heroes.js';
import { checkFestival } from './systems/festival.js';
import { showNews } from './ui/news.js';
import { showIntro } from './ui/guide.js';
import { openHubSheet } from './ui/panels/hub.js';

// Fehlerschutz: Ein Fehler in einem Teil soll nicht alles anhalten. Meldung höchstens alle 30 s.
let lastError = 0;
function guard(label, fn) {
  try { return fn(); } catch (err) {
    console.error(label, err);
    if (Date.now() - lastError > 30e3) {
      lastError = Date.now();
      toast(`⚠️ Fehler (${label}): ${err?.message || err}. Das Spiel läuft weiter, dein Spielstand ist gesichert.`, 'danger');
    }
    return null;
  }
}

// Neue Dörfer in Ruhe ankommen lassen: Ankündigungen erst nach den ersten Jagden
const hunted = (s, n) => (s.stats.huntsTotal || 0) >= n;

function loop() {
  const s = game.state;
  const now = Date.now();
  const dt = (now - s.time) / 1000;
  guard('Spielzeit', () => {
    if (dt > 10) {
      // App war im Hintergrund (iOS pausiert Timer) – wie offline nachrechnen.
      const summary = catchUp(s, now);
      if (summary.simulated > 60) showWelcome(summary);
    } else if (dt > 0) {
      simulate(s, dt);
    } else if (dt < -5) {
      s.time = now; // Uhr wurde zurückgestellt
    }
  });
  guard('Tageswechsel', () => rollDay(s, now)); // Mitternacht: neuer Login-Bonus und neue Tagesmissionen
  guard('Erfolge', () => checkAchievements(s)); // neu erreichte Erfolge → Pop-up
  guard('Ereignisse', () => hunted(s, 1) && checkSeason(s)); // neues Ereignis → Dialog
  guard('Jägerrang', () => checkRank(s)); // Rangaufstieg → Pop-up
  guard('Jagdsaison', () => checkHuntSeason(s)); // neue Jagdsaison → Abschluss der alten
  guard('Chronik', () => hunted(s, 4) && checkChapters(s)); // neues Kapitel → Ankündigung
  guard('Helden', () => checkHeroes(s)); // Gerüchte über neue Helden → Hinweis
  guard('Jahresfest', () => hunted(s, 1) && checkFestival(s)); // Fest beginnt → Dialog
  guard('Anzeige', () => updateUI());
}

function registerServiceWorker() {
  const secure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (!('serviceWorker' in navigator) || !secure) return;
  navigator.serviceWorker.register('sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then((reg) => {
      // Alle bereits geladenen Dateien für den Offline-Betrieb zwischenspeichern.
      const urls = [location.href.split('#')[0], ...performance.getEntriesByType('resource').map((e) => e.name)]
        .filter((u) => u.startsWith(location.origin));
      reg.active?.postMessage({ type: 'precache', urls });
    })
    .catch((err) => console.warn('Service Worker nicht verfügbar', err));
}

function boot() {
  const loaded = loadGameDetailed();
  let state = loaded.state;
  let rescue = null;
  if (!state && loaded.error) {
    // Hauptspielstand defekt: neueste lesbare Sicherung nehmen – nie stillschweigend neu beginnen
    for (const b of listBackups()) {
      try { state = restoreBackup(b.index); rescue = { ...loaded, restoredFrom: b.at }; break; } catch { /* nächste */ }
    }
    if (!state) { rescue = { ...loaded }; blockSaving(true); } // bis der Nutzer entscheidet: nichts überschreiben
  }
  let summary = null;
  const fresh = !state && !rescue;
  if (state) summary = guard('Nachrechnen', () => catchUp(state));
  else state = createNewGame();
  game.state = state;
  window.jaegerhort = game; // Zugriff für Tests und Entwicklerwerkzeuge (jaegerhort.state)

  initUI();
  window.__jaegerhortBooted = true; // Start-Wächter in index.html: Start hat geklappt
  if (rescue) showRescue(rescue);
  if (fresh) showIntro();
  if (summary && summary.simulated > 60) showWelcome(summary);
  if (state.news) { delete state.news; showNews(() => openHubSheet()); }
  showPendingEvent();
  if (!rollDay(state)) showLoginModal(); // bei neuem Tag öffnet rollDay den Dialog selbst
  guard('Jagdsaison', () => checkHuntSeason(state, { silent: true }));
  setTimeout(() => guard('Sicherung', () => maybeRemindBackup()), 6000);
  setTimeout(() => checkUpdateIntegrity({ auto: true }).catch(() => {}), 8000);

  setInterval(loop, 250);
  setInterval(() => saveGame(game.state), CONFIG.autosaveSec * 1000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveGame(game.state); });
  window.addEventListener('pagehide', () => saveGame(game.state));
  document.addEventListener('gesturestart', (e) => e.preventDefault()); // Pinch-Zoom in Safari verhindern

  registerServiceWorker();
}

boot();
