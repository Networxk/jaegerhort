// Wendet Effekte an – genutzt von Zufallsereignissen und Auftragsbelohnungen.
// Format siehe data/events.js.
import { CONFIG } from '../config.js';
import { STAT_ORDER, STATS, RESOURCES } from '../data/resources.js';
import { MATERIALS } from '../data/items.js';
import { clamp, pick } from '../core/state.js';
import { addResource } from './economy.js';
import { addMat } from './inventory.js';
import { recruitHunter, maxHp } from './hunters.js';
import { startIncident } from './incidents.js';
import { addChest } from './chests.js';
import { CHESTS } from '../data/chests.js';
import { COMPANIONS } from '../data/companions.js';
import { addCompanion } from './companions.js';
import { DECOR } from '../data/decor.js';

// scale: Faktor für positive Ressourcen (z. B. wachsende Tagesbelohnungen).
export function applyEffects(state, fx = {}, { scale = 1 } = {}) {
  const log = [];
  for (const [res, v] of Object.entries(fx.resources || {})) {
    const want = v > 0 ? Math.round(v * scale) : v;
    const coins = state.resources.coins;
    const got = addResource(state, res, want);
    const icon = RESOURCES[res]?.icon || res;
    if (got) log.push(`${got > 0 ? '+' : ''}${Math.round(got)} ${icon}`);
    if (want > 0 && res !== 'coins' && want - got >= 1) { // Lager voll: Überschuss wird verkauft – sagen, statt nichts zu zeigen
      const sold = Math.round(state.resources.coins - coins);
      log.push(sold > 0 ? `Lager voll: ${Math.round(want - got)} ${icon} für ${sold} 🪙 verkauft` : `Lager voll: ${icon}`);
    }
  }
  for (const [id, n] of Object.entries(fx.chests || {})) {
    addChest(state, id, n);
    log.push(`+${n} ${CHESTS[id]?.icon || ''} ${CHESTS[id]?.name || id}`);
  }
  for (const [id, n] of Object.entries(fx.mats || {})) {
    addMat(state, id, n);
    log.push(`+${n} ${MATERIALS[id]?.icon || ''} ${MATERIALS[id]?.name || id}`);
  }
  for (const [id, n] of Object.entries(fx.companions || {})) {
    for (let i = 0; i < n; i++) {
      const c = addCompanion(state, id);
      if (c) log.push(`🐾 ${COMPANIONS[id].icon} ${c.name}`);
    }
  }
  // Jagdmarken (Kopfgeldbrett)
  if (fx.marks) {
    state.bounties ||= { list: [], nextAt: 0, marks: 0, done: 0, weekly: null, bought: [] };
    state.bounties.marks = (state.bounties.marks || 0) + fx.marks;
    log.push(`+${fx.marks} 🎖️ Jagdmarke${fx.marks > 1 ? 'n' : ''}`);
  }
  // Dekoration als Belohnung (einmalig)
  if (fx.decor && DECOR[fx.decor] && !(state.decor || []).includes(fx.decor)) {
    (state.decor ||= []).push(fx.decor);
    log.push(`${DECOR[fx.decor].icon} ${DECOR[fx.decor].name}`);
  }
  if (fx.morale) {
    for (const h of state.hunters) h.morale = clamp(h.morale + fx.morale, 0, 100);
    log.push(`Stimmung ${fx.morale > 0 ? '+' : ''}${fx.morale}`);
  }
  for (let i = 0; i < (fx.recruit || 0); i++) {
    const h = recruitHunter(state);
    if (h) log.push(`${h.avatar} ${h.name} kommt ins Dorf`);
  }
  for (let i = 0; i < (fx.randomStat || 0); i++) {
    const options = state.hunters.filter((h) => STAT_ORDER.some((s) => h.stats[s] < CONFIG.statMax));
    if (!options.length) break;
    const h = pick(options);
    const stat = pick(STAT_ORDER.filter((s) => h.stats[s] < CONFIG.statMax));
    h.stats[stat] += 1;
    log.push(`${h.name}: ${STATS[stat].name} +1`);
  }
  if (fx.heal) {
    for (const h of state.hunters) if (!h.expUid) { h.hp = maxHp(state, h); h.down = false; }
    log.push('Alle Jäger geheilt');
  }
  if (fx.incident) startIncident(state);
  if (typeof fx.run === 'function') fx.run(state);
  return log;
}
