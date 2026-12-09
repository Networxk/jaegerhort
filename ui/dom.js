// Kleine DOM-Helfer, damit die Oberfläche ohne Framework lesbar bleibt.
import { RESOURCES } from '../data/resources.js';

// h('div', { class: 'x', onClick: fn }, kind1, kind2, …)
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') {
      for (const [prop, val] of Object.entries(v)) {
        if (prop.startsWith('--')) el.style.setProperty(prop, val);
        else el.style[prop] = val;
      }
    }
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'disabled') el.disabled = !!v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function fmt(n) {
  n = Math.floor(n);
  if (n >= 1e6) return `${(n / 1e6).toFixed(1).replace('.0', '')}M`;
  if (n >= 10000) return `${(n / 1000).toFixed(1).replace('.0', '')}k`;
  return String(n);
}

const pad = (n) => String(n).padStart(2, '0');
export function fmtTime(sec) {
  if (!Number.isFinite(sec)) return '–';
  sec = Math.max(0, Math.ceil(sec));
  const hh = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (hh >= 48) return `${Math.floor(hh / 24)} T ${hh % 24} h`; // lange Fristen (z. B. Wochenregel)
  return hh ? `${hh}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export function fmtDuration(sec) {
  if (sec < 60) return `${Math.round(sec)} s`;
  if (sec < 3600) return `${Math.round(sec / 60)} min`;
  return `${(sec / 3600).toFixed(1).replace('.0', '')} h`;
}

// Kostenanzeige; fehlende Ressourcen rot.
export function costView(state, cost = {}) {
  return h('span', { class: 'cost' }, Object.entries(cost).map(([res, v]) =>
    h('span', { class: (state.resources[res] || 0) < v ? 'lack' : '' }, `${fmt(v)} ${RESOURCES[res]?.icon || res}`)));
}

export function amountsView(amounts = {}) {
  return Object.entries(amounts).map(([res, v]) => `+${fmt(v)} ${RESOURCES[res]?.icon || res}`).join('  ');
}

export function bar(pct, cls = '', attrs = {}) {
  return h('div', { class: `bar ${cls}`, ...attrs }, h('i', { style: { width: `${Math.round(Math.max(0, Math.min(1, pct)) * 100)}%` } }));
}

export function btn(label, onClick, { cls = '', disabled = false, title } = {}) {
  return h('button', { class: `btn ${cls}`, disabled, title, onClick: (e) => { e.stopPropagation(); if (!disabled) onClick(e); } }, label);
}

// Kurzes Aufsteigen von Text an einer Bildschirmposition (z. B. "+12 🍖").
export function flyText(text, x, y) {
  const el = h('div', { class: 'fly', style: { left: `${x}px`, top: `${y}px` } }, text);
  document.body.append(el);
  setTimeout(() => el.remove(), 1000);
}
