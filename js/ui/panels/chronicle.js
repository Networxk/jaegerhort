// Chronik des Jägerhorts: aktuelles Kapitel (Geschichte, Aufträge, Belohnung), Vorschau aufs nächste,
// Ankündigung neuer Kapitel. Daten in data/chapters.js, Logik in systems/chapters.js.
import { CHAPTERS, chapterById } from '../../data/chapters.js';
import { MONSTERS } from '../../data/monsters.js';
import { DECOR } from '../../data/decor.js';
import { COMPANIONS } from '../../data/companions.js';
import { ELIXIRS } from '../../data/elixirs.js';
import { CHESTS } from '../../data/chests.js';
import { MATERIALS } from '../../data/items.js';
import { currentChapter, nextChapter, chapterQuests, claimChapterQuest, chapterDone, chapterDate } from '../../systems/chapters.js';
import { h, btn, bar, fmt, fmtTime } from '../dom.js';
import { CONFIG } from '../../config.js';
import { chapterOpen } from '../../systems/chapteropen.js';
import { startSiege, chapterSiegeStatus, chapterSiegeWon } from '../../systems/siege.js';
import { siegeView } from './siege.js';
import { showModal, toast, pushView } from '../overlays.js';
import { confetti } from '../fx.js';
import { portraitEl } from '../portraits.js';

const fmtDate = (ms) => new Date(ms).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });

export function rewardLine(r = {}) {
  const parts = [];
  if (r.resources?.coins) parts.push(`${fmt(r.resources.coins)} 🪙`);
  for (const [k, v] of Object.entries(r.chests || {})) parts.push(`${v}× ${CHESTS[k].icon}`);
  for (const [k, v] of Object.entries(r.mats || {})) parts.push(`${v} ${MATERIALS[k]?.icon || k}`);
  for (const k of Object.keys(r.companions || {})) parts.push(`${COMPANIONS[k].icon} ${COMPANIONS[k].name}${COMPANIONS[k].rarity >= 4 ? ' (legendär)' : ''}`);
  for (const [k, v] of Object.entries(r.elixirs || {})) parts.push(`${v}× ${ELIXIRS[k].icon}`);
  if (r.decor) parts.push(`${DECOR[r.decor]?.icon} ${DECOR[r.decor]?.name}`);
  if (r.fame) parts.push(`+${r.fame} Ruhm`);
  return parts.join(' · ');
}

export function chronicleBlock(s) {
  const ch = currentChapter(s);
  const next = nextChapter(s);
  const doneCount = CHAPTERS.filter((c) => chapterDone(s, c.id)).length;
  return h('div', {},
    h('div', { class: 'section-title' }, `📖 Chronik des Jägerhorts · ${doneCount}/${CHAPTERS.length} Kapitel`),
    ch ? chapterCard(s, ch) : !next && h('div', { class: 'card center chronicle-done' }, '🏆 Die Chronik ist vollendet. Alle sechs Urwesen sind bezwungen – der Weltboss kehrt jede Woche zurück.'),
    // Anstürme abgeschlossener Kapitel, die noch offen sind
    CHAPTERS.filter((c) => c !== ch && chapterOpen(s, c.id) && !chapterSiegeWon(s, c.id)).map((c) => h('div', { class: 'card' }, siegeBlock(s, c))),
    next && teaser(s, next));
}

function chapterCard(s, ch) {
  const m = MONSTERS[ch.monster];
  const quests = chapterQuests(s, ch.id);
  return h('div', { class: 'card chapter-card' },
    h('div', { class: 'row', style: { alignItems: 'flex-start' } },
      portraitEl(ch.monster, { cls: 'chapter-portrait' }),
      h('div', { class: 'grow' },
        h('div', { class: 'small muted' }, `Kapitel ${ch.id}`),
        h('b', { class: 'chapter-title' }, `${ch.icon} ${ch.title}`),
        h('div', { class: 'small' }, `Urwesen: ${m.icon} ${m.name} (Stufe ${m.tier})`),
        h('div', { class: 'small feature' }, ch.feature))),
    h('details', { class: 'chapter-story' }, h('summary', { class: 'small' }, 'Geschichte lesen'), h('p', { class: 'small' }, ch.story)),
    quests.map((q) => h('div', { class: `chapter-quest ${q.claimed ? 'claimed' : q.locked ? 'locked' : q.complete ? 'ready' : ''}` },
      h('div', { class: 'row' },
        h('b', { class: 'grow' }, `${q.claimed ? '✅' : q.locked ? '🔒' : '📜'} ${q.title}`),
        h('span', { class: 'tag gold tiny-tag' }, rewardLine(q.reward))),
      !q.locked && !q.claimed && h('div', { class: 'small muted' }, q.text),
      !q.locked && !q.claimed && h('div', { class: 'row small' }, h('div', { class: 'grow' }, bar(q.progress / q.amount, q.complete ? 'hp' : '')), h('span', {}, `${q.progress}/${q.amount}`)),
      q.complete && !q.claimed && !q.locked && h('div', { class: 'btn-row' }, btn('Belohnung abholen', (e) => {
        const r = claimChapterQuest(s, q.id);
        if (!r.ok) toast(r.reason, 'warn'); else confetti(e.clientX, e.clientY, 20);
      })))),
    h('div', { class: 'small chapter-reward' }, h('span', { class: 'muted' }, 'Kapitel-Abschluss: '), rewardLine(ch.reward)),
    siegeBlock(s, ch));
}

