// Tierbegleiter: Liste (sortieren, filtern, verschmelzen), Details, Zuordnung zu Jägern, Dialog bei neuem Begleiter.
import { game } from '../../game.js';
import { CONFIG } from '../../config.js';
import { COMPANIONS } from '../../data/companions.js';
import { getHunter } from '../../core/state.js';
import {
  getCompanion, companionOf, assignCompanion, unassignCompanion, releaseCompanion,
  bonusLines, companionXpToNext, companionMaxLevel, mergeCandidates, mergeCompanions, fameFactor,
  mergeAll, bestFeed, petPower, petBonusValue, assignFreePets,
} from '../../systems/companions.js';
import { attackPower } from '../../systems/hunters.js';
import { h, btn, bar } from '../dom.js';
import { pushView, popView, toast, showModal } from '../overlays.js';
import { confetti } from '../fx.js';
import { hunterRow } from './common.js';
import { chipRow, pref } from '../listtools.js';

const fail = (r) => { if (!r.ok) toast(r.reason, 'warn'); return r.ok; };
const RARITY = ['', 'häufig', 'selten', 'sehr selten', '✦ legendär', '✦✦ mythisch'];
const ownerOf = (s, c) => (c.hunterUid ? getHunter(s, c.hunterUid) : null);
const starText = (n) => (n ? '★'.repeat(n) : '☆');

// Sortierungen: Schlüssel → [Beschriftung, Wert (größer = weiter oben), Anzeige rechts]
const byBonus = (key, icon, pct) => [icon, (s, c) => petBonusValue(s, c, key), (s, c) => {
  const v = petBonusValue(s, c, key);
  return v ? `${icon} ${pct ? `${Math.round(v * 100)} %` : Math.round(v)}` : '–';
}];
const SORTS = {
  power: ['💪 Stärke', (s, c) => petPower(s, c), (s, c) => `💪 ${Math.round(petPower(s, c))}`],
  rarity: ['💎 Seltenheit', (s, c) => COMPANIONS[c.id].rarity * 1e5 + petPower(s, c), (s, c) => RARITY[COMPANIONS[c.id].rarity]],
  stars: ['★ Sterne', (s, c) => (c.stars || 0) * 1e5 + petPower(s, c), (s, c) => starText(c.stars || 0)],
  level: ['Stufe', (s, c) => c.level * 1e5 + petPower(s, c), (s, c) => `Stf. ${c.level}`],
  kind: ['🐾 Art', (s, c) => petPower(s, c), (s, c) => starText(c.stars || 0)],
  atk: byBonus('atk', '⚔️'), def: byBonus('def', '🛡️'), hp: byBonus('hp', '❤️'), loot: byBonus('loot', '🎲', true),
  finds: byBonus('finds', '🔍', true), rare: byBonus('rare', '✨', true), xp: byBonus('xp', '⭐', true),
};
const SORT_OPTIONS = Object.entries(SORTS).map(([id, [name]]) => [id, name]);
const FILTERS = {
  all: ['Alle', () => true],
  free: ['Frei', (s, c) => !c.hunterUid],
  used: ['Im Einsatz', (s, c) => !!c.hunterUid],
  merge: ['✨ Verschmelzbar', (s, c) => mergeCandidates(s, c.uid).length > 0],
};

function sorted(s, list, key) {
  const [, value] = SORTS[key] || SORTS.power;
  if (key === 'kind') {
    return [...list].sort((a, b) => COMPANIONS[b.id].rarity - COMPANIONS[a.id].rarity || a.id.localeCompare(b.id)
      || (b.stars || 0) - (a.stars || 0) || b.level - a.level);
  }
  return [...list].sort((a, b) => value(s, b) - value(s, a) || b.level - a.level);
}

function companionRow(s, c, { onClick, selected, sortKey = 'power' } = {}) {
  const d = COMPANIONS[c.id];
  const owner = ownerOf(s, c);
  const show = SORTS[sortKey]?.[2];
  return h('button', { class: `list-item pet-row rar-line-${d.rarity} ${selected ? 'selected' : ''}`, onClick },
    h('div', { class: 'avatar pet-avatar' }, d.icon, mergeCandidates(s, c.uid).length > 0 && h('i', { class: 'merge-dot', title: 'verschmelzbar' }, '✨')),
    h('div', { class: 'grow' },
      h('div', { class: 'row' }, h('b', { class: 'ellipsis' }, c.name), c.stars > 0 && h('span', { class: 'pet-stars' }, '★'.repeat(c.stars)),
        h('span', { class: 'muted small ellipsis' }, `${d.name} · Stf. ${c.level}`)),
      h('div', { class: 'small muted ellipsis' }, bonusLines(c.id, c.level, c.stars || 0).join(' · ')),
      h('div', { class: `tiny ${owner ? 'good-text' : 'muted'}` }, owner ? `begleitet ${owner.avatar} ${owner.name}${owner.expUid ? ' (unterwegs)' : ''}` : 'frei')),
    show && h('span', { class: 'sort-val' }, show(s, c)));
}

