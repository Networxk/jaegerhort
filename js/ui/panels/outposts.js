// Außenposten: Übersicht aller Posten, Karte im Gebiet (ui/panels/worldmap.js) und Wahl des Kommandanten.
// Logik in systems/outposts.js.
import { game } from '../../game.js';
import { CONFIG } from '../../config.js';
import { REGIONS } from '../../data/regions.js';
import { MONSTERS } from '../../data/monsters.js';
import { MATERIALS } from '../../data/items.js';
import { RESOURCES } from '../../data/resources.js';

import { regionOrder } from '../../systems/worldmap.js';
import { regionUnlocked } from '../../systems/explore.js';
import { contentOpen } from '../../systems/chapteropen.js';
import {
  postInfo, outpostStatus, outpostSlots, outpostCount, outpostCost, buildOutpost, collectOutpost, collectOutposts, setWarden,
  baseRates, readyOutposts, postKills, getOutpost,
} from '../../systems/outposts.js';
import { h, btn, bar, fmt, costView } from '../dom.js';
import { pushView, popView, refreshSheet, toast } from '../overlays.js';
import { registerLive } from '../live.js';
import { confetti, flash } from '../fx.js';
import { play } from '../sound.js';
import { figureEl } from '../figures.js';
import { hunterRow, matsView } from './common.js';
import { monsterPlanView } from './hunt.js';
import { areaView } from './worldmap.js';
import { registerTile, registerRun } from '../hubparts.js';

const C = () => CONFIG.outposts;
const num = (x) => (x >= 10 ? fmt(Math.round(x)) : x >= 1 ? String(Math.round(x * 10) / 10).replace('.', ',') : x > 0.004 ? String(Math.round(x * 100) / 100).replace('.', ',') : '0');

// Ertrag je Tag als kleine Schilder
const ratesRow = (r) => h('div', { class: 'row wrap small' },
  h('span', { class: 'tag gold' }, `🪙 ${num(r.coins * 24)}`), h('span', { class: 'tag' }, `${RESOURCES[r.res].icon} ${num(r.amount * 24)}`),
  r.mats.map(([id, n]) => h('span', { class: `tag rar-${MATERIALS[id].rarity}` }, `${MATERIALS[id].icon} ${num(n * 24)}`)));
const stockText = (x) => [`🪙 ${fmt(Math.floor(x.stock.coins))}`, `${RESOURCES[x.stock.res].icon} ${fmt(Math.floor(x.stock.amount))}`,
  ...x.stock.mats.filter(([, n]) => n >= 1).map(([id, n]) => `${MATERIALS[id].icon} ${Math.floor(n)}`)].join(' · ');
const gotText = (g) => [`+${fmt(g.coins)} 🪙`, `+${fmt(g.amount)} ${RESOURCES[g.res].icon}`, ...Object.entries(g.mats).map(([id, n]) => `+${n} ${MATERIALS[id].icon}`)].join(' · ');

// Lager läuft sichtbar voll, ohne die Ansicht neu aufzubauen
registerLive('[data-post-stock]', (el, s) => { const x = postInfo(s, el.dataset.postStock); if (x) { const t = stockText(x); if (el.textContent !== t) el.textContent = t; } });
registerLive('[data-post-bar]', (el, s) => { const x = postInfo(s, el.dataset.postBar); if (x) (el.firstElementChild || el).style.width = `${Math.round(x.fill * 100)}%`; });

function collect(id, e) {
  const g = collectOutpost(game.state, id);
  if (!g) { toast('Hier liegt noch nichts bereit.'); return; }
  play('collect'); confetti(e.clientX, e.clientY, 14); toast(`🛖 ${REGIONS[id].name}: ${gotText(g)}`);
}
function build(id, e) {
  const fresh = !getOutpost(game.state, id);
  const r = buildOutpost(game.state, id);
  if (!r.ok) { toast(r.reason, 'warn'); return; }
  play(fresh ? 'build' : 'upgrade'); confetti(e.clientX, e.clientY, fresh ? 40 : 24); if (fresh) flash('flash-gold');
  toast(fresh ? `🛖 Außenposten in ${REGIONS[id].name} gegründet!` : `🛖 ${REGIONS[id].name}: Stufe ${r.level}`);
}