// Ansturm der Brut (einmal je Kapitel, freiwillig gestartet)
function siegeBlock(s, ch) {
  const m = MONSTERS[ch.monster];
  const st = chapterSiegeStatus(s, ch.id);
  const C = CONFIG.siege.chapter;
  if (st.done) return h('div', { class: 'small chapter-siege done' }, `✅ Ansturm der Brut (${m.icon} ${m.name}) abgewehrt`);
  return h('div', { class: 'chapter-siege' },
    h('b', {}, `⚔️ Ansturm der Brut: ${m.icon} ${m.name}`),
    h('div', { class: 'small muted' }, `${C.waves} Wellen am Jagdtor, zuletzt ${m.icon} ${m.name} selbst. Sieg: ${C.chests}× 💎 und ${C.mats} Teile des Urwesens. Fällt das Tor, werden Räume beschädigt. Nur solange die App offen ist.`),
    h('div', { class: 'btn-row' }, btn(st.ok ? '🏯 Ansturm abwehren' : st.cooldown ? `Wieder in ${fmtTime(st.left)}` : st.reason, () => {
      const r = startSiege(s, { chapter: ch.id });
      if (!r.ok) toast(r.reason, 'warn'); else pushView(siegeView());
    }, { disabled: !st.ok, cls: 'danger small' })));
}

function teaser(s, ch) {
  const date = chapterDate(ch);
  const prevDone = ch.id === 1 || chapterDone(s, ch.id - 1);
  const dateReached = s.time >= date;
  return h('div', { class: 'card chapter-teaser' },
    h('div', { class: 'row' },
      h('span', { class: 'big-icon' }, '❔'),
      h('div', { class: 'grow' },
        h('b', {}, `Kapitel ${ch.id}: ${ch.title}`),
        h('div', { class: 'small muted' }, [
          dateReached ? '📅 Datum erreicht' : `📅 ab ${fmtDate(date)}`,
          prevDone ? '✓ vorheriges Kapitel abgeschlossen' : `🔒 erst Kapitel ${ch.id - 1} abschließen`,
        ].join(' · ')),
        dateReached && !prevDone ? null : h('div', { class: 'tiny muted' }, ch.feature))));
}

// Ankündigung beim Öffnen eines Kapitels
export function showChapterOpen(id, onGo) {
  const ch = chapterById(id);
  if (!ch) return;
  const m = MONSTERS[ch.monster];
  showModal({
    icon: ch.icon, title: `Kapitel ${ch.id}: ${ch.title}`,
    text: ch.story,
    body: h('div', { class: 'small' }, h('p', {}, h('b', {}, `Neues Urwesen: ${m.icon} ${m.name}`), ` (Stufe ${m.tier}) – ${m.region}`), h('p', { class: 'muted' }, ch.feature)),
    actions: [{ label: '📖 Zur Chronik', onClick: () => onGo?.() }, { label: 'Später', cls: 'secondary' }],
  });
}

export function showChapterDone(id, log) {
  const ch = chapterById(id);
  showModal({
    icon: '🏆', title: `Kapitel ${id} abgeschlossen!`,
    text: `„${ch.title}“ ist Geschichte. Belohnung: ${log.join(', ')}.${id < CHAPTERS.length ? ' Das nächste Kapitel öffnet, sobald sein Datum erreicht ist.' : ' Die Chronik ist vollendet!'}`,
    actions: [{ label: 'Weiter' }],
  });
}
