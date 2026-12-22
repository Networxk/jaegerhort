// Helden: laufende Saga, wartende Helden, Heldensterne und der Auftritt beim Beitritt. Logik in systems/heroes.js.
import { game } from '../../game.js';
import { CONFIG } from '../../config.js';
import { HEROES } from '../../data/heroes.js';
import { GEAR } from '../../data/items.js';
import { heroList, sagaInfo, startSaga, finishStep, starStatus, addStar, stepReward, waitingHeroes, joinedHeroes, heroHunter, heroState } from '../../systems/heroes.js';
import { auraScale, heroStars } from '../../systems/heroaura.js';
import { hunterStatus } from '../../systems/hunters.js';
import { gearName } from '../../systems/gear.js';
import { h, btn, bar, fmt } from '../dom.js';
import { pushView, refreshSheet, toast, showModal } from '../overlays.js';
import { confetti } from '../fx.js';
import { play } from '../sound.js';
import { figureEl } from '../figures.js';
import { rewardLabel } from './daily.js';
import { hunterView } from './hunters.js';
import { registerTile, registerRun } from '../hubparts.js';

const pct = (v) => `${Math.round(v * 100)} %`;
const AURA = {
  atk: (v) => `⚔️ +${pct(v)} Angriff für alle`,
  def: (v) => `🛡️ +${pct(v)} Schutz für alle`,
  heal: (v) => `🧪 Heiltränke ${pct(v)} stärker`,
  coins: (v) => `🪙 +${pct(v)} Münzen je Jagd`,
  loot: (v) => `🎒 ${v >= 1 ? `${Math.floor(v)} Beute extra${v % 1 > 0.005 ? ` und ${pct(v % 1)} Chance auf eine weitere` : ''}` : `${pct(v)} Chance auf 1 Beute extra`}`,
  time: (v) => `⏱ ${pct(Math.min(0.5, v))} kürzere Jagden`,
  pet: (v) => `🐾 Begleiter ${pct(v)} stärker`,
};
// Aura eines Helden in Worten, mit den Werten seiner aktuellen Sterne
export const auraLines = (state, id) => Object.entries(HEROES[id].aura).map(([k, v]) => AURA[k](v * auraScale(state, id)));
const fullName = (def) => `${def.name}, ${def.title[0].toLowerCase()}${def.title.slice(1)}`; // „Kael, der Fährtenleser“
const starText = (n) => '★'.repeat(n) + '☆'.repeat(CONFIG.heroes.stars.length - n);
const fig = (id, cls = '', hunter = null) => figureEl(hunter || { hero: id, uid: 1, avatar: HEROES[id].avatar }, hunter ? game.state : null, `hero-pic ${cls}`);

export function heroesView() {
  return {
    id: 'heroes',
    title: '🌟 Helden',
    render: () => {
      const s = game.state;
      const list = heroList(s);
      const by = (st) => list.filter((x) => x.status === st);
      const saga = sagaInfo(s);
      const ready = by('ready'); const joined = by('joined'); const locked = by('locked');
      return h('div', {},
        h('div', { class: 'small muted', style: { margin: '0 2px 10px' } }, 'Jeder Held hat seine eigene Saga. Er kommt so stark wie deine besten Jäger, mit eigener Ausrüstung. Im Trupp stärkt er alle anderen, und wenn du selbst jagst, hat er eine Heldenkraft. Helden brauchen kein Bett.'),
        saga && sagaCard(s, saga),
        ready.length > 0 && h('div', { class: 'section-title' }, saga ? 'Warten noch auf dich' : 'Beginne eine Heldensaga'),
        ready.map((x) => waitingCard(s, x, !!saga)),
        joined.length > 0 && h('div', { class: 'section-title' }, `In deinem Dorf (${joined.length}/${list.length})`),
        joined.map((x) => h('button', { class: 'list-item hero-row', onClick: () => pushView(heroView(x.id)) },
          fig(x.id, 'small', x.hunter),
          h('div', { class: 'grow' },
            h('div', { class: 'row' }, h('b', {}, x.def.name), h('span', { class: 'muted small' }, `Stf. ${x.hunter.level}`), h('span', { class: 'hero-stars' }, starText(x.stars))),
            h('div', { class: 'small muted' }, `${hunterStatus(s, x.hunter).text} · ${x.def.power.icon} ${x.def.power.name}`),
            h('div', { class: 'small good-text' }, auraLines(s, x.id).join(' · '))),
          starStatus(s, x.id).ok ? h('span', { class: 'tag gold' }, '★ möglich') : h('span', { class: 'muted' }, '›'))),
        locked.length > 0 && h('div', { class: 'section-title' }, 'Noch unbekannt'),
        locked.map((x) => h('div', { class: 'list-item hero-row locked' }, fig(x.id, 'small'),
          h('div', { class: 'grow' }, h('b', {}, '???'), h('div', { class: 'small muted' }, `Man hört von diesem Helden, sobald du ein Monster der Stufe ${x.def.tier} erlegt hast.`)))));
    },
  };
}

