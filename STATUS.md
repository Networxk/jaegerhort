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

## Entscheidungen
- PWA statt nativer App (kein Mac/Apple-Konto nötig)
- Eigene Namen und Monster, Setting nur an Monsterjagd-Spiele angelehnt (keine geschützten Inhalte)
- Inhalte als Daten in `js/data/`, Logik in `js/systems/` ohne DOM (testbar)
- Räume müssen von Hand geerntet werden; offline füllt sich jeder Raum nur einmal
- Service Worker „Netz zuerst“: online immer die neueste Version

## GitHub Pages (Stand 2026-12-05)
- Vorbereitet: `.gitignore` (ohne `.claude/`), `.nojekyll`, Anleitung in README
- Offline-Betrieb lokal geprüft: Service Worker aktiv, Spiel lädt bei gestopptem Server vollständig
- Offen: Git ist nicht installiert → noch kein Repository/Commit; Repository auf GitHub anlegen und Pages aktivieren macht der Nutzer

## Offen / Ideen
- Auf echtem iPhone testen (über WLAN oder GitHub Pages)
- Balancing über längere Spielzeit prüfen (vor allem Stufe 4–8 und Münzen)
- Sound und Musik
- Gefährten (Tierbegleiter auf der Jagd), seltene Materialien für Raumausbau nutzen
- Echte Grafiken statt Emoji (zentral über `icon`-Felder austauschbar)
