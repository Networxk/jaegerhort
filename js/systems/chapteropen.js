// Ist ein Kapitel der Chronik offen? Bewusst ohne weitere System-Abhängigkeiten (wird von Jagd, Tiefe,
// Karte und Erkundung genutzt). Offen = Datum erreicht UND vorheriges Kapitel abgeschlossen.
import { chapterById } from '../data/chapters.js';

export const chapterDate = (ch) => new Date(ch.opens[0], ch.opens[1], ch.opens[2]).getTime();
export const chapterDone = (state, id) => (state.chapters?.done || []).includes(id);

export function chapterOpen(state, id) {
  const ch = chapterById(id);
  if (!ch) return false;
  if (state.time < chapterDate(ch)) return false;
  return id === 1 || chapterDone(state, id - 1);
}

// Für Monster/Gebiete: ohne Kapitel immer offen
export const contentOpen = (state, chapter) => !chapter || chapterOpen(state, chapter);
