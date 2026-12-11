// Update-Schutz: Prüft, ob alle hochgeladenen Dateien zur selben Version gehören (version.json aus
// tools/release.js). Automatisch einmal pro neuer Version beim Start, sonst über das Menü.
import { CONFIG } from '../config.js';
import { hashBytes } from '../core/filehash.js';
import { h } from './dom.js';
import { showModal, toast } from './overlays.js';

const KEY = 'jaegerhort-integrity';
const base = () => location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '');
const fetchFresh = (url) => fetch(`${url}${url.includes('?') ? '&' : '?'}x=${Date.now()}`, { cache: 'no-store' });

// Liefert { ok, version, bad: [Pfade], missing: [Pfade], error }
export async function verifyFiles() {
  if (!globalThis.crypto?.subtle) return { ok: true, skipped: 'keine Prüfung möglich' };
  let manifest;
  try {
    const r = await fetchFresh(`${base()}version.json`);
    if (!r.ok) return { ok: false, error: 'version.json fehlt – wurde sie hochgeladen?' };
    manifest = await r.json();
  } catch (err) {
    return { ok: true, skipped: 'offline' };
  }
  const bad = []; const missing = [];
  const entries = Object.entries(manifest.files || {});
  // in kleinen Gruppen laden, damit das iPhone nicht ins Stocken kommt
  for (let i = 0; i < entries.length; i += 8) {
    await Promise.all(entries.slice(i, i + 8).map(async ([file, hash]) => {
      try {
        const r = await fetchFresh(base() + file);
        if (!r.ok) { missing.push(file); return; }
        if (await hashBytes(await r.arrayBuffer()) !== hash) bad.push(file);
      } catch { missing.push(file); }
    }));
  }
  const versionMismatch = manifest.version !== CONFIG.version;
  return { ok: !bad.length && !missing.length && !versionMismatch, version: manifest.version, bad, missing, versionMismatch, total: entries.length };
}

export async function checkUpdateIntegrity({ auto = false } = {}) {
  if (auto) {
    // automatisch nur einmal pro Version und nur online
    if (!navigator.onLine) return null;
    const last = localStorage.getItem(KEY);
    if (last === CONFIG.version) return null;
  } else toast('🔍 Prüfe Dateien …');
  const r = await verifyFiles();
  if (r.skipped) { if (!auto) toast(`Prüfung übersprungen (${r.skipped}).`, 'warn'); return r; }
  if (r.ok) {
    localStorage.setItem(KEY, CONFIG.version);
    if (!auto) toast(`✅ Alle ${r.total} Dateien gehören zu Version ${r.version}.`);
    return r;
  }
  const list = [...r.missing.map((f) => `${f} (fehlt)`), ...r.bad.map((f) => `${f} (alt/anders)`)];
  showModal({
    icon: '🧩', title: 'Update unvollständig',
    text: r.error || `Einige Dateien passen nicht zu Version ${r.version}${r.versionMismatch ? ` (das Spiel meldet ${CONFIG.version})` : ''}. Lade sie erneut hoch – jeweils in den angegebenen Ordner.`,
    body: list.length ? h('div', { class: 'small integrity-list' }, list.slice(0, 40).map((t) => h('div', {}, `• ${t}`)), list.length > 40 && h('div', {}, `… und ${list.length - 40} weitere`)) : null,
    actions: [{ label: 'Verstanden' }, { label: 'Neu laden', cls: 'secondary', onClick: () => location.reload() }],
  });
  return r;
}
