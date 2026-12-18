// Tierbegleiter: Liste, Details, Zuordnung zu Jägern, Dialog bei neuem Begleiter.
import { game } from '../../game.js';
import { CONFIG } from '../../config.js';
import { COMPANIONS } from '../../data/companions.js';
import { getHunter } from '../../core/state.js';
import {
  getCompanion, companionOf, assignCompanion, unassignCompanion, releaseCompanion,
  bonusLines, companionXpToNext, companionMaxLevel, mergeCandidates, mergeCompanions, fameFactor,
} from '../../systems/companions.js';
import { attackPower } from '../../systems/hunters.js';
import { h, btn, bar } from '../dom.js';
import { pushView, popView, toast, showModal } from '../overlays.js';
import { confetti } from '../fx.js';
import { hunterRow } from './common.js';

const fail = (r) => { if (!r.ok) toast(r.reason, 'warn'); return r.ok; };
const RARITY = ['', 'häufig', 'selten', 'sehr selten', '✦ legendär', '✦✦ mythisch'];
const ownerOf = (s, c) => (c.hunterUid ? getHunter(s, c.hunterUid) : null);

function companionRow(s, c, { onClick, selected } = {}) {
  const d = COMPANIONS[c.id];
  const owner = ownerOf(s, c);
  return h('button', { class: `list-item ${selected ? 'selected' : ''}`, onClick },
    h('div', { class: 'avatar pet-avatar' }, d.icon),
    h('div', { class: 'grow' },
      h('div', { class: 'row' }, h('b', { class: 'ellipsis' }, c.name), c.stars > 0 && h('span', { class: 'pet-stars' }, '★'.repeat(c.stars)), h('span', { class: 'muted small' }, `${d.name} · Stf. ${c.level}`)),
      h('div', { class: 'small muted ellipsis' }, bonusLines(c.id, c.level, c.stars || 0).join(' · '))),
    h('span', { class: `tag ${owner ? 'good' : ''}` }, owner ? `${owner.avatar} ${owner.name}` : 'frei'));
}

// Übersicht aller Begleiter (aus dem Jäger-Menü).
export function companionsView() {
  return {
    id: 'companions',
    title: () => `🐾 Begleiter (${game.state.companions.length})`,
    render: () => {
      const s = game.state;
      const list = [...s.companions].sort((a, b) => (a.hunterUid ? 1 : 0) - (b.hunterUid ? 1 : 0) || b.level - a.level);
      return h('div', {},
        h('div', { class: 'small muted', style: { margin: '0 2px 10px' } },
          'Jeder Jäger kann einen Begleiter haben. Begleiter kämpfen mit, sammeln Erfahrung auf Jagden und Erkundungen und werden dabei stärker.'),
        !list.length && h('div', { class: 'card center' },
          h('div', { class: 'big-icon' }, '🐾'),
          h('p', { class: 'small' }, 'Noch keine Begleiter. Jungtiere schließen sich manchmal auf Erkundungen an, stecken in Ältestenkisten oder kommen als Auftragsbelohnung.')),
        list.map((c) => companionRow(s, c, { onClick: () => pushView(companionView(c.uid)) })));
    },
  };
}

