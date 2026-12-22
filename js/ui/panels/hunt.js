// Jagd: laufende Jagden, Berichte, Monsterliste und Trupp-Auswahl.
import { game } from '../../game.js';
import { CONFIG } from '../../config.js';
import { MONSTERS } from '../../data/monsters.js';
import { MATERIALS, GEAR } from '../../data/items.js';
import { CHESTS } from '../../data/chests.js';
import { getHunter } from '../../core/state.js';
import { monsterList, isUnlocked, huntPreview, huntStatus, startHunt, monsterStats, vetUnlocked, vetKills, repeatHuntPlan, repeatHunt, huntPartyMax, masterUnlocked } from '../../systems/expeditions.js';
import { attackPower, canWork } from '../../systems/hunters.js';
import { h, btn, fmtDuration } from '../dom.js';
import { openSheet, pushView, popView, toast, refreshSheet, closeSheet } from '../overlays.js';
import { portraitEl } from '../portraits.js';
import { bossEligible } from '../../systems/bossfight.js';
import { openBossFight } from '../bossfight.js';
import { openFieldHunt } from '../field.js';
import { hunterRow, trail } from './common.js';
import { exploreTab } from './explore.js';
import { mapTab } from './worldmap.js';
import { unseenReports, markReportsSeen } from '../../systems/expeditions.js';
import { unseenExploreReports } from '../../systems/explore.js';
import { withPet } from '../../systems/companions.js';
import { ELEMENTS } from '../../data/elements.js';
import { weaponElement, armorElement, elementMult, matchup } from '../../systems/elements.js';
import { isNight } from '../../systems/expeditions.js';
import { alphaActive } from '../../systems/alpha.js';
import { createSquad, deleteSquad, updateSquad, sendSquad, sendAllSquads, squadStatus, readySquads, squadFood, squadMax } from '../../systems/squads.js';
import { depthTab } from './depth.js';
import { weeklyClaimable } from '../../systems/depth.js';
import { raidPreview, huntDuration } from '../../systems/expeditions.js';
import { raidOpen, raidState, RAID_MONSTER } from '../../systems/raid.js';
import { elixirCount } from '../../systems/elixirs.js';
import { ELIXIRS } from '../../data/elixirs.js';
import { elixirPicker } from './alchemy.js';
import { auraLines } from './heroes.js';
import { HEROES } from '../../data/heroes.js';
import { REGIONS } from '../../data/regions.js';
import { regionOfMonster } from '../../systems/worldmap.js';
import { isPlagued } from '../../systems/outposts.js';
import { fmt } from '../dom.js';
import { arenaTab, arenaBadge } from './arena.js';
import { strongestParty, fittingParty, equipBest } from '../../systems/loadout.js';
import { legendUnlocked, legendKills, masterKills, legendShards } from '../../systems/expeditions.js';
import { TRAITS } from '../../systems/traits.js';

const legendShardsText = (tier) => { const n = legendShards(tier); return n ? `${n} 🌠 Legendensplitter je Erlegung` : 'Legendensplitter erst ab Monsterstufe 6'; };

const el = (id) => (id ? `${ELEMENTS[id].icon} ${ELEMENTS[id].name}` : '');
const effAtk = (s, x, m) => attackPower(s, x) * elementMult(weaponElement(s, x), m);

// Schwäche/Element eines Monsters als kleine Zeile.
function elementInfo(m) {
  if (!m.weak && !m.element) return null;
  return h('div', { class: 'row wrap small elem-row' },
    m.weak && h('span', { class: 'tag elem-weak' }, `Schwach gegen ${el(m.weak)}`),
    m.element && h('span', { class: 'tag elem-resist' }, `Element ${el(m.element)} (widersteht)`));
}

const sel = { monsterId: null, party: [], potions: 0, veteran: false, elixir: null };
const OUTCOME = { success: '🏆 Erfolg', fainted: '💫 Gescheitert', timeout: '⌛ Entkommen' };
let tab = 'map';