const dots = (n, i) => h('div', { class: 'saga-dots' }, Array.from({ length: n }, (_, k) => h('i', { class: k < i ? 'done' : k === i ? 'now' : '' })));

function sagaCard(s, x) {
  const { def, step } = x;
  return h('div', { class: `card saga-card ${x.done ? 'card-ready' : ''}` },
    h('div', { class: 'row' }, fig(x.id),
      h('div', { class: 'grow' },
        h('div', { class: 'season-kicker' }, `Heldensaga · Schritt ${x.index + 1} von ${def.steps.length}`),
        h('b', { class: 'chapter-title' }, fullName(def)),
        dots(def.steps.length, x.index))),
    h('p', { class: 'saga-say' }, step.say),
    h('div', { class: 'small' }, h('b', {}, step.text)),
    h('div', { class: 'row small', style: { marginTop: '6px' } }, h('div', { class: 'grow' }, bar(x.progress / x.amount, x.done ? 'hp' : 'xp')), h('b', {}, `${fmt(x.progress)}/${fmt(x.amount)}`)),
    h('div', { class: 'small muted', style: { marginTop: '4px' } }, 'Lohn: ', rewardLabel(s, stepReward(x.id), false), x.last ? ` – und ${def.name} schließt sich dir an` : ''),
    x.done && h('div', { class: 'btn-row' }, btn(x.last ? `🤝 ${def.name} begrüßen` : '📖 Weiter in der Saga', () => advanceSaga(), { cls: 'block' })));
}

function advanceSaga() {
  const s = game.state;
  const r = finishStep(s);
  if (!r.ok) { toast(r.reason, 'warn'); return; }
  play('claim');
  const next = !r.joined && sagaInfo(s);
  if (next) sagaModal(next, `Nächster Schritt: ${next.def.name}`);
  refreshSheet();
}
const sagaModal = (x, title, text = '') => showModal({
  icon: x.def.icon, title, text,
  body: h('div', {}, h('p', { class: 'saga-say' }, x.step.say), h('p', { class: 'small' }, h('b', {}, x.step.text))),
  actions: [{ label: 'Los geht’s!' }],
});

function waitingCard(s, x, busy) {
  const begin = () => {
    if (busy && !confirm(`Zur Saga von ${x.def.name} wechseln? Erledigte Schritte der laufenden Saga bleiben, nur der Zähler des aktuellen Schritts beginnt später neu.`)) return;
    const r = startSaga(s, x.id);
    if (!r.ok) { toast(r.reason, 'warn'); return; }
    play('achievement');
    sagaModal(sagaInfo(s), `Heldensaga: ${x.def.name}`, x.steps ? '' : x.def.intro);
    refreshSheet();
  };
  return h('div', { class: 'card hero-wait' },
    h('div', { class: 'row' }, fig(x.id),
      h('div', { class: 'grow' }, h('b', { class: 'chapter-title' }, fullName(x.def)),
        h('div', { class: 'small good-text' }, auraLines(s, x.id).join(' · ')),
        h('div', { class: 'small muted' }, `${x.def.power.icon} ${x.def.power.name}: ${x.def.power.text}`))),
    h('p', { class: 'saga-say' }, x.def.intro),
    h('div', { class: 'btn-row' }, btn(busy ? '🔁 Zu dieser Saga wechseln' : x.steps ? '📖 Saga fortsetzen' : '📖 Saga beginnen', begin, { cls: `block ${busy ? 'secondary' : ''}` })));
}

