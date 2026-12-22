// Spielstand-Schutz in der Oberfläche: Sicherung teilen/als Datei speichern, aus Datei laden,
// Sicherungen im Gerät wiederherstellen, Rettungsdialog bei defektem Spielstand, Erinnerung.
import { game } from '../game.js';
import { CONFIG } from '../config.js';
import { listBackups, restoreBackup, rawToExport, blockSaving, saveGame } from '../core/save.js';
import { exportToText, importFromText, replaceState } from '../session.js';
import { settings, setSetting } from './settings.js';
import { h, btn } from './dom.js';
import { showModal, toast, refreshSheet } from './overlays.js';

const DAY = 864e5;
const fmtDate = (ms) => new Date(ms).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
export const daysSinceExport = () => (settings.lastExport ? Math.floor((Date.now() - settings.lastExport) / DAY) : null);

// Sicherung nach außen: als Datei über das Teilen-Menü (→ „In Dateien sichern“), sonst in die Zwischenablage.
export async function shareExport(text = exportToText()) {
  const name = `jaegerhort-sicherung-${new Date().toISOString().slice(0, 10)}.txt`;
  try {
    const file = new File([text], name, { type: 'text/plain' });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Jägerhort-Sicherung' });
      setSetting('lastExport', Date.now());
      toast('💾 Sicherung gespeichert.');
      return true;
    }
  } catch (err) {
    if (err?.name === 'AbortError') return false; // abgebrochen
  }
  try {
    await navigator.clipboard.writeText(text);
    setSetting('lastExport', Date.now());
    toast('💾 Sicherung in die Zwischenablage kopiert – z. B. in Notizen einfügen.');
    return true;
  } catch {
    toast('Kopieren nicht möglich – nutze das Textfeld unter 🏰 Zentrale → ⚙️.', 'warn');
    return false;
  }
}

// Spielstand aus einer Sicherungsdatei laden (Dateiauswahl)
export function importFromFile() {
  const input = h('input', { type: 'file', accept: '.txt,text/plain', style: { display: 'none' } });
  input.addEventListener('change', async () => {
    const f = input.files?.[0];
    input.remove();
    if (!f) return;
    const text = await f.text();
    if (!confirm('Aktuellen Spielstand durch diese Sicherung ersetzen? (Der jetzige Stand landet vorher in den Sicherungen.)')) return;
    try { importFromText(text); toast('Sicherung geladen.'); } catch (err) { toast(`Ungültige Sicherung: ${err.message}`, 'danger'); }
  });
  document.body.append(input);
  input.click();
}

// Karte im Menü: Sicherungen im Gerät + nach außen
export function backupCard() {
  const list = listBackups();
  const days = daysSinceExport();
  return h('div', { class: 'card backup-card' },
    h('h3', {}, '🛡️ Sicherungen'),
    h('div', { class: `small ${days == null || days >= CONFIG.backup.remindDays ? 'warn-text' : 'muted'}` },
      days == null ? 'Noch keine Sicherung außerhalb der App. Geht das iPhone verloren oder wird die App gelöscht, ist der Spielstand weg.'
        : `Letzte Sicherung außerhalb der App: vor ${days === 0 ? 'weniger als einem Tag' : `${days} Tag${days > 1 ? 'en' : ''}`}.`),
    h('div', { class: 'btn-row' },
      btn('💾 Sicherung speichern', () => shareExport()),
      btn('📂 Aus Datei laden', () => importFromFile(), { cls: 'secondary' })),
    h('div', { class: 'small muted', style: { marginTop: '8px' } }, `Automatisch im Gerät: alle ${CONFIG.backup.everyMin} Minuten, die letzten ${CONFIG.backup.keep} bleiben.`),
    list.length === 0 && h('div', { class: 'small muted' }, 'Noch keine – die erste entsteht in Kürze.'),
    list.map((b) => h('div', { class: 'row small backup-row' },
      h('span', { class: 'grow' }, `${fmtDate(b.at)} · v${b.version}${b.game && b.game !== 'auto' ? ` · ${b.game}` : ''}`),
      btn('Laden', () => {
        if (!confirm(`Spielstand vom ${fmtDate(b.at)} laden? Der jetzige Stand wird vorher gesichert.`)) return;
        try {
          const state = restoreBackup(b.index);
          state.time = Math.min(state.time, Date.now());
          replaceState(state);
          toast('Sicherung geladen.');
          refreshSheet();
        } catch (err) { toast(`Sicherung defekt: ${err.message}`, 'danger'); }
      }, { cls: 'secondary small' }))));
}

// Rettungsdialog: Hauptspielstand ließ sich nicht laden. Nichts wird überschrieben, bis entschieden ist.
export function showRescue({ error, raw, restoredFrom }) {
  if (restoredFrom) {
    showModal({
      icon: '🛟', title: 'Spielstand gerettet',
      text: `Der letzte Spielstand ließ sich nicht laden (${error}). Geladen wurde stattdessen die Sicherung vom ${fmtDate(restoredFrom)}. Der defekte Stand ist aufbewahrt.`,
      actions: [{ label: 'Weiter' }, { label: 'Defekten Stand kopieren', cls: 'secondary', onClick: () => shareExport(rawToExport(raw)) }],
    });
    return;
  }
  blockSaving(true);
  showModal({
    icon: '⚠️', title: 'Spielstand lässt sich nicht laden',
    text: `Fehler: ${error}. Zur Sicherheit wird gerade NICHTS gespeichert. Kopiere den Spielstand (für eine spätere Reparatur) oder lade eine Sicherung unter 🏰 Zentrale → ⚙️.`,
    actions: [
      { label: '💾 Defekten Stand sichern', onClick: () => shareExport(rawToExport(raw)) },
      { label: 'Neu beginnen (alter Stand bleibt als Sicherung)', cls: 'secondary', onClick: () => {
        if (!confirm('Wirklich neu beginnen?')) return;
        blockSaving(false);
        saveGame(game.state);
      } },
    ],
  });
}

// Erinnerung, wenn lange keine Sicherung außerhalb der App gemacht wurde (höchstens alle paar Tage).
export function maybeRemindBackup() {
  const s = game.state;
  const days = daysSinceExport();
  if (Date.now() < (settings.backupSnooze || 0)) return;
  if (Date.now() - (s.createdAt || Date.now()) < 2 * DAY) return; // ganz neue Spielstände noch nicht
  if (days != null && days < CONFIG.backup.remindDays) return;
  showModal({
    icon: '🛡️', title: 'Zeit für eine Sicherung',
    text: days == null ? 'Dein Spielstand liegt nur auf diesem iPhone. Speichere eine Sicherung in „Dateien“ oder in den Notizen – dann geht nichts verloren.'
      : `Deine letzte Sicherung ist ${days} Tage alt.`,
    actions: [
      { label: '💾 Jetzt sichern', onClick: () => shareExport() },
      { label: 'Später', cls: 'secondary', onClick: () => setSetting('backupSnooze', Date.now() + 3 * DAY) },
    ],
  });
}
