# Jägerhort

Aufbauspiel fürs iPhone: Du leitest ein Jägerdorf in einer Felswand. Jäger arbeiten in Räumen, ziehen auf Monsterjagd, bringen Materialien heim und lassen in der Schmiede bessere Ausrüstung bauen.

Technik: reines HTML/CSS/JavaScript (ES-Module), ohne Build-Schritt und ohne Abhängigkeiten. Es läuft als Web-App (PWA) in Safari und vom Home-Bildschirm.

## Starten

```powershell
npm start
```

Danach im Browser `http://localhost:8080` öffnen. Der Server zeigt beim Start zusätzlich die WLAN-Adresse an.

Logiktests (ohne Browser):

```powershell
npm test
```

Balancing-Simulation (ein Test-Spieler spielt 30 Tage mit 3 Sitzungen täglich, Ausgabe: Proviant, Hunger, Kräuter, Tränke, Münzen):

```powershell
node tools/balance.js 30 3
```

## Aufs iPhone

**Zum Testen über das WLAN:**
1. Am PC `npm start` ausführen. Fragt die Windows-Firewall nach, „Private Netzwerke“ erlauben.
2. Auf dem iPhone (im selben WLAN) in Safari die angezeigte Adresse öffnen, z. B. `http://192.168.178.42:8080`.
3. Teilen → „Zum Home-Bildschirm“.

Über WLAN läuft das Spiel, aber nur solange der PC läuft. Offline geht es nicht, weil das iPhone den Service Worker nur über HTTPS zulässt.

**Dauerhaft und offline (kostenlos über GitHub Pages):**

Das Projekt ist dafür vorbereitet: alle Pfade sind relativ, `.nojekyll` liegt bei, `.gitignore` hält lokale Einstellungen heraus. Das Repository muss öffentlich sein, sonst kostet Pages Geld.

1. Auf github.com ein neues, **öffentliches** Repository anlegen, z. B. `jaegerhort`. Kein README hinzufügen.
2. Dateien hochladen, je nach Variante:
   - *Mit Git:*
     ```powershell
     git remote add origin https://github.com/<DEIN-NAME>/jaegerhort.git
     git push -u origin main
     ```
   - *Ohne Git, im Browser:* Im leeren Repository auf „uploading an existing file“ klicken und den **Inhalt** des Projektordners hineinziehen (nicht den Ordner selbst, ohne `.claude`). Unten „Commit changes“.
3. Im Repository: **Settings → Pages**. Bei „Source“ „Deploy from a branch“ wählen, Branch `main`, Ordner `/ (root)`, dann „Save“.
4. Nach 1–2 Minuten zeigt die Seite die Adresse `https://<DEIN-NAME>.github.io/jaegerhort/`.
5. Die Adresse auf dem iPhone in Safari öffnen → Teilen → „Zum Home-Bildschirm“. Einmal online starten, danach läuft es auch offline.

**Updates:** Änderungen hochladen (mit Git: `git add .`, `git commit -m "…"`, `git push`). Das iPhone holt sich die neue Version beim nächsten Start mit Internet von selbst. Der Spielstand bleibt erhalten.

Hinweis: Safari und die Home-Bildschirm-App speichern getrennt. Zum Umziehen gibt es im Menü „Exportieren“ und „Importieren“.

## Spielablauf

