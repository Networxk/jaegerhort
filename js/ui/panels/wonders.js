// Dorfwunder: Großprojekte je Chronik-Kapitel mit Dauerboni. Fertige Wunder stehen am Dorfhimmel.
import { game } from '../../game.js';
import { WONDERS } from '../../data/wonders.js';
import { wonderStatus, startWonder, wonderBuilt, wonderCurrent } from '../../systems/wonders.js';
import { h, btn, costView } from '../dom.js';
import { toast, showModal } from '../overlays.js';
import { confetti } from '../fx.js';
import { matsView, trail } from './common.js';

const LABEL = {
  huntAtk: (v) => `⚔️ +${Math.round(v * 100)} % Angriff auf der Jagd`, huntDef: (v) => `🛡️ +${Math.round(v * 100)} % Schutz auf der Jagd`,
  huntCoins: (v) => `🪙 +${Math.round(v * 100)} % Jagd-Münzen`, heal: (v) => `🩹 +${Math.round(v * 100)} % Heilung`,
  production: (v) => `🏭 +${Math.round(v * 100)} % Ertrag`, upgradeDiscount: (v) => `✨ Verbessern −${Math.round(v * 100)} %`,
  bossDmg: (v) => `⚔️ +${Math.round(v * 100)} % Schaden im Bosskampf`, vetXp: (v) => `📈 +${Math.round(v * 100)} % EP bei Veteranen`,
  trainSpeed: (v) => `🏋️ +${Math.round(v * 100)} % Trainingstempo`, huntLoot: (v) => `🎁 +${Math.round(v * 100)} % Chance auf Extrabeute`,
  depthCrystals: (v) => `🔹 +${Math.round(v * 100)} % Tiefenkristalle`, caravanReward: (v) => `🐫 +${Math.round(v * 100)} % Karawanen-Lohn`,
};
export const wonderBonusText = (b) => Object.entries(b).map(([k, v]) => (LABEL[k] ? LABEL[k](v) : `${k} +${v}`));

export function wondersView() {
  return {
    id: 'wonders',
    title: '🏛️ Dorfwunder',
    render: () => {
      const s = game.state;
      const cur = wonderCurrent(s);
      const done = Object.keys(WONDERS).filter((id) => wonderBuilt(s, id)).length;
      return h('div', {},
        h('div', { class: 'small muted', style: { margin: '0 2px 10px' } },
          `Großprojekte für das Dorf – eins je Chronik-Kapitel. Bauen dauert Tage (auch offline), immer nur eins gleichzeitig. Jedes Wunder gibt dauerhaft Boni und steht danach am Himmel über dem Dorf. Fertig: ${done}/${Object.keys(WONDERS).length}.`),
        cur && h('div', { class: 'card wonder-card building' },
          h('div', { class: 'row' }, h('span', { class: 'big-icon' }, WONDERS[cur.id].icon),
            h('div', { class: 'grow' }, h('b', {}, `${WONDERS[cur.id].name} im Bau`), h('div', { class: 'small muted' }, 'fertig in ', h('b', { dataset: { countdown: cur.endsAt } }, '')))),
          trail(s.time, '🏗️', WONDERS[cur.id].icon, cur.startedAt, cur.endsAt)),
        Object.entries(WONDERS).map(([id, w]) => {
          const st = wonderStatus(s, id);
          const built = wonderBuilt(s, id);
          return h('div', { class: `card wonder-card ${built ? 'built' : st.locked ? 'locked-card' : ''}` },
            h('div', { class: 'row' },
              h('span', { class: 'big-icon' }, w.icon),
              h('div', { class: 'grow' }, h('b', {}, w.name), h('div', { class: 'small muted' }, w.desc)),
              h('span', { class: `tag ${built ? 'good' : ''}` }, built ? '✓ steht' : `⏱ ${w.hours} h`)),
            h('div', { class: 'small wonder-bonus' }, wonderBonusText(w.bonus).join(' · ')),
            !built && !st.locked && !st.building && h('div', { class: 'small', style: { marginTop: '6px' } }, costView(s, w.cost)),
            !built && !st.locked && !st.building && matsView(s, w.mats),
            !built && h('div', { class: 'btn-row' }, btn(st.ok ? '🏗️ Bauen' : st.reason, (e) => {
              const r = startWonder(s, id);
              if (!r.ok) toast(r.reason, 'warn'); else confetti(e.clientX, e.clientY, 16);
            }, { disabled: !st.ok, cls: 'small' })));
        }));
    },
  };
}

export function showWonderBuilt(id) {
  const w = WONDERS[id];
  if (!w) return;
  showModal({ icon: w.icon, title: `${w.name} fertig!`, text: `${w.desc} Ab jetzt dauerhaft: ${wonderBonusText(w.bonus).join(', ')}.`, actions: [{ label: 'Großartig' }] });
}
