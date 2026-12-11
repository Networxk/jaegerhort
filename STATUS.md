# Status – Jägerhort

Stand: 2026-12-03

## Fertig (v0.1)
- Web-App (PWA) ohne Build-Schritt, auf das iPhone ausgelegt (Safe Areas, Touch, Home-Bildschirm, Icons)
- Dorf im Querschnitt: 3 Bauplätze pro Ebene, neue Ebenen graben, Räume verschmelzen (bis 3) und ausbauen (Stufe 3)
- 14 Raumtypen: Tor, 4 Produktionsräume, Quartiere (Anwerben), Lager, Lazarett (Tränke), Schmiede, 5 Trainingsräume
- Jäger mit 5 Werten, Stufen/EP, Stimmung, Lebenspunkten, Ohnmacht/Erholung, Waffe und Rüstung
- Jagden auf 8 Monster (Stufen 1–8, nacheinander freigeschaltet), rundenbasierte Kampfsimulation, Erfolgsvorschau, Berichte
- Schmiede mit 18 Rezepten, 24 Materialien
- Überfälle auf das Dorf, 9 Zufallsereignisse, 22 Aufträge
- Speichern (automatisch), Nachberechnung nach Abwesenheit (max. 8 h), Export/Import
- 11 Logiktests (`npm test`) bestehen, im Browser in iPhone-Größe durchgespielt

## v0.2 (2026-12-05)
- HUD heller und kontrastreicher (Rückmeldung vom iPhone: oberer Rand zu dunkel)
- Täglicher Login-Bonus (7-Tage-Serie), 3 Tagesmissionen pro Tag, Beutekisten (Jagd-/Ältestenkiste)
- Spielstand-Version 2 mit Migration von v1 (bestehende Spielstände bleiben erhalten)
- Service Worker v2: holt Dateien beim Update immer frisch (kein Mischen alter/neuer Dateien)
- 16 Logiktests bestehen; Login, Missionen und Kisten im Browser durchgeklickt
- Veröffentlicht unter https://networxk.github.io/jaegerhort/ (Upload per Browser, kein Git)

## v0.3 (2026-12-05)
- Erkundungen: 8 Gebiete (an die Monster gekoppelt), 1–2 Jäger, 15 min bis 8 h, Funde alle ~5 min, Live-Tagebuch, Zurückrufen, automatische Umkehr bei Verletzung, Rückkehr-Dialog, Berichte; läuft offline weiter
- Neuer Auftragstyp `explore`, 2 Aufträge, 1 Tagesmission
- Animationen: Himmel nach Tageszeit (Morgen/Tag/Abend/Nacht), Wolken, Vögel, Fackeln, Jäger laufen durchs Tor, arbeitende Jäger und Räume, Ernte-Symbole fliegen in die Leiste, Zahlen zählen hoch, Bau/Ausbau-Effekte, Menüs gleiten, Kisten wackeln, Konfetti bei Belohnungen, Beben bei Überfällen
- „Bewegung reduzieren“ (iOS) schaltet Animationen ab
- Spielstand-Version 3 mit Migration, Service Worker v3
- 20 Logiktests bestehen (20 Läufe ohne Zufallsfehler); Erkundung im Browser durchgeklickt

## v0.4 (2026-12-05)
- Tierbegleiter: 7 Arten, je Jäger einer, Boni auf Angriff/Schutz/LP/Erfahrung/Jagdbeute/Funde/Seltenes, Stufen 1–10
- Bezugsquellen: Jungtiere auf Erkundungen (max. 1 pro Reise), Ältestenkisten, Auftrag „Ein treuer Freund“ (Jagdhund)
- Pop-up-Banner: Überfall (mit Brüllen), Dorf verteidigt, Jagd erfolgreich / erstmals erlegt / gescheitert; Dialog bei neuem Begleiter
- Ressourcenleiste: helle Pergament-Felder; im Home-Bildschirm-Modus mehr Abstand zur iOS-26-Weichzeichnung unter der Statusleiste
- Spielstand-Version 4, Service Worker v5; 24 Logiktests bestehen (20 Läufe)