// Kosten mit Rohstoffen und Material
const costBlock = (s, cost) => h('div', {}, h('div', { class: 'small', style: { marginTop: '6px' } }, costView(s, cost.res)), matsView(s, cost.mats));

// Karte in der Gebietsansicht
export function outpostCard(s, id) {
  const r = REGIONS[id];
  const x = postInfo(s, id);
  const st = outpostStatus(s, id);
  if (!x) {
    const base = baseRates(id);
    const kills = Math.min(C().kills, postKills(s, id));
    return h('div', { class: 'card post-card' },
      h('div', { class: 'row' }, h('span', { class: 'big-icon' }, '🛖'),
        h('div', { class: 'grow' }, h('b', {}, 'Außenposten gründen'), h('div', { class: 'small muted' }, 'Liefert rund um die Uhr Nachschub, auch wenn die App zu ist.'))),
      h('div', { class: 'small muted', style: { marginTop: '6px' } }, 'Ertrag je Tag auf Stufe 1'), ratesRow(base),
      st.locked
        ? h('div', { class: 'row small', style: { marginTop: '8px' } }, h('span', {}, `Erlege hier ${C().kills} Monster`), h('div', { class: 'grow' }, bar(kills / C().kills)), h('b', {}, `${kills}/${C().kills}`))
        : [costBlock(s, st.cost), h('div', { class: 'btn-row' }, btn(st.ok ? '🛖 Gründen' : st.reason, (e) => build(id, e), { disabled: !st.ok, cls: 'block' }))]);
  }
  const w = x.warden;
  return h('div', { class: `card post-card built ${x.plagued ? 'plagued' : ''}` },
    h('div', { class: 'row' }, h('span', { class: 'big-icon' }, x.plagued ? '⚠️' : '🛖'),
      h('div', { class: 'grow' }, h('b', {}, `Außenposten Stufe ${x.level}`),
        h('div', { class: 'small muted' }, x.plagued ? `${MONSTERS[r.monster].name} belagert ihn – der Nachschub ruht.` : x.boosted ? ['Doppelter Ertrag noch ', h('b', { dataset: { countdown: x.boostUntil } }, '')] : x.full ? 'Das Lager ist voll!' : `Lager reicht für ${C().capHours} Stunden`)),
      btn('Leeren', (e) => collect(id, e), { cls: `small ${x.ready ? '' : 'secondary'}` })),
    h('div', { class: 'small post-stock', dataset: { postStock: id } }, stockText(x)),
    bar(x.fill, 'thick', { dataset: { postBar: id } }),
    x.plagued && h('div', { class: 'btn-row' }, btn(`🏹 ${MONSTERS[r.monster].name} vertreiben`, () => pushView(monsterPlanView(r.monster)), { cls: 'danger block' })),
    !x.plagued && h('div', { class: 'small muted', style: { marginTop: '8px' } }, 'Ertrag je Tag'), !x.plagued && ratesRow(x.perHour),
    h('button', { class: 'list-item post-warden', onClick: () => pushView(wardenView(id)) },
      h('div', { class: 'avatar' }, w ? figureEl(w, s) : '🪑'),
      h('div', { class: 'grow' }, h('b', {}, w ? `Kommandant: ${w.name}` : 'Kein Kommandant'), h('div', { class: 'small muted' }, w ? `+${Math.round((C().warden + C().wardenPerLevel * w.level + (w.hero ? C().wardenHero : 0)) * 100)} % Ertrag und Erfahrung beim Leeren` : 'Ein Jäger vor Ort steigert den Ertrag um 40 % und mehr')),
      h('span', { class: 'muted' }, '›')),
    st.max ? h('div', { class: 'small muted center' }, '★ Voll ausgebaut') : [
      h('div', { class: 'small muted' }, `Ausbau auf Stufe ${x.level + 1}: Ertrag +${Math.round((C().output[x.level] / C().output[x.level - 1] - 1) * 100)} %`),
      costBlock(s, st.cost),
      h('div', { class: 'btn-row' }, btn(st.ok ? '⬆️ Ausbauen' : st.reason, (e) => build(id, e), { cls: 'secondary block', disabled: !st.ok }))]);
}

