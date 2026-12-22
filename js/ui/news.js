// „Neu in dieser Version“: erscheint einmal nach dem Update (die Migration setzt state.news),
// jederzeit wieder unter Zentrale → ⚙️. Nächste Version: Liste ersetzen und state.news in der Migration setzen.
import { h } from './dom.js';
import { showModal } from './overlays.js';

export const NEWS_VERSION = '1.0';
export const NEWS = [
  ['🎮', 'Selbst jagen', 'Tippe bei einem Monster auf „Selbst jagen“: Du läufst, weichst aus und schlägst zu. Geht auch in der Arena.'],
  ['🏰', 'Dorfzentrale', 'Der letzte Reiter unten. Ein Tipp holt alles ab, darunter steht, was sich gerade lohnt. Hier findest du auch die Einstellungen.'],
  ['🐾', 'Mehr Ordnung', 'Begleiter sortieren und alle auf einmal verschmelzen. Waffen und Rüstungen getrennt, im Lager und in der Schmiede.'],
  ['🦸', 'Acht Helden', 'Jeder mit eigener Geschichte, Aura und Spezialangriff. Zu finden in der Zentrale unter „Dorf“.'],
  ['🛖', 'Außenposten', 'Gründe Lager auf der Karte. Sie liefern Nachschub, auch wenn du nicht spielst.'],
  ['🎄', 'Jahresfeste', 'Vier Feste im Jahr, jeden Tag ein Geschenk. Das zehnte ist ein Begleiter, den es nur dort gibt.'],
];

// Liste aus [Symbol, Titel, Text] – auch für die Begrüßung neuer Dörfer (ui/guide.js)
export const newsRows = (rows) => h('div', { class: 'news-list' }, rows.map(([icon, title, text]) =>
  h('div', { class: 'news-row' }, h('span', { class: 'news-icon' }, icon), h('div', {}, h('b', {}, title), h('div', { class: 'small' }, text)))));

// onOpen: öffnet die Zentrale (fehlt beim Aufruf aus den Einstellungen)
export function showNews(onOpen = null) {
  showModal({
    icon: '🎉',
    title: `Neu in Version ${NEWS_VERSION}`,
    body: newsRows(NEWS),
    actions: onOpen ? [{ label: '🏰 Zur Zentrale', onClick: onOpen }, { label: 'Später ansehen', cls: 'secondary' }] : [{ label: 'Schließen' }],
  });
}