## v0.5 (2026-12-05)
- Ressourcenleiste bestätigt: auf dem iPhone jetzt lesbar (Rückmeldung)
- Veteranen-Monster: ab 3 Erlegungen je Monster; ×2,2 LP, ×1,5 Angriff/Schutz, ×1,3 Zeit; ×2 Münzen, ×1,8 EP, +2 Beute, seltene Beute ×3, 35 % Kiste
- Erfolge: 49 Stück (16 Gruppen à 3 Stufen + Drachentöter), Pop-up beim Erreichen, Belohnung im Reiter „Erfolge“; alter Spielstand wird beim ersten Start still eingelesen (keine Pop-up-Flut)
- Spielstand-Version 5, Service Worker v6; 27 Logiktests bestehen (30 Läufe)

## v0.6 Balancing (2026-12-05)
- Rückmeldung: 18 Jäger, 2 Garküchen (Stf. 2 und 3) → Proviant immer am Minimum; Kräuter schnell voll
- Ursache: Verbrauch läuft auch offline weiter (18/min), Küchen liefern nur beim Ernten und füllen sich offline nur einmal
- Neu: `tools/balance.js` (Test-Spieler, 3 Sitzungen/Tag, offline dazwischen)
- Vorher (Simulation, Tag 10, 18 Jäger): Proviant beim Öffnen immer 0, Kräuter 60–90 % der Zeit voll
- Änderungen: Garküche liefert automatisch (`autoCollect`), Ertrag 10 → 6; Kräuter beschleunigen Heilung (×2, 1 Kraut = 5 LP); Kräutergarten 8 → 6; Belohnungswachstum je Monsterstufe 40 % → 30 %
- Nachher: kein Hunger, Proviant beim Öffnen voll mit ~6–8 Küchen-Stufen für 18 Jäger; Kräuter nie am Limit; Tränke voll
- Offen: Münzen häufen sich ab Tag ~10 an (Test-Spieler gibt wenig aus) → mit v0.7 (Händler, Verbessern) angegangen

## v0.7 (2026-12-05)
- Ausrüstung verbessern: +1 bis +5 (+15 % je Stufe), Kosten = Anteil der Herstellkosten × Stufe + Rezeptmaterial, ab +4 seltenes Material; Schmiede-Stufe 1/1/2/2/3
- Fahrender Händler: ab Handelsposten, 5 Tagesangebote (keine Doppelten), neue Ware gegen steigende Münzkosten; Wagen am Tor mit „!“ bei neuer Ware
- 6 neue Erfolge (Feinschmied, Stammkunde); Spielstand-Version 6, Service Worker v8
- Simulation: Test-Spieler kauft beim Händler (nur bei 3× Kontostand) → Münzen Tag 10: 64k → 33k, Tag 30: 274k → 138k; Verbessern noch nicht im Test-Spieler
- 30 Logiktests bestehen (20 Läufe)

## v0.8 (2026-12-05)
- Jäger-Sortierung (Status, Stufe, Angriff, Schutz, Leben, 5 Werte), Wahl in localStorage
- Elemente Feuer/Eis/Gift/Donner: Monster mit Schwäche und Element, Waffen- und Rüstungselemente; 3 neue Waffen (Funkenaxt 🔥, Frostbeil ❄️, Blitzspeer ⚡), damit es für jede Schwäche rechtzeitig eine Waffe gibt
- Faktoren: Schwäche ×1,3, Widerstand ×0,85, passende Rüstung −30 % Schaden. Mit ×1,5/×0,6 entschied das Element alles (100 % vs. 0 %), weil der Kampf durch die Rundengrenze sehr empfindlich ist
- Gilt bei Jagden, Erkundungs-Kämpfen und Überfällen; Anzeige in Monster-Ansicht, Trupp-Auswahl, Gebiet, Ausrüstung, Händler
- 32 Logiktests bestehen

