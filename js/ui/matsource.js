// Legende: Material antippen → woher es kommt (Monster mit Chance, Sonderquellen) und direkt jagen.
import { game } from '../game.js';
import { MATERIALS } from '../data/items.js';
import { materialSources } from '../systems/matsource.js';
import { matCount } from '../systems/inventory.js';
import { h, btn } from './dom.js';
import { showModal, pushView, isModalOpen, closeModal } from './overlays.js';
import { portraitEl } from './portraits.js';

export function showMatSources(id) {
  const s = game.state;
  const { mat, monsters, special } = materialSources(s, id);
  if (!mat) return;
  const shown = monsters.filter((m) => m.visible);
  const hidden = monsters.length - shown.length;
  showModal({
    icon: mat.icon,
    title: mat.name,
    text: `Im Lager: ${matCount(s, id)}`,
    body: h('div', { class: 'mat-sources' },
      shown.map((m) => h('div', { class: `row mat-src ${m.unlocked ? '' : 'locked'}` },
        portraitEl(m.id, { cls: 'mat-src-portrait' }),
        h('div', { class: 'grow' },
          h('b', {}, `${m.icon} ${m.name}`),
          h('div', { class: 'small muted' }, `Stufe ${m.tier} · ${m.region} · ${Math.round(m.chance * 100)} % je Beutewurf`)),
        m.unlocked
          ? btn('🏹 Jagen', () => { closeModal(); import('./panels/hunt.js').then(({ monsterPlanView }) => pushView(monsterPlanView(m.id))); }, { cls: 'small' })
          : h('span', { class: 'tag' }, '🔒'))),
      special.map((t) => h('div', { class: 'small mat-src-special' }, t)),
      hidden > 0 && h('div', { class: 'tiny muted' }, `Dazu ${hidden} Urwesen aus noch verborgenen Chronik-Kapiteln.`),
      !shown.length && !special.length && h('div', { class: 'small muted' }, 'Bisher keine bekannte Quelle.')),
    actions: [{ label: 'Schließen', cls: 'secondary' }],
  });
}

// Tippbares Material-Schild (für Rezepte, Verbessern usw.)
export function matChip(state, id, n, { cls } = {}) {
  const have = matCount(state, id);
  const m = MATERIALS[id];
  return h('button', {
    class: `tag mat-chip ${cls ?? (n == null ? '' : have >= n ? 'good' : 'bad')}`,
    title: 'Antippen: Woher bekomme ich das?',
    onClick: (e) => { e.stopPropagation(); if (!isModalOpen()) showMatSources(id); },
  }, `${m?.icon || '❔'} ${m?.name || id}${n == null ? '' : ` ${have}/${n}`}`);
}
