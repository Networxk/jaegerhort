// Ressourcenleiste oben.
import { game } from '../game.js';
import { RESOURCES, RESOURCE_ORDER } from '../data/resources.js';
import { CONFIG } from '../config.js';
import { resourceCaps, population, populationCap } from '../systems/economy.js';
import { h, fmt } from './dom.js';
import { toast } from './overlays.js';
import { bump } from './fx.js';

// In der schmalen Leiste ab 100.000 ohne Nachkommastelle („487k“), sonst wie überall
const hudNum = (n) => (n >= 1e5 && n < 1e6 ? `${Math.floor(n / 1000)}k` : fmt(n));

const refs = {};
const shown = {};   // angezeigter Wert je Ressource (zählt sichtbar hoch/runter)
const tweens = {};

// Ziel für fliegende Symbole und kurzer Hüpfer beim Eintreffen.
export const hudChip = (res) => refs[res]?.chip || null;
export const bumpRes = (res) => bump(refs[res]?.chip, 'gain');

// Große Sprünge (Ernte, Kauf) zählen in ~0,5 s hoch bzw. runter, kleine Änderungen sofort.
function showValue(res, target) {
  const r = refs[res];
  const now = performance.now();
  const tw = tweens[res];
  if (tw && now - tw.start > 900) { // Animation hängt (Browser drosselt) → Endwert direkt zeigen
    delete tweens[res];
    shown[res] = target;
    r.val.textContent = hudNum(target);
    return;
  }
  if (shown[res] == null || Math.abs(target - shown[res]) < 3) {
    if (!tweens[res]) { shown[res] = target; r.val.textContent = hudNum(target); }
    else tweens[res].to = target;
    return;
  }
  if (tweens[res]) { tweens[res].to = target; return; }
  bump(r.chip, target > shown[res] ? 'gain' : 'spend');
  tweens[res] = { from: shown[res], to: target, start: now };
  const step = (t) => {
    const cur = tweens[res];
    if (!cur) return;
    const k = Math.min(1, (t - cur.start) / 500);
    const eased = 1 - Math.pow(1 - k, 3);
    shown[res] = cur.from + (cur.to - cur.from) * eased;
    r.val.textContent = hudNum(shown[res]);
    if (k < 1) requestAnimationFrame(step);
    else { shown[res] = cur.to; r.val.textContent = hudNum(cur.to); delete tweens[res]; }
  };
  requestAnimationFrame(step);
}

export function renderHud() {
  const root = document.getElementById('hud');
  root.replaceChildren();
  for (const k of Object.keys(shown)) delete shown[k]; // neuer Spielstand: nicht hochzählen
  for (const res of RESOURCE_ORDER) {
    const val = h('span', {}, '0');
    const capBar = h('i');
    const chip = h('button', { class: 'res', onClick: () => explain(res) },
      h('div', { class: 'res-top' }, h('span', { class: 'ico' }, RESOURCES[res].icon), val),
      res in CONFIG.baseCaps ? h('div', { class: 'cap' }, capBar) : h('div', { class: 'cap', style: { visibility: 'hidden' } }));
    refs[res] = { chip, val, capBar };
    root.append(chip);
  }
  const popVal = h('span', {}, '0');
  const popChip = h('button', { class: 'res', onClick: () => toast(`👥 Einwohner: ${population(game.state)} von ${populationCap(game.state)} Betten. Quartiere schaffen Platz.`) },
    h('div', { class: 'res-top' }, h('span', { class: 'ico' }, '👥'), popVal),
    h('div', { class: 'cap', style: { visibility: 'hidden' } }));
  refs.pop = { chip: popChip, val: popVal };
  root.append(popChip);
  updateHud();
}

function explain(res) {
  const s = game.state;
  const cap = resourceCaps(s)[res];
  let text = `${RESOURCES[res].icon} ${RESOURCES[res].name}: ${Math.floor(s.resources[res])}${cap ? ` / ${cap}` : ''}`;
  if (res === 'food') text += ` · Verbrauch ${fmt(s.hunters.length * CONFIG.foodPerHunterPerMin)}/min`;
  toast(text);
}

export function updateHud() {
  const s = game.state;
  if (!s || !refs.coins) return;
  const caps = resourceCaps(s);
  for (const res of RESOURCE_ORDER) {
    const r = refs[res];
    const v = s.resources[res] || 0;
    showValue(res, v);
    if (caps[res]) {
      r.capBar.style.width = `${Math.min(100, (v / caps[res]) * 100)}%`;
      r.chip.classList.toggle('full', v >= caps[res]);
    }
  }
  refs.food.chip.classList.toggle('low', s.resources.food < s.hunters.length * 5);
  refs.pop.val.textContent = `${population(s)}/${populationCap(s)}`;
}