## v0.9 (2026-12-05)
- Soundeffekte (Web Audio, 15 Töne), stumm während Offline-Nachberechnung, Audio-Sitzung „ambient“ (folgt Stummschalter), Freischaltung beim ersten Antippen
- Menü: Schalter Ton/Animationen (Geräte-Einstellung, nicht im Spielstand), Versionsnummer (CONFIG.version), Statistik-Seite
- Jagd wiederholen im Bericht; Material: Überschuss verkaufen (behält 10, Seltenes nie), „1“/„Alle“
- 34 Logiktests bestehen; im Browser alle Töne fehlerfrei erzeugt (hörbar nicht geprüft)

## v0.10 Weltkarte (2026-12-05)
- Neuer erster Reiter im Jagd-Menü: Pergament-Karte (SVG-Hintergrund + HTML-Knoten), Pfad nach Monsterstufe, Nebel über gesperrten Gebieten, „Neu!“ am nächsten Gebiet, Fluss und Pfad animiert
- Trupps live auf der Karte: Jagd hin 40 % / Kampf 35 % / zurück 25 %; Erkundung Hinweg, Suche, Heimweg (auch nach Zurückrufen)
- Gebietsansicht mit Monster, Schwäche, „jagen“ und „Erkundung planen“ sowie aktiven Trupps
- Geometrie rein in `js/systems/worldmap.js` (getestet), Lage pro Gebiet in `data/regions.js → map`
- 35 Logiktests bestehen; im Browser in iPhone-Größe geprüft

## v0.11 (2026-12-06)
- Rückmeldungen umgesetzt: Training quadratisch langsamer (trainSec 150 × Wert², 3→4 ≈ 18 min, 8→9 ≈ 2 h); Begleiter häufiger (Erkundung ~33 % je 1 h, 6 % je Jagd, mehr in Kisten/Händler); Quartiere werben bei vollen Betten nicht mehr an (keine wartende Blase); Zuweisen: Untätige zuerst; Jagd/Erkundung: Chance und Start als feste Leiste oben; Händler: mehr Kisten/Jungtiere/Ausrüstung, Tauschhandel (Material/Vorräte statt Münzen), 6 Angebote
- Einführung beim Start: vom Nutzer nicht gewünscht
- Neu: zeitlich begrenzte Ereignisse (Kalender, Boni, Ziel), Spezialisierung ab Stufe 10 (7 Richtungen), Forschung im Archiv (9 Projekte × 3 Stufen, Archiv ab 10 Einwohnern)
- Zentrale Boni in `js/systems/bonuses.js`; Spielstand-Version 7; 6 neue Erfolge; Version 0.11
- 41 Logiktests bestehen (15 Läufe); Simulation: Forschung senkt Münzberg an Tag 10 von ~71k auf ~27k

## v0.12 (2026-12-06)
- Trophäenhalle (Raum, unique): Bronze/Silber/Gold/★ je Monster, +3 % Schaden / +5 % Münzen je Trophäe, Trophäenwand im Dorf, Meldung bei neuer Trophäe
- Selbst gesteuerter Bosskampf (erstes Erlegen + Veteranen): Echtzeit, Angriff/Ausweichen/Trank/Spezial, Zeitlimit 90 s; Wertung S/A/B → +3/+2/+1 Beute (S + Kiste); Verlassen → automatisch weiter
- Abstimmung per Simulation: ~50 % Ausweichen ≈ automatischer Kampf, ~90 % gewinnt sicher, 0 % verliert gegen starke Monster; Kämpfe 30–65 s
- Erste eigene Grafik: 8 Monster-Porträts als SVG (animiert: Atmen, Blinzeln, Leuchten, Flügel), in Jagdplanung und Bosskampf
- 6 neue Erfolge (Trophäensammler, Bossbezwinger); Version 0.12; 43 Logiktests bestehen (15 Läufe)
- Nicht geprüft: Bosskampf-Bedienung auf dem echten iPhone (Tipp-Timing, Größe der Knöpfe); im Browser per Skript mit echten Tipp-Ereignissen durchgespielt (Wertung S)

