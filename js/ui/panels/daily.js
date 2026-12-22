// Oberfläche für Login-Bonus, Tagesmissionen und Kisten.
import { game } from '../../game.js';
import { LOGIN_REWARDS, MISSION_BONUS } from '../../data/daily.js';
import { CHESTS } from '../../data/chests.js';
import { COMPANIONS } from '../../data/companions.js';
import { RESOURCES } from '../../data/resources.js';
import { MATERIALS } from '../../data/items.js';
import { DECOR } from '../../data/decor.js';
import {
  claimLogin, loginDayIndex, missionViews, claimMission, claimMissionBonus,
  allMissionsClaimed, nextMidnight,
} from '../../systems/daily.js';
import { openChest, openAllChests, chestCount, totalChests, rewardScale } from '../../systems/chests.js';
import { h, btn, bar, fmt } from '../dom.js';
import { showModal, toast } from '../overlays.js';
import { confetti } from '../fx.js';
import { play } from '../sound.js';
import { seasonInfo, claimSeasonGoal } from '../../systems/seasonal.js';
import { nextSeason } from '../../systems/bonuses.js';

// Kurzbeschreibung einer Belohnung, z. B. "150 🪙 · 1 🧪" oder "🎁 Jagdkiste".
export function rewardLabel(state, reward, scaled = true) {
  const scale = scaled ? rewardScale(state) : 1;
  const parts = Object.entries(reward.resources || {}).map(([k, v]) => `${fmt(Math.round(v * scale))} ${RESOURCES[k]?.icon || k}`);
  for (const [id, n] of Object.entries(reward.chests || {})) parts.push(`${n > 1 ? `${n}× ` : ''}${CHESTS[id]?.icon} ${CHESTS[id]?.name}`);
  for (const id of Object.keys(reward.companions || {})) parts.push(`🐾 ${COMPANIONS[id]?.icon} ${COMPANIONS[id]?.name}`);
  for (const [id, n] of Object.entries(reward.mats || {})) parts.push(`${n}× ${MATERIALS[id]?.icon || ''} ${MATERIALS[id]?.name || id}`);
  if (reward.marks) parts.push(`${reward.marks} 🎖️`);
  if (reward.randomStat) parts.push(`💪 ${reward.randomStat} Wertpunkte für zufällige Jäger`);
  if (reward.decor) parts.push(`${DECOR[reward.decor]?.icon} ${DECOR[reward.decor]?.name}`);
  return parts.join(' · ');
}

function rewardIcon(reward) {
  const chest = Object.keys(reward.chests || {})[0];
  if (chest) return CHESTS[chest].icon;
  return RESOURCES[Object.keys(reward.resources || {})[0]]?.icon || '🎁';
}

export function loginCalendar(state) {
  const today = loginDayIndex(state);
  return h('div', { class: 'cal' }, LOGIN_REWARDS.map((reward, i) => {
    const claimedToday = i === today && !state.daily.loginPending;
    const cls = i < today || claimedToday ? 'done' : i === today ? 'today' : '';
    return h('div', { class: `cal-day ${cls}` },
      h('div', { class: 'cal-n' }, `Tag ${i + 1}`),
      h('div', { class: 'cal-i' }, i < today || claimedToday ? '✔️' : rewardIcon(reward)));
  }));
}

// Dialog beim ersten Start des Tages.
export function showLoginModal() {
  const s = game.state;
  if (!s.daily.loginPending) return;
  const reward = LOGIN_REWARDS[loginDayIndex(s)];
  showModal({
    icon: '🌅',
    title: `Täglicher Bonus – Tag ${loginDayIndex(s) + 1}`,
    text: s.daily.streak > 1 ? `Du bist seit ${s.daily.streak} Tagen in Folge im Dorf. Weiter so!` : 'Schön, dass du da bist! Komm jeden Tag wieder – die Belohnungen werden besser.',
    body: h('div', {}, loginCalendar(s), h('p', { class: 'center', style: { marginTop: '10px' } }, h('b', {}, `Heute: ${rewardLabel(s, reward)}`))),
    actions: [{
      label: 'Abholen',
      onClick: () => {
        const r = claimLogin(game.state);
        if (!r.ok) return;
        confetti();
        toast(`🌅 Login-Bonus: ${r.log.join(', ')}`);
        const chestId = Object.keys(r.reward.chests || {})[0];
        if (chestId) offerOpenChest(chestId);
      },
    }],
  });
}

