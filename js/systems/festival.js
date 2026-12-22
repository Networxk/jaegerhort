// Jahresfeste: ein Geschenk je Kalendertag, das zehnte ist das besondere. Inhalte in data/festivals.js.
import { festivalOn } from '../data/festivals.js';
import { applyEffects } from './effects.js';
import { rewardScale } from './chests.js';
import { dayKey, nextMidnight } from './daily.js';
import { registerSource, registerAction } from './hub.js';
import { emit } from '../core/bus.js';

// Laufendes Fest mit Stand – oder null
export function festivalInfo(state) {
  const f = festivalOn(state.time);
  if (!f) return null;
  const S = state.festival?.key === f.key ? state.festival : { key: f.key, opened: 0, lastDay: null };
  const total = f.def.gifts.length;
  const ready = S.lastDay !== dayKey(state.time);
  return { ...f, opened: S.opened, total, ready, complete: S.opened >= total, next: f.def.gifts[S.opened] || f.def.later, nextAt: nextMidnight(state.time) };
}

export function openGift(state) {
  const x = festivalInfo(state);
  if (!x) return { ok: false, reason: 'Gerade läuft kein Fest' };
  if (!x.ready) return { ok: false, reason: 'Morgen liegt das nächste Geschenk bereit' };
  const number = x.opened + 1;
  const log = applyEffects(state, x.next, { scale: rewardScale(state) });
  state.festival = { key: x.key, opened: number, lastDay: dayKey(state.time), seen: true };
  state.stats.festGifts = (state.stats.festGifts || 0) + 1;
  emit('structure');
  return { ok: true, number, log, grand: number === x.total };
}

// Beginnt ein Fest, einmal ankündigen
export function checkFestival(state) {
  const f = festivalOn(state.time);
  if (!f || (state.festival?.key === f.key && state.festival.seen)) return false;
  state.festival = { opened: 0, lastDay: null, ...(state.festival?.key === f.key ? state.festival : {}), key: f.key, seen: true };
  emit('festival', { id: f.id });
  emit('structure');
  return true;
}

// Das zehnte Geschenk packst du selbst aus – alle anderen gehen auch über „Alles abholen“
registerAction((s) => {
  const x = festivalInfo(s);
  return x?.ready && x.opened === x.total - 1 ? [{ prio: 97, id: 'festival', icon: x.def.icon, title: 'Das große Festgeschenk wartet!', sub: `${x.def.name}: ein Begleiter, den es nur jetzt gibt`, label: 'Auspacken' }] : [];
});
registerSource({ id: 'festival', icon: '🎁', name: 'Festgeschenk', count: (s) => { const x = festivalInfo(s); return x?.ready && x.opened !== x.total - 1 ? 1 : 0; }, claim: (s) => { openGift(s); } });