## v0.13 (2026-12-07)
- Fehler behoben: Jagd-/Erkundungszähler blieb hängen, wenn mehr als 5 Berichte ungelesen waren (Liste zeigte nur 5) → alle ungelesenen sichtbar, „✓ Alle gelesen“
- Zufalls-Händler am Tor: 7 Varianten (Erz, Tränke, Proviant, Tausch, Kiste, Waldkatze, Material) statt immer Erz
- Wischen/‹ › zwischen Jägern in den Jäger-Details (Reihenfolge = Sortierung)
- Räume verschieben (kostenlos, breite Räume, Verschmelzen, Tor fest)
- Raumgrafiken: 15 SVG-Szenen (je Modul), animiert (Feuer, Dampf nur bei Arbeit, Glut, Kerzen, Glitzern)
- 46 Logiktests bestehen (10 Läufe); im Browser alle Szenen, Verschieben, Wischen und „Alle gelesen“ geprüft; Version 0.13

## v0.14 Grafik (2026-12-07)
- Jäger als eigene SVG-Figuren (Haar/Frisur/Bart aus dem Avatar-Emoji, Hautton und Kleidung aus der Kennung, Rüstung färbt die Kleidung, Waffe/Bogen in Elementfarbe) – im Dorf, in Listen, groß in den Jäger-Details, im Bosskampf. In Texten (Meldungen, Titel) bleibt das Emoji.
- Dorf-Hintergrund als gezeichneter Fels (SVG-Kachel), Holzbalken mit Nieten zwischen den Ebenen
- 46 Logiktests bestehen; im Browser geprüft; Version 0.14

## v0.15 Langzeit-Ausbau (2026-12-07) – Antwort auf „Lager nach 12 h voll“
- Überlauf: Mit Handelsposten wird, was nicht ins Lager passt, zu 10 % des Werts verkauft; Tageslimit 400 + 150 je Modul × Stufe (erste Fassung 25 % ohne Limit brachte ~1 Mio. Münzen bis Tag 30 → begrenzt; jetzt ~1.200/Tag)
- Karawanen (`data/caravans.js`): 5 Routen, 4–12 h, laufen offline; Vorräte rein, Münzen/Kisten/Material/Jungtier zurück; Plätze 1 + Rang-Freischaltungen; Einstieg über Handelsposten und Menü; Rückkehr als Banner bzw. im Willkommen-Dialog
- Jägerrang (`data/ranks.js`, `systems/rank.js`): Punkte aus den Statistiken (nichts extra gespeichert), Schwelle 300 × (r−1)^1,6; je Rang +1 % Ertrag; Freischaltungen: Karawanen (3/9/15), Raumstufe 4/5 (5/10), Ausrüstung bis +10 (6), Trupp +1 (7/20), Meister (8), Erkundung +1 (12); Abzeichen oben rechts im Dorf, Ansicht im Menü, Banner beim Aufstieg
- Endgame: 3 neue Gebiete „Jenseits der Wolken“ (Schattenforst, Kristallgrotten, Urzeitkluft) mit Nachtreißer (Stf. 9), Kristallwurm (10), Urherrscher (11), 9 Materialien, 6 Ausrüstungsteile, 3 Aufträge, Porträts; Weltkarte höher
- Meister ★★: ab Rang 8 und 5 Veteranen-Erlegungen je Monster; ×1,8 LP, ×1,35 Angriff, ×1,3 Schutz auf Veteran; ×2 Münzen, +3 Beute, 60 % Ältestenkiste; eigene Statistik
- Ausrüstungs-Sets: Waffe + Rüstung aus Teilen desselben Monsters → +12 % Angriff, +12 % Schutz, +15 % Schaden gegen dieses Monster (Anzeige in Ausrüstung und Jäger-Details)
- Dekorationen (`data/decor.js`): 10 Stück, einmal kaufen, stehen auf der Oberfläche, je kleiner Dauerbonus; teils ab Rang 3–8
- Spielstand v8 (Migration 7→8); 53 Logiktests bestehen (7 Läufe); im Browser (393×852) Rang-Banner, Deko, Karawane, Set, Meister-Auswahl geprüft, keine Konsolenfehler; Version 0.15
- Nicht geprüft: Endgame-Balance (Stufe 9–11 und Meister) auf echtem Spielstand – der Test-Spieler erreicht in 30 Tagen nur Stufe ~7