function offerOpenChest(id) {
  showModal({
    icon: CHESTS[id].icon,
    title: `${CHESTS[id].name} erhalten!`,
    text: CHESTS[id].desc,
    actions: [{ label: 'Jetzt öffnen', onClick: () => openChestUI(id) }, { label: 'Später (im Lager)', cls: 'secondary' }],
  });
}

export function openChestUI(id) {
  const r = openChest(game.state, id);
  if (!r.ok) { toast(r.reason, 'warn'); return; }
  play('chest');
  const more = chestCount(game.state, id);
  showModal({
    icon: CHESTS[id].icon,
    iconClass: 'chest-open',
    title: `${CHESTS[id].name} geöffnet`,
    body: h('div', { class: 'loot-list delayed' }, r.results.map((t) => h('div', { class: 'loot' }, t))),
    onShow: () => setTimeout(() => confetti(window.innerWidth / 2, window.innerHeight * 0.35, 34), 650),
    actions: [
      more > 0 && { label: `Nächste öffnen (${more})`, onClick: () => { openChestUI(id); } },
      totalChests(game.state) > 1 && { label: `🎁 Alle ${totalChests(game.state)} öffnen`, cls: 'secondary', onClick: () => { openAllChestsUI(); } },
      { label: 'Super!', cls: more > 0 ? 'secondary' : '' },
    ].filter(Boolean),
  });
}

// Alle Kisten auf einmal: ein Dialog mit allem, was drin war (Seltenes zuerst).
export function openAllChestsUI() {
  const r = openAllChests(game.state);
  if (!r.ok) { toast(r.reason, 'warn'); return; }
  play('chest');
  showModal({
    icon: '🎁', iconClass: 'chest-open',
    title: `${r.opened} Kisten geöffnet`,
    body: h('div', { class: 'loot-list loot-grid' }, r.items.map((it) => h('div', { class: `loot ${it.rarity >= 3 ? 'loot-rare' : ''}` },
      it.key ? `+${fmt(it.n)} ${it.icon} ${it.name}` : `${it.text}${it.n > 1 ? ` ×${it.n}` : ''}`))),
    onShow: () => setTimeout(() => confetti(window.innerWidth / 2, window.innerHeight * 0.3, 44), 400),
    actions: [{ label: 'Großartig!' }],
  });
}

// Zeitlich begrenztes Ereignis (oder Vorschau auf das nächste).
export function seasonCard(s) {
  const e = seasonInfo(s);
  if (!e) {
    const n = nextSeason(s);
    return n && h('div', { class: 'card season-next row' },
      h('span', { class: 'big-icon', style: { fontSize: '26px' } }, n.def.icon),
      h('div', { class: 'grow' }, h('b', {}, `Nächstes Ereignis: ${n.def.name}`), h('div', { class: 'small muted' }, n.def.desc)),
      h('div', { class: 'center small' }, h('div', { class: 'muted' }, 'in'), h('b', { dataset: { countdown: n.startsAt } }, '')));
  }
  return h('div', { class: `card season-card ${e.done && !e.claimed ? 'card-ready' : ''}` },
    h('div', { class: 'row' },
      h('span', { class: 'season-icon' }, e.def.icon),
      h('div', { class: 'grow' }, h('div', { class: 'small season-kicker' }, 'Ereignis'), h('h3', { style: { margin: 0 } }, e.def.name)),
      h('div', { class: 'center small' }, h('div', { class: 'muted' }, 'endet in'), h('b', { dataset: { countdown: e.endsAt } }, ''))),
    h('p', { class: 'small', style: { margin: '6px 0' } }, e.def.desc),
    h('div', { class: 'row small' }, h('b', { class: 'grow' }, `🎯 ${e.goal.text}`), h('span', { class: 'tag gold' }, rewardLabel(s, e.goal.reward, false))),
    h('div', { class: 'row small', style: { marginTop: '6px' } }, h('div', { class: 'grow' }, bar(e.progress / e.goal.amount, e.done ? 'hp' : '')), h('span', {}, `${e.progress}/${e.goal.amount}`)),
    e.claimed
      ? h('div', { class: 'small muted', style: { marginTop: '4px' } }, '✅ Belohnung abgeholt')
      : e.done && h('div', { class: 'btn-row' }, btn('Belohnung abholen', (ev) => {
        const r = claimSeasonGoal(s);
        if (!r.ok) toast(r.reason, 'warn'); else confetti(ev.clientX, ev.clientY);
      })));
}