export function openHuntSheet(startTab) {
  if (startTab) tab = startTab;
  openSheet({
    id: 'hunt',
    title: () => ({ map: '🗺️ Weltkarte', hunt: '🏹 Jagd', explore: '🧭 Erkundungen', depth: '🕳️ Grollende Tiefe', arena: '🏟️ Bestienarena' })[tab],
    render: () => {
      const s = game.state;
      const count = (n) => (n ? h('i', { class: 'seg-badge' }, n) : null);
      const seg = h('div', { class: 'seg seg4 seg5' },
        h('button', { class: tab === 'map' ? 'active' : '', onClick: () => { tab = 'map'; refreshSheet(); } }, '🗺️ Karte'),
        h('button', { class: tab === 'hunt' ? 'active' : '', onClick: () => { tab = 'hunt'; refreshSheet(); } }, '🏹 Jagd ', count(unseenReports(s) + (alphaActive(s) ? 1 : 0))),
        h('button', { class: tab === 'explore' ? 'active' : '', onClick: () => { tab = 'explore'; refreshSheet(); } },
          `🧭 Erk. ${s.explorations.length ? `(${s.explorations.length}) ` : ''}`, count(unseenExploreReports(s))),
        h('button', { class: tab === 'depth' ? 'active' : '', onClick: () => { tab = 'depth'; refreshSheet(); } },
          `🕳️ Tiefe ${s.depth?.run ? `(${s.depth.run.floor}) ` : ''}`, count(weeklyClaimable(s))),
        h('button', { class: tab === 'arena' ? 'active' : '', onClick: () => { tab = 'arena'; refreshSheet(); } }, '🏟️ Arena ', count(arenaBadge(s))));
      if (tab === 'arena') return h('div', {}, seg, arenaTab(s));
      if (tab === 'explore') return h('div', {}, seg, exploreTab(s));
      if (tab === 'map') return h('div', {}, seg, mapTab(s));
      if (tab === 'depth') return h('div', {}, seg, depthTab(s));
      return h('div', {}, seg,
        alphaCard(s),
        raidCard(s),
        squadsBlock(s),
        s.expeditions.length > 0 && h('div', { class: 'section-title' }, 'Unterwegs'),
        s.expeditions.map((exp) => {
          const m = monsterStats(exp.monsterId, exp.veteran);
          const avatars = exp.party.map((uid) => getHunter(s, uid)).filter(Boolean).map((x) => withPet(s, x)).join('');
          return h('div', { class: `card ${exp.veteran ? 'vet-card' : ''}` },
            h('div', { class: 'row' },
              h('span', { class: 'big-icon' }, m.icon),
              h('div', { class: 'grow' }, h('b', {}, m.name), h('div', { class: 'small muted' }, `${exp.party.length} Jäger · ${m.region}`)),
              h('div', { class: 'center' }, h('div', { class: 'small muted' }, 'zurück in'), h('b', { dataset: { countdown: exp.endsAt } }, ''))),
            trail(s.time, avatars, m.icon, exp.startedAt, exp.endsAt));
        }),
        s.reports.length > 0 && h('div', { class: 'row', style: { margin: '14px 2px 6px' } },
          h('span', { class: 'section-title grow', style: { margin: 0 } }, 'Berichte'),
          unseenReports(s) > 0 && btn(`✓ Alle gelesen (${unseenReports(s)})`, () => markReportsSeen(s), { cls: 'secondary small' })),
        // Alle ungelesenen zeigen (sonst bliebe der Zähler hängen), mindestens die 5 neuesten
        s.reports.filter((r, i) => i < 5 || !r.seen).map((r) => h('button', {
          class: `list-item ${r.seen ? '' : 'selected'}`, onClick: () => pushView(reportView(r.uid)),
        },
        h('div', { class: 'avatar' }, MONSTERS[r.monsterId]?.icon),
        h('div', { class: 'grow' }, h('b', {}, `${MONSTERS[r.monsterId]?.name}${r.veteran === 'raid' ? ' 🌍' : r.veteran === 'alpha' ? ' 🐾' : r.veteran === 'legend' ? ' ★★★' : r.veteran === 'master' ? ' ★★' : r.veteran ? ' ★' : ''}`), h('div', { class: 'small muted' }, OUTCOME[r.outcome])),
        !r.seen && h('span', { class: 'tag gold' }, 'neu'))),
        h('div', { class: 'section-title' }, 'Monster'),
        monsterList(s).map((m) => h('button', {
          class: `list-item ${m.unlocked ? '' : 'disabled'}`,
          onClick: () => {
            if (!m.unlocked) { toast(`Erst ${MONSTERS[m.requires].name} erlegen.`); return; }
            if (sel.monsterId !== m.id) { sel.monsterId = m.id; sel.party = []; sel.potions = 0; sel.veteran = false; }
            pushView(monsterView(m.id));
          },
        },
        h('div', { class: 'avatar' }, m.unlocked ? m.icon : '❔'),
        h('div', { class: 'grow' },
          h('div', { class: 'row' }, h('b', {}, m.unlocked ? m.name : '???'), h('span', { class: 'tag' }, `Stufe ${m.tier}`)),
          h('div', { class: 'small muted' }, m.unlocked ? `${m.title} · ${m.region} · ${fmtDuration(huntDuration(s, m))}${m.weak ? ' · schwach: ' + ELEMENTS[m.weak].icon : ''}` : `Erst ${MONSTERS[m.requires].name} erlegen`)),
        m.unlocked && m.trait && TRAITS[m.trait] && h('span', { class: 'tag trait-tag', title: TRAITS[m.trait].text }, TRAITS[m.trait].icon),
        m.vetUnlocked && h('span', { class: 'tag vet' }, `★ ${m.vetKills}`),
        legendKills(s, m.id) > 0 && h('span', { class: 'tag legend-tag' }, `★★★ ${legendKills(s, m.id)}`),
        m.kills > 0 && h('span', { class: 'tag good' }, `${m.kills}×`))));
    },
  });
}

// Von außen (Weltkarte): Jagdplanung für ein Monster öffnen.
export function monsterPlanView(id, veteran = null) {
  if (sel.monsterId !== id) { sel.monsterId = id; sel.party = []; sel.potions = 0; sel.veteran = false; }
  if (veteran) sel.veteran = veteran;
  return monsterView(id);
}

