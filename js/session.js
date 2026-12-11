// Spielstand-Verwaltung für die Oberfläche: speichern, ersetzen, neu beginnen.
import { game } from './game.js';
import { saveGame, deleteSave, importSave, exportSave, makeBackup, looksValid, blockSaving } from './core/save.js';
import { createNewGame } from './core/newgame.js';
import { emit } from './core/bus.js';

export function saveNow() {
  return saveGame(game.state);
}

// Ersetzt den Spielstand – der bisherige landet vorher in den Sicherungen.
export function replaceState(state) {
  if (looksValid(game.state)) makeBackup(game.state, { reason: 'vor Ersetzen' });
  blockSaving(false);
  game.state = state;
  saveGame(state);
  emit('reset');
  emit('structure');
}

export function newGame() {
  deleteSave();
  replaceState(createNewGame());
}

export function importFromText(text) {
  const state = importSave(text);
  state.time = Math.min(state.time, Date.now());
  replaceState(state);
}

export const exportToText = () => exportSave(game.state);
