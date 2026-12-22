// Wegweiser für neue Dörfer: Begrüßung beim ersten Start und eine Leiste mit dem nächsten Auftrag.
// Verschwindet nach CONFIG.quests.guideUntil abgeholten Aufträgen.
import { game } from '../game.js';
import { CONFIG } from '../config.js';
import { emit } from '../core/bus.js';
import { activeQuests, isComplete, questProgress, claimQuest } from '../systems/quests.js';
import { h } from './dom.js';
import { closeSheet, showModal, toast } from './overlays.js';
import { registerLive } from './live.js';
import { confetti } from './fx.js';
import { play } from './sound.js';
import { newsRows } from './news.js';
import { openHuntersSheet } from './panels/hunters.js';
import { openHuntSheet } from './panels/hunt.js';
import { openQuestsTab } from './panels/quests.js';
import { openRecipes } from './panels/forge.js';
import { openHubSheet } from './panels/hub.js';

export function showIntro() {
  showModal({
    icon: '🏔️',
    title: 'Willkommen im Jägerhort!',
    text: 'Fünf Jäger, eine Felswand und eine Wildnis voller Monster. Ab heute ist das dein Dorf.',
    body: newsRows([
      ['🏹', 'Jagen', 'Schick einen Trupp los oder jag selbst. Jedes Monster hat eine Schwäche.'],
      ['🔨', 'Bauen und schmieden', 'Aus Beute werden Räume, Waffen und Rüstungen. Tippe auf ein ＋ im Fels, um zu bauen.'],
      ['📜', 'Aufträge', 'Oben steht immer dein nächster Schritt. Tippe darauf, dann geht es los.'],
    ]),
    actions: [{ label: 'Los geht’s!' }],
  });
}

// Wohin führt ein Auftrag? (alle übrigen öffnen die Auftragsliste)
const hint = (text) => () => { closeSheet(); toast(text); };
const GO = {
  equip: openHuntersSheet, petsAssigned: openHuntersSheet,
  hunt: () => openHuntSheet('map'), fieldWins: () => openHuntSheet('map'), explore: () => openHuntSheet('explore'),
  craft: () => openRecipes(), heroes: () => openHubSheet('village'),
  build: hint('🔨 Tippe auf ein freies Feld mit ＋ im Fels.'), floors: hint('⛏️ Ganz unten im Dorf: „Neue Ebene graben“.'),
  upgrade: hint('⬆️ Tippe auf einen Raum und dann auf „Ausbauen“.'),
};

// Läuft von allein: solange etwas anderes zu tun ist, zeigt die Leiste lieber das
const WAITING = ['collect', 'population'];

// Leiste unter der Vorratsanzeige – oder null, wenn das Dorf sie nicht mehr braucht
export function guideBar(s) {
  if (s.quests.claimed.length >= CONFIG.quests.guideUntil) return null;
  const list = activeQuests(s);
  const q = list.find((x) => isComplete(s, x)) || list.find((x) => !WAITING.includes(x.type)) || list[0];
  if (!q) return null;
  const done = isComplete(s, q);
  return h('div', { class: `alert guide ${done ? 'done' : ''}`, onClick: () => (GO[q.type] || (() => openQuestsTab('story')))() },
    h('span', { class: 'big' }, done ? '🎁' : '📜'),
    h('div', { class: 'grow' },
      h('div', { class: 'row' }, h('b', { class: 'grow ellipsis' }, q.title), !done && h('span', { class: 'guide-num', dataset: { questNum: q.id } }, `${questProgress(s, q)}/${q.amount}`)),
      h('div', { class: 'small' }, done ? 'Geschafft! Deine Belohnung wartet.' : q.text)),
    done && h('button', { class: 'btn small', onClick: (e) => {
      e.stopPropagation();
      if (claimQuest(game.state, q.id).ok) { play('claim'); confetti(e.clientX, e.clientY, 24); }
    } }, 'Abholen'));
}

registerLive('[data-quest-num]', (el, s) => {
  const q = activeQuests(s).find((x) => x.id === el.dataset.questNum);
  if (!q) return;
  el.textContent = `${questProgress(s, q)}/${q.amount}`;
  if (activeQuests(s).some((x) => isComplete(s, x))) { delete el.dataset.questNum; emit('structure'); } // Leiste zeigt „Abholen“
});
