// Selbst gesteuerter Bosskampf: Echtzeit, aber rein berechnet (ohne DOM) und damit testbar.
// Der Spieler schlägt zu (Abklingzeit), weicht angekündigten Angriffen aus, trinkt Tränke und
// löst einen Spezialangriff aus. Das Ergebnis geht als „override“ an resolveHunt.
import { CONFIG } from '../config.js';
import { monsterStats, partyFor } from './expeditions.js';
import { elementMult, armorMult } from './elements.js';
import { maxDefeatedTier, resolveHunt } from './expeditions.js';

const B = () => CONFIG.boss;
const SINGLE = ['Prankenhieb', 'Biss', 'Schwanzhieb', 'Sturmangriff', 'Krallenschlag'];
const AREA = { feuer: 'Feueratem', eis: 'Frosthauch', gift: 'Giftwolke', donner: 'Blitzschlag' };

// Bosskampf gibt es beim ersten Erlegen eines Monsters und bei Veteranen.
export const bossEligible = (state, monsterId, veteran) => !!veteran || !(state.stats.hunts[monsterId] > 0); // auch Meister ('master')

export function createFight(state, exp) {
  const m = monsterStats(exp.monsterId, exp.veteran);
  const party = partyFor(state, exp.party, exp.monsterId).map((f) => ({ ...f, hp: Math.max(1, f.hp), faints: 0 }));
  return {
    monsterId: exp.monsterId, veteran: !!exp.veteran, m, maxHp: m.hp, hp: m.hp, party,
    potions: exp.potions, potionsUsed: 0, t: 0, faints: 0, nextAttack: 2.2, telegraph: null,
    strikeReady: 0, potionReady: 0, gauge: 0, attacks: 0, dodges: 0, enraged: false, over: null, log: [], events: [],
  };
}

const alive = (f) => f.party.filter((p) => p.hp > 0);
const push = (f, type, data = {}) => f.events.push({ type, t: f.t, ...data });

function partyDamage(f, rng, elementBoost = 1) {
  let dmg = 0;
  for (const p of alive(f)) {
    const em = elementMult(p.wElem, f.m);
    const boosted = em > 1 ? 1 + (em - 1) * elementBoost : em; // Spezialangriff: Schwäche zählt doppelt
    dmg += Math.max(1, p.atk * boosted * (0.85 + rng() * 0.3) - f.m.def) * p.mf;
  }
  return dmg;
}

function damageMonster(f, dmg) {
  f.hp = Math.max(0, f.hp - dmg);
  if (!f.enraged && f.hp < f.maxHp * 0.4) { f.enraged = true; push(f, 'enrage'); f.log.push(`💢 ${f.m.name} gerät in Raserei!`); }
  if (f.hp <= 0) end(f, 'success');
}

function end(f, outcome) {
  if (f.over) return;
  f.over = outcome;
  f.log.push(outcome === 'success' ? `🏆 ${f.m.name} im Zweikampf bezwungen!` : outcome === 'fainted' ? '❌ Zu viele Ohnmachten – Rückzug!' : `⌛ ${f.m.name} ist entkommen.`);
  push(f, 'over', { outcome });
}

export function strike(f, rng = Math.random) {
  if (f.over || f.t < f.strikeReady) return 0;
  const dmg = partyDamage(f, rng) * B().strikeShare;
  f.strikeReady = f.t + B().strikeCooldown;
  f.gauge = Math.min(100, f.gauge + B().gaugePerStrike);
  push(f, 'hit', { dmg });
  damageMonster(f, dmg);
  return dmg;
}

export function special(f, rng = Math.random) {
  if (f.over || f.gauge < 100) return 0;
  const dmg = partyDamage(f, rng, 2) * B().strikeShare * B().special;
  f.gauge = 0;
  f.strikeReady = f.t + B().strikeCooldown;
  push(f, 'special', { dmg });
  f.log.push(`💥 Spezialangriff: ${Math.round(dmg)} Schaden!`);
  damageMonster(f, dmg);
  return dmg;
}

// Ausweichen zählt nur im Zeitfenster kurz vor dem Treffer – und nur ein Versuch pro Angriff.
export function dodge(f) {
  const tg = f.telegraph;
  if (f.over || !tg || tg.tried) return false;
  tg.tried = true;
  tg.dodged = tg.hitAt - f.t <= B().dodgeWindow;
  push(f, tg.dodged ? 'dodgeOk' : 'dodgeEarly');
  return tg.dodged;
}