- **Räume** bauen: auf ein `+` tippen. Gleiche Räume nebeneinander verschmelzen zu größeren Räumen mit mehr Plätzen.
- **Jäger zuweisen:** Raum antippen → „Jäger zuweisen“. Jeder Raum nutzt einen Wert (Stärke, Geschick, Ausdauer, Wissen, Charisma). Je höher der Wert, desto schneller die Arbeit.
- **Ernten:** Ist ein Raum fertig, erscheint eine Blase. Antippen sammelt den Ertrag ein. Stehen mehrere bereit, erntet der Korb unten rechts alles auf einmal. Ausnahme: Die **Garküche liefert Proviant von selbst** ins Lager, auch wenn die App zu ist. Faustregel: etwa 1 Küchen-Stufe (Module × Ausbaustufe) pro 3 Jäger.
- **Kräuter:** Verletzte Jäger heilen im Dorf doppelt so schnell, solange Kräuter im Lager sind, und verbrauchen sie dabei. Das Lazarett braut daraus Heiltränke.
- **Räume verschieben:** Raum antippen → „↔️ Verschieben“, dann einen grün leuchtenden freien Platz wählen (breite Räume brauchen nebeneinander freie Plätze). Kostenlos, Arbeiter ziehen mit; neben einem gleichen Raum wird verschmolzen. Das Jagdtor bleibt, wo es ist.
- **Jäger blättern:** In den Jäger-Details nach links/rechts wischen oder ‹ › tippen – in der Reihenfolge der gewählten Sortierung.
- **Bosskampf** (beim ersten Erlegen eines Monsters und bei Veteranen): In der Jagdplanung „⚔️ Selbst kämpfen“ wählen. Angriff antippen, angekündigten Monsterangriffen ausweichen, sobald der Balken grün wird, Tränke trinken, Spezialangriff auslösen (nutzt das Schwäche-Element doppelt). Wertung S/A/B bringt Extrabeute, S zusätzlich eine Kiste. Verlassen geht jederzeit – dann kämpft der Trupp automatisch weiter.
- **Trophäenhalle** (einmal baubar, ab 8 Einwohnern): Trophäen je Monster – Bronze (1 Erlegung), Silber (10), Gold (25), ★ Veteran (3 Veteranen). Jede Trophäe: +3 % Schaden und +5 % Münzen gegen dieses Monster. Die Halle zeigt die Trophäen im Dorf.
- **Zeitlich begrenzte Ereignisse** (nach echtem Kalender): Großjagd 🎯 (+50 % Jagdmünzen, Extrabeute), Erntefest 🌾 (+40 % Ertrag), Händlerfest 🎪 (mehr Waren, −25 %), Nebelzeit 🌫️ (mehr Funde, Jungtiere ×3), alle 14 Tage Blutmond 🌕 (Veteranen lohnen mehr, mehr Überfälle). Jedes Ereignis hat ein Ziel mit Belohnung (📜 Aufträge → Täglich). Ein Hinweis oben links auf dem Dorfbild zeigt das laufende Ereignis mit Restzeit.
- **Spezialisierung** ab Jäger-Stufe 10 (Jäger → Jäger antippen): Klingenmeister, Wächter, Anführer (ganzer Trupp stärker), Fallensteller (mehr Beute), Kräuterkundiger (bessere Tränke), Fährtensucher (Erkundung), Meisterhandwerker (Arbeit in Räumen). Erste Wahl kostenlos, Wechsel kostet Münzen.
- **Forschung im Archiv** (Menü → Forschung oder Archiv antippen): 9 Grundlagen-Projekte mit je 3 Stufen (Stufe n braucht Archiv-Stufe n) und 11 fortgeschrittene Projekte ab Archiv-Stufe 3 mit je 5 Stufen – kleinere Schritte (2–8 %), aber viel längere Dauer (ab ~3 h, Stufe 5 rund 17 h). Läuft in Echtzeit, auch offline; ein höheres Archiv forscht schneller.
- **Weltkarte** (🏹 Jagd → „🗺️ Karte“, öffnet sich zuerst): Pergament-Karte mit dem Dorf und den 11 Gebieten entlang eines Pfads. Gesperrte Gebiete liegen im Nebel, das nächste neue pulsiert. Laufende Jagden und Erkundungen laufen live über die Karte (hin, Kampf ⚔️ bzw. Suche 🔍 vor Ort, zurück). Antippen eines Gebiets → Jagen oder Erkunden.
- **Jagd:** Monster wählen, bis zu 4 Jäger und Heiltränke mitgeben, Erfolgschance prüfen, losschicken. Jagden laufen in Echtzeit weiter, auch wenn die App zu ist.
- **Schmiede:** Aus Monster-Materialien Waffen und Rüstungen herstellen und im Jäger-Menü anlegen.
- **Überfälle:** Ab und zu dringt ein Monster ein. Jäger im betroffenen Raum kämpfen automatisch, „Hilfe“ schickt Verstärkung.
- **Aufträge** führen durchs Spiel und geben Belohnungen.
- **Täglicher Login-Bonus:** 7-Tage-Kalender mit steigenden Belohnungen (Tag 5 eine Jagdkiste, Tag 7 eine Ältestenkiste). Wer einen Tag auslässt, beginnt wieder bei Tag 1.
- **Tagesmissionen:** Jeden Tag um Mitternacht kommen 3 neue Missionen. Sind alle erledigt, gibt es eine Jagdkiste. Was erfüllt, aber nicht abgeholt wurde, wird am nächsten Tag automatisch gutgeschrieben.
- **Beutekisten** öffnest du im Lager. Drin sind Münzen, Erz, Tränke, Monster-Materialien, manchmal Ausrüstung oder ein neuer Jäger.
- **Erkundungen** (🏹 Jagd → „Erkunden“): 1–2 Jäger ziehen für 15 Minuten bis 8 Stunden in ein Gebiet. Unterwegs finden sie Kräuter, Erz, Münzen, Materialien und Kisten, kämpfen gegen Tiere und schreiben ein Tagebuch, das live mitläuft. Alles kommt bei der Rückkehr ins Dorf. Wer zu verletzt ist, kehrt von selbst um. „Zurückrufen“ beendet die Reise früher (kurzer Heimweg). Neue Gebiete öffnen sich mit den Monstern.

