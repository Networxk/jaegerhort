// Kampfbildschirm für den selbst gesteuerten Bosskampf (Logik in systems/bossfight.js).
// fightScreen() ist allgemein (auch für die Bestienarena), openBossFight() der Fall „Jagd“.
import { game } from '../game.js';
import { CONFIG } from '../config.js';
import { MONSTERS } from '../data/monsters.js';
import { ELEMENTS } from '../data/elements.js';
import { getHunter } from '../core/state.js';
import { createFight, tickFight, strike, special, dodge, drinkPotion, finishBossFight, fightResult, MOVE_INFO, stunned } from '../systems/bossfight.js';
import { TRAITS } from '../systems/traits.js';
import { h, fmtTime } from './dom.js';
import { portraitEl } from './portraits.js';
import { figureEl } from './figures.js';
import { bump, confetti, flash } from './fx.js';
import { play } from './sound.js';
import { battleMusic } from './music.js';

let active = null;
const RESULT_LOCK_MS = 1200; // so lange sind die Knöpfe nach Kampfende gesperrt
export const bossFightOpen = () => !!active;

export function openBossFight(expUid) {
  const s = game.state;
  const exp = s.expeditions.find((e) => e.uid === expUid);
  if (!exp || active) return;
  const f = createFight(s, exp);
  fightScreen(f, {
    monsterId: exp.monsterId, veteran: exp.veteran, night: exp.night,
    quitText: 'Kampf verlassen? Der Trupp kämpft dann automatisch weiter – das Ergebnis kommt wie bei einer normalen Jagd.',
    onClose: (resolve) => { if (resolve) finishBossFight(game.state, expUid, f); },
  });
}