// Wandernde Bestie: Karte oben im Jagd-Reiter, solange sie da ist.
function alphaCard(s) {
  const forge = beastForge(s);
  if (!alphaActive(s)) return forge;
  const id = s.alpha.monsterId;
  const m = monsterStats(id, 'alpha');
  const hunting = s.expeditions.some((e) => e.veteran === 'alpha');
  const A = CONFIG.alpha;
  const high = m.tier >= A.highTier;
  return h('div', {},
    h('div', { class: 'card alpha-card' },
      h('div', { class: 'row' },
        h('span', { class: 'big-icon' }, m.icon),
        h('div', { class: 'grow' }, h('b', {}, `🐾 ${m.name} gesichtet!`),
          h('div', { class: 'small' }, `Wandernde Bestie · ❤️ ${m.hp} · ⚔️ ${m.atk} · viel Beute und eine Kiste`)),
        h('div', { class: 'center small' }, h('div', { class: 'muted' }, 'zieht weiter in'), h('b', { dataset: { countdown: s.alpha.endsAt } }, ''))),
      h('div', { class: 'small', style: { marginTop: '6px' } },
        `Beute: ${high ? A.clawsHighTier : A.claws}× 🐾 Alpha-Klaue, ${Math.round((high ? A.heartChanceHigh : A.heartChance) * 100)} % Chance auf ❤️‍🔥 Bestienherz (+${Math.round(A.heartBossS * 100)} % bei Wertung S im Bosskampf)`),
      h('div', { class: 'btn-row' }, btn(hunting ? '🏹 Ein Trupp jagt sie gerade' : '🏹 Jagd planen', () => pushView(monsterPlanView(id, 'alpha')), { disabled: hunting }))),
    forge);
}

// Fortschritt zur ultimativen Bestien-Ausrüstung (nur sichtbar, wenn man schon Bestien gesehen/erlegt hat)
function beastForge(s) {
  const have = (id) => s.inventory.mats[id] || 0;
  if (!alphaActive(s) && !(s.stats.alphaKills > 0) && !have('alphaklaue')) return null;
  return h('div', { class: 'card beast-forge' },
    h('b', {}, '✦ Bestien-Schmiede – die stärkste Ausrüstung'),
    h('div', { class: 'small muted' }, `Wandernde Bestien erscheinen nur etwa einmal am Tag. Aus ihren Klauen und Herzen – plus Funden der Grollenden Tiefe – entstehen Bestienfänger (⚔️ ${GEAR.alphaklinge.atk}) und Bestienhaut (🛡️ ${GEAR.alphapanzer.def}). Zusammen getragen: Bestien-Set mit zusätzlich +20 % Angriff und Schutz.`),
    ['alphaklinge', 'alphapanzer'].map((gid) => {
      const r = GEAR[gid].recipe.mats;
      const ok = Object.entries(r).every(([mid, n]) => have(mid) >= n);
      return h('div', { class: `small ${ok ? 'good-text' : ''}`, style: { marginTop: '4px' } },
        `${GEAR[gid].icon} ${GEAR[gid].name}: `, Object.entries(r).map(([mid, n]) => `${MATERIALS[mid].icon} ${Math.min(have(mid), n)}/${n}`).join(' · '),
        ok ? ' → in der Schmiede herstellbar!' : '');
    }),
    h('div', { class: 'tiny muted', style: { marginTop: '4px' } }, `Bisher ${s.stats.alphaKills || 0} Bestien erlegt.`));
}

// Weltboss (Chronik-Kapitel 6): Wochen-Lebensbalken, Stufen-Belohnungen
function raidCard(s) {
  if (!raidOpen(s)) return null;
  const r = raidState(s);
  const attacking = s.expeditions.some((e) => e.veteran === 'raid');
  return h('div', { class: 'card raid-card' },
    h('div', { class: 'row' },
      h('span', { class: 'big-icon' }, '☄️'),
      h('div', { class: 'grow' }, h('b', {}, r.hp > 0 ? '🌍 Weltboss: der Weltenbrecher' : '🌍 Weltboss diese Woche bezwungen!'),
        h('div', { class: 'small muted' }, `${fmt(r.dmg)} Schaden in ${r.attacks} Angriffen · insgesamt ${r.kills}× bezwungen`))),
    h('div', { class: 'bar thick raid-bar', style: { marginTop: '6px' } }, h('i', { style: { width: `${(r.hp / r.maxHp) * 100}%` } })),
    h('div', { class: 'row small', style: { marginTop: '4px' } }, h('span', { class: 'grow' }, `${fmt(r.hp)} / ${fmt(r.maxHp)} Leben`),
      CONFIG.raid.thresholds.map((t) => h('span', { class: `tag tiny-tag ${r.claimed.includes(t.pct) ? 'good' : ''}` }, `${Math.round(t.pct * 100)} % ${t.chest === 'aeltesten' ? '💎' : '🎁'}${t.n > 1 ? `×${t.n}` : ''}`))),
    r.hp > 0 && h('div', { class: 'btn-row' }, btn(attacking ? '⚔️ Ein Trupp greift gerade an' : '🌍 Angriff planen', () => pushView(monsterPlanView(RAID_MONSTER, 'raid')), { disabled: attacking })),
    h('div', { class: 'tiny muted' }, 'Der Lebensbalken gilt die ganze Woche (ab Montag neu, nach einem Sieg etwas stärker). Jeder Angriff zieht seinen Schaden ab.'));
}