export function heroView(id) {
  return {
    id: 'hero',
    title: () => `${HEROES[id].icon} ${HEROES[id].name}`,
    render: () => {
      const s = game.state;
      const def = HEROES[id];
      const x = heroHunter(s, id);
      if (!x) return null;
      const stars = heroStars(s, id);
      const st = starStatus(s, id);
      return h('div', {},
        h('div', { class: 'card hero-stage' },
          fig(id, 'big', x),
          h('b', { class: 'chapter-title' }, def.title),
          h('div', { class: 'hero-stars large' }, starText(stars)),
          h('p', { class: 'saga-say center' }, `„${def.motto}“`)),
        h('div', { class: 'card' },
          h('b', {}, 'Aura für den ganzen Trupp'),
          auraLines(s, id).map((l) => h('div', { class: 'small', style: { marginTop: '4px' } }, l)),
          h('b', { style: { display: 'block', marginTop: '10px' } }, `Heldenkraft: ${def.power.icon} ${def.power.name}`),
          h('div', { class: 'small', style: { marginTop: '2px' } }, def.power.text),
          h('div', { class: 'tiny muted', style: { marginTop: '4px' } }, `Ersetzt den Rudelangriff (💥), wenn du ${def.name} selbst führst.${stars ? ` Durch Sterne +${stars * 12} % stärker.` : ''}`)),
        h('div', { class: 'card' },
          h('b', {}, st.max ? '★ Alle Heldensterne verliehen' : `Heldenstern ${stars + 1} von ${CONFIG.heroes.stars.length}`),
          h('div', { class: 'small muted', style: { marginTop: '2px' } }, st.max ? `${def.name} hat den höchsten Ruhm erreicht.` : `Aura +${pct(CONFIG.heroes.auraPerStar)} und Heldenkraft +12 % stärker.`),
          st.cost && h('div', { class: 'row wrap small', style: { marginTop: '6px' } },
            h('span', { class: `tag ${(s.bounties?.marks || 0) >= st.cost.marks ? 'good' : 'bad'}` }, `🎖️ ${s.bounties?.marks || 0}/${st.cost.marks} Jagdmarken`),
            h('span', { class: `tag ${s.resources.coins >= st.cost.coins ? 'good' : 'bad'}` }, `🪙 ${fmt(st.cost.coins)}`)),
          st.cost && h('div', { class: 'btn-row' }, btn('★ Stern verleihen', (e) => {
            const r = addStar(s, id);
            if (!r.ok) { toast(r.reason, 'warn'); return; }
            play('achievement'); confetti(e.clientX, e.clientY, 40);
            toast(`★ ${def.name} hat jetzt ${r.stars} ${r.stars === 1 ? 'Stern' : 'Sterne'}!`);
          }, { cls: 'block', disabled: !st.ok })),
          st.cost && !st.ok && h('div', { class: 'tiny muted' }, `${st.reason}. Jagdmarken gibt es für Kopfgelder, Sagen und befreite Außenposten.`)),
        h('div', { class: 'btn-row' }, btn(`🧑 ${def.name} verwalten`, () => pushView(hunterView(x.uid)), { cls: 'secondary block' })),
        h('details', { class: 'card chapter-story' }, h('summary', {}, '📖 Die Heldensaga nachlesen'),
          h('p', {}, def.intro), def.steps.map((q) => h('p', {}, q.say)), h('p', {}, def.join)));
    },
  };
}

// ── Auftritte (aus ui/app.js) ────────────────────────────
export function showHeroJoined({ id, uid, log = [] }) {
  const def = HEROES[id];
  const hunter = game.state.hunters.find((x) => x.uid === uid);
  const own = ['weapon', 'armor'].map((slot) => game.state.inventory.gear.find((g) => g.uid === hunter?.[slot])).filter(Boolean);
  showModal({
    title: `${def.name} schließt sich dir an!`,
    text: def.join,
    body: h('div', { class: 'hero-stage' }, fig(id, 'big', hunter),
      h('p', { class: 'saga-say center' }, `„${def.motto}“`),
      auraLines(game.state, id).map((l) => h('div', { class: 'small' }, l)),
      h('div', { class: 'small' }, `${def.power.icon} ${def.power.name}: ${def.power.text}`),
      own.length > 0 && h('div', { class: 'small' }, `Bringt mit: ${own.map((g) => `${GEAR[g.id].icon} ${gearName(g)}`).join(' und ')}`),
      log.length > 0 && h('div', { class: 'small muted', style: { marginTop: '6px' } }, log.join(' · '))),
    onShow: () => { play('achievement'); setTimeout(() => confetti(window.innerWidth / 2, window.innerHeight * 0.3, 60), 300); },
    actions: [{ label: 'Willkommen im Jägerhort!' }],
  });
}

registerRun('hero', () => {
  const x = sagaInfo(game.state);
  if (x?.done) advanceSaga(); else pushView(heroesView());
});
registerTile((s) => {
  const x = sagaInfo(s); const wait = waitingHeroes(s).length; const n = joinedHeroes(s).length;
  if (!n && !x && !wait) return { icon: '🌟', name: 'Helden', sub: 'ab Monster-Stufe 3', open: () => pushView(heroesView()) };
  return { icon: '🌟', name: 'Helden', sub: x ? `Saga: ${x.progress}/${x.amount}` : wait ? `${wait} ${wait > 1 ? 'warten' : 'wartet'}` : `${n} im Dorf`, open: () => pushView(heroesView()), badge: x?.done || (!x && wait && !heroState(s).saga) ? '!' : 0 };
});
