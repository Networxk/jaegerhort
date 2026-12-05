// Ressourcenleiste oben.
import { game } from '../game.js';
import { RESOURCES, RESOURCE_ORDER } from '../data/resources.js';
import { CONFIG } from '../config.js';
import { resourceCaps, population, populationCap } from '../systems/economy.js';
import { h, fmt } from './dom.js';
import { toast } from './overlays.js';

const refs = {};

export function renderHud() {
  const root = document.getElementById('hud');
  root.replaceChildren();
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
    r.val.textContent = fmt(v);
    if (caps[res]) {
      r.capBar.style.width = `${Math.min(100, (v / caps[res]) * 100)}%`;
      r.chip.classList.toggle('full', v >= caps[res]);
    }
  }
  refs.food.chip.classList.toggle('low', s.resources.food < s.hunters.length * 5);
  refs.pop.val.textContent = `${population(s)}/${populationCap(s)}`;
}
