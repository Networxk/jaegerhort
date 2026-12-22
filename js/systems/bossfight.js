// Selbst gesteuerter Bosskampf: Echtzeit, aber rein berechnet (ohne DOM) und damit testbar.
// Der Spieler schlägt zu (Abklingzeit), weicht angekündigten Angriffen aus, trinkt Tränke und
// löst einen Spezialangriff aus. Jedes Monster hat eigene Angriffsmuster (BOSS_MOVES).
// Das Ergebnis geht als „override“ an resolveHunt.
import { CONFIG } from '../config.js';
import { monsterStats, huntFighters } from './expeditions.js';
import { elementMult, armorMult } from './elements.js';
import { maxDefeatedTier, resolveHunt } from './expeditions.js';
import { bonus } from './bonuses.js';

const B = () => CONFIG.boss;
const SINGLE = ['Prankenhieb', 'Biss', 'Schwanzhieb', 'Krallenschlag'];
const AREA = { feuer: 'Feueratem', eis: 'Frosthauch', gift: 'Giftwolke', donner: 'Blitzschlag' };
const DOT = { feuer: ['Glutbiss', '🔥 brennt'], gift: ['Giftbiss', '☠️ vergiftet'], eis: ['Frostbiss', '❄️ friert'], donner: ['Funkenbiss', '⚡ zuckt'] };

// Angriffsmuster je Monster (Fallback über das Element). Arten:
//   single  einzelner Treffer          area   trifft alle (schwächer)
//   double  zwei Treffer kurz nacheinander (der zweite mit kurzer Warnung)
//   charge  lange Vorwarnung, doppelter Schaden
//   feint   Finte: bricht ab – wer zu früh ausweicht, kommt aus dem Tritt; sofort folgt der echte Angriff
//   roar    Brüllen: kein Schaden, aber wer nicht ausweicht, kann kurz nicht angreifen
//   dot     Treffer mit Gift/Brand: Schaden über Zeit, ein Trank reinigt
//   heal    regeneriert sich – nur schnelle Treffer unterbrechen
//   shield  Panzer: nimmt kurz kaum Schaden, der Spezialangriff bricht ihn
export const BOSS_MOVES = {
  dornenhauer: ['single', 'single', 'charge'],
  schnappechse: ['single', 'double', 'dot'],
  sumpfschlund: ['single', 'dot', 'heal', 'area'],
  klingenkralle: ['double', 'feint', 'single', 'double'],
  frostmaehne: ['area', 'charge', 'roar', 'single'],
  felskoloss: ['charge', 'shield', 'single', 'roar'],
  glutschwinge: ['area', 'dot', 'double', 'charge'],
  himmelsfuerst: ['area', 'double', 'roar', 'feint', 'charge'],
  nachtreisser: ['feint', 'double', 'dot', 'feint', 'single'],
  kristallwurm: ['shield', 'area', 'charge', 'heal', 'single'],
  urherrscher: ['roar', 'charge', 'area', 'double', 'shield', 'feint'],
  magmawyrm: ['area', 'dot', 'charge', 'shield', 'double', 'heal'],
  frostbehemoth: ['roar', 'area', 'charge', 'shield', 'double', 'feint'],
  // Die Wilde Jagd (v0.25)
  funkenfalter: ['area', 'feint', 'area', 'dot', 'single'],
  riffbrecher: ['shield', 'double', 'charge', 'single', 'shield'],
  knochenmammut: ['charge', 'roar', 'area', 'single', 'charge'],
  blutmondtiger: ['double', 'feint', 'double', 'charge', 'dot'],
  sturmadler: ['feint', 'double', 'area', 'feint', 'single'],
  moosriese: ['heal', 'charge', 'dot', 'shield', 'area'],
  schlundhai: ['double', 'charge', 'feint', 'double', 'roar', 'dot'],
  schattenweberin: ['dot', 'feint', 'area', 'dot', 'double', 'heal'],
  // Chronik-Urwesen
  sturmwal: ['area', 'double', 'charge', 'feint', 'area', 'roar'],
  faulbluete: ['dot', 'heal', 'area', 'dot', 'shield', 'single'],
  phoenix: ['area', 'dot', 'heal', 'charge', 'double', 'area'],
  eiskraken: ['double', 'roar', 'area', 'shield', 'double', 'charge'],
  leerenfresser: ['feint', 'dot', 'feint', 'heal', 'double', 'roar'],
  weltenbrecher: ['roar', 'charge', 'area', 'shield', 'feint', 'double', 'heal'],
};
const ELEMENT_MOVES = { feuer: ['single', 'area', 'dot'], eis: ['single', 'area', 'roar'], gift: ['single', 'dot', 'heal'], donner: ['double', 'area', 'feint'] };
export const movesFor = (m, id) => BOSS_MOVES[id] || ELEMENT_MOVES[m.element] || ['single', 'area'];

