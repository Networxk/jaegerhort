// Tageswechsel: Login-Bonus mit Serie und Tagesmissionen. Inhalte in data/daily.js.
import { CONFIG } from '../config.js';
import { LOGIN_REWARDS, MISSION_POOL, MISSION_BONUS } from '../data/daily.js';
import { QUEST_TYPES } from './quests.js';
import { applyEffects } from './effects.js';
import { rewardScale } from './chests.js';
import { emit } from '../core/bus.js';

// Kalendertag in Ortszeit, z. B. "2026-12-05".
export function dayKey(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function previousDayKey(ms) {
  const d = new Date(ms);
  d.setDate(d.getDate() - 1);
  return dayKey(d.getTime());
}

export function nextMidnight(ms) {
  const d = new Date(ms);
  d.setHours(24, 0, 0, 0);
  return d.getTime();
}

const poolEntry = (id) => MISSION_POOL.find((m) => m.id === id);
const counter = (state, def) => QUEST_TYPES[def.type]?.(state, def) || 0;

// Index 0–6 im 7-Tage-Kalender.
export const loginDayIndex = (state) => (Math.max(1, state.daily.streak) - 1) % LOGIN_REWARDS.length;

export function generateMissions(state) {
  const options = MISSION_POOL.filter((m) => !m.condition || m.condition(state));
  const chosen = [];
  while (chosen.length < CONFIG.daily.missionCount && options.length) {
    chosen.push(options.splice(Math.floor(Math.random() * options.length), 1)[0]);
  }
  return chosen.map((def) => ({ id: def.id, amount: def.amount(state), baseline: counter(state, def), claimed: false }));
}

export function missionView(state, mission) {
  const def = poolEntry(mission.id);
  if (!def) return null;
  const progress = Math.min(mission.amount, Math.max(0, Math.floor(counter(state, def) - mission.baseline)));
  return { ...mission, def, progress, done: progress >= mission.amount, text: def.text(mission.amount) };
}

export const missionViews = (state) => state.daily.missions.map((m) => missionView(state, m)).filter(Boolean);

export function claimMission(state, id) {
  const m = state.daily.missions.find((x) => x.id === id);
  const view = m && missionView(state, m);
  if (!view || !view.done || m.claimed) return { ok: false, reason: 'Noch nicht erfüllt' };
  m.claimed = true;
  const log = applyEffects(state, view.def.reward, { scale: rewardScale(state) });
  emit('toast', { text: `✅ ${view.def.title}: ${log.join(', ')}` });
  emit('structure');
  return { ok: true, log };
}

export const allMissionsClaimed = (state) => state.daily.missions.length > 0 && state.daily.missions.every((m) => m.claimed);

export function claimMissionBonus(state) {
  if (!allMissionsClaimed(state) || state.daily.bonusClaimed) return { ok: false, reason: 'Erst alle Missionen abschließen' };
  state.daily.bonusClaimed = true;
  const log = applyEffects(state, MISSION_BONUS);
  emit('toast', { text: `🏅 Alle Tagesmissionen erledigt: ${log.join(', ')}` });
  emit('structure');
  return { ok: true, log };
}

export function claimLogin(state) {
  if (!state.daily.loginPending) return { ok: false, reason: 'Heute schon abgeholt' };
  state.daily.loginPending = false;
  const reward = LOGIN_REWARDS[loginDayIndex(state)];
  const log = applyEffects(state, reward, { scale: rewardScale(state) });
  emit('structure');
  return { ok: true, log, reward };
}

export function claimableDailyCount(state) {
  const missions = missionViews(state).filter((m) => m.done && !m.claimed).length;
  const bonus = allMissionsClaimed(state) && !state.daily.bonusClaimed ? 1 : 0;
  return missions + bonus + (state.daily.loginPending ? 1 : 0);
}

// Prüft, ob ein neuer Tag begonnen hat. Erfüllte, aber nicht abgeholte Belohnungen
// des Vortags werden automatisch gutgeschrieben. Gibt true zurück, wenn der Tag gewechselt hat.
export function rollDay(state, now = Date.now()) {
  const today = dayKey(now);
  const d = state.daily;
  if (d.day === today) return false;

  if (d.day) {
    if (d.loginPending) claimLogin(state);
    for (const m of d.missions) if (!m.claimed && missionView(state, m)?.done) claimMission(state, m.id);
    if (allMissionsClaimed(state) && !d.bonusClaimed) claimMissionBonus(state);
  }

  d.streak = d.day === previousDayKey(now) ? d.streak + 1 : 1;
  d.day = today;
  d.loginPending = true;
  d.missions = generateMissions(state);
  d.bonusClaimed = false;
  emit('daily');
  emit('structure');
  return true;
}
