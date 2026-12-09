// Startaufstellung eines neuen Spiels.
import { CONFIG } from '../config.js';
import { createEmptyState } from './state.js';
import { placeRoom } from '../systems/rooms.js';
import { createHunter, autoAssign } from '../systems/hunters.js';
import { addGear, equip } from '../systems/inventory.js';

export function createNewGame(now = Date.now()) {
  const state = createEmptyState(now);

  placeRoom(state, 'gate', 0, 0);
  placeRoom(state, 'kitchen', 0, 1);
  placeRoom(state, 'quarters', 1, 0);
  placeRoom(state, 'garden', 1, 1);

  for (let i = 0; i < CONFIG.startHunters; i++) state.hunters.push(createHunter(state));
  autoAssign(state);

  // Startausrüstung: eine Rüstung angelegt, zwei Waffen im Lager (erster Auftrag: anlegen).
  addGear(state, 'knochenklinge');
  addGear(state, 'knochenklinge');
  const wams = addGear(state, 'lederwams');
  equip(state, state.hunters[0].uid, wams.uid);

  return state;
}
