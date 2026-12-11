// Chronik: Kapitel-Aufträge, Abschlussbelohnungen und Ankündigung neuer Kapitel. Daten in data/chapters.js.
import { CHAPTERS, chapterById } from '../data/chapters.js';
import { DECOR } from '../data/decor.js';
import { QUEST_TYPES } from './quests.js';
import { applyEffects } from './effects.js';
import { addElixirs } from './elixirs.js';
import { chapterOpen, chapterDone, chapterDate } from './chapteropen.js';
import { emit } from '../core/bus.js';

const CH = (state) => (state.chapters ||= { done: [], claimed: [], seen: [] });

export const chapterQuestProgress = (state, q) => Math.min(q.amount, Math.floor(QUEST_TYPES[q.type]?.(state, q) || 0));

// Aktuelles Kapitel (offen, nicht abgeschlossen) oder null
export const currentChapter = (state) => CHAPTERS.find((c) => chapterOpen(state, c.id) && !chapterDone(state, c.id)) || null;
// Nächstes, noch nicht offenes Kapitel (für die Vorschau)
export const nextChapter = (state) => CHAPTERS.find((c) => !chapterOpen(state, c.id)) || null;

// Aufträge eines Kapitels mit Zustand: Der Reihe nach – erst wenn einer abgeholt ist, öffnet der nächste.
export function chapterQuests(state, id) {
  const ch = chapterById(id);
  const claimed = CH(state).claimed;
  let blocked = false;
  return ch.quests.map((q) => {
    const done = claimed.includes(q.id);
    const p = chapterQuestProgress(state, q);
    const row = { ...q, progress: p, complete: p >= q.amount, claimed: done, locked: blocked && !done };
    if (!done) blocked = true;
    return row;
  });
}

export function claimChapterQuest(state, qid) {
  const ch = CHAPTERS.find((c) => c.quests.some((q) => q.id === qid));
  if (!ch || !chapterOpen(state, ch.id)) return { ok: false, reason: 'Kapitel noch nicht offen' };
  const q = chapterQuests(state, ch.id).find((x) => x.id === qid);
  if (!q || q.claimed || q.locked || !q.complete) return { ok: false, reason: 'Noch nicht erfüllt' };
  CH(state).claimed.push(qid);
  const log = grant(state, q.reward);
  emit('toast', { text: `📖 ${q.title}: ${log.join(', ')}` });
  // letztes Kapitel-Ziel → Kapitel abgeschlossen
  if (ch.quests.every((x) => CH(state).claimed.includes(x.id))) {
    CH(state).done.push(ch.id);
    const rlog = grant(state, ch.reward);
    emit('chapterDone', { id: ch.id, log: rlog });
  }
  emit('structure');
  return { ok: true, log };
}

// Belohnungen: Effekte + Dekoration, Ruhm, Elixiere
function grant(state, r = {}) {
  const log = applyEffects(state, r);
  if (r.decor && DECOR[r.decor] && !(state.decor ||= []).includes(r.decor)) { state.decor.push(r.decor); log.push(`${DECOR[r.decor].icon} ${DECOR[r.decor].name}`); }
  if (r.fame) { (state.fame ||= { past: 0, history: [] }).past += r.fame; log.push(`+${r.fame} Ruhm`); }
  if (r.elixirs) log.push(...addElixirs(state, r.elixirs));
  return log;
}

export const chapterClaimable = (state) => {
  const ch = currentChapter(state);
  return ch ? chapterQuests(state, ch.id).filter((q) => q.complete && !q.claimed && !q.locked).length : 0;
};

// Neu geöffnete Kapitel ankündigen (einmal je Kapitel). Beim allerersten Mal still, wenn es kein Spielstart ist.
export function checkChapters(state) {
  const C = CH(state);
  for (const ch of CHAPTERS) {
    if (C.seen.includes(ch.id) || !chapterOpen(state, ch.id)) continue;
    C.seen.push(ch.id);
    emit('chapterOpen', { id: ch.id });
    emit('structure');
  }
}

export { chapterOpen, chapterDone, chapterDate };
