// Helden: acht Jäger mit eigener Geschichte. Jeder schließt sich über eine Heldensaga an (drei Schritte),
// stärkt als Teil eines Trupps alle anderen (aura) und hat in der selbst gesteuerten Jagd eine eigene
// Heldenkraft (Wirkung in systems/heropowers.js). Neuer Held = neuer Eintrag hier + Kraft dort.
//
// Felder:
//   name, title, icon, avatar   Anzeige; motto: Zitat beim Beitritt
//   tier      ab dieser erlegten Monsterstufe hört man von ihm
//   look      Aussehen (ui/figures.js): hair, style (short/long/bun/curly), skin, tunic, cape, head, headColor, beard
//   stats     Startwerte (wachsen beim Beitritt auf den Stand deiner besten Jäger), spec: fertige Spezialisierung (data/specs.js)
//   weapon    liebste Waffenart (data/weapons.js) – passend dazu bringt er seine eigene Ausrüstung mit
//   aura      für den ganzen Trupp: atk, def (Anteil), heal (Tränke), coins, xp (Anteil), loot (Chance auf 1 Beutewurf),
//             time (kürzere Jagd), pet (stärkere Begleiter) – wächst je Heldenstern um CONFIG.heroes.auraPerStar
//   power     Name und Beschreibung der Heldenkraft
//   intro     So beginnt die Saga; steps: { type, target, amount, text, say } – Zähler wie bei Aufträgen; join: Beitritt

