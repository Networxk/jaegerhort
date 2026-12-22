// Einstellungen (Reiter ⚙️ der Dorfzentrale): Ton, Musik, Anzeige, Sicherungen, Update-Prüfung, Spielstand.
import { game } from '../../game.js';
import { CONFIG } from '../../config.js';
import { saveNow, newGame, importFromText, exportToText } from '../../session.js';
import { h, btn, fmtDuration } from '../dom.js';
import { closeSheet, toast, refreshSheet } from '../overlays.js';
import { settings, setSetting } from '../settings.js';
import { play } from '../sound.js';
import { syncMusic } from '../music.js';
import { enableTilt, disableTilt, refreshParallax, parallaxStatus } from '../parallax.js';
import { backupCard } from '../backup.js';
import { checkUpdateIntegrity } from '../integrity.js';
import { showNews } from '../news.js';
import { showIntro } from '../guide.js';

function toggle(label, sub, key, onChange) {
  return h('div', { class: 'toggle-row' },
    h('div', { class: 'grow' }, h('b', {}, label), h('div', { class: 'small muted' }, sub)),
    h('button', { class: `switch ${settings[key] ? 'on' : ''}`, 'aria-label': label, onClick: () => { setSetting(key, !settings[key]); onChange?.(); refreshSheet(); } }));
}

// Zugeklappter Abschnitt (selten gebraucht)
const fold = (title, ...body) => h('details', { class: 'card fold' }, h('summary', {}, title), h('div', { class: 'fold-body' }, ...body));

export function settingsTab(s = game.state) {
  const exportBox = h('textarea', { readonly: true, placeholder: 'Hier erscheint dein Spielstand als Text.' });
  const importBox = h('textarea', { placeholder: 'Spielstand-Text hier einfügen …' });
  return h('div', {},
    h('div', { class: 'card' },
      toggle('🔊 Ton', 'Soundeffekte (folgt dem Stummschalter des iPhones)', 'sound', () => { if (settings.sound) setTimeout(() => play('claim'), 50); syncMusic(); }),
      toggle('🎵 Musik', 'Leise Hintergrundmusik, passend zu Tageszeit und Kampf', 'music', syncMusic),
      toggle('✨ Animationen', 'Aus: ruhigeres Bild, schont den Akku', 'motion', refreshParallax),
      toggle('🌄 Tiefeneffekt', `Berge und Fels bewegen sich in Ebenen · Status: ${parallaxStatus()}`, 'depth', refreshParallax),
      toggle('📱 Neigen bewegt das Bild', 'Das Dorfbild folgt der Neigung des iPhones', 'tilt', async () => {
        if (!settings.tilt) { disableTilt(); return; }
        const r = await enableTilt(true);
        if (!r.ok) { setSetting('tilt', false); toast(r.reason, 'warn'); } else toast('📱 Neigen ist an – kipp das iPhone leicht.');
        refreshSheet();
      })),

    backupCard(),

    h('div', { class: 'card' },
      h('h3', {}, '🔍 Update prüfen'),
      h('div', { class: 'small muted' }, 'Prüft, ob alle Dateien des Spiels zur selben Version gehören – hilfreich nach dem Hochladen eines Updates.'),
      h('div', { class: 'btn-row' }, btn('🔍 Dateien prüfen', () => checkUpdateIntegrity({ auto: false }), { cls: 'secondary' }), btn('🎉 Was ist neu?', () => showNews(), { cls: 'secondary' }))),

    fold('💾 Spielstand als Text',
      h('div', { class: 'small muted' }, `Gespeichert wird automatisch alle ${CONFIG.autosaveSec} Sekunden und beim Schließen.`),
      h('div', { class: 'btn-row' }, btn('💾 Jetzt speichern', () => toast(saveNow() ? 'Gespeichert.' : 'Speichern fehlgeschlagen.', 'warn'))),
      h('div', { class: 'section-title' }, 'Exportieren'),
      exportBox,
      h('div', { class: 'btn-row' }, btn('Text erzeugen & kopieren', async () => {
        exportBox.value = exportToText();
        exportBox.select();
        setSetting('lastExport', Date.now());
        try { await navigator.clipboard.writeText(exportBox.value); toast('In die Zwischenablage kopiert.'); } catch { toast('Text markiert – bitte manuell kopieren.'); }
      }, { cls: 'secondary' })),
      h('div', { class: 'section-title' }, 'Importieren'),
      importBox,
      h('div', { class: 'btn-row' }, btn('Spielstand laden', () => {
        if (!importBox.value.trim()) { toast('Erst Text einfügen.', 'warn'); return; }
        if (!confirm('Aktuellen Spielstand durch den eingefügten ersetzen?')) return;
        try { importFromText(importBox.value); closeSheet(); toast('Spielstand geladen.'); } catch (err) { toast(`Ungültiger Spielstand: ${err.message}`, 'danger'); }
      }, { cls: 'secondary' }))),

    fold('📲 Aufs iPhone holen',
      h('ol', { class: 'small', style: { paddingLeft: '18px', margin: '4px 0' } },
        h('li', {}, 'Diese Seite in Safari öffnen.'),
        h('li', {}, 'Teilen-Symbol (Quadrat mit Pfeil) antippen.'),
        h('li', {}, '„Zum Home-Bildschirm“ wählen.'),
        h('li', {}, 'Jägerhort startet jetzt im Vollbild wie eine App.')),
      h('div', { class: 'small muted' }, 'Safari und die Home-Bildschirm-App haben getrennte Spielstände. Mit Export/Import ziehst du um.')),

    fold('⚠️ Neu beginnen',
      h('div', { class: 'small muted' }, 'Der aktuelle Spielstand wird gelöscht (eine Sicherung bleibt im Gerät).'),
      h('div', { class: 'btn-row' }, btn('Neues Spiel', () => {
        if (confirm('Wirklich neu beginnen? Der aktuelle Spielstand wird gelöscht.') && confirm('Ganz sicher? Das lässt sich nicht rückgängig machen.')) {
          newGame(); closeSheet(); toast('Ein neues Dorf entsteht …'); showIntro();
        }
      }, { cls: 'danger' }))),

    h('div', { class: 'small muted center', style: { marginTop: '10px' } }, `${CONFIG.gameTitle} · Version ${CONFIG.version} · Spielstand v${CONFIG.saveVersion} · ${fmtDuration((s.time - s.createdAt) / 1000)} Dorfgeschichte`));
}
