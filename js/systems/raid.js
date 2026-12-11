// Weltboss (Chronik-Kapitel 6): Der Weltenbrecher hat jede Woche einen gemeinsamen Lebensbalken.
// Jeder Angriff (Jagd mit Variante 'raid') zieht den angerichteten Schaden ab – auch ohne Sieg.
// Stufen bei 25/50/75 % bringen Kisten, der Sieg viel mehr. Jede Woche neu, nach einem Sieg etwas stärker.
import { CONFIG } from '../config.js';
import { MONSTERS } from '../data/monsters.js';
import { MATERIALS } from '../data/items.js';
import { addChest } from './chests.js';
import { addMat } from './inventory.js';
import { dayNumber } from './bonuses.js';
import { chapterOpen } from './chapteropen.js';
import { emit } from '../core/bus.js';

const R = () => CONFIG.raid;
export const RAID_MONSTER = 'weltenbrecher';
const weekOf = (ms) => Math.floor((dayNumber(ms) + 3) / 7);

export function raidState(state) {
  const week = weekOf(state.time);
  let r = state.raid;
  if (!r || r.week !== week) {
    const kills = r?.kills || 0;
    const maxHp = Math.round(MONSTERS[RAID_MONSTER].hp * R().hpMult * (1 + R().growth * Math.min(kills, R().growthCap)));
    r = state.raid = { week, hp: maxHp, maxHp, dmg: 0, claimed: [], kills, weekKilled: false, attacks: 0 };
  }
  return r;
}

// Offen, sobald Kapitel 6 offen und der Weltenbrecher einmal erlegt ist
export const raidOpen = (state) => chapterOpen(state, MONSTERS[RAID_MONSTER].chapter) && (state.stats.hunts[RAID_MONSTER] || 0) > 0;

// Schaden verbuchen; liefert { dealt, pct, rewards: [Text], killed }
export function raidHit(state, dealt, killed) {
  const r = raidState(state);
  const d = Math.max(0, Math.min(r.hp, Math.round(dealt)));
  r.hp -= d;
  r.dmg += d;
  r.attacks += 1;
  const rewards = [];
  for (const t of R().thresholds) {
    if (r.dmg / r.maxHp >= t.pct && !r.claimed.includes(t.pct)) {
      r.claimed.push(t.pct);
      addChest(state, t.chest, t.n);
      rewards.push(`${Math.round(t.pct * 100)} %: ${t.n}× ${t.chest === 'aeltesten' ? '💎' : '🎁'}`);
    }
  }
  const dead = killed || r.hp <= 0;
  if (dead && !r.weekKilled) {
    r.weekKilled = true;
    r.hp = 0;
    r.kills += 1;
    state.stats.raidKills = (state.stats.raidKills || 0) + 1;
    for (const [m, n] of Object.entries(R().killMats)) addMat(state, m, n);
    addChest(state, 'aeltesten', R().killChests);
    rewards.push(`Sieg: ${R().killChests}× 💎 + ${Object.entries(R().killMats).map(([m, n]) => `${n}× ${MATERIALS[m]?.icon || ''} ${MATERIALS[m]?.name || m}`).join(', ')}`);
    emit('raidKilled', { kills: r.kills });
  }
  emit('structure');
  return { dealt: d, pct: r.dmg / r.maxHp, rewards, killed: dead };
}
