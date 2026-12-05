// Fahrender Händler: Arten von Angeboten. Jeden Tag werden CONFIG.trader.offers davon gezogen.
// Neue Angebotsart = neuer Eintrag (Logik der Arten in systems/trader.js).
//
// Felder:
//   kind      mats | rareMat | chest | potions | resource | companion | gear
//   w         Gewicht beim Ziehen
//   minTier   ab welcher erlegten Monsterstufe das Angebot vorkommt (optional)
//   max       höchstens so oft unter den Tagesangeboten (optional)
//   qty       [min, max] Menge (je nach Art)
//   price     Grundpreis in Münzen (wächst mit dem Spielfortschritt); bei Materialien Faktor auf den Wert
//   chest / res   welche Kiste bzw. Ressource

export const TRADER_NAME = 'Mira die Fahrende';
export const TRADER_LINES = [
  'Frische Ware aus fernen Tälern! Nur heute!',
  'Für dich mache ich einen guten Preis … fast.',
  'Diese Schuppen? Echt. Ganz bestimmt echt.',
  'Mein Esel trägt mehr, als du denkst.',
  'Wer gut ausgerüstet ist, kommt auch zurück.',
  'Morgen bin ich schon wieder über alle Berge.',
];

export const OFFER_POOL = [
  { kind: 'mats', w: 3, qty: [4, 7], price: 2.2 },
  { kind: 'rareMat', w: 1.5, max: 1, qty: [1, 1], price: 3 },
  { kind: 'chest', chest: 'jagd', w: 2, max: 1, qty: [1, 1], price: 450 },
  { kind: 'chest', chest: 'aeltesten', w: 1, max: 1, minTier: 3, qty: [1, 1], price: 1800 },
  { kind: 'potions', w: 2, max: 1, qty: [4, 6], price: 45 },
  { kind: 'resource', res: 'ore', w: 2, max: 1, qty: [60, 100], price: 3 },
  { kind: 'companion', w: 0.8, max: 1, minTier: 2, qty: [1, 1], price: 2200 },
  { kind: 'gear', w: 1.2, max: 1, qty: [1, 1], price: 2.5 },
];