// opts: monsterId, veteran, night, title, sub, cls, quitText,
//       onClose(resolve)       beim Schließen (resolve = Kampf zu Ende gespielt)
//       result(r, close)       eigene Ergebnis-Anzeige (Liste von Elementen), sonst Standard
//       onQuit()               statt Bestätigung + onClose(false)
export function fightScreen(f, opts) {
  if (active) return;
  const s = game.state;
  const m = MONSTERS[opts.monsterId];
  const timeLimit = f.timeLimit || CONFIG.boss.timeLimit;

  // ── Aufbau ──
  const portrait = portraitEl(opts.monsterId, { veteran: opts.veteran, cls: 'boss-portrait' });
  const hpBar = h('div', { class: 'boss-hp' }, h('i'));
  const timer = h('b', {}, '');
  const tele = h('div', { class: 'boss-tele hidden' }, h('span', { class: 'tele-name' }), h('div', { class: 'tele-bar' }, h('i')));
  const floats = h('div', { class: 'boss-floats' });
  const partyEls = f.party.map((p) => {
    const hunter = getHunter(s, p.uid);
    const bar = h('div', { class: 'bar hp' }, h('i', { style: { width: '100%' } }));
    const el = h('div', { class: 'boss-member' }, h('div', { class: 'bm-avatar' }, hunter ? figureEl(hunter, s) : '🧑'), bar, h('div', { class: 'bm-name' }, p.name));
    return { uid: p.uid, el, bar };
  });
  const gauge = h('div', { class: 'boss-gauge' }, h('i'));
  const btnAtk = h('button', { class: 'boss-btn atk' }, h('b', {}, '⚔️'), 'Angriff');
  const btnDodge = h('button', { class: 'boss-btn dodge' }, h('b', {}, '🌀'), 'Ausweichen');
  const btnPotion = h('button', { class: 'boss-btn potion' }, h('b', {}, '🧪'), h('span', {}, ''));
  const btnSpecial = h('button', { class: 'boss-btn special' }, h('b', {}, '💥'), 'Spezial');
  const result = h('div', { class: 'boss-result hidden' });
  const weak = m.weak ? ` · schwach gegen ${ELEMENTS[m.weak].icon}` : '';
  const tr = f.m.trait && TRAITS[f.m.trait];
  const v = opts.veteran;

  const root = h('div', { id: 'boss', class: `${v ? 'vet' : ''} ${v === 'alpha' ? 'alpha' : ''} ${v === 'legend' ? 'legend' : ''} ${opts.night ? 'night' : ''} ${opts.cls || ''}` },
    h('div', { class: 'boss-top' },
      h('div', { class: 'grow' }, h('div', { class: 'boss-name' }, opts.title || f.m.name),
        h('div', { class: 'small muted' }, opts.sub || `Stufe ${m.tier}${weak}`),
        h('div', { class: 'boss-moves small' }, [...new Set(f.moves)].map((k) => h('span', { title: MOVE_INFO[k] }, MOVE_INFO[k].split(' ')[0])),
          tr && h('span', { class: 'trait-chip', title: tr.text }, `${tr.icon} ${tr.name}`))),
      h('div', { class: 'center small' }, h('div', { class: 'muted' }, 'Zeit'), timer),
      h('button', { class: 'boss-quit', onClick: () => quit() }, '✕')),
    h('div', { class: 'boss-stage' }, portrait, floats, tele),
    hpBar,
    h('div', { class: 'boss-party' }, partyEls.map((x) => x.el)),
    h('div', { class: 'boss-gauge-row small' }, h('span', {}, '💥'), gauge),
    h('div', { class: 'boss-controls' }, btnAtk, btnDodge, btnPotion, btnSpecial),
    h('div', { class: 'boss-hint small muted' }, tr ? `${tr.icon} ${tr.text}` : 'Tippe „Angriff“. Kündigt das Monster einen Angriff an, tippe „Ausweichen“, sobald der Balken grün wird. Vorsicht vor Finten!'),
    result);
  document.body.append(root);
  battleMusic(v ? 'boss' : 'battle');
  setTimeout(() => root.classList.add('in'), 20); // Einblenden (Zeitgeber statt rAF: läuft auch gedrosselt)

  // ── Eingaben (pointerdown reagiert schneller als click) ──
  const press = (el, fn) => el.addEventListener('pointerdown', (e) => { e.preventDefault(); bump(el, 'pressed'); fn(); });
  press(btnAtk, () => { if (strike(f)) play('strike'); });
  press(btnDodge, () => { dodge(f); });
  press(btnPotion, () => { if (drinkPotion(f)) play('claim'); });
  press(btnSpecial, () => { if (special(f)) play('boom'); });

  const floatText = (text, cls, x = 50) => {
    const el = h('div', { class: `boss-float ${cls}`, style: { left: `${x + (Math.random() - 0.5) * 30}%` } }, text);
    floats.append(el);
    setTimeout(() => el.remove(), 900);
  };

  // ── Spielschleife ──
  let last = performance.now();
  const loop = setInterval(() => {
    const now = performance.now();
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    tickFight(f, dt);
    for (const ev of f.events.splice(0)) handle(ev);
    render();
    if (f.over) { clearInterval(loop); setTimeout(showResult, 700); }
  }, 50);

  function handle(ev) {
    switch (ev.type) {
      case 'hit': floatText(`${ev.shield ? '🛡️ ' : ''}−${Math.round(ev.dmg)}`, ev.shield ? 'dmg blocked' : 'dmg'); bump(portrait, 'hit'); break;
      case 'miss': floatText('💨 Daneben!', 'warn'); break;
      case 'revive': floatText('💀 Steht wieder auf!', 'warn'); bump(root, 'shake'); flash('flash-gold'); play('alarmShort'); break;
      case 'feint': floatText('🎭 Finte!', 'warn'); break;
      case 'stunned': floatText('📢 Gelähmt!', 'warn', 30); bump(root, 'shake'); break;
      case 'stunHit': floatText('Gelähmt …', 'warn', 30); break;
      case 'dot': floatText(ev.text, 'warn', 30); break;
      case 'channel': play('alarmShort'); bump(portrait, 'windup'); break;
      case 'interrupt': floatText('✋ Unterbrochen!', 'ok'); play('whoosh'); break;
      case 'shieldBreak': floatText('💥 Panzer gebrochen!', 'ok'); flash('flash-gold'); break;
      case 'special': floatText(`💥 −${Math.round(ev.dmg)}`, 'dmg big'); bump(portrait, 'hit-big'); flash('flash-gold'); break;
      case 'telegraph': play('alarmShort'); bump(portrait, 'windup'); break;
      case 'dodged': floatText('Ausgewichen!', 'ok'); play('whoosh'); break;
      case 'dodgeEarly': floatText('Zu früh!', 'warn'); break;
      case 'hurt': {
        const x = partyEls.find((p) => p.uid === ev.uid);
        if (x) bump(x.el, 'hurt');
        bump(root, 'shake');
        play('hurt');
        break;
      }
      case 'faint': floatText('💫 Ohnmacht!', 'warn', 30); break;
      case 'enrage': floatText('💢 RASEREI!', 'warn'); root.classList.add('enraged'); break;
      default: break;
    }
  }

  function render() {
    hpBar.firstChild.style.width = `${(f.hp / f.maxHp) * 100}%`;
    timer.textContent = fmtTime(timeLimit - f.t);
    gauge.firstChild.style.width = `${f.gauge}%`;
    btnSpecial.classList.toggle('ready', f.gauge >= 100);
    btnAtk.classList.toggle('cooling', f.t < f.strikeReady);
    btnAtk.classList.toggle('stunned', stunned(f));
    btnPotion.lastChild.textContent = `Trank (${f.potions - f.potionsUsed})`;
    btnPotion.disabled = f.potions - f.potionsUsed <= 0;
    for (const x of partyEls) {
      const p = f.party.find((q) => q.uid === x.uid);
      x.bar.firstChild.style.width = `${Math.max(0, p.hp / p.maxHp) * 100}%`;
      x.bar.classList.toggle('low', p.hp / p.maxHp < 0.35);
      x.el.classList.toggle('down', p.hp <= 0);
      x.el.classList.toggle('dot', !!p.dot);
    }
    const tg = f.telegraph;
    const ch = f.channel;
    tele.classList.toggle('hidden', !tg && !ch);
    tele.classList.toggle('channel', !tg && !!ch);
    if (tg) {
      const left = tg.hitAt - f.t;
      const inWindow = left <= tg.window;
      const extra = tg.area ? ' (trifft alle)' : tg.kind === 'charge' ? ' (doppelter Schaden!)' : tg.roar ? ' (lähmt)' : tg.dot ? ' (Gift/Brand)' : '';
      tele.firstChild.textContent = `⚠️ ${tg.name}${extra}`;
      tele.lastChild.firstChild.style.width = `${Math.max(0, left / tg.warn) * 100}%`;
      tele.classList.toggle('now', inWindow && !tg.tried && !tg.feint);
      tele.classList.toggle('done', tg.tried);
      btnDodge.classList.toggle('now', inWindow && !tg.tried && !tg.feint);
    } else {
      btnDodge.classList.remove('now');
      if (ch) {
        tele.classList.remove('now', 'done');
        tele.firstChild.textContent = ch.type === 'heal' ? `💚 Regeneriert sich – noch ${ch.need - ch.hits} Treffer zum Unterbrechen!` : '🛡️ Panzer – der Spezialangriff bricht ihn!';
        tele.lastChild.firstChild.style.width = `${Math.max(0, (ch.until - f.t) / 4.5) * 100}%`;
      }
    }
  }

  function showResult() {
    const r = fightResult(game.state, f);
    const win = r.success;
    const head = [
      h('div', { class: 'res-icon' }, win ? '🏆' : f.over === 'timeout' ? '⌛' : '💫'),
      h('h2', {}, win ? 'Sieg!' : f.over === 'timeout' ? 'Entkommen' : 'Niederlage'),
      win && h('div', { class: `grade g-${r.grade}` }, r.grade),
      h('p', { class: 'small' }, `${f.dodges} von ${f.attacks} Angriffen ausgewichen · ${Math.round(f.t)} s`),
    ];
    const body = opts.result ? opts.result(r, close) : [
      win && h('p', { class: 'small' }, r.grade === 'S' ? '+3 Beute und eine Kiste für einen perfekten Kampf!' : `+${r.bonusRolls} Beute für deinen Kampfstil.`),
      h('button', { class: 'btn block', onClick: () => close(true) }, 'Weiter'),
    ];
    result.replaceChildren(...[...head, ...body].filter(Boolean));
    result.classList.remove('hidden');
    // Schutz vor Fehltipps: Wer eben noch auf „Angriff“ getippt hat, trifft sonst einen Ergebnis-Knopf.
    const btns = [...result.querySelectorAll('button')];
    btns.forEach((b) => { b.disabled = true; });
    result.classList.add('arming');
    setTimeout(() => { btns.forEach((b) => { b.disabled = false; }); result.classList.remove('arming'); }, RESULT_LOCK_MS);
    if (win) { confetti(window.innerWidth / 2, window.innerHeight * 0.3, 40); play('success'); } else play('fail');
  }

  function quit() {
    if (f.over) { if (!opts.result) close(true); return; }
    if (opts.onQuit) { if (!confirm(opts.quitText || 'Kampf verlassen?')) return; clearInterval(loop); close(false, true); opts.onQuit(); return; }
    if (!confirm(opts.quitText || 'Kampf verlassen?')) return;
    clearInterval(loop);
    close(false);
  }

  function close(resolve, silent = false) {
    if (!active) return;
    battleMusic(null);
    root.classList.remove('in');
    setTimeout(() => root.remove(), 250);
    active = null;
    if (!silent) opts.onClose?.(resolve);
  }

  active = { f, root };
}
