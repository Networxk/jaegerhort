// Menü: Spielstand, Statistik, Installation aufs iPhone.
import { game } from '../../game.js';
import { CONFIG } from '../../config.js';
import { MONSTERS } from '../../data/monsters.js';
import { saveNow, newGame, importFromText, exportToText } from '../../session.js';
import { h, btn, fmtDuration } from '../dom.js';
import { openSheet, closeSheet, toast, pushView, refreshSheet } from '../overlays.js';
import { settings, setSetting } from '../settings.js';
import { play } from '../sound.js';
import { enableTilt, disableTilt, refreshParallax, parallaxStatus } from '../parallax.js';
import { statsView } from './stats.js';
import { researchView } from './research.js';
import { rankView } from './rank.js';
import { caravansView } from './caravans.js';
import { decorView } from './decor.js';
import { rankOf, rankTitle } from '../../systems/rank.js';
import { bestiaryView } from './bestiary.js';
import { bestiaryTotal } from '../../systems/bestiary.js';
import { siegeView } from './siege.js';
import { backupCard } from '../backup.js';
import { alchemyView } from './alchemy.js';
import { wondersView } from './wonders.js';
import { WONDERS } from '../../data/wonders.js';
import { wonderCurrent, wondersAvailable } from '../../systems/wonders.js';
import { contentOpen } from '../../systems/chapteropen.js';
import { elixirsOpen } from '../../systems/elixirs.js';
import { checkUpdateIntegrity } from '../integrity.js';

function toggle(label, sub, key, onChange) {
  return h('div', { class: 'toggle-row' },
    h('div', { class: 'grow' }, h('b', {}, label), h('div', { class: 'small muted' }, sub)),
    h('button', { class: `switch ${settings[key] ? 'on' : ''}`, 'aria-label': label, onClick: () => { setSetting(key, !settings[key]); onChange?.(); refreshSheet(); } }));
}

