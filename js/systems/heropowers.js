// Heldenkräfte in der selbst gesteuerten Jagd: ersetzen den Rudelangriff, solange du den Helden führst.
// Jede Kraft bekommt (F, f, api): F = Kampf, f = Held; api: hit(Stärke, Optionen), later(Sekunden, fn), topple(), stun(s),
// push(Ereignis, Daten), power (wächst mit den Heldensternen). Zum Vergleich: Der normale Rudelangriff hat Stärke 9.
import { SPECIAL_HOOK, aliveFighters } from './field.js';
import { HEROES } from '../data/heroes.js';

const near = (F, r = 40) => ({ x: F.boss.x + (Math.random() - 0.5) * r * 2, y: F.boss.y + (Math.random() - 0.5) * r });

const POWERS = {
  kael(F, f, api) {
    for (let k = 0; k < 8; k++) api.later(k * 0.13, () => { api.hit(1.55 * api.power, { poise: 0.8 }); api.push('heroFx', { kind: 'arrow', ...near(F) }); });
  },
  mirelle(F, f, api) {
    for (const x of F.fighters) {
      if (x.out > 0) x.out = 0.01; // steht im nächsten Augenblick wieder
      else { x.hp = Math.min(x.maxHp, x.hp + x.maxHp * 0.5 * api.power); x.dot = null; x.slowT = 0; }
      api.push('heroFx', { kind: 'heal', x: x.x, y: x.y });
    }
    api.hit(3.5 * api.power);
  },
  borin(F, f, api) {
    api.hit(7.5 * api.power);
    api.topple();
    api.push('heroFx', { kind: 'quake', x: F.boss.x, y: F.boss.y });
  },
  elowen(F, f, api) {
    const pets = Math.max(3, aliveFighters(F).filter((x) => x.pet).length);
    const icons = F.fighters.map((x) => x.pet).filter(Boolean);
    for (let k = 0; k < pets; k++) api.later(k * 0.16, () => { api.hit((10.5 / pets + 0.35) * api.power, { poise: 1 }); api.push('heroFx', { kind: 'pet', icon: icons[k % Math.max(1, icons.length)] || '🐺', ...near(F) }); });
    F.boss.slowT = 9;
  },
  svala(F, f, api) {
    api.stun(1.9);
    for (let k = 0; k < 6; k++) api.later(k * 0.2, () => { api.hit(1.85 * api.power, { poise: 0.8 }); api.push('heroFx', { kind: 'bolt', ...near(F, 30) }); });
  },
  thorgal(F, f, api) {
    F.guard = 7 + (api.power - 1) * 8;
    for (const x of aliveFighters(F)) { x.hp = Math.min(x.maxHp, x.hp + x.maxHp * 0.12); api.push('heroFx', { kind: 'shield', x: x.x, y: x.y }); }
    api.hit(5.5 * api.power);
  },
  isra(F, f, api) {
    for (const x of aliveFighters(F)) { x.buff = 10 * api.power; api.push('heroFx', { kind: 'flame', x: x.x, y: x.y }); }
    api.hit(5 * api.power);
  },
  nyx(F, f, api) {
    F.slow = Math.max(F.slow, 4.2 * api.power);
    f.critT = 4.5 * api.power;
    api.hit(5 * api.power);
    api.push('heroFx', { kind: 'shadow', x: f.x, y: f.y });
  },
};

SPECIAL_HOOK.run = (F, f, api) => {
  const fn = POWERS[f.hero];
  if (!fn) return null;
  fn(F, f, { ...api, power: 1 + (f.stars || 0) * 0.12 });
  return { name: HEROES[f.hero].power.name };
};
export const hasPower = (id) => !!POWERS[id];