// Trupps: gespeicherte Jagdtrupps, einzeln, alle zusammen oder automatisch losschicken.
function squadsBlock(s) {
  const list = s.squads || [];
  const ready = readySquads(s);
  return h('div', {},
    h('div', { class: 'row', style: { margin: '6px 2px' } },
      h('span', { class: 'section-title grow', style: { margin: 0 } }, `🚩 Trupps (${list.length}/${squadMax(s)})`),
      list.length > 0 && btn(`🚀 Alle los (${ready})`, () => { if (!sendAllSquads(s)) toast('Kein Trupp ist bereit.', 'warn'); }, { cls: 'small', disabled: !ready })),
    list.length === 0 && h('div', { class: 'card small muted' }, 'Stelle in der Jagdplanung einen Trupp zusammen und tippe „💾 Als Trupp speichern“. Dann schickst du ihn mit einem Tipp los – oder er zieht mit „Auto“ von selbst immer wieder los, sobald alle erholt sind (auch wenn die App zu ist).'),
    list.map((sq) => {
      const m = MONSTERS[sq.monsterId];
      const st = squadStatus(s, sq, { auto: sq.auto });
      const members = sq.members.map((uid) => getHunter(s, uid)).filter(Boolean);
      const label = sq.veteran === 'legend' ? ' ★★★' : sq.veteran === 'master' ? ' ★★' : sq.veteran ? ' ★' : '';
      return h('div', { class: `card squad-card ${sq.auto ? 'auto' : ''}` },
        h('div', { class: 'row' },
          h('span', { class: 'big-icon', style: { fontSize: '26px' } }, m.icon),
          h('div', { class: 'grow' },
            h('b', {}, `${sq.name} → ${m.name}${label}`),
            h('div', { class: 'small' }, members.map((x) => x.avatar).join(' ') || '—', h('span', { class: 'muted' }, ` · 🧪 ${sq.potions}${sq.auto ? ` · 🍖 ${squadFood(s, sq)}/Jagd` : ''}`)),
            h('div', { class: `small ${st.ok ? 'good-text' : 'muted'}` }, st.ok ? 'Bereit' : st.reason)),
          h('div', { class: 'center' },
            h('div', { class: 'tiny muted' }, 'Auto'),
            h('button', { class: `switch ${sq.auto ? 'on' : ''}`, 'aria-label': 'Automatisch', onClick: () => updateSquad(s, sq.uid, { auto: !sq.auto }) }))),
        h('div', { class: 'btn-row' },
          btn('🏹 Los', () => { const r = sendSquad(s, sq.uid); if (!r.ok) toast(r.reason, 'warn'); }, { cls: 'small', disabled: !squadStatus(s, sq).ok }),
          btn('🧪−', () => updateSquad(s, sq.uid, { potions: Math.max(0, sq.potions - 1) }), { cls: 'secondary small' }),
          btn('🧪+', () => updateSquad(s, sq.uid, { potions: sq.potions + 1 }), { cls: 'secondary small' }),
          btn('🗑️', () => { if (confirm(`${sq.name} auflösen?`)) deleteSquad(s, sq.uid); }, { cls: 'secondary small' })));
    }));
}

