// Beutekisten besitzen und öffnen. Inhalte in data/chests.js.
import { CONFIG } from '../config.js';
import { CHESTS } from '../data/chests.js';
import { MONSTERS } from '../data/monsters.js';
import { MATERIALS, GEAR } from '../data/items.js';
import { RESOURCES } from '../data/resources.js';
import { pick, randInt, weightedPick } from '../core/state.js';
import { addResource, freePop } from './economy.js';
import { addMat, addGear } from './inventory.js';
import { recruitHunter } from './hunters.js';
import { isUnlocked, maxDefeatedTier } from './expeditions.js';
import { emit } from '../core/bus.js';
import { COMPANIONS } from '../data/companions.js';
import { addCompanion, randomCompanionId } from './companions.js';

export const chestCount = (state, id) => state.inventory.chests?.[id] || 0;
export const totalChests = (state) => Object.values(state.inventory.chests || {}).reduce((a, b) => a + b, 0);

export function addChest(state, id, n = 1) {
  state.inventory.chests ||= {};
  state.inventory.chests[id] = chestCount(state, id) + n;
  emit('structure');
}

// Belohnungen wachsen mit der höchsten erlegten Monsterstufe.
export const rewardScale = (state) => 1 + CONFIG.daily.rewardScalePerTier * maxDefeatedTier(state);

const unlockedMonsters = (state) => Object.keys(MONSTERS).filter((id) => isUnlocked(state, id));

// Stufe eines Ausrüstungsteils = höchste Stufe der Monster, deren Materialien es braucht.
function gearTier(id) {
  let tier = 0;
  for (const mat of Object.keys(GEAR[id].recipe?.mats || {})) {
    for (const m of Object.values(MONSTERS)) if (m.drops.some((d) => d.item === mat)) tier = Math.max(tier, m.tier);
  }
  return tier;
}

function rollEntry(state, entry, results) {
  const scale = rewardScale(state);
  const add = (text) => results.push(text);
  switch (entry.kind) {
    case 'coins': {
      const n = addResource(state, 'coins', Math.round(randInt(entry.min, entry.max) * scale));
      add(`+${n} ${RESOURCES.coins.icon} ${RESOURCES.coins.name}`);
      break;
    }
    case 'resource': {
      const n = addResource(state, entry.res, randInt(entry.min, entry.max));
      add(n > 0 ? `+${n} ${RESOURCES[entry.res].icon} ${RESOURCES[entry.res].name}` : `${RESOURCES[entry.res].icon} Lager voll`);
      break;
    }
    case 'mats': {
      const m = MONSTERS[pick(unlockedMonsters(state))];
      const item = weightedPick(m.drops).item;
      const n = randInt(entry.min, entry.max);
      addMat(state, item, n);
      add(`+${n} ${MATERIALS[item].icon} ${MATERIALS[item].name}`);
      break;
    }
    case 'rareMat': {
      const rares = unlockedMonsters(state).flatMap((id) => MONSTERS[id].drops.map((d) => d.item)).filter((i) => MATERIALS[i].rarity >= 3);
      const item = pick(rares);
      addMat(state, item, 1);
      add(`+1 ${MATERIALS[item].icon} ${MATERIALS[item].name} (selten!)`);
      break;
    }
    case 'gear': {
      const maxTier = maxDefeatedTier(state) + 1;
      const options = Object.keys(GEAR).filter((id) => gearTier(id) <= maxTier && gearTier(id) >= maxTier - 2);
      const id = pick(options.length ? options : ['knochenklinge']);
      addGear(state, id);
      add(`${GEAR[id].icon} ${GEAR[id].name} (Ausrüstung!)`);
      break;
    }
    case 'companion': {
      const tier = maxDefeatedTier(state);
      const c = addCompanion(state, randomCompanionId(tier >= 5 ? 3 : tier >= 3 ? 2 : 1));
      add(`🐾 ${COMPANIONS[c.id].icon} ${COMPANIONS[c.id].name} ${c.name} wird dein Begleiter!`);
      break;
    }
    case 'recruit': {
      if (freePop(state) > 0 && recruitHunter(state)) add('🧑 Ein neuer Jäger schließt sich an!');
      else rollEntry(state, { kind: 'coins', min: 150, max: 300 }, results);
      break;
    }
    default:
      break;
  }
}

// Öffnet eine Kiste und gibt die Liste der Funde (Texte) zurück.
export function openChest(state, id) {
  const chest = CHESTS[id];
  if (!chest || chestCount(state, id) < 1) return { ok: false, reason: 'Keine Kiste vorhanden' };
  state.inventory.chests[id] -= 1;
  if (state.inventory.chests[id] <= 0) delete state.inventory.chests[id];
  const results = [];
  for (let i = 0; i < chest.rolls; i++) rollEntry(state, weightedPick(chest.table), results);
  state.stats.chestsOpened = (state.stats.chestsOpened || 0) + 1;
  emit('structure');
  return { ok: true, results };
}
