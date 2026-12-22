// Optische Effekte: fliegende Symbole, Konfetti, kurze Hüpfer. Rein dekorativ – ohne
// Einfluss auf das Spiel. Bei „Bewegung reduzieren“ (iOS) oder „Animationen aus“ (Menü) entfallen sie.
import { play } from './sound.js';
import { h } from './dom.js';
import { toast, sheetOpen } from './overlays.js';

const reduced = () => document.body.classList.contains('no-motion') || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const canAnimate = () => !reduced() && typeof document.body.animate === 'function';

// CSS-Animation (Klasse) neu starten, z. B. bump(chip, 'gain').
export function bump(el, cls = 'bump') {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth; // erzwingt Neustart der Animation
  el.classList.add(cls);
  clearTimeout(el._fxTimer);
  el._fxTimer = setTimeout(() => el.classList.remove(cls), 900);
}

// Symbole fliegen im Bogen von einem Punkt zu einem Ziel-Element (z. B. in die Ressourcenleiste).
export function flyIcons(icon, from, toEl, count = 4, onArrive) {
  if (!toEl || !canAnimate()) { onArrive?.(); return; }
  const to = toEl.getBoundingClientRect();
  const tx = to.left + to.width / 2;
  const ty = to.top + to.height / 2;
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.className = 'fly-icon';
    el.textContent = icon;
    const sx = from.x + (Math.random() - 0.5) * 34;
    const sy = from.y + (Math.random() - 0.5) * 20;
    el.style.left = `${sx - 14}px`;
    el.style.top = `${sy - 14}px`;
    document.body.append(el);
    const dx = tx - sx;
    const dy = ty - sy;
    const mx = dx * 0.25 + (Math.random() - 0.5) * 70;
    const my = Math.min(dy * 0.25, 0) - 40 - Math.random() * 30;
    const anim = el.animate([
      { transform: 'translate(0px, 0px) scale(.3)', opacity: 0 },
      { transform: `translate(${mx}px, ${my}px) scale(1.2)`, opacity: 1, offset: 0.35 },
      { transform: `translate(${dx}px, ${dy}px) scale(.5)`, opacity: 0.85 },
    ], { duration: 620 + i * 60, delay: i * 55, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'both' });
    anim.onfinish = () => { el.remove(); if (i === count - 1) onArrive?.(); };
  }
}

const COLORS = ['#f0c873', '#ff8a2a', '#8bc34a', '#6cb4ff', '#e5533d', '#fff3cf'];

// Konfetti-Explosion an einer Bildschirmposition.
export function confetti(x = window.innerWidth / 2, y = window.innerHeight / 2, count = 28) {
  play('claim'); // leiser Belohnungston (entfällt, wenn gerade ein anderer Ton lief)
  if (!canAnimate()) return;
  for (let i = 0; i < count; i++) {
    const el = document.createElement('i');
    el.className = 'confetti';
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.background = COLORS[i % COLORS.length];
    document.body.append(el);
    const ang = Math.random() * Math.PI * 2;
    const dist = 50 + Math.random() * 120;
    const dx = Math.cos(ang) * dist;
    const dy = Math.sin(ang) * dist - 70;
    const rot = (Math.random() - 0.5) * 900;
    el.animate([
      { transform: 'translate(0px, 0px) rotate(0deg) scale(.6)', opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px) rotate(${rot / 2}deg) scale(1)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx * 1.2}px, ${dy + 160}px) rotate(${rot}deg) scale(.8)`, opacity: 0 },
    ], { duration: 1100 + Math.random() * 500, easing: 'cubic-bezier(.15,.7,.4,1)' }).onfinish = () => el.remove();
  }
}

export function confettiAt(el, count) {
  if (!el) return confetti(undefined, undefined, count);
  const r = el.getBoundingClientRect();
  confetti(r.left + r.width / 2, r.top + r.height / 2, count);
}

// Großes Pop-up-Banner mitten im Bild, verschwindet von selbst (blockiert nichts).
// kind: 'danger' (Überfall), 'victory' (Sieg), 'gold' (Erfolg), 'info'. Mehrere stehen Schlange.
// group: { id, name, many, where } fasst Gleichartiges zusammen („3 Erfolge erreicht!“).
// Bei offener Ansicht erscheint nur eine schmale Meldung, damit nichts verdeckt wird – außer bei Gefahr und big: true.
const bannerQueue = [];
let bannerBusy = false;
export function banner({ icon, title, sub = '', kind = 'info', ms = 2300, group = null, big = false }) {
  const same = group && bannerQueue.find((b) => b.group?.id === group.id);
  if (same) {
    same.names.push(group.name);
    same.title = `${same.names.length} ${group.many}`;
    same.sub = `${same.names.slice(0, 3).join(', ')}${same.names.length > 3 ? ' und mehr' : ''} – ${group.where}`;
    return;
  }
  if (bannerQueue.length >= 3) bannerQueue.shift();
  bannerQueue.push({ icon, title, sub, kind, ms, group, big, names: group ? [group.name] : [] });
  if (!bannerBusy) { bannerBusy = true; setTimeout(nextBanner, 60); } // kurz sammeln, was gleichzeitig kommt
}

// Solange ein Dialog offen ist oder selbst gejagt wird, warten Banner – nur Gefahr meldet sich sofort.
const mustWait = (b) => b.kind !== 'danger' && !!document.querySelector('#modal:not(.hidden), #field, #boss');

function nextBanner() {
  if (!bannerQueue.length) { bannerBusy = false; return; }
  bannerBusy = true;
  const i = bannerQueue.findIndex((x) => !mustWait(x));
  if (i < 0) { setTimeout(nextBanner, 400); return; }
  const [b] = bannerQueue.splice(i, 1);
  if (sheetOpen() && !b.big && b.kind !== 'danger') {
    toast([h('b', {}, `${b.icon} ${b.title} `), b.sub]);
    setTimeout(nextBanner, 700);
    return;
  }
  const el = document.createElement('div');
  el.className = `banner banner-${b.kind}`;
  el.innerHTML = '<div class="banner-rays"></div><div class="banner-icon"></div><div class="banner-title"></div><div class="banner-sub"></div>';
  el.querySelector('.banner-icon').textContent = b.icon;
  el.querySelector('.banner-title').textContent = b.title;
  el.querySelector('.banner-sub').textContent = b.sub;
  el.addEventListener('click', () => el.classList.add('out'));
  document.body.append(el);
  const ms = reduced() ? 1500 : b.ms;
  setTimeout(() => el.classList.add('out'), ms);
  setTimeout(() => { el.remove(); nextBanner(); }, ms + 350);
}

// Rote Blitz-Überlagerung (Überfall).
export function flash(cls = 'flash-red') {
  if (reduced()) return;
  const el = document.createElement('div');
  el.className = `screen-flash ${cls}`;
  document.body.append(el);
  setTimeout(() => el.remove(), 700);
}