## v0.16 Spielspaß-Ausbau (2026-12-09)
- Rückmeldung nach ausgiebigem Spielen: Überfälle gut, aber „Alle heilen“ fehlt; Begleiter kommen zu schnell; Forschung zu stark und zu schnell (alles durch); Bosse zu leicht, mehr Abwechslung; Waffen-Grind zu kurz; Auto-Jagd/Trupps gewünscht; Belagerung mit Wellen; alle kleinen Ideen + Grollende Tiefe
- Alle heilen: Jäger-Menü und Dorf-Hinweis ab 2 Ohnmächtigen (Ohnmächtige zuerst, „nur Ohnmächtige“, wenn Tränke knapp)
- Begleiter seltener: Erkundung 0,45 statt 1,1, Jagd 2 % statt 6 %, Kisten/Händler deutlich weniger, Tierkunde und Nebelzeit halbiert; zusätzlich Seltenheit ÷ (1 + Anzahl/4). Erste 1-h-Erkundung ~10–13 % statt ~33 %
- Forschung: Grundlagen-Zeiten verdreifacht (Werte unverändert, damit bestehende Spielstände nichts verlieren); 11 fortgeschrittene Projekte ab Archiv 3, je 5 Stufen, 2–8 % je Stufe, 8–14 h Grunddauer (×1,5 je Stufe) – neue Boni: Angriff/Schutz im Kampf, Torstärke, Tiefenkristalle, Karawanen-Ertrag, Bosskampf-Schaden
- Grind: Rezept-Materialien ×1,6, Schmiedezeit ×1,5; Verbessern: Materialien × Zielstufe (vorher ÷2), seltene Teile Zielstufe − 2, Kosten ×1,6; über +5 Tiefenkristalle (3 je Stufe)
- Trupps: bis 4 gespeichert, „Alle los“, Auto (auch offline, ab 75 % LP, Proviant 6 × Jäger × Monsterstufe); Trupp-Jagden ohne Banner
- Belagerung: 5 Wellen (2–4 Monster der Stufen top−2…top, letzte Welle mit Veteran), bis 8 Verteidiger + 4 Verstärkung, Tor-LP nach Torstufe, Pause 25 s, Niederlage = 15 % Plünderung, 8 h Abklingzeit, zufällige Horde mit Vorwarnung alle 18–36 h Online-Zeit; nur online
- Grollende Tiefe: Ebene je 4 Min., Monster nach Ebene (je 2 Ebenen eine Stufe), Wachstum +7 % LP/+4,5 % Angriff je Ebene, Wächter alle 5 (×1,6 LP), Kontrollpunkte, Niederlage −30 % Beute, Rückzug bei Erschöpfung; 9 Wochenregeln; Wochenbelohnungen Ebene 5–30; Schätzung per Probeläufen
- Bosskampf: Muster je Monster (Doppelschlag, Sturmangriff, Finte, Brüllen, Gift/Brand, Regeneration, Panzer), Boss-LP ×1,25, Treffer ×1,6 (vorher 1,45), Zeit 100 s
- Kleine Ideen: Nachtjagd (21–5 Uhr), Wandernde Bestie (Alpha, alle 16–30 h für 10 h), Bestiarium (5 Wissensstufen), Raum-Nachbarn (8 Paare, +10 %, max. +20 %), 33 neue Erfolge (jetzt 100), Rangpunkte für Tiefe/Belagerung/Bestie
- Spielstand v9; 65 Logiktests bestehen (7 Läufe); Version 0.16
- Messungen: Tiefe ~Ebene 6 (früh) bis ~19–20 (Endgame +8); Belagerung mit Heilen in den Pausen 8–10/10 gewonnen, ohne Eingreifen im Spätspiel schwer; Bosskampf ab Stufe 7: gut gespielt 100 %, schwach gespielt 5–18 % (vorher fast immer Sieg); Wirtschaft: Münzen Tag 30 ~23k statt ~254k (fortgeschrittene Forschung bindet Münzen), Fortschritt unverändert
- Im Browser (393×852) geprüft: Alle heilen, Trupps (Alle los, Auto), Tiefe (Planung, Schätzung, Abstieg), Belagerung (Wellen live, Ergebnis), Bestie (Banner, Karte, Alpha-Bosskampf mit Mustern), Bestiarium, Forschung, Nachbarn, Neuladen; keine Konsolenfehler
- Nicht geprüft: Belagerung und Bosskampf auf dem echten iPhone (Tipp-Timing); Langzeit-Balance der Tiefe über Wochen
- 3D-Hintergrund: nur als Frage beantwortet, nicht gebaut (Vorschlag: 2,5D-Parallaxe statt echtem 3D)

