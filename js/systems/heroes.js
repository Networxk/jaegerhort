// Helden: Heldensagen (immer eine zur Zeit), Beitritt und Heldensterne. Inhalte in data/heroes.js,
// Trupp-Aura in heroaura.js, Heldenkräfte im Kampf in heropowers.js.
import { CONFIG } from '../config.js';
import { HEROES, HERO_IDS } from '../data/heroes.js';
import { GEAR } from '../data/items.js';
import { MONSTERS } from '../data/monsters.js';
import { STAT_ORDER } from '../data/resources.js';
import { weaponClass } from '../data/weapons.js';
import { nextUid } from '../core/state.js';
import { QUEST_TYPES } from './quests.js';
import { maxHp, attackPower } from './hunters.js';
import { gearPower, gearSet, maxPlusFor } from './gear.js';
import { addGear } from './inventory.js';
import { maxDefeatedTier } from './expeditions.js';
import { applyEffects } from './effects.js';
import { heroStars } from './heroaura.js';
import { registerSource, registerAction, registerGoal } from './hub.js';
import { emit } from '../core/bus.js';

const C = () => CONFIG.heroes;
// steps: { heldId: erledigte Schritte }, saga: { id, base } = laufende Saga mit Zählerstand zu Beginn des Schritts
export const heroState = (state) => (state.heroes ||= { saga: null, steps: {}, stars: {}, seen: [] });

const count = (state, step) => QUEST_TYPES[step.type]?.(state, step) || 0;
export const heroHunter = (state, id) => state.hunters.find((h) => h.hero === id) || null;
export const joinedHeroes = (state) => state.hunters.filter((h) => h.hero);
// Von einem Helden hört man, sobald ein Monster seiner Stufe erlegt ist
export const heardOf = (state, id, tier = maxDefeatedTier(state)) => tier >= HEROES[id].tier;

// Laufende Saga mit Fortschritt – oder null
export function sagaInfo(state) {
  const S = heroState(state).saga;
  const def = S && HEROES[S.id];
  if (!def) return null;
  const index = heroState(state).steps[S.id] || 0;
  const step = def.steps[index];
  if (!step) return null;
  const progress = Math.max(0, Math.min(step.amount, Math.floor(count(state, step) - (step.now ? 0 : S.base))));
  return { id: S.id, def, index, step, progress, amount: step.amount, done: progress >= step.amount, last: index === def.steps.length - 1 };
}

// Alle Helden mit ihrem Stand: 'joined' | 'active' | 'ready' (Saga wartet) | 'locked'
export function heroList(state) {
  const H = heroState(state);
  const tier = maxDefeatedTier(state);
  return HERO_IDS.map((id) => {
    const hunter = heroHunter(state, id);
    return { id, def: HEROES[id], hunter, steps: H.steps[id] || 0, stars: heroStars(state, id), status: hunter ? 'joined' : H.saga?.id === id ? 'active' : heardOf(state, id, tier) ? 'ready' : 'locked' };
  });
}
export const waitingHeroes = (state) => heroList(state).filter((x) => x.status === 'ready');

export function startSaga(state, id) {
  const H = heroState(state);
  if (!HEROES[id] || heroHunter(state, id)) return { ok: false, reason: 'Schon im Dorf' };
  if (!heardOf(state, id)) return { ok: false, reason: `Erlege zuerst ein Monster der Stufe ${HEROES[id].tier}` };
  if (H.saga?.id === id) return { ok: false, reason: 'Diese Saga läuft schon' };
  H.saga = { id, base: count(state, HEROES[id].steps[H.steps[id] || 0]) };
  emit('structure');
  return { ok: true };
}

// Lohn je Saga-Schritt (der letzte Schritt bringt den Helden)
export const stepReward = (id) => {
  const t = HEROES[id].tier;
  return { resources: { coins: 250 * t }, chests: { [t >= 8 ? 'aeltesten' : 'jagd']: 1 }, marks: 1 };
};

// Erfüllten Schritt abschließen: Lohn, nächster Schritt – oder der Held kommt ins Dorf
export function finishStep(state) {
  const S = sagaInfo(state);
  if (!S || !S.done) return { ok: false, reason: 'Noch nicht erfüllt' };
  const H = heroState(state);
  const log = applyEffects(state, stepReward(S.id));
  H.steps[S.id] = S.index + 1;
  if (S.last) {
    H.saga = null;
    const hunter = joinHero(state, S.id);
    emit('structure');
    emit('heroJoined', { id: S.id, uid: hunter.uid, log });
    return { ok: true, log, joined: hunter };
  }
  H.saga = { id: S.id, base: count(state, S.def.steps[S.index + 1]) };
  emit('toast', { text: `${S.def.icon} ${S.def.name}: ${log.join(', ')}` });
  emit('structure');
  return { ok: true, log };
}

// Werte im eigenen Profil, in der Summe wie bei deinen besten Jägern (nie unter den Startwerten)
function heroStats(def, top) {
  const sum = (st) => STAT_ORDER.reduce((n, k) => n + (st[k] || 0), 0);
  const f = Math.max(1, top.reduce((n, x) => n + sum(x.stats), 0) / Math.max(1, top.length) / sum(def.stats));
  return Object.fromEntries(STAT_ORDER.map((k) => [k, Math.min(C().statCap, Math.round(def.stats[k] * f))]));
}