// Kasten „Verschmelzen“: zeigt je Tierart, was herauskommt – einzeln oder alles mit einem Tipp.
const starLine = (o) => Object.entries(o).sort((a, b) => b[0] - a[0]).map(([st, n]) => `${n}× ${starText(Number(st))}`).join(' + ');
function mergeCard(s) {
  const plan = mergeAll(s, { dry: true });
  if (!plan.count) return null;
  const many = plan.count > 1;
  const row = (g) => h('div', { class: 'row merge-row' },
    h('span', { class: 'merge-icon' }, COMPANIONS[g.id].icon),
    h('div', { class: 'grow small' }, h('b', {}, COMPANIONS[g.id].name),
      h('div', { class: 'muted' }, `${starLine(g.before)}  →  `, h('b', { class: 'gold-text' }, starLine(g.after)))),
    btn('Vereinen', (e) => {
      const r = mergeAll(s, { id: g.id });
      if (!r.count) return;
      confetti(e.clientX, e.clientY, 26);
      toast(`✨ ${COMPANIONS[g.id].icon} ${COMPANIONS[g.id].name}: jetzt ${starLine(r.groups[0].after)}`);
    }, { cls: 'secondary small', title: `${COMPANIONS[g.id].name} verschmelzen` }));
  const askAll = () => showModal({
    icon: '✨',
    title: `${plan.count} Verschmelzung${many ? 'en' : ''}?`,
    text: 'Verbraucht werden nur freie Tiere. Wer einen Jäger begleitet, bleibt und wird stärker. Die höchste Stufe bleibt erhalten.',
    body: h('div', { class: 'loot-list' }, plan.groups.map((g) => h('div', { class: 'loot' }, `${COMPANIONS[g.id].icon} ${COMPANIONS[g.id].name}: ${starLine(g.before)} → ${starLine(g.after)}`))),
    actions: [
      { label: '✨ Verschmelzen', onClick: () => { const r = mergeAll(game.state); confetti(undefined, undefined, 40); toast(`✨ ${r.count} Verschmelzung${r.count > 1 ? 'en' : ''} – deine Begleiter sind stärker geworden!`); } },
      { label: 'Abbrechen', cls: 'secondary' },
    ],
  });
  return h('div', { class: 'card merge-all' },
    h('div', { class: 'row' }, h('b', { class: 'grow' }, `✨ ${plan.count} Verschmelzung${many ? 'en' : ''} möglich`), btn('Alle verschmelzen', askAll, { cls: 'small' })),
    plan.groups.map(row));
}