## v0.17 2,5D-Tiefeneffekt (2026-12-09)
- Upload-Problem v0.16 gelöst: Inhalt von js/ war im Repo-Hauptverzeichnis gelandet (Web-Upload > 100 Dateien gesplittet) → Nutzer hat js/ in zwei Teilen innerhalb des Ordners neu hochgeladen; Reste im Hauptverzeichnis sind harmlos
- Oberfläche in Ebenen: Himmel (Sonne, Sterne, Wolken, Vögel), ferne Gipfel mit Schnee + Dunst, Bergkette, Hügel mit Wald, fester Vordergrund (Boden, Torbogen, Fackeln, Deko, Läufer); Farben je Tageszeit
- Bewegung (js/ui/parallax.js, nur CSS-Variablen): Scrollen (Ebenen bleiben 16–55 px zurück), Wischen/Maus (bis 16 px seitlich, federt zurück), optional Neigen (DeviceOrientation, iOS-Erlaubnis per Tipp im Menü); Fels hinter den Räumen läuft mit 65 %
- Räume: Deckenschatten, dunkle Seitenwände, helle Bodenkante, Figuren mit Schatten
- Einstellungen: „Tiefeneffekt“ (Standard an), „Neigen bewegt das Bild“ (Standard aus); „Animationen aus“ schaltet alles ab
- Entscheidung: kein echtes 3D (Akku/Leistung, Stilbruch), stattdessen 2,5D-Parallaxe
- Im Browser (393×852) geprüft: Verschiebungen gestaffelt, Scroll-Parallaxe, Schalter, keine Konsolenfehler. Nicht geprüft: Neigen auf echtem iPhone (Desktop hat keinen Sensor), Flüssigkeit auf dem Gerät

## v0.18 Tiefeneffekt fürs iPhone nachgebessert (2026-12-09)
- Rückmeldung: Effekt funktioniert auf dem iPhone nicht (Upload war korrekt: online 0.17, alle Dateien am richtigen Ort; in Chrome-Handyemulation lief es)
- Mögliche Ursachen behoben: Verschiebung zu schwach (16 → 34 px), Neigen nach App-Neustart ohne neue iOS-Erlaubnis (jetzt beim ersten Tipp erneut angefragt), Bewegung hing an verschachtelten CSS-Variablen (jetzt direkt per JS je Ebene)
- Menü zeigt den Status des Tiefeneffekts, auch wenn iOS „Bewegung reduzieren“ ihn abschaltet
- Offen: Rückmeldung vom echten iPhone, was genau nicht ging