// Dialog, wenn ein Ereignis beginnt.
export function showSeasonModal(e) {
  showModal({
    icon: e.def.icon,
    iconClass: 'arrive',
    title: `Ereignis: ${e.def.name}`,
    text: e.def.desc,
    body: h('div', { class: 'loot-list' },
      h('div', { class: 'loot' }, `🎯 ${e.goal.text}`),
      h('div', { class: 'loot' }, `🎁 ${rewardLabel(game.state, e.goal.reward, false)}`)),
    actions: [{ label: 'Los geht’s!' }],
    onShow: () => play('achievement'),
  });
}

// Inhalt des Reiters „Täglich“ im Aufträge-Menü.
export function dailyTab(s) {
  const missions = missionViews(s);
  const allDone = allMissionsClaimed(s);
  return h('div', {},
    seasonCard(s),
    h('div', { class: 'card' },
      h('div', { class: 'row' }, h('h3', { class: 'grow' }, '🌅 Login-Bonus'), h('span', { class: 'tag gold' }, `Serie: ${s.daily.streak} Tag${s.daily.streak === 1 ? '' : 'e'}`)),
      loginCalendar(s),
      s.daily.loginPending
        ? h('div', { class: 'btn-row' }, btn(`Abholen: ${rewardLabel(s, LOGIN_REWARDS[loginDayIndex(s)])}`, () => showLoginModal()))
        : h('div', { class: 'small muted center', style: { marginTop: '8px' } }, 'Heute abgeholt. Morgen wartet die nächste Belohnung.')),

    h('div', { class: 'row', style: { margin: '14px 2px 6px' } },
      h('span', { class: 'section-title grow', style: { margin: 0 } }, 'Tagesmissionen'),
      h('span', { class: 'small muted' }, 'neu in ', h('b', { dataset: { countdown: nextMidnight(s.time) } }, ''))),
    missions.map((m) => h('div', { class: `card ${m.claimed ? 'claimed' : m.done ? 'card-ready' : ''}` },
      h('div', { class: 'row' },
        h('span', { class: 'big-icon', style: { fontSize: '26px' } }, m.def.icon),
        h('div', { class: 'grow' }, h('b', {}, m.def.title), h('div', { class: 'small muted' }, m.text)),
        h('span', { class: 'tag gold' }, rewardLabel(s, m.def.reward))),
      h('div', { class: 'row small', style: { marginTop: '6px' } }, h('div', { class: 'grow' }, bar(m.progress / m.amount, m.done ? 'hp' : '')), h('span', {}, `${m.progress}/${m.amount}`)),
      m.claimed
        ? h('div', { class: 'small muted', style: { marginTop: '4px' } }, '✅ Abgeholt')
        : m.done && h('div', { class: 'btn-row' }, btn('Belohnung abholen', (e) => {
          const r = claimMission(s, m.id);
          if (!r.ok) toast(r.reason, 'warn'); else confetti(e.clientX, e.clientY);
        })))),

    h('div', { class: 'card row' },
      h('span', { class: 'big-icon', style: { fontSize: '26px' } }, '🏅'),
      h('div', { class: 'grow' }, h('b', {}, 'Alle erledigt'), h('div', { class: 'small muted' }, rewardLabel(s, MISSION_BONUS, false))),
      s.daily.bonusClaimed
        ? h('span', { class: 'tag good' }, 'abgeholt')
        : btn('Abholen', (e) => {
          const r = claimMissionBonus(s);
          if (!r.ok) toast(r.reason, 'warn'); else confetti(e.clientX, e.clientY);
        }, { cls: 'small', disabled: !allDone })));
}