function monsterView(id) {
  return {
    id: 'monster',
    title: () => `${MONSTERS[id].icon} ${MONSTERS[id].name}`,
    render: () => {
      const s = game.state;
      if (!isUnlocked(s, id)) return null;
      if (sel.veteran === 'alpha' && !alphaActive(s, id)) sel.veteran = false;
      if (sel.veteran === 'raid' && (id !== RAID_MONSTER || !raidOpen(s))) sel.veteran = false;
      if (sel.elixir && elixirCount(s, sel.elixir) < 1) sel.elixir = null;
      if (sel.veteran && sel.veteran !== 'alpha' && sel.veteran !== 'raid' && !vetUnlocked(s, id)) sel.veteran = false;
      if (sel.veteran === 'legend' && !legendUnlocked(s, id)) sel.veteran = 'master';
      if (sel.veteran === 'master' && !masterUnlocked(s, id)) sel.veteran = true;
      const night = isNight(s.time);
      const m = monsterStats(id, sel.veteran, { night });
      const kills = s.stats.hunts[id] || 0;
      sel.party = sel.party.filter((uid) => { const x = getHunter(s, uid); return x && canWork(x); });
      sel.potions = Math.min(sel.potions, Math.floor(s.resources.potions));
      const totalW = m.drops.reduce((a, d) => a + d.w, 0);
      const isRaid = sel.veteran === 'raid';
      const chance = isRaid ? null : huntPreview(s, id, sel.party, sel.potions, sel.veteran, sel.elixir);
      const raidDmg = isRaid ? raidPreview(s, sel.party, sel.potions, sel.elixir) : null;
      const status = huntStatus(s, id, sel.party, sel.potions, sel.veteran);
      const candidates = s.hunters.filter((x) => canWork(x) || sel.party.includes(x.uid))
        .sort((a, b) => effAtk(s, b, m) - effAtk(s, a, m));

      return h('div', {},
        h('div', { class: 'seg' },
          h('button', { class: sel.veteran ? '' : 'active', onClick: () => { sel.veteran = false; refreshTop(); } }, 'Normal'),
          h('button', {
            class: `vet-btn ${sel.veteran === true ? 'active' : ''} ${vetUnlocked(s, id) ? '' : 'locked'}`,
            onClick: () => {
              if (!vetUnlocked(s, id)) { toast(`★ Veteran ab ${CONFIG.veteran.unlockKills} Erlegungen (${kills}/${CONFIG.veteran.unlockKills})`); return; }
              sel.veteran = true; refreshTop();
            },
          }, vetUnlocked(s, id) ? `★ Veteran (${vetKills(s, id)}×)` : `🔒 Veteran ${Math.min(kills, CONFIG.veteran.unlockKills)}/${CONFIG.veteran.unlockKills}`),
          vetUnlocked(s, id) && h('button', {
            class: `vet-btn master-btn ${sel.veteran === 'master' ? 'active' : ''} ${masterUnlocked(s, id) ? '' : 'locked'}`,
            onClick: () => {
              if (!masterUnlocked(s, id)) { toast(`★★ Meister ab Jägerrang 8 und ${CONFIG.master.unlockVet} Veteranen (${Math.min(vetKills(s, id), CONFIG.master.unlockVet)}/${CONFIG.master.unlockVet})`); return; }
              sel.veteran = 'master'; refreshTop();
            },
          }, masterUnlocked(s, id) ? '★★ Meister' : '🔒 ★★'),
          masterUnlocked(s, id) && h('button', {
            class: `vet-btn legend-btn ${sel.veteran === 'legend' ? 'active' : ''} ${legendUnlocked(s, id) ? '' : 'locked'}`,
            onClick: () => {
              if (!legendUnlocked(s, id)) { toast(`★★★ Legende ab Jägerrang 25 und ${CONFIG.legend.unlockMaster} Meister-Erlegungen (${Math.min(masterKills(s, id), CONFIG.legend.unlockMaster)}/${CONFIG.legend.unlockMaster})`); return; }
              sel.veteran = 'legend'; refreshTop();
            },
          }, legendUnlocked(s, id) ? '★★★' : '🔒 ★★★'),
          alphaActive(s, id) && h('button', { class: `vet-btn alpha-btn ${sel.veteran === 'alpha' ? 'active' : ''}`, onClick: () => { sel.veteran = 'alpha'; refreshTop(); } }, '🐾 Alpha'),
          id === RAID_MONSTER && raidOpen(s) && h('button', { class: `vet-btn raid-btn ${isRaid ? 'active' : ''}`, onClick: () => { sel.veteran = 'raid'; refreshTop(); } }, '🌍 Weltboss')),
        night && h('div', { class: 'night-note small' }, `🌙 Nachtjagd: Monster +${Math.round((CONFIG.night.hp - 1) * 100)} % stärker, dafür +${Math.round((CONFIG.night.coins - 1) * 100)} % Münzen, mehr EP und doppelt so oft Seltenes.`),
        // Startleiste oben (bleibt beim Scrollen durch lange Jägerlisten sichtbar)
        h('div', { class: `card launch ${sel.veteran ? 'vet-card' : ''}` },
          h('div', { class: 'row' },
            h('div', { class: 'grow' },
              h('div', { class: 'small muted' }, `${isRaid ? 'Erwarteter Schaden' : 'Erfolgschance'} · Trupp ${sel.party.length}/${huntPartyMax(s)}`),
              h('div', { class: 'launch-party' }, sel.party.length ? sel.party.map((uid) => getHunter(s, uid)?.avatar).join(' ') : 'Jäger unten antippen')),
            isRaid
              ? h('span', { class: 'chance mid' }, raidDmg == null ? '–' : fmt(raidDmg))
              : h('span', { class: `chance ${chance == null ? '' : chance >= 0.75 ? 'good' : chance >= 0.4 ? 'mid' : 'bad'}` },
                chance == null ? '–' : `${Math.round(chance * 100)} %`)),
          h('div', { class: 'row', style: { marginTop: '6px' } },
            h('span', { class: 'small grow' }, `🧪 Tränke (Vorrat ${Math.floor(s.resources.potions)})`),
            h('div', { class: 'stepper' },
              h('button', { onClick: () => { sel.potions = Math.max(0, sel.potions - 1); refreshTop(); } }, '−'),
              h('span', { class: 'v' }, sel.potions),
              h('button', { onClick: () => { sel.potions = Math.min(Math.floor(s.resources.potions), sel.potions + 1); refreshTop(); } }, '+'))),
          elixirPicker(s, sel.elixir, (e) => { sel.elixir = e; refreshTop(); }),
          sel.party.map((uid) => getHunter(s, uid)).filter((x) => x?.hero).map((x) => h('div', { class: 'small hero-note' }, h('b', {}, `${HEROES[x.hero].icon} ${x.name}: `), auraLines(s, x.hero).join(' · '))),
          isPlagued(s, regionOfMonster(id)) && h('div', { class: 'small post-note' }, `🛖 Diese Jagd befreit deinen Außenposten in ${REGIONS[regionOfMonster(id)].name}.`),
          isRaid && h('div', { class: 'small raid-note' }, `🌍 Lebensbalken diese Woche: ${fmt(raidState(s).hp)} / ${fmt(raidState(s).maxHp)} – jeder Angriff zählt, auch ohne Sieg.`),
          h('div', { class: 'btn-row' }, btn(status.ok ? (isRaid ? '🌍 Weltboss angreifen' : sel.veteran === 'alpha' ? '🐾 Bestie jagen' : sel.veteran === 'legend' ? '★★★ Legendenjagd starten' : sel.veteran === 'master' ? '★★ Meisterjagd starten' : sel.veteran ? '★ Veteranenjagd starten' : '🏹 Jagd starten') : status.reason, () => {
            const r = startHunt(s, id, sel.party, sel.potions, sel.veteran, { elixir: sel.elixir });
            if (r.ok) { sel.party = []; sel.potions = 0; sel.elixir = null; popView(); } else toast(r.reason, 'warn');
          }, { disabled: !status.ok }),
          sel.party.length > 0 && sel.veteran !== 'alpha' && !isRaid && btn('💾 Als Trupp', () => {
            const r = createSquad(s, { members: sel.party, monsterId: id, veteran: sel.veteran, potions: sel.potions });
            toast(r.ok ? `🚩 ${r.squad.name} gespeichert – unter 🏹 Jagd losschicken oder auf Auto stellen.` : r.reason, r.ok ? '' : 'warn');
          }, { cls: 'secondary' })),
          h('div', { class: 'btn-row' }, btn('🎮 Selbst jagen', () => playSelf(s, id, (uid) => openFieldHunt(uid, { onNext: () => openHuntSheet('hunt') })), { cls: 'boss-start', disabled: !status.ok }),
            bossEligible(s, id, sel.veteran) && btn('👆 Tipp-Kampf', () => playSelf(s, id, openBossFight), { cls: 'secondary', disabled: !status.ok })),
          h('div', { class: 'small muted', style: { marginTop: '4px' } },
            'Selbst jagen: Du läufst, weichst aus und schlägst zu – der Trupp kämpft mit. Das Ergebnis gibt es sofort, gutes Spiel und gebrochene Körperteile bringen Extrabeute.')),
        h('div', { class: `card ${sel.veteran ? 'vet-card' : ''}` },
          sel.veteran === 'legend' && h('div', { class: 'vet-note small legend-note' }, `★★★ Legende: die stärkste Form dieses Monsters. +${CONFIG.legend.extraRolls} Beute zusätzlich, ${Math.round(CONFIG.legend.chestChance * 100)} % Ältestenkiste und ${legendShardsText(m.tier)}.`),
          m.trait && TRAITS[m.trait] && h('div', { class: 'trait-note small' }, h('b', {}, `${TRAITS[m.trait].icon} ${TRAITS[m.trait].name}: `), TRAITS[m.trait].text),
          sel.veteran === 'master' && h('div', { class: 'vet-note small master-note' }, `★★ Meister: noch einmal deutlich stärker als der Veteran – dafür +${CONFIG.master.extraRolls} Beute zusätzlich und ${Math.round(CONFIG.master.chestChance * 100)} % Chance auf eine Ältestenkiste.`),
          sel.veteran === true && h('div', { class: 'vet-note small' }, `★ Veteran: viel stärker, dafür doppelte Münzen, ${CONFIG.veteran.extraRolls} Extrabeute, öfter Seltenes und ${Math.round(CONFIG.veteran.chestChance * 100)} % Chance auf eine Kiste.`),
          h('div', { class: 'row', style: { alignItems: 'flex-start' } },
            portraitEl(id, { veteran: sel.veteran, cls: 'monster-portrait' }),
            h('div', { class: 'grow' },
              h('div', { class: 'small muted' }, `${m.title} · ${m.region}`),
              h('p', { class: 'small', style: { margin: '6px 0' } }, m.desc))),
          elementInfo(m),
          h('div', { class: 'row wrap small' },
            h('span', { class: 'tag' }, `❤️ ${m.hp}`), h('span', { class: 'tag' }, `⚔️ ${m.atk}${m.hits > 1 ? ` ×${m.hits}` : ''}`),
            h('span', { class: 'tag' }, `🛡️ ${m.def}`), h('span', { class: 'tag' }, `⏱ ${fmtDuration(huntDuration(s, m))}`),
            h('span', { class: 'tag' }, `🪙 ${m.coins[0]}–${m.coins[1]}`), h('span', { class: 'tag' }, `⭐ ${m.xp} EP`)),
          h('div', { class: 'small muted', style: { marginTop: '8px' } }, 'Mögliche Beute'),
          h('div', { class: 'row wrap small' }, m.drops.map((d) => h('span', { class: `tag rar-${MATERIALS[d.item].rarity}` },
            `${MATERIALS[d.item].icon} ${MATERIALS[d.item].name} ${Math.round((d.w / totalW) * 100)} %`)))),

        h('div', { class: 'section-title' }, `Trupp (${sel.party.length}/${huntPartyMax(s)})`),
        candidates.length > 1 && h('div', { class: 'btn-row tools' },
          btn('⭐ Stärkster Trupp', () => { sel.party = strongestParty(s, id, sel.veteran); refreshTop(); }, { cls: 'secondary small' }),
          !isRaid && btn('🎯 So viele wie nötig', () => { sel.party = fittingParty(s, id, { veteran: sel.veteran, potions: sel.potions }); refreshTop(); }, { cls: 'secondary small' }),
          sel.party.length > 0 && btn('⚡ Passend rüsten', () => {
            let n = 0; let gain = 0;
            for (const u of sel.party) { const r = equipBest(s, u, { vsId: id, silent: true }); if (r.changed) { n += 1; gain += r.gain; } }
            toast(n ? `⚡ ${n} Jäger gegen ${m.name} ausgerüstet (+${gain}).` : 'Der Trupp trägt schon das Beste gegen dieses Monster.');
            refreshTop();
          }, { cls: 'secondary small' })),
        candidates.length === 0 && h('div', { class: 'card muted' }, 'Niemand ist einsatzbereit.'),
        candidates.map((x) => {
          const chosen = sel.party.includes(x.uid);
          return hunterRow(s, x, {
            selected: chosen,
            right: (() => {
              const we = weaponElement(s, x);
              const mu = matchup(we, m);
              const armorFits = m.element && armorElement(s, x) === m.element;
              return h('div', { class: 'center' },
                h('div', { class: `small ${mu === 'weak' ? 'elem-good' : mu === 'resist' ? 'elem-bad' : 'muted'}` }, `⚔️ ${Math.round(effAtk(s, x, m))}${we ? ' ' + ELEMENTS[we].icon : ''}`),
                mu === 'weak' && h('div', { class: 'tag elem-weak tiny' }, 'Schwäche!'),
                mu === 'resist' && h('div', { class: 'tag elem-resist tiny' }, 'abgewehrt'),
                armorFits && h('div', { class: 'tag good tiny' }, '🛡️ passt'));
            })(),
            onClick: () => {
              if (chosen) sel.party = sel.party.filter((u) => u !== x.uid);
              else if (sel.party.length < huntPartyMax(s)) sel.party.push(x.uid);
              else toast(`Höchstens ${huntPartyMax(s)} Jäger.`);
              refreshTop();
            },
          });
        }),

        h('div', { class: 'small muted center', style: { marginTop: '8px' } }, 'Chance und Start stehen oben – sie bleiben beim Scrollen sichtbar.'));
    },
  };
}

