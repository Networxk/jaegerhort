// Aufträge. Sie werden der Reihe nach freigeschaltet (immer CONFIG.quests.activeCount gleichzeitig).
//
// Felder: id, title, text, type, target (je nach Typ), amount, reward (gleiches Format wie Ereignis-Effekte)
// Typen (Logik in systems/quests.js → QUEST_TYPES):
//   collect   Ressource target insgesamt gesammelt
//   build     Module vom Raumtyp target gebaut
//   hunt      Monster target erlegt ('any' = beliebige)
//   craft     Ausrüstung hergestellt
//   upgrade   Räume ausgebaut
//   train     Wertpunkte trainiert
//   population  Einwohner
//   floors    Ebenen
//   equip     Jäger mit Waffe
//   defend    Überfälle abgewehrt
//   explore   Erkundungen abgeschlossen
//   companions  Tierbegleiter im Besitz;  petsAssigned  Begleiter, die einem Jäger folgen
// Belohnungen können auch companions: { id: Anzahl } enthalten (data/companions.js).

export const QUESTS = [
  { id: 'q_food', title: 'Erste Ernte', text: 'Sammle 50 Proviant. Die Garküche liefert ihn von selbst ins Lager – sorge dafür, dass dort Jäger arbeiten.', type: 'collect', target: 'food', amount: 50, reward: { resources: { coins: 100 } } },
  { id: 'q_equip', title: 'Bewaffnet', text: 'Rüste 2 Jäger mit einer Waffe aus (Jäger → Jäger antippen).', type: 'equip', amount: 2, reward: { resources: { coins: 100, potions: 2 } } },
  { id: 'q_mine', title: 'Tief im Fels', text: 'Baue eine Erzmine.', type: 'build', target: 'mine', amount: 1, reward: { resources: { coins: 150 } } },
  { id: 'q_hunt1', title: 'Erste Jagd', text: 'Erlege einen Dornenhauer.', type: 'hunt', target: 'dornenhauer', amount: 1, reward: { resources: { coins: 200, potions: 2 } } },
  { id: 'q_trade', title: 'Handel blüht', text: 'Baue einen Handelsposten.', type: 'build', target: 'trade', amount: 1, reward: { resources: { ore: 30 } } },
  { id: 'q_explore1', title: 'Hinter dem Tor', text: 'Schicke einen Jäger auf Erkundung (🏹 Jagd → Erkunden) und warte seine Rückkehr ab.', type: 'explore', amount: 1, reward: { resources: { coins: 150, potions: 1 } } },
  { id: 'q_pet', title: 'Ein treuer Freund', text: 'Schließe 2 Erkundungen ab. Ein streunender Hund folgt deinen Jägern schon eine Weile …', type: 'explore', amount: 2, reward: { companions: { jagdhund: 1 } } },
  { id: 'q_pet_assign', title: 'Seite an Seite', text: 'Gib einem Jäger einen Begleiter (Jäger → 🐾 Begleiter).', type: 'petsAssigned', amount: 1, reward: { resources: { coins: 150, food: 50 } } },
  { id: 'q_pop7', title: 'Neue Gesichter', text: 'Erreiche 7 Einwohner. Jäger in den Quartieren werben Neue an.', type: 'population', amount: 7, reward: { resources: { coins: 200 } } },
  { id: 'q_forge', title: 'Feuer und Amboss', text: 'Baue eine Schmiede.', type: 'build', target: 'forge', amount: 1, reward: { resources: { ore: 50 } } },
  { id: 'q_craft2', title: 'Geschmiedet', text: 'Stelle 2 Ausrüstungsteile her.', type: 'craft', amount: 2, reward: { resources: { coins: 300 } } },
  { id: 'q_upgrade', title: 'Größer bauen', text: 'Baue einen Raum aus.', type: 'upgrade', amount: 1, reward: { resources: { coins: 250 } } },
  { id: 'q_dig', title: 'Tiefer graben', text: 'Grabe eine vierte Ebene.', type: 'floors', amount: 4, reward: { resources: { coins: 300 } } },
  { id: 'q_hunt2', title: 'Echsenjagd', text: 'Erlege eine Schnappechse.', type: 'hunt', target: 'schnappechse', amount: 1, reward: { resources: { coins: 400 } } },
  { id: 'q_defend', title: 'Die Mauern halten', text: 'Wehre einen Monster-Überfall ab.', type: 'defend', amount: 1, reward: { resources: { coins: 300, potions: 2 } } },
  { id: 'q_train', title: 'Hartes Training', text: 'Trainiere 3 Wertpunkte.', type: 'train', amount: 3, reward: { resources: { coins: 300 } } },
  { id: 'q_pop12', title: 'Wachsendes Dorf', text: 'Erreiche 12 Einwohner.', type: 'population', amount: 12, reward: { resources: { coins: 500, potions: 3 } } },
  { id: 'q_hunt3', title: 'Ins Moor', text: 'Erlege einen Sumpfschlund.', type: 'hunt', target: 'sumpfschlund', amount: 1, reward: { resources: { coins: 600 } } },
  { id: 'q_hunts10', title: 'Jägerroutine', text: 'Schließe 10 Jagden erfolgreich ab.', type: 'hunt', target: 'any', amount: 10, reward: { resources: { coins: 600, ore: 60 } } },
  { id: 'q_explore5', title: 'Weitgereist', text: 'Schließe 5 Erkundungen ab.', type: 'explore', amount: 5, reward: { resources: { coins: 700 }, chests: { jagd: 1 } } },
  { id: 'q_hunt4', title: 'Rudelführer', text: 'Erlege eine Klingenkralle.', type: 'hunt', target: 'klingenkralle', amount: 1, reward: { resources: { coins: 900 } } },
  { id: 'q_pop20', title: 'Ein echtes Dorf', text: 'Erreiche 20 Einwohner.', type: 'population', amount: 20, reward: { resources: { coins: 1000, potions: 5 } } },
  { id: 'q_hunt5', title: 'Ewiges Eis', text: 'Erlege eine Frostmähne.', type: 'hunt', target: 'frostmaehne', amount: 1, reward: { resources: { coins: 1200 } } },
  { id: 'q_hunt6', title: 'Bebende Klippen', text: 'Erlege einen Felskoloss.', type: 'hunt', target: 'felskoloss', amount: 1, reward: { resources: { coins: 1600 } } },
  { id: 'q_hunt7', title: 'Feuer vom Himmel', text: 'Erlege eine Glutschwinge.', type: 'hunt', target: 'glutschwinge', amount: 1, reward: { resources: { coins: 2200 } } },
  { id: 'q_hunt8', title: 'Legende', text: 'Erlege den Himmelsfürsten.', type: 'hunt', target: 'himmelsfuerst', amount: 1, reward: { resources: { coins: 5000 } } },
  { id: 'q_hunt9', title: 'Ins Dunkel', text: 'Erlege den Nachtreißer im Schattenforst.', type: 'hunt', target: 'nachtreisser', amount: 1, reward: { resources: { coins: 6000 }, chests: { aeltesten: 1 } } },
  { id: 'q_hunt10', title: 'Kristallklar', text: 'Erlege den Kristallwurm.', type: 'hunt', target: 'kristallwurm', amount: 1, reward: { resources: { coins: 8000 }, chests: { aeltesten: 1 } } },
  { id: 'q_hunt11', title: 'Der Uralte', text: 'Erlege den Urherrscher in der Urzeitkluft.', type: 'hunt', target: 'urherrscher', amount: 1, reward: { resources: { coins: 12000 }, chests: { aeltesten: 2 } } },
  { id: 'q_hunt12b', title: 'Ewiger Winter', text: 'Erlege den Frostbehemoth auf dem Frostgipfel. Feuerwaffen und Eisrüstung helfen.', type: 'hunt', target: 'frostbehemoth', amount: 1, reward: { resources: { coins: 15000 }, chests: { aeltesten: 2 } } },
  { id: 'q_hunt12', title: 'Ins Feuer', text: 'Erlege den Magmawyrm im Glutschlund. Eiswaffen und Feuerrüstung helfen.', type: 'hunt', target: 'magmawyrm', amount: 1, reward: { resources: { coins: 15000 }, chests: { aeltesten: 2 } } },
];
