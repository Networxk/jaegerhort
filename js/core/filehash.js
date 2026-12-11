// Fingerabdruck einer Textdatei (SHA-256, erste 12 Zeichen) – identisch im Browser und in Node
// (tools/release.js erzeugt damit version.json, ui/integrity.js prüft die hochgeladenen Dateien).
// Zeilenenden (\r\n vs. \n) und ein BOM werden ignoriert, damit Windows/GitHub keinen Fehlalarm auslösen.
export async function hashBytes(buffer) {
  const text = new TextDecoder().decode(buffer).replace(/^﻿/, '').replace(/\r/g, '');
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 12);
}