- **Tierbegleiter** (Jäger → 🐾 Begleiter): Jeder Jäger kann ein Tier mitnehmen, z. B. Jagdhund (Extrabeute), Waldkatze (mehr Funde), Eule (mehr Erfahrung) oder Glutdrache (viel Angriff). Begleiter sammeln Erfahrung auf Jagden und Erkundungen und werden stärker. Man bekommt sie selten als Jungtiere auf Erkundungen und Jagden, aus Kisten, vom Händler und über Aufträge – je mehr man schon hat, desto seltener.

- **Ton und Einstellungen** (⚙️ Menü): Soundeffekte für Ernten, Bauen, Aufbruch, Jagderfolg, Überfall, Kisten, Schmieden und mehr – im Browser erzeugt, ohne Audiodateien. Auf dem iPhone erklingt Ton erst nach der ersten Berührung und folgt dem Stummschalter. Ton und Animationen lassen sich im Menü abschalten. Dort stehen auch die Versionsnummer und eine ausführliche **Statistik**.
- **Komfort:** „Gleiche Jagd nochmal“ direkt im Jagdbericht (gleicher Trupp, gleiche Tränke, mit Erfolgschance). Im Lager → Material: „Überschuss verkaufen“ (behält je 10 Stück, Seltenes bleibt) sowie „1“ / „Alle“ pro Material.
- **Elemente** 🔥 ❄️ ☠️ ⚡: Jedes Monster hat eine Schwäche und meist ein eigenes Element, das es abwehrt. Eine Waffe im Schwäche-Element trifft deutlich härter, eine im Element des Monsters schwächer. Eine Rüstung im Element des Monsters fängt einen Teil seiner Treffer ab. Die Monster-Ansicht zeigt beides, in der Trupp-Auswahl stehen „Schwäche!“, „abgewehrt“ und „🛡️ passt“ direkt am Jäger.
- **Jäger sortieren** (Jäger-Menü): nach Status, Stufe, Angriff, Schutz, Leben oder einem der fünf Werte. Die Wahl bleibt gespeichert.
- **Ausrüstung verbessern** (🎒 Lager → Ausrüstung → Teil antippen): +1 bis +5 (ab Jägerrang 6 bis +10), je Stufe +15 % Angriff bzw. Schutz. Kostet Münzen, Erz und die Materialien aus dem Rezept (je Stufe mehr), ab +4 seltene Materialien (Zielstufe − 2), über +5 zusätzlich 🔹 Tiefenkristalle. Für höhere Stufen braucht es eine ausgebaute Schmiede (+3/+4: Stufe 2, +5: Stufe 3).
- **Fahrender Händler** (Wagen 🐴🛒 neben dem Tor oder Lager → 🛒): erscheint, sobald ein Handelsposten steht. Jeden Tag 5 neue Angebote – Materialien, Seltenes, Kisten, Tränke, Erz, Jungtiere, Ausrüstung. „Neue Ware holen“ kostet Münzen und wird jedes Mal teurer.
- **Veteranen-Monster:** Nach 3 Erlegungen eines Monsters gibt es seine Veteranen-Version (★, Umschalter in der Monster-Ansicht). Viel stärker, dafür doppelte Münzen, Extrabeute, öfter Seltenes und manchmal eine Kiste.
- **Überlauf:** Steht ein Handelsposten, wird alles, was nicht mehr ins Lager passt, automatisch zu einem Bruchteil des Werts verkauft – bis zu einem Tageslimit, das mit Größe und Ausbau des Handelspostens wächst.
- **Karawanen** (Handelsposten antippen oder ⚙️ Menü): Vorräte mitgeben, nach 4–12 Stunden kommen Münzen, Kisten, Material oder ein Jungtier zurück – auch wenn die App zu ist. Ideal vor einer längeren Pause.
- **Jägerrang** (Abzeichen 🎖️ oben rechts im Dorf): Punkte für Jagden, Erkundungen, Bauen, Forschung, Trophäen, Karawanen und mehr. Jeder Rang gibt +1 % Ertrag, bestimmte Ränge schalten mehr Karawanen, Raumstufe 4 und 5, Ausrüstung bis +10, größere Trupps und Meister-Monster frei.
- **Meister-Monster ★★** (ab Jägerrang 8 und 5 Veteranen-Erlegungen eines Monsters): noch stärker als Veteranen, dafür mehr Beute und oft eine Ältestenkiste.
- **Jenseits der Wolken:** drei Endgame-Gebiete mit Nachtreißer, Kristallwurm und Urherrscher sowie neuer Ausrüstung.
- **Ausrüstungs-Sets:** Waffe und Rüstung aus Teilen desselben Monsters ergeben ein Set: +12 % Angriff, +12 % Schutz und +15 % Schaden gegen dieses Monster.
- **Dekorationen** (⚙️ Menü → Dorf schmücken): 10 Stücke, die sichtbar auf der Oberfläche stehen und je einen kleinen Dauerbonus geben.
- **Erfolge** (📜 Aufträge → „Erfolge“): 100 dauerhafte Ziele in Bronze, Silber und Gold, z. B. Jagden, Monsterarten, Erkundungen, Begleiter, Karawanen, Rang, Tiefe, Belagerungen. Erreichte Erfolge melden sich mit einem Pop-up, die Belohnung holst du im Reiter ab.
- **Alle heilen** (Jäger-Menü oder Hinweis über dem Dorf, sobald 2+ Jäger ohnmächtig sind): je Verletztem ein Trank, Ohnmächtige zuerst.
- **Trupps** (🏹 Jagd → Jagd): In der Jagdplanung „💾 Als Trupp“ speichern (bis zu 4). Einzeln oder mit „🚀 Alle los“ losschicken. Mit **Auto** ziehen sie von selbst immer wieder los, sobald alle zurück und zu 75 % erholt sind – auch wenn die App zu ist (kostet je Jagd etwas Proviant).
- **Belagerung** (Jagdtor antippen oder ⚙️ Menü; manchmal kündigen Späher eine Horde an): 5 Wellen gegen das Tor, bis zu 8 Jäger verteidigen automatisch. In den Pausen heilen und Verstärkung holen. Sieg: viel Beute und eine Kiste. Fällt das Tor, plündert die Horde einen Teil der Vorräte. Danach 8 h Abklingzeit. Läuft nur bei offener App.
- **Grollende Tiefe** (🏹 Jagd → Tiefe): endlose Ebenen (je 4 Min.), Lebenspunkte und Tränke tragen sich weiter, alle 5 Ebenen ein Wächter und ein Kontrollpunkt. Schätzung, wie weit der Trupp kommt. Jede Woche eine neue Regel (z. B. Feuerwoche, Karge Tiefe ohne Tränke, Kleiner Trupp) mit Wochenbelohnungen ab Ebene 5. Bringt 🔹 Tiefenkristalle für Ausrüstung über +5. Läuft auch offline.
- **Zufall in der Tiefe:** Jede Ebene wird beim Betreten ausgewürfelt – Kampf, 💀 Elite (Eigenschaften wie Zäh, Wütend, Gepanzert, Flink, Riesig, Verflucht), 👹 Horde, 💰 Schatzkammer, ⛲ Quelle oder 🪤 Falle; die Monster wechseln, die Stärke bleibt an die Ebene gebunden. Elite, Horden, Schätze und Wächter bringen öfter seltene Funde: 🟣 Abgrundsplitter (ab Ebene 5), 🖤 Leerenherz (Wächter ab Ebene 15), ✴️ Sternenstahl (ab Ebene 20). Seltene Funde bleiben auch bei einer Niederlage.
- **Ultimative Abgrund-Ausrüstung:** Abgrundklinge und Abgrundpanzer – die stärkste Ausrüstung, nur aus Tiefen-Funden (je 40 🔹, 12 🟣, 3 🖤, 2 ✴️ + ein Herz). Eigenes Set mit +20 % Schaden in der Tiefe. Fortschritt im Tiefe-Reiter („Abgrund-Schmiede“).
- **Ultimative Bestien-Ausrüstung** (die stärkste im Spiel): Bestienfänger (⚔️ 215) und Bestienhaut (🛡️ 150). Braucht 🐾 Alpha-Klauen und ❤️‍🔥 Bestienherzen, die es nur von der Wandernden Bestie gibt (je Erlegung 1–2 Klauen, 20–30 % Chance auf ein Herz, mehr bei Wertung S im Bosskampf), dazu Funde aus der Tiefe. Bestien-Set: zusätzlich +20 % Angriff und Schutz. Fortschritt im Jagd-Reiter („Bestien-Schmiede“).
- **Auto-Training** (Trainingsraum antippen → 🔁 Auto-Training): Wer ausgelernt hat, macht Platz; Untätige mit niedrigerem Wert rücken nach, sonst tauscht ein Arbeiter aus der Produktion den Platz. „🎓 Untätige ins Training“ im Jäger-Menü füllt alle Trainingsräume. Trainingsgrenze je Raumstufe: bis Stufe 3 Wert 10, Stufe 4 Wert 12, Stufe 5 Wert 15.
- **Elite-Stufen:** Jäger steigen bis Stufe 80; ab Stufe 51 gibt jede Stufe zusätzlich +1 % Angriff, Schutz und Leben (Stufe 80: +30 %).
- **Frostbehemoth** (Stufe 12, Frostgipfel): Eis-Monster, schwach gegen Feuer, mit vollem Eis-Set (Gletscherspalter + Polarpanzer) – das Gegenstück zum Magmawyrm. Beide zweigen auf der Karte von der Urzeitkluft ab.
- **Magmawyrm** (Stufe 12, Glutschlund): Feuer-Monster mit vollem Feuer-Set (Magmaklinge + Magmapanzer).
- **Begleiter verschmelzen** (Begleiter antippen): zwei gleiche Tiere mit gleich vielen Sternen → eins mit +1 ★ (bis ★★★): je Stern +40 % auf alle Boni und 5 Stufen mehr.
- **Zerlegen** (Lager → Ausrüstung → Teil): statt verkaufen etwa die Hälfte der Materialien zurück, auch aus den Verbesserungen, plus Erz.
- **Wandernde Bestie:** Etwa einmal am Tag taucht ein Alpha-Monster für 10 h auf (Hinweis im Jagd-Reiter und auf der Karte). Einmal jagbar, auch im Bosskampf – mit viel Beute und garantierter Kiste.
- **Nachtjagd:** Jagden, die zwischen 21 und 5 Uhr beginnen, sind härter, bringen aber mehr Münzen, EP und doppelt so oft Seltenes.
- **Bestiarium** (⚙️ Menü): Wissen über jedes Monster aus Erlegungen (1/5/15/40/100). Jede Stufe +4 % EP und Extrabeute; zeigt Beuteraten und die Kampfmuster.
- **Raum-Nachbarn:** Passende Räume Wand an Wand oder übereinander arbeiten +10 % schneller (z. B. Garküche + Kräutergarten, Mine + Schmiede, Quartiere + Taverne). 🤝 am Raum, Details in der Raumansicht.
- **Bosskampf-Muster:** Jedes Monster hat eigene Angriffe – Doppelschlag, Sturmangriff (lange Warnung, doppelter Schaden), Finte (nicht zu früh ausweichen!), Brüllen (lähmt), Gift/Brand (Trank reinigt), Regeneration (schnell zuschlagen) und Panzer (Spezial bricht ihn).