export function drinkPotion(f) {
  if (f.over || f.potions - f.potionsUsed <= 0 || f.t < f.potionReady) return false;
  const target = alive(f).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  if (!target || target.hp >= target.maxHp) return false;
  target.hp = Math.min(target.maxHp, target.hp + target.maxHp * CONFIG.hunt.potionHeal * (1 + (target.heal || 0)));
  f.potionsUsed += 1;
  f.potionReady = f.t + B().potionCooldown;
  push(f, 'potion', { uid: target.uid });
  f.log.push(`🧪 ${target.name} trinkt einen Heiltrank.`);
  return true;
}

export function tickFight(f, dt, rng = Math.random) {
  if (f.over) return;
  f.t += dt;
  const C = B();
  if (!f.telegraph && f.t >= f.nextAttack) {
    const area = rng() < 0.3;
    const name = area ? (AREA[f.m.element] || 'Ansturm') : SINGLE[Math.floor(rng() * SINGLE.length)];
    f.telegraph = { name, area, start: f.t, hitAt: f.t + C.warning, tried: false, dodged: false };
    push(f, 'telegraph', { name, area });
  }
  if (f.telegraph && f.t >= f.telegraph.hitAt) {
    const tg = f.telegraph;
    f.attacks += 1;
    if (tg.dodged) {
      f.dodges += 1;
      f.gauge = Math.min(100, f.gauge + C.gaugePerDodge);
      push(f, 'dodged', { name: tg.name });
    } else {
      const targets = tg.area ? alive(f) : [alive(f)[Math.floor(rng() * alive(f).length)]].filter(Boolean);
      for (const p of targets) {
        const dmg = f.m.atk * (f.m.hits || 1) * C.hitFactor * (tg.area ? 0.55 : 1) * (0.85 + rng() * 0.3)
          * (1 - p.def / (p.def + 50)) * armorMult(p.aElem, f.m);
        p.hp -= dmg;
        push(f, 'hurt', { uid: p.uid, dmg });
        if (p.hp <= 0) {
          f.faints += 1;
          p.faints += 1;
          f.log.push(`💫 ${p.name} geht zu Boden (${f.faints}/${CONFIG.hunt.faintLimit}).`);
          p.hp = f.faints < CONFIG.hunt.faintLimit ? p.maxHp * 0.4 : 0;
          push(f, 'faint', { uid: p.uid });
        }
      }
    }
    f.telegraph = null;
    const [a, b] = C.attackEvery;
    f.nextAttack = f.t + (a + rng() * (b - a)) * (f.enraged ? C.enragedFactor : 1);
    if (f.faints >= CONFIG.hunt.faintLimit) end(f, 'fainted');
  }
  if (!f.over && f.t >= C.timeLimit) end(f, 'timeout');
}

// Kampf abschließen: Jagd sofort mit diesem Ergebnis auflösen (Beute, Erfahrung, Bericht).
export function finishBossFight(state, expUid, f) {
  const exp = state.expeditions.find((e) => e.uid === expUid);
  if (!exp) return null;
  const result = fightResult(state, f);
  if (result.success) state.stats.bossWins = (state.stats.bossWins || 0) + 1;
  exp.endsAt = state.time;
  return resolveHunt(state, exp, result);
}

// Wertung und Ergebnis für resolveHunt.
export function fightResult(state, f) {
  const success = f.over === 'success';
  const rate = f.attacks ? f.dodges / f.attacks : 1;
  let grade = '–';
  let bonusRolls = 0;
  let bonusChest = null;
  if (success) {
    if (rate >= 0.8 && f.faints === 0) { grade = 'S'; bonusRolls = 3; bonusChest = maxDefeatedTier(state) >= 5 ? 'aeltesten' : 'jagd'; }
    else if (rate >= 0.5) { grade = 'A'; bonusRolls = 2; }
    else { grade = 'B'; bonusRolls = 1; }
  }
  return {
    success, outcome: f.over || 'timeout', rounds: Math.round(f.t), faints: f.faints, potionsUsed: f.potionsUsed,
    party: f.party.map((p) => ({ ...p, hp: Math.max(0, p.hp) })), log: [`⚔️ Selbst gekämpft – ${f.dodges}/${f.attacks} Angriffen ausgewichen.`, ...f.log],
    bonusRolls, bonusChest, grade, dodgeRate: rate,
  };
}