export const MOVE_INFO = {
  single: '👊 Einzelangriff', area: '🌪️ trifft alle', double: '⚔️ Doppelschlag', charge: '🐂 Sturmangriff (lange Warnung, doppelter Schaden)',
  feint: '🎭 Finte (nicht zu früh ausweichen!)', roar: '📢 Brüllen (lähmt kurz)', dot: '☠️ Gift/Brand (Trank reinigt)',
  heal: '💚 Regeneration (schnell zuschlagen!)', shield: '🛡️ Panzer (Spezial bricht ihn)',
};

// Bosskampf gibt es beim ersten Erlegen, bei Veteranen, Meistern und der Wandernden Bestie.
export const bossEligible = (state, monsterId, veteran) => veteran !== 'raid' && (!!veteran || !(state.stats.hunts[monsterId] > 0));

export function createFight(state, exp) {
  const m = monsterStats(exp.monsterId, exp.veteran, { night: !!exp.night });
  const party = huntFighters(state, exp.party, exp.monsterId, exp.elixir).map((f) => ({ ...f, hp: Math.max(1, f.hp), faints: 0, dot: null }));
  const hp = Math.round(m.hp * B().hpFactor);
  return {
    monsterId: exp.monsterId, veteran: !!exp.veteran, m, maxHp: hp, hp, party, moves: movesFor(m, exp.monsterId),
    dmgMult: 1 + bonus(state, 'bossDmg'),
    potions: exp.potions, potionsUsed: 0, t: 0, faints: 0, nextAttack: 2.2, telegraph: null, channel: null, stunUntil: 0,
    strikeReady: 0, potionReady: 0, gauge: 0, attacks: 0, dodges: 0, enraged: false, over: null, log: [], events: [], lastMove: null,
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
  return dmg * f.dmgMult;
}

// Kampf-Eigenschaften (systems/traits.js) im Bosskampf
const trait = (f) => f.m.trait || null;
function traitDamage(f, dmg) {
  if (trait(f) === 'panzer' && !f.armorBroken) {
    if (f.hp - dmg * 0.55 < f.maxHp * 0.5) { f.armorBroken = true; push(f, 'shieldBreak'); f.log.push(`💥 Der Panzer von ${f.m.name} bricht!`); }
    return dmg * 0.55;
  }
  return dmg;
}

function damageMonster(f, dmg) {
  f.hp = Math.max(0, f.hp - traitDamage(f, dmg));
  if (!f.enraged && f.hp < f.maxHp * 0.4) { f.enraged = true; push(f, 'enrage'); f.log.push(`💢 ${f.m.name} gerät in Raserei!`); }
  if (f.hp <= 0 && trait(f) === 'wiedergeburt' && !f.revived) {
    f.revived = true;
    f.hp = f.maxHp * 0.4;
    push(f, 'revive');
    f.log.push(`💀 ${f.m.name} erhebt sich noch einmal!`);
    return;
  }
  if (f.hp <= 0) end(f, 'success');
}

function end(f, outcome) {
  if (f.over) return;
  f.over = outcome;
  f.log.push(outcome === 'success' ? `🏆 ${f.m.name} im Zweikampf bezwungen!` : outcome === 'fainted' ? '❌ Zu viele Ohnmachten – Rückzug!' : `⌛ ${f.m.name} ist entkommen.`);
  push(f, 'over', { outcome });
}

function faint(f, p) {
  f.faints += 1;
  p.faints += 1;
  p.dot = null;
  f.log.push(`💫 ${p.name} geht zu Boden (${f.faints}/${CONFIG.hunt.faintLimit}).`);
  p.hp = f.faints < CONFIG.hunt.faintLimit ? p.maxHp * 0.4 : 0;
  push(f, 'faint', { uid: p.uid });
  if (f.faints >= CONFIG.hunt.faintLimit) end(f, 'fainted');
}

export const stunned = (f) => f.t < f.stunUntil;

export function strike(f, rng = Math.random) {
  if (f.over || f.t < f.strikeReady) return 0;
  if (stunned(f)) { push(f, 'stunHit'); return 0; }
  if (trait(f) === 'flink' && rng() < 0.2) { f.strikeReady = f.t + B().strikeCooldown; push(f, 'miss'); return 0; } // weicht aus
  const shield = f.channel?.type === 'shield';
  const dmg = partyDamage(f, rng) * B().strikeShare * (shield ? 0.3 : 1);
  f.strikeReady = f.t + B().strikeCooldown;
  f.gauge = Math.min(100, f.gauge + B().gaugePerStrike);
  push(f, 'hit', { dmg, shield });
  if (f.channel?.type === 'heal') {
    f.channel.hits += 1;
    if (f.channel.hits >= f.channel.need) {
      f.channel = null;
      f.gauge = Math.min(100, f.gauge + 20);
      push(f, 'interrupt');
      f.log.push(`✋ Regeneration von ${f.m.name} unterbrochen!`);
    }
  }
  damageMonster(f, dmg);
  return dmg;
}

export function special(f, rng = Math.random) {
  if (f.over || f.gauge < 100) return 0;
  const dmg = partyDamage(f, rng, 2) * B().strikeShare * B().special;
  f.gauge = 0;
  f.strikeReady = f.t + B().strikeCooldown;
  if (f.channel) {
    push(f, f.channel.type === 'shield' ? 'shieldBreak' : 'interrupt');
    f.log.push(f.channel.type === 'shield' ? `💥 Der Panzer von ${f.m.name} bricht!` : `✋ Regeneration unterbrochen!`);
    f.channel = null;
  }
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
  tg.dodged = !tg.feint && tg.hitAt - f.t <= tg.window;
  push(f, tg.dodged ? 'dodgeOk' : 'dodgeEarly');
  return tg.dodged;
}

export function drinkPotion(f) {
  if (f.over || f.potions - f.potionsUsed <= 0 || f.t < f.potionReady) return false;
  // Vergiftete zuerst, sonst der Schwächste
  const target = alive(f).sort((a, b) => (!!b.dot - !!a.dot) || a.hp / a.maxHp - b.hp / b.maxHp)[0];
  if (!target || (target.hp >= target.maxHp && !target.dot)) return false;
  target.hp = Math.min(target.maxHp, target.hp + target.maxHp * CONFIG.hunt.potionHeal * (1 + (target.heal || 0)));
  const cleansed = !!target.dot;
  target.dot = null;
  f.potionsUsed += 1;
  f.potionReady = f.t + B().potionCooldown;
  push(f, 'potion', { uid: target.uid, cleansed });
  f.log.push(`🧪 ${target.name} trinkt einen Heiltrank${cleansed ? ' und ist gereinigt' : ''}.`);
  return true;
}

function telegraph(f, kind, name, warn, extra = {}) {
  f.telegraph = { kind, name, warn, start: f.t, hitAt: f.t + warn, window: Math.min(B().dodgeWindow, warn * 0.7), tried: false, dodged: false, dmg: 1, ...extra };
  push(f, 'telegraph', { name, kind, area: !!extra.area });
}

// Nächsten Angriff wählen: zufällig aus dem Muster, gleiche Kanalisierung nicht zweimal hintereinander.
function startMove(f, rng) {
  let options = f.moves.filter((k) => !((k === 'heal' || k === 'shield') && f.lastMove === k));
  if (f.hp > f.maxHp * 0.85) options = options.filter((k) => k !== 'heal');
  if (!options.length) options = ['single'];
  const kind = options[Math.floor(rng() * options.length)];
  f.lastMove = kind;
  const W = B().warning;
  const elem = f.m.element;
  switch (kind) {
    case 'area': telegraph(f, kind, AREA[elem] || 'Ansturm', W, { area: true, dmg: 0.55 }); break;
    case 'double': telegraph(f, kind, 'Doppelschlag', W, { combo: 1 }); break;
    case 'charge': telegraph(f, kind, 'Sturmangriff', W * 1.7, { dmg: 2 }); break;
    case 'feint': telegraph(f, kind, SINGLE[Math.floor(rng() * SINGLE.length)], W, { feint: true, cancelAt: f.t + W * 0.55 }); break;
    case 'roar': telegraph(f, kind, 'Brüllen', W, { roar: true, dmg: 0 }); break;
    case 'dot': telegraph(f, kind, (DOT[elem] || DOT.gift)[0], W, { dot: true, dmg: 0.8 }); break;
    case 'heal':
      f.channel = { type: 'heal', until: f.t + 4, need: 4, hits: 0, perSec: f.maxHp * 0.03 };
      push(f, 'channel', { kind });
      f.log.push(`💚 ${f.m.name} regeneriert sich!`);
      break;
    case 'shield':
      f.channel = { type: 'shield', until: f.t + 4.5 };
      push(f, 'channel', { kind });
      f.log.push(`🛡️ ${f.m.name} panzert sich!`);
      break;
    default: telegraph(f, 'single', SINGLE[Math.floor(rng() * SINGLE.length)], W); break;
  }
}

function scheduleNext(f, rng) {
  const [a, b] = B().attackEvery;
  // Brut: mit der Zeit schlüpfen mehr – Angriffe kommen schneller; speed: Arena-Modifikator „Rasend“
  const brood = trait(f) === 'brut' ? Math.max(0.6, 1 - 0.08 * Math.floor(f.t / 15)) : 1;
  f.nextAttack = f.t + (a + rng() * (b - a)) * (f.enraged ? B().enragedFactor : 1) * brood * (f.speed || 1);
}

function resolveTelegraph(f, rng) {
  const tg = f.telegraph;
  const C = B();
  f.attacks += 1;
  f.telegraph = null;
  if (tg.dodged) {
    f.dodges += 1;
    f.gauge = Math.min(100, f.gauge + C.gaugePerDodge);
    push(f, 'dodged', { name: tg.name });
  } else if (tg.roar) {
    f.stunUntil = f.t + 2.2;
    push(f, 'stunned');
    f.log.push(`📢 ${f.m.name} brüllt – der Trupp ist kurz wie gelähmt!`);
  } else {
    const swarm = trait(f) === 'schwarm' && !tg.area; // Schwarm: auch Einzelangriffe treffen alle (halb so stark)
    const targets = tg.area || swarm ? alive(f) : [alive(f)[Math.floor(rng() * alive(f).length)]].filter(Boolean);
    const rage = trait(f) === 'raserei' ? Math.min(2, 1 + f.t / 90) : 1;
    for (const p of targets) {
      const blood = trait(f) === 'blutrausch' && p.hp < p.maxHp * 0.5 ? 1.6 : 1;
      const dmg = f.m.atk * (f.m.hits || 1) * C.hitFactor * tg.dmg * (swarm ? 0.5 : 1) * rage * blood * (0.85 + rng() * 0.3)
        * (1 - p.def / (p.def + 50)) * armorMult(p.aElem, f.m);
      p.hp -= dmg;
      push(f, 'hurt', { uid: p.uid, dmg });
      if (tg.dot && p.hp > 0) {
        p.dot = { dps: p.maxHp * 0.05, until: f.t + 5 };
        push(f, 'dot', { uid: p.uid, text: (DOT[f.m.element] || DOT.gift)[1] });
      }
      if (p.hp <= 0) faint(f, p);
      if (f.over) return;
    }
  }
  if (tg.combo > 0) {
    // zweiter Schlag folgt sofort mit kurzer Warnung
    telegraph(f, 'double', 'Nachsetzen', 0.85, { combo: tg.combo - 1 });
    return;
  }
  scheduleNext(f, rng);
}

export function tickFight(f, dt, rng = Math.random) {
  if (f.over) return;
  f.t += dt;
  // Schaden über Zeit
  for (const p of alive(f)) {
    if (!p.dot) continue;
    if (f.t >= p.dot.until) { p.dot = null; continue; }
    p.hp -= p.dot.dps * dt;
    if (p.hp <= 0) { faint(f, p); if (f.over) return; }
  }
  // Eigenschaft Regeneration: heilt ständig ein wenig
  if (trait(f) === 'regeneration' && f.hp > 0) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.004 * dt);
  // Kanalisierung (Regeneration / Panzer)
  if (f.channel) {
    if (f.channel.type === 'heal') f.hp = Math.min(f.maxHp, f.hp + f.channel.perSec * dt);
    if (f.t >= f.channel.until) { push(f, 'channelEnd', { kind: f.channel.type }); f.channel = null; scheduleNext(f, rng); }
  }
  if (!f.telegraph && !f.channel && f.t >= f.nextAttack) startMove(f, rng);
  const tg = f.telegraph;
  // Finte: bricht ab, sofort folgt der echte Angriff
  if (tg?.feint && f.t >= tg.cancelAt) {
    push(f, 'feint');
    if (tg.tried) { f.stunUntil = f.t + 1; push(f, 'stunned'); }
    f.telegraph = null;
    telegraph(f, 'single', 'Hinterhalt', 0.9, { dmg: 1.15 });
  } else if (tg && f.t >= tg.hitAt) {
    resolveTelegraph(f, rng);
  }
  if (!f.over && f.t >= (f.timeLimit || B().timeLimit)) end(f, 'timeout');
}

// Kampf abschließen: Jagd sofort mit diesem Ergebnis auflösen (Beute, Erfahrung, Bericht).
export function finishBossFight(state, expUid, f) {
  const exp = state.expeditions.find((e) => e.uid === expUid);
  if (!exp) return null;
  const result = fightResult(state, f);
  if (result.success) { state.stats.bossWins = (state.stats.bossWins || 0) + 1; state.stats.selfWins = (state.stats.selfWins || 0) + 1; }
  state.stats.dodges = (state.stats.dodges || 0) + f.dodges;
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