**2,5D-Tiefeneffekt:** Die Oberfläche besteht aus Ebenen (Himmel, verschneite Gipfel im Dunst, Bergkette, bewaldete Hügel, Vordergrund mit Tor). Beim Scrollen bleiben die hinteren Ebenen zurück, beim Wischen über den Himmel (bzw. mit der Maus) wandern sie unterschiedlich weit mit, und der Fels hinter den Räumen läuft langsamer als die Räume. Räume wirken durch Schatten wie in den Fels gehauen. Im ⚙️ Menü: „Tiefeneffekt“ an/aus und „Neigen bewegt das Bild“ (fragt einmal nach Zugriff auf die Bewegungssensoren). Bei „Animationen aus“ steht alles still.

Das Dorf ist animiert: Der Himmel folgt der echten Tageszeit, Jäger werkeln in ihren Räumen, Erträge fliegen in die Leiste, Trupps laufen sichtbar durchs Tor. Große Pop-ups melden Überfälle, verteidigte Angriffe und erfolgreiche Jagden. Mit der iOS-Einstellung „Bewegung reduzieren“ werden die Animationen abgeschaltet.

## Erweitern

Alle Inhalte stehen als Daten in `js/data/`. Für neue Inhalte braucht es meist nur einen neuen Eintrag. Die Felder sind am Anfang jeder Datei beschrieben.