// Übersicht aller Begleiter (aus dem Jäger-Menü).
export function companionsView() {
  return {
    id: 'companions',
    title: () => `🐾 Begleiter (${game.state.companions.length})`,
    render: () => {
      const s = game.state;
      const key = pref('petSort', 'power');
      const filter = FILTERS[pref('petFilter', 'all')] || FILTERS.all;
      const list = sorted(s, s.companions.filter((c) => filter[1](s, c)), key);
      const free = s.companions.filter((c) => !c.hunterUid).length;
      const without = s.hunters.filter((x) => !x.expUid && !companionOf(s, x)).length;
      const n = Math.min(free, without);
      let group = null;
      return h('div', {},
        !s.companions.length && h('div', { class: 'card center' },
          h('div', { class: 'big-icon' }, '🐾'),
          h('p', { class: 'small' }, 'Noch keine Begleiter. Jungtiere schließen sich manchmal auf Erkundungen an, stecken in Ältestenkisten oder kommen als Auftragsbelohnung.')),
        mergeCard(s),
        n > 0 && h('div', { class: 'btn-row', style: { marginTop: 0, marginBottom: '8px' } },
          btn(`🤝 Freie Tiere verteilen (${n})`, () => {
            const k = assignFreePets(s, [...s.hunters].sort((a, b) => attackPower(s, b) - attackPower(s, a)));
            toast(`🤝 ${k} Begleiter verteilt – die stärksten Tiere zu den stärksten Jägern.`);
          }, { cls: 'secondary' })),
        s.companions.length > 1 && chipRow('petSort', SORT_OPTIONS, 'power', { label: 'Sortieren' }),
        s.companions.length > 1 && chipRow('petFilter', Object.entries(FILTERS).map(([id, [name, fn]]) => [id, `${name} (${s.companions.filter((c) => fn(s, c)).length})`]), 'all', { label: 'Zeigen' }),
        s.companions.length > 0 && !list.length && h('div', { class: 'card muted small' }, 'Hier ist gerade kein Tier.'),
        list.map((c) => {
          const head = key === 'kind' && group !== c.id
            ? h('div', { class: 'section-title' }, `${COMPANIONS[c.id].icon} ${COMPANIONS[c.id].name} (${list.filter((x) => x.id === c.id).length})`) : null;
          group = c.id;
          return [head, companionRow(s, c, { sortKey: key, onClick: () => pushView(companionView(c.uid)) })];
        }));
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
      const feed = bestFeed(s, uid);
      const merge = (m, e) => { if (fail(mergeCompanions(s, uid, m.uid))) confetti(e.clientX, e.clientY, 30); };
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
          h('div', { class: 'row' }, h('b', { class: 'grow' }, `✨ Verschmelzen → ${'★'.repeat(stars + 1)}`),
            feed && btn(`✨ Mit ${feed.name} (Stf. ${feed.level})`, (e) => merge(feed, e), { cls: 'small' })),
          h('div', { class: 'small muted' }, `Zwei ${d.name} mit gleich vielen Sternen werden zu einem: +${Math.round(CONFIG.companions.starBonus * 100)} % auf alle Boni je Stern und ${CONFIG.companions.levelsPerStar} Stufen mehr. Die höhere Stufe bleibt.`),
          h('div', { class: 'small', style: { marginTop: '4px', color: 'var(--good)' } }, `Danach: ${bonusLines(c.id, c.level, stars + 1).join(' · ')}`),
          !mates.length && h('div', { class: 'small muted', style: { marginTop: '6px' } }, `Du brauchst einen zweiten ${d.name}${stars ? ` mit ${'★'.repeat(stars)}` : ''}.`),
          mates.filter((m) => m !== feed).length > 0 && h('details', { class: 'more' }, h('summary', { class: 'small muted' }, `Anderes Tier wählen (${mates.length})`),
            mates.map((m) => h('div', { class: 'row', style: { marginTop: '6px' } },
              h('span', { class: 'grow small' }, `${d.icon} ${m.name} · Stf. ${m.level}${ownerOf(s, m) ? ` · bei ${ownerOf(s, m).name}` : ''}`),
              btn('✨ Verschmelzen', (e) => {
                if (ownerOf(s, m) && !confirm(`${m.name} begleitet ${ownerOf(s, m).name} und geht in ${c.name} auf. Trotzdem verschmelzen?`)) return;
                merge(m, e);
              }, { cls: 'small secondary' }))))),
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

// Jäger für einen Begleiter auswählen (ohne Begleiter zuerst, dann nach Angriff).
function petHunterPicker(compUid) {
  return {
    id: 'pet-hunter',
    title: 'Jäger wählen',
    render: () => {
      const s = game.state;
      const c = getCompanion(s, compUid);
      if (!c) return null;
      const list = s.hunters.filter((x) => !x.expUid)
        .sort((a, b) => (companionOf(s, a) ? 1 : 0) - (companionOf(s, b) ? 1 : 0) || attackPower(s, b) - attackPower(s, a));
      return h('div', {}, list.map((x) => {
        const pet = companionOf(s, x);
        return hunterRow(s, x, {
          selected: c.hunterUid === x.uid,
          right: pet && pet.uid !== compUid ? h('span', { class: 'small muted' }, `hat ${COMPANIONS[pet.id].icon}`) : h('span', { class: 'sort-val' }, `⚔️ ${Math.round(attackPower(s, x))}`),
          onClick: () => { if (fail(assignCompanion(s, compUid, x))) { confetti(window.innerWidth / 2, window.innerHeight / 2, 14); popView(); } },
        });
      }));
    },
  };
}

// Begleiter für einen Jäger auswählen (aus den Jäger-Details): freie zuerst, sortierbar.
export function hunterPetPicker(hunterUid) {
  return {
    id: 'hunter-pet',
    title: 'Begleiter wählen',
    render: () => {
      const s = game.state;
      const x = getHunter(s, hunterUid);
      if (!x) return null;
      const current = companionOf(s, x);
      const key = pref('petSort', 'power');
      const all = sorted(s, s.companions, key);
      const row = (c) => companionRow(s, c, {
        selected: current?.uid === c.uid, sortKey: key,
        onClick: () => { if (fail(assignCompanion(s, c.uid, x))) popView(); },
      });
      const free = all.filter((c) => !c.hunterUid || c === current);
      const used = all.filter((c) => c.hunterUid && c !== current);
      return h('div', {},
        current && btn(`${COMPANIONS[current.id].icon} ${current.name} abnehmen`, () => { if (fail(unassignCompanion(s, current.uid))) popView(); }, { cls: 'secondary block' }),
        !all.length && h('div', { class: 'card muted small' }, 'Noch keine Begleiter. Jungtiere findest du auf Erkundungen und in Ältestenkisten.'),
        all.length > 1 && h('div', { style: { marginTop: '8px' } }, chipRow('petSort', SORT_OPTIONS, 'power', { label: 'Sortieren' })),
        free.map(row),
        used.length > 0 && h('div', { class: 'section-title' }, 'Begleiten schon jemanden'),
        used.map(row));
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