## v0.19 Tiefe mit Zufall, Abgrund-Ausrüstung, Feuer-Monster (2026-12-09)
- Rückmeldung: Tiefe zu vorhersehbar, soll sich zum Grinden lohnen (Material für ultimative Ausrüstung); neues Feuer-Monster für reine Feuer-Rüstung; Begleiter verschmelzen; Waffen zerlegen; Erzmine im Late Game zu schwach (Größe 3, Stufe 4 = 59)
- Erz: Mine 6 → 10 je Modul, Ausbaustufen 4/5 ×3,8/×5,2 (vorher 3,3/4,3; Stufe 3 2,4 → 2,5) → Größe 3 Stufe 4 = 114 (gilt für alle Räume)
- Tiefe: jede Ebene ausgewürfelt (Kampf 56, Elite 16, Horde 8, Schatz 8, Quelle 7, Falle 5; Wächter alle 5); Monster aus dem Band ±, Stärke ±10–15 %; 6 Elite-Eigenschaften; Funde Abgrundsplitter/Leerenherz/Sternenstahl mit Chancen je Ebene und Art; Schatzkammern ×2,5 Beute und Kisten; seltene Funde bleiben bei Niederlage
- Abgrundklinge (⚔️ 170) und Abgrundpanzer (🛡️ 118), Set „abgrund“ (+20 % in der Tiefe), Verbessern ab +4 mit Abgrundsplittern
- Magmawyrm Stufe 12 (Feuer, schwach gegen Eis), Gebiet Glutschlund, Magmaklinge + Magmapanzer (beide Feuer, Set), Auftrag, Porträt, Bosskampf-Muster
- Begleiter: Sterne (★ bis ★★★) durch Verschmelzen, je Stern +40 % Boni und +5 Höchststufe
- Zerlegen: 50 % Rezept- und Verbesserungs-Materialien, 30 % Erz
- 11 neue Erfolge (jetzt 111); 71 Logiktests bestehen (5 Läufe); Version 0.19 (Spielstand bleibt v9)
- Messung: Endgame-Trupp +10 braucht ca. 20 Abstiege (~1 Woche) für das erste Abgrund-Teil; mit +5 kein Sternenstahl (erst ab Ebene 20)
- Im Browser geprüft: Abgrund-Schmiede, ausgewürfelte Ebene, Verschmelzen, Zerlegen, Karte; keine Konsolenfehler
- Offen: Rückmeldung zum Tiefeneffekt auf dem iPhone (Nachricht „handy“ wurde unterbrochen)

## v0.20 Bestien-Ausrüstung (2026-12-09)
- Tiefeneffekt auf dem iPhone bestätigt (funktioniert seit v0.18)
- Ultimative Alpha-Ausrüstung: Bestienfänger (⚔️ 215, alle Werte +2–4) und Bestienhaut (🛡️ 150), je 8 Alpha-Klauen, 2 Bestienherzen, 2 Sternenstahl, 2 Leerenherzen, 30 Tiefenkristalle; Set „alpha“ zusätzlich +20 % Angriff/Schutz; Verbessern ab +4 mit Alpha-Klauen, ab +8 zusätzlich ein Bestienherz
- Wandernde Bestie lässt fallen: 1 Alpha-Klaue (ab Monsterstufe 9: 2), Bestienherz 20 % (ab Stufe 9: 30 %, Wertung S im Bosskampf +15 %)
- Aufwand: mindestens ~8 Bestien je Teil (Bestien kommen alle 16–30 h) → etwa 1–2 Wochen pro Teil, plus Tiefe ab Ebene 20
- 72 Logiktests bestehen (3 Läufe); im Browser Jagd-Reiter, Bestien-Schmiede und Ausrüstungsansicht geprüft; Version 0.20

