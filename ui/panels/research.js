// Forschung im Archiv: laufendes Projekt, alle Projekte mit Stufen, Kosten und Dauer.
import { game } from '../../game.js';
import { CONFIG } from '../../config.js';
import { RESEARCH } from '../../data/research.js';
import { researchLevel } from '../../systems/bonuses.js';
import {
  archiveLevel, researchSpeed, researchStatus, startResearch, cancelResearch, researchRemaining,
  researchDuration, researchBonusText, researchMax,
} from '../../systems/research.js';
import { h, btn, costView, fmtTime, fmtDuration } from '../dom.js';
import { toast } from '../overlays.js';
import { registerLive } from '../live.js';
import { confetti } from '../fx.js';

registerLive('[data-research]', (el, s) => {
  const a = s.research?.active;
  if (!a) return;
  const i = el.firstElementChild || el;
  i.style.width = `${Math.round((a.done / a.total) * 100)}%`;
});
registerLive('[data-research-left]', (el, s) => { el.textContent = fmtTime(researchRemaining(s)); });

const dots = (id, lvl) => '●'.repeat(lvl) + '○'.repeat(Math.max(0, researchMax(id) - lvl));

export function researchView() {
  return {
    id: 'research',
    title: '📚 Forschung',
    render: () => {
      const s = game.state;
      const arch = archiveLevel(s);
      const a = s.research?.active;
      return h('div', {},
        h('div', { class: 'card row' },
          h('span', { class: 'big-icon' }, '📚'),
          h('div', { class: 'grow' },
            h('b', {}, arch ? `Archiv Stufe ${arch}` : 'Kein Archiv'),
            h('div', { class: 'small muted' }, arch
              ? `Forscht mit Tempo ×${researchSpeed(s)}. ${arch < 3 ? `Stufe ${arch + 1} schaltet höhere Forschung frei.` : 'Fortgeschrittene Forschung ist offen.'}`
              : 'Baue ein 📚 Archiv (ab 10 Einwohnern), um forschen zu können.'))),
        a && h('div', { class: 'card research-active' },
          h('div', { class: 'row' },
            h('span', { class: 'big-icon research-spin' }, RESEARCH[a.id].icon),
            h('div', { class: 'grow' }, h('b', {}, `${RESEARCH[a.id].name} ${a.level}`), h('div', { class: 'small muted' }, researchBonusText(a.id, a.level))),
            h('div', { class: 'center small' }, h('div', { class: 'muted' }, 'fertig in'), h('b', { dataset: { researchLeft: '' } }, fmtTime(researchRemaining(s))))),
          h('div', { class: 'bar thick', style: { marginTop: '8px' }, dataset: { research: '' } }, h('i', { style: { width: `${Math.round((a.done / a.total) * 100)}%` } })),
          h('div', { class: 'btn-row' }, btn('Abbrechen (½ zurück)', () => {
            if (confirm('Forschung abbrechen? Du bekommst die Hälfte der Kosten zurück.')) { const r = cancelResearch(s); if (!r.ok) toast(r.reason, 'warn'); }
          }, { cls: 'secondary small' }))),
        [1, 2].map((tier) => [
          h('div', { class: 'section-title' }, tier === 1 ? 'Grundlagen' : 'Fortgeschritten · ab Archiv Stufe 3, je 5 Stufen'),
          tier === 2 && arch < 3 && h('div', { class: 'card small muted' }, '🔒 Baue das Archiv auf Stufe 3 aus. Fortgeschrittene Forschung dauert viel länger, bringt dafür dauerhafte Boni für Jagd, Tiefe und Belagerung.'),
          Object.entries(RESEARCH).filter(([, r]) => (r.tier || 1) === tier).map(([id, r]) => researchCard(s, a, id, r)),
        ]));
    },
  };
}

function researchCard(s, a, id, r) {
          const lvl = researchLevel(s, id);
          const st = researchStatus(s, id);
          const running = a?.id === id;
          return h('div', { class: `card research ${running ? 'running' : ''} ${r.tier === 2 ? 'adv' : ''}` },
            h('div', { class: 'row' },
              h('span', { class: 'big-icon', style: { fontSize: '28px' } }, r.icon),
              h('div', { class: 'grow' },
                h('div', { class: 'row' }, h('b', {}, r.name), h('span', { class: 'research-dots' }, dots(id, lvl))),
                h('div', { class: 'small muted' }, r.desc),
                lvl > 0 && h('div', { class: 'small', style: { color: 'var(--good)' } }, `Aktiv: ${researchBonusText(id, lvl)}`))),
            !st.max && h('div', { class: 'small', style: { marginTop: '6px' } },
              h('div', { class: 'row' }, h('span', { class: 'grow' }, `Stufe ${st.next}: ${researchBonusText(id, st.next)}`),
                h('span', { class: 'muted' }, `⏱ ${fmtDuration(researchDuration(id, st.next) / 1000 / Math.max(1, researchSpeed(s)))}`)),
              costView(s, st.cost)),
            st.max
              ? h('div', { class: 'small muted', style: { marginTop: '6px' } }, '✅ Vollständig erforscht')
              : !running && h('div', { class: 'btn-row' }, btn(st.ok ? `📚 Stufe ${st.next} erforschen` : st.reason, (e) => {
                const res = startResearch(s, id);
                if (!res.ok) toast(res.reason, 'warn'); else confetti(e.clientX, e.clientY, 12);
              }, { disabled: !st.ok, cls: 'small' })));
}
