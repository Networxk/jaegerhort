// Menü: Spielstand, Statistik, Installation aufs iPhone.
import { game } from '../../game.js';
import { CONFIG } from '../../config.js';
import { MONSTERS } from '../../data/monsters.js';
import { saveNow, newGame, importFromText, exportToText } from '../../session.js';
import { h, btn, fmtDuration } from '../dom.js';
import { openSheet, closeSheet, toast } from '../overlays.js';

export function openMenuSheet() {
  openSheet({
    id: 'menu',
    title: '⚙️ Menü',
    render: () => {
      const s = game.state;
      const exportBox = h('textarea', { readonly: true, placeholder: 'Hier erscheint dein Spielstand als Text.' });
      const importBox = h('textarea', { placeholder: 'Spielstand-Text hier einfügen …' });
      const kills = Object.entries(s.stats.hunts).map(([id, n]) => `${MONSTERS[id]?.icon || ''} ${n}`).join('  ') || '–';

      return h('div', {},
        h('div', { class: 'card' },
          h('h3', {}, 'Statistik'),
          h('div', { class: 'small' }, `Gespielt seit: ${fmtDuration((s.time - s.createdAt) / 1000)}`),
          h('div', { class: 'small' }, `Erfolgreiche Jagden: ${s.stats.huntsTotal} (${kills})`),
          h('div', { class: 'small' }, `Überfälle abgewehrt: ${s.stats.incidentsWon} · Geschmiedet: ${s.stats.crafted} · Trainiert: ${s.stats.trained}`)),

        h('div', { class: 'card' },
          h('h3', {}, 'Spielstand'),
          h('div', { class: 'small muted' }, `Wird automatisch alle ${CONFIG.autosaveSec} Sekunden und beim Schließen gespeichert.`),
          h('div', { class: 'btn-row' }, btn('💾 Jetzt speichern', () => toast(saveNow() ? 'Gespeichert.' : 'Speichern fehlgeschlagen.', 'warn'))),
          h('div', { class: 'section-title' }, 'Exportieren'),
          exportBox,
          h('div', { class: 'btn-row' }, btn('Text erzeugen & kopieren', async () => {
            exportBox.value = exportToText();
            exportBox.select();
            try { await navigator.clipboard.writeText(exportBox.value); toast('In die Zwischenablage kopiert.'); }
            catch { toast('Text markiert – bitte manuell kopieren.'); }
          }, { cls: 'secondary' })),
          h('div', { class: 'section-title' }, 'Importieren'),
          importBox,
          h('div', { class: 'btn-row' }, btn('Spielstand laden', () => {
            if (!importBox.value.trim()) { toast('Erst Text einfügen.', 'warn'); return; }
            if (!confirm('Aktuellen Spielstand durch den eingefügten ersetzen?')) return;
            try { importFromText(importBox.value); closeSheet(); toast('Spielstand geladen.'); }
            catch (err) { toast(`Ungültiger Spielstand: ${err.message}`, 'danger'); }
          }, { cls: 'secondary' }))),

        h('div', { class: 'card' },
          h('h3', {}, 'Aufs iPhone holen'),
          h('ol', { class: 'small', style: { paddingLeft: '18px', margin: '4px 0' } },
            h('li', {}, 'Diese Seite in Safari öffnen.'),
            h('li', {}, 'Teilen-Symbol (Quadrat mit Pfeil) antippen.'),
            h('li', {}, '„Zum Home-Bildschirm“ wählen.'),
            h('li', {}, 'Jägerhort startet jetzt im Vollbild wie eine App.')),
          h('div', { class: 'small muted' }, 'Hinweis: Safari und die Home-Bildschirm-App haben getrennte Spielstände. Mit Export/Import ziehst du um.')),

        h('div', { class: 'card' },
          h('h3', {}, 'Neu beginnen'),
          h('div', { class: 'btn-row' }, btn('Neues Spiel', () => {
            if (confirm('Wirklich neu beginnen? Der aktuelle Spielstand wird gelöscht.') && confirm('Ganz sicher? Das lässt sich nicht rückgängig machen.')) {
              newGame(); closeSheet(); toast('Ein neues Dorf entsteht …');
            }
          }, { cls: 'danger' }))),
        h('div', { class: 'small muted center' }, `${CONFIG.gameTitle} · Spielstand v${CONFIG.saveVersion}`));
    },
  });
}