| Was | Datei | Beispiel |
|---|---|---|
| Neuer Raum | `js/data/rooms.js` | Eintrag mit `kind`, `stat`, `produces`, `cost` … |
| Neues Monster | `js/data/monsters.js` | Werte, Beutetabelle `drops`, Freischaltung `requires` |
| Material / Ausrüstung | `js/data/items.js` | Material in `MATERIALS`, Waffe/Rüstung mit `recipe` in `GEAR` |
| Zufallsereignis | `js/data/events.js` | Text, Bedingung, Auswahlmöglichkeiten mit `effects` |
| Auftrag | `js/data/quests.js` | `type`, `target`, `amount`, `reward` |
| Tagesmission / Login-Belohnung | `js/data/daily.js` | Eintrag in `MISSION_POOL` bzw. `LOGIN_REWARDS` |
| Beutekiste | `js/data/chests.js` | Beutetabelle mit `kind` und Gewicht `w` |
| Ereignis | `js/data/seasonal.js` | `bonus`, `goal`; Ablauf in `SEASON_CYCLE` |
| Spezialisierung | `js/data/specs.js` | `bonus` (atk, def, hp, partyAtk, heal, work, …) |
| Forschungsprojekt | `js/data/research.js` | `bonus` je Stufe, `cost`, `hours` |
| Element | `js/data/elements.js` | Name, Symbol; Monster: `element`, `weak`; Waffen/Rüstungen: `element` |
| Händler-Angebot | `js/data/trader.js` | `kind`, Gewicht `w`, Menge `qty`, Preis, `minTier` |
| Verbessern (Kosten, Stufen) | `js/config.js` → `gearUpgrade` | Prozent pro Stufe, Schmiede-Stufe, Kostenanteil |
| Erfolg | `js/data/achievements.js` | `type` (Zähler), `amount`, `reward`; Stufen mit `tiers(…)` |
| Veteranen-Stärke | `js/config.js` → `veteran` | Faktoren für Werte, Beute, Kistenchance |
| Tierbegleiter | `js/data/companions.js` | `bonus` (atk, def, hp, xp, loot, finds, rare), Seltenheit; Fundorte über `companions` in `regions.js` |
| Erkundungsgebiet | `js/data/regions.js` | `monster` (Stufe, Beute, Freischaltung), Tiere, Stimmungstexte, Fundgewichte, `map` (Lage auf der Weltkarte, Farbe, Deko) |
| Karawanen-Route | `js/data/caravans.js` | `hours`, `cost`, `rewards` (coins, chest, mats, rare, companion, potions), `minTier` |
| Jägerrang-Freischaltung | `js/data/ranks.js` | `rank`, `key`, `value`; Punkte je Tat in `RANK_POINTS`; Schwelle in `CONFIG.rank` |
| Dekoration | `js/data/decor.js` | `cost`, `bonus`, `x` (Platz auf der Oberfläche), `minRank` |
| Meister / Sets / Überlauf | `js/config.js` → `master`, `gearSets`, `overflow` | Faktoren, Set-Boni, Verkaufsanteil und Tageslimit |
| Tiefe: Wochenregel / -belohnung | `js/data/depth.js` | `DEPTH_RULES` (hp, atk, coins, crystals, element, noPotions, maxParty), `DEPTH_ROTATION`, `DEPTH_WEEKLY` |
| Raum-Nachbarschaft | `js/data/neighbors.js` | `rooms` (Paar), `bonus`, `name` |
| Bosskampf-Muster | `js/systems/bossfight.js` → `BOSS_MOVES` | single, area, double, charge, feint, roar, dot, heal, shield |
| Belagerung / Tiefe / Bestie / Nacht / Trupps / Bestiarium / Grind | `js/config.js` → `siege`, `depth`, `alpha`, `night`, `squads`, `bestiary`, `gearGrind` | Wellen, Wachstum, Abstände, Faktoren |
| Balancing | `js/config.js` | Startwerte, Zeiten, Kosten, Kampfregeln |