// Eigene Ausrüstung: so stark wie das mittlere Teil deiner fünf Besten – möglichst in der Waffenart des Helden
// und die Rüstung passend zum Set. Nur Teile von Monstern, die schon erlegt sind; gern etwas anderes als die übrigen Helden.
function outfit(state, h, def, top) {
  const tier = maxDefeatedTier(state);
  const max = maxPlusFor(state);
  const choose = (slot, least, likes) => {
    const wornBy = (list) => list.map((x) => state.inventory.gear.find((g) => g.uid === x[slot])).filter(Boolean);
    const others = wornBy(joinedHeroes(state)).map((g) => g.id);
    const worn = wornBy(top).map(gearPower).sort((a, b) => b - a);
    const goal = Math.max(least, worn[Math.floor((worn.length - 1) / 2)] || 0);
    let best = null;
    for (const [id, g] of Object.entries(GEAR)) {
      const set = gearSet(id);
      if (g.slot !== slot || g.set || (set && MONSTERS[set].tier > tier)) continue;
      let plus = 0;
      while (plus < max && gearPower({ id, plus: plus + 1 }) <= goal * 1.02) plus += 1;
      const miss = Math.log(goal / gearPower({ id, plus }));
      const off = (miss > 0 ? miss : -miss * 0.8) + (likes(id) ? 0 : 0.4) + (others.includes(id) ? 0.12 : 0);
      if (!best || off < best.off - 1e-6) best = { id, plus, off };
    }
    const gear = addGear(state, best.id);
    if (best.plus) gear.plus = best.plus;
    h[slot] = gear.uid;
    return best.id;
  };
  const weapon = choose('weapon', 9, (id) => weaponClass(id) === def.weapon);
  choose('armor', 6, (id) => gearSet(id) === gearSet(weapon));
}

// Helden kommen auf dem Stand deiner besten Jäger und brauchen kein Bett (zählen nicht zur Dorfgröße)
export function joinHero(state, id) {
  const def = HEROES[id];
  const old = heroHunter(state, id);
  if (old) return old;
  const levels = state.hunters.map((h) => h.level).sort((a, b) => b - a).slice(0, 5);
  const level = Math.max(C().minLevel, Math.round(levels.reduce((a, b) => a + b, 0) / Math.max(1, levels.length)));
  const top = state.hunters.filter((x) => !x.hero).sort((a, b) => attackPower(state, b) - attackPower(state, a)).slice(0, 5);
  const h = {
    uid: nextUid(state), hero: id, name: def.name, avatar: def.avatar, level, xp: 0, stats: heroStats(def, top),
    hp: 0, morale: 90, roomUid: null, expUid: null, down: false, weapon: null, armor: null, train: 0, spec: level >= CONFIG.specs.unlockLevel ? def.spec : null,
  };
  state.hunters.push(h);
  outfit(state, h, def, top);
  h.hp = maxHp(state, h);
  state.stats.heroes = (state.stats.heroes || 0) + 1;
  return h;
}

// ── Heldensterne ─────────────────────────────────────────
export function starStatus(state, id) {
  const stars = heroStars(state, id);
  const cost = C().stars[stars];
  if (!heroHunter(state, id)) return { ok: false, reason: 'Noch nicht im Dorf' };
  if (!cost) return { ok: false, max: true, reason: 'Alle Sterne erreicht' };
  if ((state.bounties?.marks || 0) < cost.marks) return { ok: false, cost, reason: `Es fehlen ${cost.marks - (state.bounties?.marks || 0)} 🎖️ Jagdmarken` };
  if (state.resources.coins < cost.coins) return { ok: false, cost, reason: 'Zu wenig Münzen' };
  return { ok: true, cost };
}
export function addStar(state, id) {
  const st = starStatus(state, id);
  if (!st.ok) return st;
  state.bounties.marks -= st.cost.marks;
  state.resources.coins -= st.cost.coins;
  heroState(state).stars[id] = heroStars(state, id) + 1;
  emit('structure');
  return { ok: true, stars: heroStars(state, id) };
}

// Einmal melden, wenn man von neuen Helden hört (mehrere auf einmal → eine Meldung)
export function checkHeroes(state) {
  const H = heroState(state);
  const tier = maxDefeatedTier(state);
  const fresh = HERO_IDS.filter((id) => heardOf(state, id, tier) && !H.seen.includes(id));
  if (!fresh.length) return null;
  H.seen.push(...fresh);
  emit('heroHeard', { ids: fresh });
  return fresh;
}

// ── Dorfzentrale ─────────────────────────────────────────
// Zwischenschritte werden mit „Alles abholen“ erledigt; der Beitritt bekommt seinen eigenen Auftritt.
registerSource({ id: 'saga', icon: '🌟', name: 'Heldensaga', count: (s) => { const x = sagaInfo(s); return x?.done && !x.last ? 1 : 0; }, claim: (s) => { finishStep(s); } });
registerAction((s) => {
  const x = sagaInfo(s);
  if (x?.done && x.last) return [{ prio: 98, id: 'hero', icon: x.def.icon, title: `${x.def.name} wartet am Jagdtor!`, sub: 'Die Heldensaga ist erfüllt', label: 'Begrüßen', data: { id: x.id } }];
  const w = x ? [] : waitingHeroes(s);
  return w.length ? [{ prio: 68, id: 'hero', icon: w[0].def.icon, title: 'Eine Heldensaga wartet', sub: `${w.map((y) => y.def.name).slice(0, 3).join(', ')}${w.length > 3 ? ' und andere' : ''} – Helden stärken jeden Trupp`, label: 'Ansehen', data: { id: w[0].id } }] : [];
});
registerGoal((s) => {
  const x = sagaInfo(s);
  return x && !x.done ? [{ id: 'hero', icon: x.def.icon, title: `Heldensaga: ${x.def.name}`, sub: x.step.text, p: x.progress / x.amount, text: `${x.progress}/${x.amount}` }] : [];
});