// Jagd starten und sofort selbst spielen (Revier oder Tipp-Kampf)
function playSelf(s, id, open) {
  const r = startHunt(s, id, sel.party, sel.potions, sel.veteran, { elixir: sel.elixir, silent: true });
  if (!r.ok) { toast(r.reason, 'warn'); return; }
  r.exp.manual = true;
  sel.potions = 0; sel.elixir = null;
  closeSheet();
  open(r.exp.uid);
}

function reportView(uid) {
  return {
    id: 'report',
    title: '📜 Jagdbericht',
    render: () => {
      const s = game.state;
      const r = s.reports.find((x) => x.uid === uid);
      if (!r) return null;
      r.seen = true;
      const m = monsterStats(r.monsterId, r.veteran);
      return h('div', {},
        h('div', { class: `card center ${r.veteran ? 'vet-card' : ''}` },
          h('div', { class: 'big-icon' }, m.icon),
          h('h3', {}, `${m.name}: ${OUTCOME[r.outcome]}`),
          r.chest && h('div', { class: 'tag gold', style: { marginTop: '6px' } }, `${CHESTS[r.chest].icon} ${CHESTS[r.chest].name} erbeutet!`),
          r.manual && h('div', { class: 'tag gold', style: { marginTop: '6px' } }, `${r.mode === 'field' ? '🎮 Selbst gejagt' : '⚔️ Selbst gekämpft'}${r.grade && r.grade !== '–' ? ` · Wertung ${r.grade}` : ''}`),
          r.bossChest && h('div', { class: 'tag gold', style: { marginTop: '6px' } }, `${CHESTS[r.bossChest].icon} Bonus-Kiste für den perfekten Kampf!`),
          r.trophy && h('div', { class: 'tag gold', style: { marginTop: '6px' } }, `🏆 Neue Trophäe: ${CONFIG.trophies.tiers.find((t) => t.id === r.trophy)?.name}`),
          r.pet && h('div', { class: 'tag good', style: { marginTop: '6px' } }, '🐾 Ein Jungtier ist dem Trupp gefolgt!'),
          r.night && h('div', { class: 'tag', style: { marginTop: '6px' } }, '🌙 Nachtjagd'),
          r.alpha && h('div', { class: 'tag gold', style: { marginTop: '6px' } }, '🐾 Wandernde Bestie erlegt!'),
          r.legend && h('div', { class: 'tag gold', style: { marginTop: '6px' } }, '★★★ Legende erlegt!'),
          r.bounties && h('div', { class: 'tag gold', style: { marginTop: '6px' } }, `🎯 ${r.bounties.length > 1 ? `${r.bounties.length} Kopfgelder` : 'Kopfgeld'} erfüllt – am Brett abholen!`),
          r.freed && h('div', { class: 'tag good', style: { marginTop: '6px' } }, `🛖 Außenposten befreit: ${REGIONS[r.freed.id].name}`),
          r.squad && h('div', { class: 'tag', style: { marginTop: '6px' } }, '🚩 Trupp-Jagd'),
          r.elixir && h('div', { class: 'tag', style: { marginTop: '6px' } }, `⚗️ ${ELIXIRS[r.elixir]?.icon} ${ELIXIRS[r.elixir]?.name}`),
          r.raid && h('div', { class: 'tag gold', style: { marginTop: '6px' } }, `🌍 ${fmt(r.raid.dealt)} Schaden am Weltboss (${Math.round(r.raid.pct * 100)} % der Woche)${r.raid.killed ? ' – bezwungen!' : ''}`),
          r.raid?.rewards?.length > 0 && h('div', { class: 'small', style: { marginTop: '4px' } }, r.raid.rewards.join(' · ')),
          h('div', { class: 'small muted' }, `${r.rounds} Runden · ${r.potionsUsed} Tränke verbraucht`),
          r.firstKill && h('div', { class: 'tag gold', style: { marginTop: '6px' } }, 'Erstes Mal erlegt – neues Monster freigeschaltet!')),
        (r.success || (r.raid && r.coins > 0)) && h('div', { class: 'card' }, h('b', {}, r.success ? 'Beute' : 'Lohn für den Schaden'),
          h('div', { class: 'row wrap small', style: { marginTop: '6px' } },
            h('span', { class: 'tag gold' }, `🪙 ${r.coins}`),
            r.petLoot > 0 && h('span', { class: 'tag good' }, `🐾 +${r.petLoot} Extrabeute durch Begleiter`),
            Object.entries(r.loot).map(([id, n]) => h('span', { class: `tag rar-${MATERIALS[id].rarity}` }, `${MATERIALS[id].icon} ${MATERIALS[id].name} ×${n}`)))),
        h('div', { class: 'card' }, h('b', {}, `Trupp (+${r.xp} EP)`),
          r.party.map((p) => h('div', { class: 'row small', style: { marginTop: '4px' } },
            h('span', {}, `${p.avatar} ${p.name}`),
            p.levelUps > 0 && h('span', { class: 'tag good' }, `+${p.levelUps} Stufe`),
            p.faints > 0 && h('span', { class: 'tag bad' }, `${p.faints}× ohnmächtig`),
            p.down && h('span', { class: 'tag bad' }, 'erholt sich')))),
        (() => {
          const plan = repeatHuntPlan(s, r);
          const st = plan.party.length ? huntStatus(s, plan.monsterId, plan.party, plan.potions, plan.veteran) : { ok: false, reason: 'Niemand aus dem Trupp ist bereit' };
          const raid = plan.veteran === 'raid';
          const chance = st.ok && !raid ? huntPreview(s, plan.monsterId, plan.party, plan.potions, plan.veteran) : null;
          const dmg = st.ok && raid ? raidPreview(s, plan.party, plan.potions) : null;
          return h('div', { class: 'card' },
            h('div', { class: 'row' },
              h('div', { class: 'grow' }, h('b', {}, '🔁 Gleiche Jagd nochmal'),
                h('div', { class: 'small muted' }, st.ok
                  ? `${plan.party.length} Jäger${plan.missing ? ` (${plan.missing} fehlen)` : ''} · ${plan.potions} 🧪`
                  : st.reason)),
              chance != null && h('span', { class: `chance ${chance >= 0.75 ? 'good' : chance >= 0.4 ? 'mid' : 'bad'}` }, `${Math.round(chance * 100)} %`),
              dmg != null && h('span', { class: 'chance mid' }, `~${fmt(dmg)}`)),
            h('div', { class: 'btn-row' }, btn(st.ok ? '🏹 Wiederholen' : 'Nicht möglich', () => {
              const res = repeatHunt(s, r);
              if (res.ok) popView(); else toast(res.reason, 'warn');
            }, { disabled: !st.ok })));
        })(),
        h('div', { class: 'card' }, h('b', {}, 'Verlauf'), h('div', { class: 'log' }, r.log.map((l) => h('div', {}, l)))));
    },
  };
}

// Neu zeichnen nach Auswahländerungen (ohne Spielereignis).
const refreshTop = () => refreshSheet();