Beispiel für einen neuen Produktionsraum:

```js
// in ROOMS (js/data/rooms.js)
fishery: {
  name: 'Fischteich', icon: '🎣', color: '#2f6f8f', kind: 'production', stat: 'DEX',
  desc: 'Frischer Fisch für die Vorräte.',
  produces: { food: 14 }, cycleSec: 45,
  mergeable: true, buildable: true, maxLevel: 3,
  cost: { coins: 250 }, upgradeCost: [{ coins: 500 }, { coins: 1400 }], unlockPop: 8,
},
```

Für **neue Spielmechaniken**:
- neues System in `js/systems/` anlegen (reine Funktionen auf dem Spielzustand, ohne DOM),
- seine `tick`-Funktion in `js/core/sim.js` einhängen,
- Oberfläche in `js/ui/panels/` ergänzen und in `js/ui/app.js` (`TABS`) eintragen,
- neue Auftragstypen als Funktion in `QUEST_TYPES` (`js/systems/quests.js`).

Ändert sich das **Speicherformat**, `CONFIG.saveVersion` erhöhen und in `js/core/save.js` eine Migration ergänzen. Dann bleiben alte Spielstände gültig.

## Aufbau
 
```
index.html, css/style.css     Seite und Aussehen
manifest.webmanifest, sw.js   Web-App-Hülle (Home-Bildschirm, offline)
js/config.js                  Balancing
js/data/                      Inhalte (Räume, Monster, Items, Ereignisse, Aufträge, Gebiete, Kisten, Namen)
js/core/                      Zustand, Spielschleife, Speichern, Ereignis-Bus
js/systems/                   Spiellogik (testbar ohne Browser)
js/ui/                        Oberfläche (Dorfansicht, Panels, Dialoge)
js/ui/fx.js                   Effekte (fliegende Symbole, Konfetti) – rein optisch
js/ui/sound.js                Soundeffekte (Web Audio, erzeugt); Ereignis → Ton in js/ui/app.js
js/ui/portraits.js            Monster-Porträts als SVG (neues Monster ohne Porträt → Emoji)
js/ui/roomart.js              Rauminnenräume als SVG, je Modul eine Szene (neuer Raum ohne Szene → Emoji)
js/ui/figures.js              Jäger als SVG-Figuren (Aussehen aus Avatar, Ausrüstung, Kennung)
js/ui/bossfight.js            Bosskampf-Bildschirm (Logik: js/systems/bossfight.js, Werte: CONFIG.boss)
js/ui/settings.js             Geräte-Einstellungen (Ton, Animationen, Tiefeneffekt, Neigen)
js/ui/parallax.js             2,5D-Tiefeneffekt der Oberfläche (Ebenen-Grafik in js/ui/village.js)
tests/sim.test.js             Logiktests
tools/balance.js              Balancing-Simulation (Test-Spieler über 30 Tage): node tools/balance.js
tools/make-icons.js           erzeugt die App-Icons
serve.js                      lokaler Testserver
```

In den Entwicklerwerkzeugen des Browsers liegt der aktuelle Spielstand unter `jaegerhort.state`.