export function companionView(uid) {
  return {
    id: 'companion',
    title: () => { const c = getCompanion(game.state, uid); return c ? `${COMPANIONS[c.id].icon} ${c.name}` : ''; },
    render: () => {
      const s = game.state;
      const c = getCompanion(s, uid);
      if (!c) return null;
      const d = COMPANIONS[c.id];
      const owner = ownerOf(s, c);
      const stars = c.stars || 0;
      const max = c.level >= companionMaxLevel(c);
      const mates = mergeCandidates(s, uid);
      return h('div', {},
        h('div', { class: `card pet-hero stars-${stars}` },
          h('div', { class: 'pet-big' }, d.icon),
          h('div', { class: 'row' }, h('b', {}, d.name), stars > 0 && h('span', { class: 'pet-stars big' }, '★'.repeat(stars)), h('span', { class: `tag rar-${d.rarity}` }, RARITY[d.rarity]), h('span', { class: 'tag' }, `Stufe ${c.level}/${companionMaxLevel(c)}`)),
          h('p', { class: 'small', style: { margin: '6px 0' } }, d.desc),
          max ? h('div', { class: 'small muted' }, stars < CONFIG.companions.maxStars ? 'Höchste Stufe – mit einem Verschmelzen geht es weiter.' : 'Höchste Stufe erreicht')
            : h('div', {}, h('div', { class: 'small muted' }, `Erfahrung ${Math.floor(c.xp)}/${companionXpToNext(c.level)} – wächst auf Jagden und Erkundungen`),
              bar(c.xp / companionXpToNext(c.level), 'xp'))),
        h('div', { class: 'card' }, h('b', {}, 'Boni'),
          bonusLines(c.id, c.level, stars).map((t) => h('div', { class: 'small', style: { marginTop: '4px' } }, t)),
          d.fameScale && h('div', { class: 'small', style: { marginTop: '4px', color: 'var(--gold)' } }, `🏅 Ruhm verstärkt alle Boni: ×${fameFactor(s, c.id).toFixed(2)} (+${Math.round(d.fameScale * 100)} % je Ruhmesstufe)`),
          d.rankScale && h('div', { class: 'small', style: { marginTop: '4px', color: 'var(--gold)' } }, `🎖️ Jägerrang verstärkt alle Boni: ×${fameFactor(s, c.id).toFixed(2)} (+${Math.round(d.rankScale * 100)} % je Rang über 35)`),
          !max && h('div', { class: 'small muted', style: { marginTop: '6px' } }, `Nächste Stufe: ${bonusLines(c.id, c.level + 1, stars).join(' · ')}`)),
        stars < CONFIG.companions.maxStars && h('div', { class: 'card merge-card' },
          h('b', {}, `✨ Verschmelzen → ${'★'.repeat(stars + 1)}`),
          h('div', { class: 'small muted' }, `Zwei ${d.name} mit gleich vielen Sternen werden zu einem: +${Math.round(CONFIG.companions.starBonus * 100)} % auf alle Boni je Stern und ${CONFIG.companions.levelsPerStar} Stufen mehr. Die höhere Stufe bleibt, das andere Tier geht dabei auf.`),
          h('div', { class: 'small', style: { marginTop: '4px', color: 'var(--good)' } }, `Danach: ${bonusLines(c.id, c.level, stars + 1).join(' · ')}`),
          mates.length
            ? mates.map((m) => h('div', { class: 'row', style: { marginTop: '6px' } },
              h('span', { class: 'grow small' }, `${d.icon} ${m.name} · Stf. ${m.level}${ownerOf(s, m) ? ` · bei ${ownerOf(s, m).name}` : ''}`),
              btn('✨ Verschmelzen', (e) => {
                if (!confirm(`${m.name} mit ${c.name} verschmelzen? ${m.name} geht dabei in ${c.name} auf.`)) return;
                if (fail(mergeCompanions(s, uid, m.uid))) confetti(e.clientX, e.clientY, 30);
              }, { cls: 'small' })))
            : h('div', { class: 'small muted', style: { marginTop: '6px' } }, `Du brauchst einen zweiten ${d.name}${stars ? ` mit ${'★'.repeat(stars)}` : ''}.`)),
        h('div', { class: 'section-title' }, 'Begleitet'),
        owner
          ? hunterRow(s, owner, { onClick: () => pushView(petHunterPicker(uid)), right: h('span', { class: 'muted small' }, 'Wechseln ›') })
          : h('div', { class: 'card muted small' }, 'Noch niemanden.'),
        h('div', { class: 'btn-row' },
          btn(owner ? '🔁 Anderem Jäger geben' : '🤝 Einem Jäger geben', () => pushView(petHunterPicker(uid))),
          owner && btn('Abnehmen', () => fail(unassignCompanion(s, uid)), { cls: 'secondary' })),
        h('div', { class: 'btn-row' },
          btn('Freilassen', () => {
            if (confirm(`${c.name} wirklich in die Wildnis entlassen? Das lässt sich nicht rückgängig machen.`) && fail(releaseCompanion(s, uid))) popView();
          }, { cls: 'danger' })));
    },
  };
}

// Jäger für einen Begleiter auswählen.
function petHunterPicker(compUid) {
  return {
    id: 'pet-hunter',
    title: 'Jäger wählen',
    render: () => {
      const s = game.state;
      const c = getCompanion(s, compUid);
      if (!c) return null;
      const list = s.hunters.filter((x) => !x.expUid).sort((a, b) => attackPower(s, b) - attackPower(s, a));
      return h('div', {}, list.map((x) => {
        const pet = companionOf(s, x);
        return hunterRow(s, x, {
          selected: c.hunterUid === x.uid,
          right: pet && pet.uid !== compUid ? h('span', { class: 'small muted' }, `hat ${COMPANIONS[pet.id].icon}`) : null,
          onClick: () => { if (fail(assignCompanion(s, compUid, x))) { confetti(window.innerWidth / 2, window.innerHeight / 2, 14); popView(); } },
        });
      }));
    },
  };
}

// Begleiter für einen Jäger auswählen (aus den Jäger-Details).
export function hunterPetPicker(hunterUid) {
  return {
    id: 'hunter-pet',
    title: 'Begleiter wählen',
    render: () => {
      const s = game.state;
      const x = getHunter(s, hunterUid);
      if (!x) return null;
      const current = companionOf(s, x);
      const list = [...s.companions].sort((a, b) => (a.hunterUid ? 1 : 0) - (b.hunterUid ? 1 : 0) || b.level - a.level);
      return h('div', {},
        current && btn(`${COMPANIONS[current.id].icon} ${current.name} abnehmen`, () => { if (fail(unassignCompanion(s, current.uid))) popView(); }, { cls: 'secondary block' }),
        !list.length && h('div', { class: 'card muted small' }, 'Noch keine Begleiter. Jungtiere findest du auf Erkundungen und in Ältestenkisten.'),
        h('div', { style: { height: '8px' } }),
        list.map((c) => companionRow(s, c, {
          selected: current?.uid === c.uid,
          onClick: () => { if (fail(assignCompanion(s, c.uid, x))) popView(); },
        })));
    },
  };
}

// Dialog, wenn ein neuer Begleiter dazukommt. onAssign öffnet die Zuordnung (vom Aufrufer).
export function showNewCompanion(c, onAssign) {
  const d = COMPANIONS[c.id];
  showModal({
    icon: d.icon,
    iconClass: 'pet-new',
    title: 'Neuer Begleiter!',
    text: `${c.name} der ${d.name} schließt sich dem Dorf an. ${d.desc}`,
    body: h('div', { class: 'loot-list' }, bonusLines(c.id, c.level).map((t) => h('div', { class: 'loot' }, t))),
    actions: [{ label: '🤝 Einem Jäger geben', onClick: onAssign }, { label: 'Später', cls: 'secondary' }],
    onShow: () => setTimeout(() => confetti(window.innerWidth / 2, window.innerHeight * 0.35, 30), 300),
  });
}

