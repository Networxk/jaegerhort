// Elixiere (ab Chronik-Kapitel 2): vor einer Jagd, einem Bosskampf oder einem Abstieg in die Tiefe einsetzbar.
// Neues Elixier = neuer Eintrag. effect: atk/def (Anteil mehr), rolls (Extrabeute), coins (Anteil mehr Münzen)

export const ELIXIRS = {
  kraft:  { name: 'Kraftelixier', icon: '💥', desc: '+25 % Angriff für den ganzen Trupp.', effect: { atk: 0.25 },
    cost: { herbs: 150, coins: 1500 }, mats: { rankenfaser: 2 } },
  stein:  { name: 'Steinhautelixier', icon: '🪨', desc: '+25 % Schutz für den ganzen Trupp.', effect: { def: 0.25 },
    cost: { herbs: 150, coins: 1500 }, mats: { giftsporen: 1 } },
  glueck: { name: 'Glückselixier', icon: '🍀', desc: '+2 Beute und +25 % Münzen.', effect: { rolls: 2, coins: 0.25 },
    cost: { herbs: 250, coins: 3000 }, mats: { rankenfaser: 1, giftsporen: 1 } },
};

export const ELIXIR_CHAPTER = 2; // ab diesem Chronik-Kapitel verfügbar
