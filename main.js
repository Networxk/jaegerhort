// Einstieg: Spielstand laden, Abwesenheit nachrechnen, Schleife starten.
import { game } from './game.js';
import { CONFIG } from './config.js';
import { loadGame, saveGame } from './core/save.js';
import { createNewGame } from './core/newgame.js';
import { simulate, catchUp } from './core/sim.js';
import { initUI, updateUI, showWelcome, showPendingEvent } from './ui/app.js';
import { rollDay } from './systems/daily.js';
import { checkAchievements } from './systems/achievements.js';
import { checkSeason } from './systems/seasonal.js';
import { checkRank } from './systems/rank.js';
import { showLoginModal } from './ui/panels/daily.js';

function loop() {
  const s = game.state;
  const now = Date.now();
  const dt = (now - s.time) / 1000;
  if (dt > 10) {
    // App war im Hintergrund (iOS pausiert Timer) – wie offline nachrechnen.
    const summary = catchUp(s, now);
    if (summary.simulated > 60) showWelcome(summary);
  } else if (dt > 0) {
    simulate(s, dt);
  } else if (dt < -5) {
    s.time = now; // Uhr wurde zurückgestellt
  }
  rollDay(s, now); // Mitternacht: neuer Login-Bonus und neue Tagesmissionen
  checkAchievements(s); // neu erreichte Erfolge → Pop-up
  checkSeason(s); // neues Ereignis → Dialog
  checkRank(s); // Rangaufstieg → Pop-up
  updateUI();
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
  let state = loadGame();
  let summary = null;
  if (state) summary = catchUp(state);
  else state = createNewGame();
  game.state = state;
  window.jaegerhort = game; // Zugriff für Tests und Entwicklerwerkzeuge (jaegerhort.state)

  initUI();
  if (summary && summary.simulated > 60) showWelcome(summary);
  showPendingEvent();
  if (!rollDay(state)) showLoginModal(); // bei neuem Tag öffnet rollDay den Dialog selbst

  setInterval(loop, 250);
  setInterval(() => saveGame(game.state), CONFIG.autosaveSec * 1000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveGame(game.state); });
  window.addEventListener('pagehide', () => saveGame(game.state));
  document.addEventListener('gesturestart', (e) => e.preventDefault()); // Pinch-Zoom in Safari verhindern

  registerServiceWorker();
}

boot();
