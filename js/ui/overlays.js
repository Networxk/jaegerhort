// Toasts, Bottom-Sheet und Modal-Dialog.
import { h } from './dom.js';
import { updateLive } from './live.js';

// ── Toasts ───────────────────────────────────────────
export function toast(text, type = '') {
  const box = document.getElementById('toasts');
  box.style.top = `${document.getElementById('alerts').getBoundingClientRect().bottom + 8}px`;
  const el = h('div', { class: `toast ${type}` }, text);
  box.append(el);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, type === 'danger' ? 4500 : 3000);
}

// ── Bottom-Sheet ─────────────────────────────────────
// Ein Sheet hat einen Stapel von Ansichten: { title, render() → Node }.
// refreshSheet() baut die oberste Ansicht neu (Scrollposition bleibt erhalten).
const sheet = { stack: [], onClose: null, closing: null };
const $ = (sel) => document.querySelector(sel);

export function openSheet(view, { onClose } = {}) {
  const wasOpen = sheet.stack.length > 0 && !sheet.closing;
  clearTimeout(sheet.closing);
  sheet.closing = null;
  sheet.stack = [view];
  sheet.onClose = onClose || null;
  for (const id of ['#sheet', '#sheet-backdrop']) $(id).classList.remove('hidden', 'closing');
  renderSheet(true, wasOpen ? 'fade' : 'stagger');
}

export function pushView(view) {
  sheet.stack.push(view);
  renderSheet(true, 'from-right');
}

export function popView() {
  if (sheet.stack.length > 1) { sheet.stack.pop(); renderSheet(true, 'from-left'); } else closeSheet();
}

// Schließen mit kurzer Animation (Sheet gleitet nach unten).
export function closeSheet() {
  if (!sheet.stack.length) return;
  sheet.stack = [];
  for (const id of ['#sheet', '#sheet-backdrop']) $(id).classList.add('closing');
  sheet.closing = setTimeout(() => {
    sheet.closing = null;
    for (const id of ['#sheet', '#sheet-backdrop']) $(id).classList.add('hidden');
    for (const id of ['#sheet', '#sheet-backdrop']) $(id).classList.remove('closing');
  }, 200);
  const cb = sheet.onClose;
  sheet.onClose = null;
  if (cb) cb();
}

export const sheetOpen = () => sheet.stack.length > 0;
export const currentViewId = () => sheet.stack[sheet.stack.length - 1]?.id;

// anim: 'stagger' (Inhalte erscheinen nacheinander), 'from-right'/'from-left' (Ansicht wechselt), 'fade'
function renderSheet(resetScroll = false, anim = null) {
  const view = sheet.stack[sheet.stack.length - 1];
  if (!view) return;
  const body = $('#sheet .sheet-body');
  const scroll = body.scrollTop;
  $('#sheet .sheet-title').textContent = typeof view.title === 'function' ? view.title() : view.title;
  $('#sheet .sheet-back').classList.toggle('hidden', sheet.stack.length < 2);
  const content = view.render();
  if (!content) { popView(); return; }
  if (anim) content.classList.add('view-in', anim);
  body.replaceChildren(content);
  body.scrollTop = resetScroll ? 0 : scroll;
  updateLive(body);
}

export function refreshSheet() {
  if (sheetOpen()) renderSheet(false);
}

export function initSheet() {
  $('#sheet .sheet-close').addEventListener('click', closeSheet);
  $('#sheet .sheet-back').addEventListener('click', popView);
  $('#sheet-backdrop').addEventListener('click', closeSheet);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modalOpen) closeSheet(); });
}

// ── Modal ────────────────────────────────────────────
// showModal({ icon, title, text, body?, actions: [{ label, cls, disabled, onClick }] })
const modalQueue = [];
let modalOpen = false;

export function showModal(opts) {
  modalQueue.push(opts);
  if (!modalOpen) nextModal();
}

function nextModal() {
  const opts = modalQueue.shift();
  const root = $('#modal');
  if (!opts) { modalOpen = false; root.classList.add('hidden'); root.replaceChildren(); return; }
  modalOpen = true;
  const close = () => nextModal();
  const card = h('div', { class: 'modal-card' },
    opts.icon && h('div', { class: `big-icon ${opts.iconClass || ''}` }, opts.icon),
    h('h2', {}, opts.title),
    opts.text && h('p', {}, opts.text),
    opts.body || null,
    (opts.actions || [{ label: 'OK' }]).map((a) => h('button', {
      class: `btn ${a.cls || ''}`, disabled: a.disabled,
      onClick: () => { if (a.disabled) return; const keep = a.onClick?.(); if (keep !== true) close(); },
    }, a.label)),
  );
  root.replaceChildren(card);
  root.classList.remove('hidden');
  opts.onShow?.(card);
}

export const isModalOpen = () => modalOpen;
// Aktuellen Dialog schließen (nächster aus der Warteschlange erscheint)
export const closeModal = () => { if (modalOpen) nextModal(); };
