// Kampf-Eigenschaften der Monster (data/monsters.js → trait). Wirken in der automatischen Jagd
// (simulateCombat) und im selbst gesteuerten Bosskampf (bossfight.js). Rein berechnet, ohne DOM.

export const TRAITS = {
  schwarm: { icon: '🐝', name: 'Schwarm', text: 'Jeder Angriff trifft den ganzen Trupp – dafür schwächer je Jäger.' },
  panzer: { icon: '🛡️', name: 'Panzer', text: 'Nimmt 45 % weniger Schaden, bis der Panzer unter halbem Leben bricht.' },
  wiedergeburt: { icon: '💀', name: 'Wiedergeburt', text: 'Steht nach dem Fall einmal mit 40 % Leben wieder auf.' },
  raserei: { icon: '🩸', name: 'Raserei', text: 'Schlägt mit jeder Runde härter zu (+10 % je Runde) – schnell erlegen!' },
  flink: { icon: '💨', name: 'Flink', text: 'Weicht jedem vierten Hieb aus.' },
  regeneration: { icon: '🌿', name: 'Regeneration', text: 'Heilt jede Runde 5 % seines Lebens.' },
  blutrausch: { icon: '🦈', name: 'Blutrausch', text: 'Trifft angeschlagene Jäger (unter 50 % Leben) 60 % härter – Tränke früh trinken.' },
  brut: { icon: '🕸️', name: 'Brut', text: 'Alle 3 Runden schlüpft Brut: ein Angriff mehr (bis +3).' },
};

export const T = {
  armorCut: 0.45, armorBreak: 0.5, revive: 0.4, rageStep: 0.1, rageCap: 2.2, dodge: 0.25,
  regen: 0.05, bloodBelow: 0.5, bloodMult: 1.6, broodEvery: 3, broodMax: 3, swarmShare: 0.45,
};

export const traitOf = (m) => (m?.trait && TRAITS[m.trait] ? m.trait : null);
export const traitLabel = (m) => { const t = traitOf(m); return t ? `${TRAITS[t].icon} ${TRAITS[t].name}` : null; };

// ── Automatische Jagd: Zustand je Kampf ──
export const newTraitState = () => ({ revived: false, broken: false, brood: 0 });

// Schaden, den das Monster tatsächlich nimmt (Panzer)
export function incomingDamage(m, ts, dmg, hp) {
  if (m.trait !== 'panzer' || ts.broken) return dmg;
  if (hp - dmg * (1 - T.armorCut) < m.hp * T.armorBreak) ts.broken = true;
  return dmg * (1 - T.armorCut);
}

// Trefferchance eines Jägers (Flink)
export const hitLands = (m, rng) => m.trait !== 'flink' || rng() >= T.dodge;

// Wiedergeburt prüfen, wenn das Leben auf 0 fällt; liefert neues Leben oder null
export function tryRevive(m, ts) {
  if (m.trait !== 'wiedergeburt' || ts.revived) return null;
  ts.revived = true;
  return m.hp * T.revive;
}

// Angriffsfaktor nach Runden (Raserei)
export const rageMult = (m, round) => (m.trait === 'raserei' ? Math.min(T.rageCap, 1 + T.rageStep * (round - 1)) : 1);

// Heilung je Runde (Regeneration)
export const regenPerRound = (m) => (m.trait === 'regeneration' ? m.hp * T.regen : 0);

// Zusätzliche Angriffe durch Brut
export function broodHits(m, ts, round) {
  if (m.trait !== 'brut') return 0;
  if (round % T.broodEvery === 0) ts.brood = Math.min(T.broodMax, ts.brood + 1);
  return ts.brood;
}

// Blutrausch: Faktor gegen angeschlagene Jäger
export const bloodMult = (m, target) => (m.trait === 'blutrausch' && target.hp < target.maxHp * T.bloodBelow ? T.bloodMult : 1);

// Schwarm: trifft alle (Anteil je Jäger)
export const isSwarm = (m) => m.trait === 'schwarm';