export function outpostsView() {
  return {
    id: 'outposts',
    title: '🛖 Außenposten',
    render: () => {
      const s = game.state;
      const regions = regionOrder().filter((id) => contentOpen(s, REGIONS[id].chapter) && regionUnlocked(s, id));
      const posts = regions.map((id) => postInfo(s, id)).filter(Boolean);
      const open = regions.filter((id) => !getOutpost(s, id));
      const can = open.filter((id) => !outpostStatus(s, id).locked);
      const later = open.filter((id) => outpostStatus(s, id).locked);
      const slots = outpostSlots(s);
      const steps = Math.floor(posts.length / C().bonusEvery);
      const coins = posts.reduce((n, x) => n + x.perHour.coins, 0);
      return h('div', {},
        h('div', { class: 'card post-hero' },
          h('div', { class: 'row' }, h('div', { class: 'grow' }, h('b', { class: 'hub-hello' }, `${posts.length} von ${slots} Außenposten`),
            h('div', { class: 'small muted' }, posts.length ? `${fmt(Math.round(coins * 24))} 🪙 am Tag, dazu Rohstoffe und Material` : 'Erobere Gebiete und lass sie für dich arbeiten.')), h('span', { style: { fontSize: '34px' } }, '🛖')),
          h('div', { class: 'small', style: { marginTop: '6px' } }, steps ? `Netzwerk: +${Math.round(steps * C().bonus.production * 100)} % Ertrag im Dorf und +${Math.round(steps * C().bonus.huntCoins * 100)} % Münzen auf Jagd` : `Je ${C().bonusEvery} Außenposten: +${Math.round(C().bonus.production * 100)} % Ertrag im Dorf und +${Math.round(C().bonus.huntCoins * 100)} % Münzen auf Jagd`),
          posts.length > 0 && h('div', { class: 'btn-row' }, btn('🧺 Alle leeren', (e) => {
            const r = collectOutposts(s);
            if (!r.n) { toast('Noch liegt nichts bereit.'); return; }
            play('collect'); confetti(e.clientX, e.clientY, 34);
            toast(`🛖 ${r.n} Posten geleert: +${fmt(r.coins)} 🪙 · ${Object.entries(r.res).map(([k, n]) => `+${fmt(n)} ${RESOURCES[k].icon}`).join(' · ')}${Object.keys(r.mats).length ? ` · ${Object.values(r.mats).reduce((a, b) => a + b, 0)} Material` : ''}`);
          }, { cls: 'block' }))),
        posts.map((x) => h('div', { class: `list-item post-row ${x.plagued ? 'plagued' : ''}` },
          h('button', { class: 'mat-info grow', onClick: () => pushView(areaView(x.id)) },
            h('div', { class: 'avatar' }, REGIONS[x.id].icon),
            h('div', { class: 'grow' },
              h('div', { class: 'row' }, h('b', { class: 'ellipsis' }, REGIONS[x.id].name), h('span', { class: 'muted small' }, `Stf. ${x.level}`), x.warden && h('span', { class: 'small' }, x.warden.avatar), x.boosted && h('span', { class: 'tag gold tiny-tag' }, '×2')),
              x.plagued ? h('div', { class: 'small bad-text' }, `⚠️ Belagert: ${MONSTERS[REGIONS[x.id].monster].name}`) : h('div', { class: 'small muted', dataset: { postStock: x.id } }, stockText(x)),
              bar(x.fill, '', { dataset: { postBar: x.id } }))),
          x.plagued ? btn('Jagen', () => pushView(monsterPlanView(REGIONS[x.id].monster)), { cls: 'small danger' }) : btn('Leeren', (e) => collect(x.id, e), { cls: `small ${x.ready ? '' : 'secondary'}` }))),
        can.length > 0 && h('div', { class: 'section-title' }, posts.length >= slots ? 'Bereit, sobald du mehr Posten halten darfst' : 'Hier kannst du gründen'),
        posts.length >= slots && can.length > 0 && h('div', { class: 'small muted', style: { margin: '0 2px 8px' } }, `Der nächste Posten wird mit Jägerrang ${(outpostCount(s) + 1 - C().slotsBase) * C().ranksPerSlot} frei.`),
        can.map((id) => { const st = outpostStatus(s, id); return h('div', { class: 'list-item' },
          h('button', { class: 'mat-info grow', onClick: () => pushView(areaView(id)) }, h('div', { class: 'avatar' }, REGIONS[id].icon),
            h('div', { class: 'grow' }, h('b', {}, REGIONS[id].name), h('div', { class: 'small muted' }, costView(s, outpostCost(id, 1).res)), matsView(s, outpostCost(id, 1).mats))),
          btn('Gründen', (e) => build(id, e), { cls: 'small', disabled: !st.ok })); }),
        later.length > 0 && h('div', { class: 'section-title' }, `Erst ${C().kills} Erlegungen`),
        later.map((id) => h('button', { class: 'list-item', onClick: () => pushView(areaView(id)) }, h('div', { class: 'avatar' }, REGIONS[id].icon),
          h('div', { class: 'grow' }, h('b', {}, REGIONS[id].name), h('div', { class: 'row small' }, h('div', { class: 'grow' }, bar(Math.min(1, postKills(s, id) / C().kills))), h('span', { class: 'muted' }, `${Math.min(C().kills, postKills(s, id))}/${C().kills}`))), h('span', { class: 'muted' }, '›'))));
    },
  };
}

