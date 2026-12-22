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
  { id: 'v_self1', title: 'Selbst ist der Jäger', text: 'Gewinne eine selbst gesteuerte Jagd (🏹 Jagd → Monster wählen → 🎮 Selbst jagen).', type: 'fieldWins', amount: 1, reward: { resources: { coins: 800 }, chests: { jagd: 1 } } },
  { id: 'v_hero1', title: 'Ein Feuer am Sumpfrand', text: 'Schließe deine erste Heldensaga ab (🏰 Zentrale → Dorf → 🌟 Helden).', type: 'heroes', amount: 1, reward: { chests: { aeltesten: 1 }, marks: 3 } },
  { id: 'q_hunts10', title: 'Jägerroutine', text: 'Schließe 10 Jagden erfolgreich ab.', type: 'hunt', target: 'any', amount: 10, reward: { resources: { coins: 600, ore: 60 } } },
  { id: 'v_post1', title: 'Flagge zeigen', text: 'Gründe einen Außenposten in einem Gebiet, in dem du 10 Monster erlegt hast (🏰 Zentrale → Dorf → 🛖 Außenposten).', type: 'outposts', amount: 1, reward: { resources: { coins: 1000 }, chests: { jagd: 1 } } },
  { id: 'q_explore5', title: 'Weitgereist', text: 'Schließe 5 Erkundungen ab.', type: 'explore', amount: 5, reward: { resources: { coins: 700 }, chests: { jagd: 1 } } },
  { id: 'q_hunt4', title: 'Rudelführer', text: 'Erlege eine Klingenkralle.', type: 'hunt', target: 'klingenkralle', amount: 1, reward: { resources: { coins: 900 } } },
  { id: 'q_pop20', title: 'Ein echtes Dorf', text: 'Erreiche 20 Einwohner.', type: 'population', amount: 20, reward: { resources: { coins: 1000, potions: 5 } } },
  { id: 'q_hunt5', title: 'Ewiges Eis', text: 'Erlege eine Frostmähne.', type: 'hunt', target: 'frostmaehne', amount: 1, reward: { resources: { coins: 1200 } } },
  { id: 'q_hunt6', title: 'Bebende Klippen', text: 'Erlege einen Felskoloss.', type: 'hunt', target: 'felskoloss', amount: 1, reward: { resources: { coins: 1600 } } },
  { id: 'v_parts5', title: 'Bruchware', text: 'Brich 5 Körperteile, wenn du selbst jagst: Kopf (goldener Bogen) und Schwanz (blauer Bogen).', type: 'partsBroken', amount: 5, reward: { resources: { coins: 2000 }, marks: 2 } },
  { id: 'q_hunt7', title: 'Feuer vom Himmel', text: 'Erlege eine Glutschwinge.', type: 'hunt', target: 'glutschwinge', amount: 1, reward: { resources: { coins: 2200 } } },
  { id: 'q_hunt8', title: 'Legende', text: 'Erlege den Himmelsfürsten.', type: 'hunt', target: 'himmelsfuerst', amount: 1, reward: { resources: { coins: 5000 } } },
  { id: 'v_post4', title: 'Netz der Jäger', text: 'Halte 4 Außenposten.', type: 'outposts', amount: 4, reward: { chests: { aeltesten: 1 }, marks: 3 } },
  { id: 'v_perfect10', title: 'Im letzten Moment', text: 'Weiche 10-mal perfekt aus: Rolle erst kurz vor dem Einschlag.', type: 'perfectDodges', amount: 10, reward: { resources: { coins: 5000 }, marks: 3 } },
  { id: 'q_hunt9', title: 'Ins Dunkel', text: 'Erlege den Nachtreißer im Schattenforst.', type: 'hunt', target: 'nachtreisser', amount: 1, reward: { resources: { coins: 6000 }, chests: { aeltesten: 1 } } },
  { id: 'q_hunt10', title: 'Kristallklar', text: 'Erlege den Kristallwurm.', type: 'hunt', target: 'kristallwurm', amount: 1, reward: { resources: { coins: 8000 }, chests: { aeltesten: 1 } } },
  { id: 'q_hunt11', title: 'Der Uralte', text: 'Erlege den Urherrscher in der Urzeitkluft.', type: 'hunt', target: 'urherrscher', amount: 1, reward: { resources: { coins: 12000 }, chests: { aeltesten: 2 } } },
  { id: 'v_hero4', title: 'Tafelrunde', text: 'Hol 4 Helden in dein Dorf.', type: 'heroes', amount: 4, reward: { chests: { aeltesten: 2 }, marks: 8 } },
  { id: 'q_hunt12b', title: 'Ewiger Winter', text: 'Erlege den Frostbehemoth auf dem Frostgipfel. Feuerwaffen und Eisrüstung helfen.', type: 'hunt', target: 'frostbehemoth', amount: 1, reward: { resources: { coins: 15000 }, chests: { aeltesten: 2 } } },
  { id: 'q_hunt12', title: 'Ins Feuer', text: 'Erlege den Magmawyrm im Glutschlund. Eiswaffen und Feuerrüstung helfen.', type: 'hunt', target: 'magmawyrm', amount: 1, reward: { resources: { coins: 15000 }, chests: { aeltesten: 2 } } },

  // ── Die Wilde Jagd (v0.25): neue Bewohner, Kopfgeld, Arena, Legenden ──
  { id: 'w_falter', title: 'Funken im Dunkel', text: 'Im Schattenforst schwirrt etwas Neues: Erlege den Funkenfalter. Sein Schwarm trifft alle – gute Rüstung für jeden!', type: 'hunt', target: 'funkenfalter', amount: 1, reward: { resources: { coins: 8000 }, marks: 2 } },
  { id: 'w_bounty3', title: 'Steckbriefe', text: 'Erfülle 3 Kopfgelder (📜 Aufträge → 🎯 Kopfgeld).', type: 'bounties', amount: 3, reward: { resources: { coins: 6000 }, marks: 3 } },
  { id: 'w_arena3', title: 'Sand und Blut', text: 'Schaffe in der Bestienarena Runde 3 (🏹 Jagd → 🏟️ Arena).', type: 'arenaBest', amount: 3, reward: { resources: { coins: 6000 }, chests: { aeltesten: 1 } } },
  { id: 'w_krebs', title: 'Harte Schale', text: 'Erlege den Riffbrecher in den Kristallgrotten. Solange sein Panzer hält, prallen Hiebe ab.', type: 'hunt', target: 'riffbrecher', amount: 1, reward: { resources: { coins: 10000 }, marks: 2 } },
  { id: 'w_master10', title: 'Meisterhand', text: 'Erlege 10 Meister-Monster ★★.', type: 'masterTotal', amount: 10, reward: { chests: { aeltesten: 2 }, marks: 3 } },
  { id: 'w_mammut', title: 'Was nicht sterben will', text: 'Erlege das Gebeinmammut in der Urzeitkluft – es steht einmal wieder auf.', type: 'hunt', target: 'knochenmammut', amount: 1, reward: { resources: { coins: 12000 }, marks: 2 } },
  { id: 'w_tiger', title: 'Rote Nacht', text: 'Erlege den Blutmondtiger auf dem Aschegipfel. Schnell sein – er wird mit jeder Runde wilder.', type: 'hunt', target: 'blutmondtiger', amount: 1, reward: { resources: { coins: 12000 }, marks: 2 } },
  { id: 'v_post10', title: 'Herr der Grenzen', text: 'Halte 10 Außenposten.', type: 'outposts', amount: 10, reward: { chests: { aeltesten: 3 }, marks: 6 } },
  { id: 'v_plague5', title: 'Schutzherr', text: 'Befreie 5 belagerte Außenposten.', type: 'plagues', amount: 5, reward: { chests: { aeltesten: 2 }, marks: 6 } },
  { id: 'w_rank22', title: 'Großjäger', text: 'Erreiche Jägerrang 22.', type: 'rankNow', amount: 22, reward: { chests: { aeltesten: 2 }, marks: 4 } },
  { id: 'w_arena6', title: 'Publikumsliebling', text: 'Schaffe in der Arena Runde 6.', type: 'arenaBest', amount: 6, reward: { chests: { aeltesten: 2 }, marks: 3 } },
  { id: 'w_adler', title: 'Böen über dem Thron', text: 'Erlege den Sturmadler am Wolkenthron. Jeder vierte Hieb geht ins Leere.', type: 'hunt', target: 'sturmadler', amount: 1, reward: { resources: { coins: 15000 }, marks: 3 } },
  { id: 'w_moos', title: 'Der Hügel lebt', text: 'Erlege den Moosriesen im Nebelsumpf, bevor seine Wunden zuwachsen.', type: 'hunt', target: 'moosriese', amount: 1, reward: { resources: { coins: 15000 }, marks: 3 } },
  { id: 'w_bounty10', title: 'Kopfgeldjäger', text: 'Erfülle 10 Kopfgelder.', type: 'bounties', amount: 10, reward: { chests: { aeltesten: 2 }, marks: 5 } },
  { id: 'w_hai', title: 'Blut in den Wolken', text: 'Erlege den Schlundhai im Wolkenmeer. Trinke Tränke früh – er beißt Verletzte doppelt.', type: 'hunt', target: 'schlundhai', amount: 1, reward: { resources: { coins: 20000 }, chests: { aeltesten: 2 }, marks: 3 } },
  { id: 'w_spinne', title: 'Tausend Augen', text: 'Erlege die Schattenweberin tief im Schattenforst, bevor ihre Brut schlüpft.', type: 'hunt', target: 'schattenweberin', amount: 1, reward: { resources: { coins: 24000 }, chests: { aeltesten: 3 }, marks: 4 } },
  { id: 'w_wild', title: 'Die Wilde Jagd', text: 'Erlege alle 8 neuen Bewohner der Wilden Jagd.', type: 'wildKills', amount: 8, reward: { chests: { aeltesten: 3 }, mats: { legendensplitter: 3 }, marks: 5 } },
  { id: 'w_rank25', title: 'Bestienbändiger', text: 'Erreiche Jägerrang 25 – legendäre Monster ★★★ werden frei.', type: 'rankNow', amount: 25, reward: { chests: { aeltesten: 3 }, mats: { legendensplitter: 3 } } },
  { id: 'v_hero8', title: 'Die acht Banner', text: 'Alle 8 Helden sind in deinem Dorf.', type: 'heroes', amount: 8, reward: { chests: { aeltesten: 5 }, mats: { legendensplitter: 5 }, marks: 15 } },
  { id: 'w_legend1', title: 'Der erste Stern', text: 'Erlege ein legendäres Monster ★★★ (nach 5 Meister-Erlegungen desselben Monsters).', type: 'legendTotal', amount: 1, reward: { chests: { aeltesten: 3 }, marks: 5 } },
  { id: 'w_arena10', title: 'Champion', text: 'Schaffe in der Arena Runde 10.', type: 'arenaBest', amount: 10, reward: { chests: { aeltesten: 3 }, mats: { legendensplitter: 2 } } },
  { id: 'w_legend10', title: 'Sternenfänger', text: 'Erlege 10 legendäre Monster ★★★.', type: 'legendTotal', amount: 10, reward: { chests: { aeltesten: 4 }, mats: { legendensplitter: 5 } } },
  { id: 'w_rank30', title: 'Drachenjäger', text: 'Erreiche Jägerrang 30 – Ausrüstung bis +12.', type: 'rankNow', amount: 30, reward: { chests: { aeltesten: 4 }, mats: { legendensplitter: 5 } } },
  { id: 'w_bounty50', title: 'Schrecken der Wildnis', text: 'Erfülle 50 Kopfgelder.', type: 'bounties', amount: 50, reward: { chests: { aeltesten: 4 }, marks: 10 } },
  { id: 'w_arena15', title: 'Unbesiegbar', text: 'Schaffe in der Arena Runde 15.', type: 'arenaBest', amount: 15, reward: { chests: { aeltesten: 5 }, mats: { legendensplitter: 5 } } },
  { id: 'w_rank35', title: 'Sternenjäger', text: 'Erreiche Jägerrang 35 – der Goldlöwe wartet.', type: 'rankNow', amount: 35, reward: { chests: { aeltesten: 5 }, mats: { legendensplitter: 6 } } },
  { id: 'w_legend50', title: 'Legende der Legenden', text: 'Erlege 50 legendäre Monster ★★★.', type: 'legendTotal', amount: 50, reward: { chests: { aeltesten: 6 }, mats: { legendensplitter: 10 } } },
  { id: 'v_stars15', title: 'Heldenglanz', text: 'Verleihe insgesamt 15 Heldensterne.', type: 'heroStars', amount: 15, reward: { chests: { aeltesten: 6 }, mats: { legendensplitter: 8 } } },
  { id: 'v_posts50', title: 'Das Jägerreich', text: 'Bring deine Außenposten zusammen auf 50 Ausbaustufen.', type: 'outpostLevels', amount: 50, reward: { chests: { aeltesten: 6 }, mats: { legendensplitter: 8 } } },
  { id: 'w_rank40', title: 'Mythos', text: 'Erreiche Jägerrang 40.', type: 'rankNow', amount: 40, reward: { chests: { aeltesten: 6 }, mats: { legendensplitter: 8 } } },
  { id: 'w_arena20', title: 'Arena-Gott', text: 'Schaffe in der Arena Runde 20.', type: 'arenaBest', amount: 20, reward: { chests: { aeltesten: 6 }, mats: { legendensplitter: 8 } } },
  { id: 'w_rank50', title: 'Lebende Legende', text: 'Erreiche Jägerrang 50 – den höchsten Rang.', type: 'rankNow', amount: 50, reward: { chests: { aeltesten: 10 }, mats: { legendensplitter: 15 } } },
];