export const HEROES = {
  kael: {
    name: 'Kael', title: 'Der Fährtenleser', icon: '🏹', avatar: '🧔', tier: 3, spec: 'fallen',
    look: { hair: '#5a3a1e', style: 'short', skin: '#d9a074', tunic: '#4a6a34', cape: '#2f4a24', head: 'hood', headColor: '#3a5a2c', beard: true },
    stats: { STR: 5, DEX: 9, END: 6, INT: 7, CHA: 4 }, weapon: 'bow',
    aura: { loot: 0.35 }, auraText: 'Er liest jede Spur: 35 % Chance auf einen zusätzlichen Beutewurf je Jagd.',
    power: { name: 'Pfeilregen', icon: '🏹', text: 'Acht Pfeile prasseln nacheinander auf das Monster nieder.' },
    motto: 'Spuren lügen nie. Menschen schon.',
    intro: 'Am Rand des Nebelsumpfs brennt seit Tagen ein kleines Feuer. Ein Fremder sitzt daran, schnitzt Pfeile und fragt nie nach dem Weg – er kennt ihn schon.',
    steps: [
      { type: 'explore', amount: 2, text: 'Kehre von 2 Erkundungen zurück.', say: '„Du willst, dass ich mitkomme? Dann zeig mir, dass deine Leute lesen können. Nicht Bücher. Boden.“' },
      { type: 'hunt', target: 'any', amount: 8, text: 'Schließe 8 Jagden erfolgreich ab.', say: '„Acht Fährten, acht Enden. Bring mir die Geschichten dazu.“' },
      { type: 'selfWins', amount: 2, text: 'Gewinne 2 selbst gesteuerte Kämpfe.', say: '„Einen Trupp schicken kann jeder. Ich folge nur jemandem, der selbst rausgeht.“' },
    ],
    join: 'Am nächsten Morgen ist das Feuer aus. Kael lehnt am Jagdtor, als hätte er schon immer dort gestanden.',
  },
  mirelle: {
    name: 'Mirelle', title: 'Die Kräuterfrau', icon: '🌿', avatar: '👩‍🦰', tier: 4, spec: 'heiler',
    look: { hair: '#c2562c', style: 'long', skin: '#f6d7ba', tunic: '#5a8a5a', cape: '#e8dcc0', head: 'wreath', headColor: '#ff9ac0' },
    stats: { STR: 4, DEX: 6, END: 6, INT: 9, CHA: 7 }, weapon: 'spear',
    aura: { heal: 0.3, def: 0.03 }, auraText: 'Heiltränke wirken im Trupp 30 % stärker, dazu +3 % Schutz für alle.',
    power: { name: 'Lebensquell', icon: '🌿', text: 'Heilt den ganzen Trupp um die Hälfte und holt Ohnmächtige sofort zurück.' },
    motto: 'Gegen alles ist ein Kraut gewachsen. Man muss nur schneller sein als der Tod.',
    intro: 'In der Splitterschlucht hat eine Heilerin ihr Zelt aufgeschlagen. Sie pflegt gesund, wen sie findet – Jäger wie Raptoren. Ihre Vorräte gehen zur Neige.',
    steps: [
      { type: 'collect', target: 'herbs', amount: 300, text: 'Sammle 300 Kräuter.', say: '„Du kommst mir gerade recht. Ich brauche Blätter, Wurzeln, Rinde – viel davon.“' },
      { type: 'collect', target: 'potions', amount: 12, text: 'Braue 12 Heiltränke.', say: '„Jetzt zeig ich dir, was man daraus macht. Und nein, es schmeckt nicht besser mit Honig.“' },
      { type: 'hunt', target: 'klingenkralle', amount: 2, text: 'Erlege 2-mal die Klingenkralle.', say: '„Das Rudel hat Blut geleckt. Ich kann nicht jeden retten, solange es da draußen jagt.“' },
    ],
    join: 'Mirelle packt ihr Zelt auf einen Karren. „Euer Lazarett hat Fenster“, sagt sie. „Das genügt mir.“',
  },
  borin: {
    name: 'Borin', title: 'Der Amboss', icon: '🔨', avatar: '🧔', tier: 6, spec: 'waechter',
    look: { hair: '#8a4a22', style: 'short', skin: '#c98d62', tunic: '#6a5a4a', cape: '#8a2f1e', head: 'helm', headColor: '#9aa4b0', beard: true },
    stats: { STR: 9, DEX: 4, END: 9, INT: 6, CHA: 4 }, weapon: 'axe',
    aura: { def: 0.12 }, auraText: 'Er prüft jede Schnalle selbst: +12 % Schutz für den ganzen Trupp.',
    power: { name: 'Erdbeben', icon: '🔨', text: 'Ein Hammerschlag, der jedes Monster von den Beinen holt.' },
    motto: 'Wenn es sich bewegt, ist es noch nicht fertig geschmiedet.',
    intro: 'Aus den Donnerklippen hallen Hammerschläge, tagelang, ohne Pause. Ein Schmied hat dort seine Esse gebaut – mitten im Revier des Felskolosses.',
    steps: [
      { type: 'craft', amount: 2, text: 'Schmiede 2 Ausrüstungsteile.', say: '„Deine Schmiede raucht zu wenig. Komm wieder, wenn sie arbeitet.“' },
      { type: 'gearUps', amount: 5, text: 'Verbessere Ausrüstung 5-mal.', say: '„Gut ist nur der Anfang von besser. Nochmal. Und nochmal.“' },
      { type: 'hunt', target: 'felskoloss', amount: 3, text: 'Erlege 3-mal den Felskoloss.', say: '„Der große Brocken hat meine Esse zertrampelt. Bring mir seine Platten, ich mach was Schönes draus.“' },
    ],
    join: 'Borin trägt seinen Amboss allein bis ins Dorf. „Wo darf der hin?“, fragt er und stellt ihn ab, bevor jemand antwortet.',
  },
  elowen: {
    name: 'Elowen', title: 'Die Tierfreundin', icon: '🦌', avatar: '👱‍♀️', tier: 7, spec: 'faehrte',
    look: { hair: '#e8cf8a', style: 'long', skin: '#eebf96', tunic: '#7a5a34', cape: '#4a7a4a', head: 'antlers', headColor: '#a87a4a' },
    stats: { STR: 5, DEX: 7, END: 6, INT: 7, CHA: 9 }, weapon: 'bow',
    aura: { pet: 0.4 }, auraText: 'Die Begleiter im Trupp sind 40 % stärker.',
    power: { name: 'Ruf der Wildnis', icon: '🐾', text: 'Alle Begleiter stürzen sich gemeinsam auf das Monster und bremsen es aus.' },
    motto: 'Kein Tier ist böse. Manche haben nur sehr schlechte Laune.',
    intro: 'Im Aschegipfel sahen Jäger eine Frau, die zwischen Glutdrachen schlief wie zwischen Katzen. Keiner hat ihnen geglaubt. Bis du sie selbst siehst.',
    steps: [
      { type: 'petsAssigned', amount: 4, text: 'Gib 4 Jägern einen Begleiter.', now: true, say: '„Lass mich deine Tiere sehen. Nicht dich. Die Tiere.“' },
      { type: 'explore', amount: 4, text: 'Kehre von 4 Erkundungen zurück.', say: '„Sie mögen dich. Dann geh dorthin, wo sie herkommen, und hör zu.“' },
      { type: 'dodges', amount: 15, text: 'Weiche 15 Angriffen in selbst gesteuerten Kämpfen aus.', say: '„Du kämpfst zu laut. Beweg dich wie sie: erst schauen, dann springen.“' },
    ],
    join: 'Elowen kommt nicht allein. Hinter ihr trotten zwei Rehe, ein Dachs und etwas, das niemand benennen kann, durchs Jagdtor.',
  },
  svala: {
    name: 'Svala', title: 'Die Sturmjägerin', icon: '⚡', avatar: '👩‍🦳', tier: 8, spec: 'anfuehrer',
    look: { hair: '#e6ecf4', style: 'bun', skin: '#f2caa6', tunic: '#3a5a9a', cape: '#5a7ad0', head: 'circlet', headColor: '#ffe066' },
    stats: { STR: 8, DEX: 8, END: 6, INT: 6, CHA: 6 }, weapon: 'spear',
    aura: { atk: 0.08 }, auraText: 'Sie reißt alle mit: +8 % Angriff für den ganzen Trupp.',
    power: { name: 'Gewitterruf', icon: '⚡', text: 'Sechs Blitze schlagen in das Monster ein und lähmen es kurz.' },
    motto: 'Der Sturm fragt nicht, ob du bereit bist.',
    intro: 'Auf dem Wolkenthron steht eine Jägerin im Gewitter und lacht. Der Himmelsfürst hat ihr einst den Bruder genommen. Seitdem jagt sie nur noch bei Sturm.',
    steps: [
      { type: 'selfWins', amount: 3, text: 'Gewinne 3 selbst gesteuerte Kämpfe.', say: '„Schöne Rüstung. Kannst du auch kämpfen, oder ziehst du sie nur an?“' },
      { type: 'vetTotal', amount: 4, text: 'Erlege 4 Veteranen (★ oder stärker).', say: '„Die Kleinen zählen nicht. Bring mir welche mit Narben.“' },
      { type: 'hunt', target: 'himmelsfuerst', amount: 3, text: 'Erlege 3-mal den Himmelsfürsten.', say: '„Er kreist wieder. Diesmal holen wir ihn gemeinsam vom Himmel.“' },
    ],
    join: 'Als der letzte Donner verhallt, legt Svala eine Feder auf ein kleines Grab. Dann dreht sie sich um: „Wo ist euer Dorf?“',
  },
  thorgal: {
    name: 'Thorgal', title: 'Der Wall', icon: '🛡️', avatar: '👨‍🦳', tier: 10, spec: 'waechter',
    look: { hair: '#dcdcdc', style: 'short', skin: '#b97c50', tunic: '#4a5a7a', cape: '#2a3450', head: 'helm', headColor: '#d8b860', beard: true },
    stats: { STR: 7, DEX: 4, END: 10, INT: 5, CHA: 7 }, weapon: 'axe',
    aura: { def: 0.08, atk: 0.03 }, auraText: 'Hinter ihm steht man gut: +8 % Schutz und +3 % Angriff für alle.',
    power: { name: 'Bollwerk', icon: '🛡️', text: 'Sieben Sekunden lang prallen fast alle Treffer am ganzen Trupp ab.' },
    motto: 'Ich habe Tore gehalten, die es nicht mehr gibt. Eures hält länger.',
    intro: 'Vor den Kristallgrotten hält ein alter Krieger allein Wache. Das Dorf, das er beschützte, ist längst verlassen. Niemand hat ihm gesagt, dass er gehen darf.',
    steps: [
      { type: 'defend', amount: 2, text: 'Wehre 2 Überfälle auf dein Dorf ab.', say: '„Ein Dorf erkennt man daran, wie es sich wehrt. Ich sehe zu.“' },
      { type: 'guarded', amount: 1, text: 'Befreie 1 Außenposten von einer Plage – oder gewinne 1 Belagerung.', say: '„Mauern reichen nicht. Du musst auch halten, was vor den Mauern liegt.“' },
      { type: 'hunt', target: 'kristallwurm', amount: 3, text: 'Erlege 3-mal den Kristallwurm.', say: '„Dieses Vieh hat mein Tor eingerissen. Drei Stück, dann schlafe ich wieder.“' },
    ],
    join: 'Thorgal rammt seinen Schild neben euer Jagdtor in den Boden. Er sagt nichts. Aber er lächelt, zum ersten Mal seit Jahren.',
  },
  isra: {
    name: 'Isra', title: 'Die Flammentänzerin', icon: '🔥', avatar: '👩‍🦱', tier: 12, spec: 'klinge',
    look: { hair: '#2a1610', style: 'curly', skin: '#8e5a34', tunic: '#b8402a', cape: '#ff8a3a', head: 'band', headColor: '#ffcf5a' },
    stats: { STR: 7, DEX: 10, END: 5, INT: 5, CHA: 8 }, weapon: 'blade',
    aura: { atk: 0.06, coins: 0.15 }, auraText: 'Ihre Auftritte sind berühmt: +6 % Angriff für alle und 15 % mehr Münzen je Jagd.',
    power: { name: 'Brennende Klingen', icon: '🔥', text: 'Zehn Sekunden lang brennen die Waffen des ganzen Trupps: 35 % mehr Schaden.' },
    motto: 'Feuer hat keine Angst. Es hat Hunger.',
    intro: 'In der Bestienarena spricht man von einer Frau, die mit zwei brennenden Klingen tanzt und nie dieselbe Bewegung zweimal macht. Heute sitzt sie auf der Tribüne. Und schaut dir zu.',
    steps: [
      { type: 'arenaRounds', amount: 10, text: 'Schaffe 10 Runden in der Bestienarena.', say: '„Zehn Runden. Und lächle dabei, die Leute zahlen Eintritt.“' },
      { type: 'bounties', amount: 3, text: 'Erfülle 3 Kopfgelder.', say: '„Ruhm macht nicht satt. Jemand schuldet mir noch drei Kopfgelder – hol sie dir, wir teilen.“' },
      { type: 'partsBroken', amount: 6, text: 'Brich 6 Körperteile in der selbst gesteuerten Jagd.', say: '„Du triffst. Aber triffst du auch, wo es wehtut? Hörner. Schwänze. Zeig es mir.“' },
    ],
    join: 'Isra wirft dir eine ihrer Klingen zu, noch heiß. „Du führst“, sagt sie. „Aber ich gebe den Takt vor.“',
  },
  nyx: {
    name: 'Nyx', title: 'Die Schattenläuferin', icon: '🌑', avatar: '👩', tier: 14, spec: 'klinge',
    look: { hair: '#1a1a2a', style: 'long', skin: '#eebf96', tunic: '#2e2a4a', cape: '#14122a', head: 'hood', headColor: '#4a3a7a' },
    stats: { STR: 6, DEX: 10, END: 5, INT: 9, CHA: 5 }, weapon: 'claw',
    aura: { time: 0.15, loot: 0.2 }, auraText: 'Sie kennt Wege, die es nicht gibt: 15 % kürzere Jagden, 20 % Chance auf Extrabeute.',
    power: { name: 'Stille Stunde', icon: '🌑', text: 'Die Zeit steht fast still – nur du nicht. Die nächsten Treffer sind kritisch.' },
    motto: 'Du hast mich nicht kommen hören. Gut. Es ist noch nicht dein Ende.',
    intro: 'Jemand war heute Nacht in deinem Zimmer. Nichts fehlt. Auf dem Kissen liegt eine schwarze Feder und eine Karte der Grollenden Tiefe, mit einem Kreuz darauf.',
    steps: [
      { type: 'depthFloors', amount: 20, text: 'Bezwinge 20 Ebenen in der Grollenden Tiefe.', say: '„Dort unten liegt etwas, das mir gehört. Geh tief. Geh leise.“' },
      { type: 'masterTotal', amount: 3, text: 'Erlege 3 Meister (★★).', say: '„Du lebst noch. Das schaffen die wenigsten. Jetzt etwas Schwieriges.“' },
      { type: 'dodges', amount: 40, text: 'Weiche 40 Angriffen in selbst gesteuerten Kämpfen aus.', say: '„Wer getroffen wird, war zu langsam. Lektion eins. Es gibt nur diese eine.“' },
    ],
    join: 'Du drehst dich um, und Nyx sitzt auf deinem Fensterbrett. „Ich bleibe“, sagt sie. „Dein Dorf hat gute Schatten.“',
  },
};

export const HERO_IDS = Object.keys(HEROES);