function wardenView(id) {
  return {
    id: 'warden',
    title: `Kommandant: ${REGIONS[id].name}`,
    render: () => {
      const s = game.state;
      const o = getOutpost(s, id);
      if (!o) return null;
      const gain = (x) => Math.round((C().warden + C().wardenPerLevel * x.level + (x.hero ? C().wardenHero : 0)) * 100);
      const list = s.hunters.filter((x) => !x.expUid && !x.down).sort((a, b) => a.level - b.level);
      const pick = (uid) => { const r = setWarden(s, id, uid); if (r.ok) { play('claim'); popView(); refreshSheet(); } else toast(r.reason, 'warn'); };
      return h('div', {},
        h('div', { class: 'small muted', style: { margin: '0 2px 10px' } }, 'Der Kommandant bleibt auf dem Posten: Er jagt und arbeitet so lange nicht, sammelt aber bei jedem Leeren Erfahrung. Gut für Jäger, die gerade übrig sind.'),
        o.warden && btn('Kommandanten abziehen', () => pick(null), { cls: 'secondary block' }),
        !list.length && h('div', { class: 'card muted' }, 'Gerade ist niemand frei.'),
        list.map((x) => hunterRow(s, x, { onClick: () => pick(x.uid), right: h('span', { class: 'sort-val good-text' }, `+${gain(x)} %`) })));
    },
  };
}

registerRun('outpost', () => pushView(outpostsView()));
registerRun('plague', (a) => pushView(monsterPlanView(REGIONS[a.data.id].monster)));
registerTile((s) => ({
  icon: '🛖', name: 'Außenposten', sub: outpostCount(s) ? `${outpostCount(s)}/${outpostSlots(s)} besetzt` : 'erobere Gebiete',
  open: () => pushView(outpostsView()), badge: s.outposts?.plague ? '!' : readyOutposts(s),
}));

