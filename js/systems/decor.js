// Dekorationen: einmal kaufen, stehen auf der Oberfläche, wirken als kleiner Dauerbonus
// (über decorBonus in systems/bonuses.js). Inhalte in data/decor.js.
import { DECOR } from '../data/decor.js';
import { MATERIALS } from '../data/items.js';
import { canAfford, pay } from './economy.js';
import { hasMats, removeMats } from './inventory.js';
import { rankOf } from './rank.js';
import { emit } from '../core/bus.js';

export const ownsDecor = (state, id) => (state.decor || []).includes(id);

export function decorStatus(state, id) {
  const d = DECOR[id];
  if (!d) return { ok: false, reason: 'Unbekannt' };
  if (ownsDecor(state, id)) return { ok: false, reason: 'Schon aufgestellt', owned: true };
  if (d.season) return { ok: false, reason: d.rewardText || (d.reward === 'Chronik' ? 'Belohnung der Chronik' : 'Belohnung einer Jagdsaison'), locked: true, season: true };
  if (d.minRank && rankOf(state) < d.minRank) return { ok: false, reason: `Ab Jägerrang ${d.minRank}`, locked: true };
  if (!canAfford(state, d.cost)) return { ok: false, reason: 'Zu wenig Ressourcen' };
  if (d.mats && !hasMats(state, d.mats)) return { ok: false, reason: `${Object.keys(d.mats).map((m) => MATERIALS[m]?.name).join(', ')} fehlt` };
  return { ok: true };
}

export function buyDecor(state, id) {
  const st = decorStatus(state, id);
  if (!st.ok) return st;
  const d = DECOR[id];
  pay(state, d.cost);
  if (d.mats) removeMats(state, d.mats);
  (state.decor ||= []).push(id);
  emit('structure');
  emit('toast', { text: `${d.icon} ${d.name} steht jetzt im Dorf!` });
  return { ok: true };
}

const LABELS = {
  production: 'Ertrag', huntCoins: 'Jagd-Münzen', heal: 'Heilung', exploreFinds: 'Funde', petFind: 'Jungtier-Chance',
  defense: 'Schaden gegen Überfälle', traderDiscount: 'günstigerer Händler', trainSpeed: 'Trainingstempo', vetChest: 'Veteranen-Kisten',
  depthCrystals: 'Tiefenkristalle', caravanReward: 'Karawanen-Ertrag', upgradeDiscount: 'günstigeres Verbessern',
};
export const decorBonusText = (id) => Object.entries(DECOR[id].bonus).map(([k, v]) => `+${Math.round(v * 100)} % ${LABELS[k] || k}`).join(' · ');