export function openMenuSheet() {
  openSheet({
    id: 'menu',
    title: '⚙️ Menü',
    render: () => {
      const s = game.state;
      const exportBox = h('textarea', { readonly: true, placeholder: 'Hier erscheint dein Spielstand als Text.' });
      const importBox = h('textarea', { placeholder: 'Spielstand-Text hier einfügen …' });

      return h('div', {},
        h('div', { class: 'card' },
          h('h3', {}, 'Einstellungen'),
          toggle('🔊 Ton', 'Soundeffekte (folgt dem Stummschalter des iPhones)', 'sound', () => { if (settings.sound) setTimeout(() => play('claim'), 50); }),
          toggle('✨ Animationen', 'Aus: ruhigeres Bild, schont den Akku', 'motion', refreshParallax),
          toggle('🌄 Tiefeneffekt', `Berge und Fels bewegen sich beim Scrollen und beim Wischen über den Himmel in Ebenen (2,5D) · Status: ${parallaxStatus()}`, 'depth', refreshParallax),
          toggle('📱 Neigen bewegt das Bild', 'Das Dorfbild folgt der Neigung des iPhones', 'tilt', async () => {
            if (!settings.tilt) { disableTilt(); return; }
            const r = await enableTilt(true);
            if (!r.ok) { setSetting('tilt', false); toast(r.reason, 'warn'); } else toast('📱 Neigen ist an – kipp das iPhone leicht.');
            refreshSheet();
          })),
        h('button', { class: 'list-item', onClick: () => pushView(rankView()) },
          h('div', { class: 'avatar' }, '🎖️'), h('div', { class: 'grow' }, h('b', {}, `Jägerrang ${rankOf(s)} · ${rankTitle(rankOf(s)).name}`), h('div', { class: 'small muted' }, 'Fortschritt und Freischaltungen bis Rang 50')), h('span', { class: 'muted' }, '›')),
        h('button', { class: 'list-item', onClick: () => pushView(caravansView()) },
          h('div', { class: 'avatar' }, '🐫'), h('div', { class: 'grow' }, h('b', {}, 'Karawanen'), h('div', { class: 'small muted' }, s.rooms.some((r) => r.type === 'trade') ? `${s.caravans.length} unterwegs` : 'Braucht einen Handelsposten')), h('span', { class: 'muted' }, '›')),
        contentOpen(s, 1) && h('button', { class: 'list-item', onClick: () => pushView(wondersView()) },
          h('div', { class: 'avatar' }, '🏛️'), h('div', { class: 'grow' }, h('b', {}, 'Dorfwunder'), h('div', { class: 'small muted' }, wonderCurrent(s) ? `${WONDERS[wonderCurrent(s).id].icon} ${WONDERS[wonderCurrent(s).id].name} im Bau` : `Großprojekte mit Dauerboni · ${(s.wonders?.built || []).length}/${Object.keys(WONDERS).length} gebaut`)), wondersAvailable(s) > 0 && h('span', { class: 'tag gold' }, 'baubar'), h('span', { class: 'muted' }, '›')),
        elixirsOpen(s) && h('button', { class: 'list-item', onClick: () => pushView(alchemyView()) },
          h('div', { class: 'avatar' }, '⚗️'), h('div', { class: 'grow' }, h('b', {}, 'Alchemie'), h('div', { class: 'small muted' }, 'Elixiere für Jagd, Bosskampf und Tiefe')), h('span', { class: 'muted' }, '›')),
        h('button', { class: 'list-item', onClick: () => pushView(bestiaryView()) },
          h('div', { class: 'avatar' }, '📖'), h('div', { class: 'grow' }, h('b', {}, 'Bestiarium'), h('div', { class: 'small muted' }, `Wissen über Monster · ${bestiaryTotal(s)}/${Object.keys(MONSTERS).length * 5}`)), h('span', { class: 'muted' }, '›')),
        h('button', { class: 'list-item', onClick: () => pushView(siegeView()) },
          h('div', { class: 'avatar' }, '🏯'), h('div', { class: 'grow' }, h('b', {}, 'Belagerung'), h('div', { class: 'small muted' }, s.siege ? 'Läuft gerade!' : `Wellen am Jagdtor · ${s.stats.siegesWon || 0} überstanden`)), h('span', { class: 'muted' }, '›')),
        h('button', { class: 'list-item', onClick: () => pushView(decorView()) },
          h('div', { class: 'avatar' }, '🎨'), h('div', { class: 'grow' }, h('b', {}, 'Dorf schmücken'), h('div', { class: 'small muted' }, `${(s.decor || []).length} Dekorationen aufgestellt`)), h('span', { class: 'muted' }, '›')),
        h('button', { class: 'list-item', onClick: () => pushView(researchView()) },
          h('div', { class: 'avatar' }, '📚'), h('div', { class: 'grow' }, h('b', {}, 'Forschung'), h('div', { class: 'small muted' }, s.research?.active ? 'Ein Projekt läuft gerade' : 'Dauerhafte Verbesserungen im Archiv')), h('span', { class: 'muted' }, '›')),
        h('button', { class: 'list-item', onClick: () => pushView(statsView()) },
          h('div', { class: 'avatar' }, '📊'), h('div', { class: 'grow' }, h('b', {}, 'Statistik'), h('div', { class: 'small muted' }, `Jagden, Sammelmengen, Bestenliste · ${fmtDuration((s.time - s.createdAt) / 1000)} gespielt`)), h('span', { class: 'muted' }, '›')),

        backupCard(),
        h('div', { class: 'card' },
          h('h3', {}, '🔍 Update prüfen'),
          h('div', { class: 'small muted' }, 'Prüft, ob alle Dateien des Spiels zur selben Version gehören – hilfreich nach dem Hochladen eines Updates.'),
          h('div', { class: 'btn-row' }, btn('🔍 Dateien prüfen', () => checkUpdateIntegrity({ auto: false }), { cls: 'secondary' }))),
        h('div', { class: 'card' },
          h('h3', {}, 'Spielstand'),
          h('div', { class: 'small muted' }, `Wird automatisch alle ${CONFIG.autosaveSec} Sekunden und beim Schließen gespeichert.`),
          h('div', { class: 'btn-row' }, btn('💾 Jetzt speichern', () => toast(saveNow() ? 'Gespeichert.' : 'Speichern fehlgeschlagen.', 'warn'))),
          h('div', { class: 'section-title' }, 'Exportieren'),
          exportBox,
          h('div', { class: 'btn-row' }, btn('Text erzeugen & kopieren', async () => {
            exportBox.value = exportToText();
            exportBox.select();
            setSetting('lastExport', Date.now());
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
        h('div', { class: 'small muted center' }, `${CONFIG.gameTitle} · Version ${CONFIG.version} · Spielstand v${CONFIG.saveVersion}`));
    },
  });
}