## v0.21 Training, Elite-Stufen, Eis-Monster, Kampfbalance (2026-12-11)
- Rückmeldung: Auto-Training gewünscht; Frage, ob Training wegen der Raumstufen 4/5 angepasst werden muss; neues Eis-Monster + Elementverteilung prüfen; Bestie nicht mehr besiegbar → Balance; großes Update Jäger-Stufen und Bosse
- Messung vorher: Kämpfe fast nur 100 % oder 0 % (feste Rundengrenze, wenig Streuung); Bestie (Veteran ×1,5 LP) des stärksten Monsters für typischen Endgame-Trupp (Lv40, +5) 0 %
- Training: Grenze je Raumstufe 10/10/10/12/15 (vorher immer 10); Auto-Training je Raum (Ausgelernte tauschen, Untätige/Produktion rücken nach, auch offline); Knopf „Untätige ins Training“
- Jäger bis Stufe 80, Elite ab 51: +1 % Angriff/Schutz/Leben je Stufe (erst 1,5 % getestet – machte ab Lv65 alles trivial)
- Frostbehemoth (Stufe 12, Eis, schwach Feuer) + Gletscherspalter/Polarpanzer; Elemente jetzt je 3× Feuer/Eis/Gift/Donner; Karte verzweigt (Wege folgen der Freischaltung)
- Kampf: Schaden streut 0,72–1,28 statt 0,85–1,15, 12 % kritische Treffer ×1,7 → weichere Chancen
- Bestie: nur noch aus Monstern 1–3 Stufen unter dem stärksten erlegten, Aufschlag 1,3/1,1/1,1 statt 1,5/1,2/1,15
- Messung nachher: Lv40 +5 → Bestien 46–100 %, Magmawyrm★ 80 %; Lv50 +8 → alle Bestien, Stufe-12-Veteranen; Lv65 → Meister Stufe 11; Lv80 +10 → Meister Stufe 12; Tiefe ~19 → ~56 je nach Stärke; Wirtschaft unverändert (Stufe 7 an Tag 30)
- 76 Logiktests bestehen (3 Läufe); im Browser Training, Elite, Karte geprüft; Version 0.21 (Spielstand bleibt v9)

## Entscheidungen
- PWA statt nativer App (kein Mac/Apple-Konto nötig)
- Eigene Namen und Monster, Setting nur an Monsterjagd-Spiele angelehnt (keine geschützten Inhalte)
- Inhalte als Daten in `js/data/`, Logik in `js/systems/` ohne DOM (testbar)
- Räume müssen von Hand geerntet werden; offline füllt sich jeder Raum nur einmal – Ausnahme Garküche (liefert automatisch, sonst verhungert das Dorf offline)
- Service Worker „Netz zuerst“: online immer die neueste Version

## GitHub Pages (Stand 2026-12-05)
- Vorbereitet: `.gitignore` (ohne `.claude/`), `.nojekyll`, Anleitung in README
- Offline-Betrieb lokal geprüft: Service Worker aktiv, Spiel lädt bei gestopptem Server vollständig
- Offen: Git ist nicht installiert → noch kein Repository/Commit; Repository auf GitHub anlegen und Pages aktivieren macht der Nutzer

## Offen / Ideen
- Auf echtem iPhone testen (über WLAN oder GitHub Pages)
- Balancing über längere Spielzeit prüfen (vor allem Stufe 4–8 und Münzen)
- Veteranen-Balance auf echtem Spielstand prüfen (Erfolgschance mit Ausrüstung/Begleitern)
- Nächste Kandidaten: Jäger-Eigenschaften und Legenden, Großprojekte (Dorfwunder), 2,5D-Parallaxe für die Oberfläche
- Neue Ära (Neustart mit Dauerbonus): zurückgestellt, Nutzer entscheidet später, ob sie überhaupt kommt
- Töne auf dem iPhone anhören (Lautstärke, Stummschalter)
- Animationen auf echtem iPhone prüfen (Flüssigkeit, Akku); in der Desktop-Vorschau nur eingeschränkt sichtbar
- Sound und Musik
- Gefährten (Tierbegleiter auf der Jagd), seltene Materialien für Raumausbau nutzen
- Echte Grafiken statt Emoji (zentral über `icon`-Felder austauschbar)
