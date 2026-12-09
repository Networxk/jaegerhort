// Fahrender Händler: Arten von Angeboten. Jeden Tag werden CONFIG.trader.offers davon gezogen.
// Neue Angebotsart = neuer Eintrag (Logik der Arten in systems/trader.js).
//
// Felder:
//   kind      siehe Liste unten
//   pay       nur Tauschhandel: Menge bzw. Vorräte, die bezahlt werden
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

// Kauf gegen Münzen:
//   mats | rareMat | chest | potions | resource | companion | gear
// Tauschhandel (bezahlt mit Material oder Vorräten statt Münzen):
//   swapRare    viele häufige Teile eines Monsters → 1 seltenes Teil desselben Monsters
//   swapMats    Teile eines frühen Monsters → Teile des neuesten freigeschalteten Monsters
//   swapPotions Kräuter → Heiltränke
//   swapChest   Kräuter + Erz → Jagdkiste
//   swapPet     Proviant + Kräuter → Jungtier
export const OFFER_POOL = [
  { kind: 'mats', w: 1.5, qty: [4, 7], price: 2.2 },
  { kind: 'rareMat', w: 1.5, max: 1, qty: [1, 1], price: 3 },
  { kind: 'chest', chest: 'jagd', w: 2, max: 1, qty: [1, 1], price: 450 },
  { kind: 'chest', chest: 'aeltesten', w: 1.3, max: 1, minTier: 3, qty: [1, 1], price: 1800 },
  { kind: 'potions', w: 1.2, max: 1, qty: [4, 6], price: 45 },
  { kind: 'resource', res: 'ore', w: 0.7, max: 1, qty: [60, 100], price: 3 },
  { kind: 'companion', w: 0.7, max: 1, qty: [1, 1], price: 3500 },
  { kind: 'gear', w: 1.5, max: 1, qty: [1, 1], price: 2.5 },
  { kind: 'swapRare', w: 2, max: 1, qty: [1, 1], pay: 10 },
  { kind: 'swapMats', w: 1.2, max: 1, qty: [3, 5], pay: 2 },
  { kind: 'swapPotions', w: 1.5, max: 1, qty: [2, 4], pay: 18 },
  { kind: 'swapChest', w: 1, max: 1, qty: [1, 1], pay: { herbs: 150, ore: 60 } },
  { kind: 'swapPet', w: 0.7, max: 1, minTier: 1, qty: [1, 1], pay: { food: 350, herbs: 120 } },
];
