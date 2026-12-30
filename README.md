# 🐧 PENGUIN SLIDE ADVENTURE

Ein eigenes, werbefreies 3D-Rodelspiel für das iPad – ohne Tracking, ohne In-App-Käufe, ohne Registrierung, offline spielbar.

**Stand: Version 0.1.0 – Safari Level 1 ist vollständig spielbar.** Die übrigen 14 Level sind im Menü ehrlich als „In Arbeit“ markiert.

## Als App installieren (iPad)
Voraussetzung: Das Projekt ist über GitHub Pages veröffentlicht (siehe unten).
1. Adresse in **Safari** öffnen → **Teilen** → **Zum Home-Bildschirm**.
2. Über das Pinguin-Symbol starten: Vollbild, auch im Flugmodus.

Updates werden im Hintergrund geladen; im Hauptmenü erscheint dann „Neue Version installieren“.

## Steuerung
| | iPad | Tastatur |
|---|---|---|
| Lenken | Finger ziehen (je weiter, desto stärker) | ← → / A D |
| Springen | nach oben wischen | ↑ / W / Leertaste |
| Ducken | nach unten wischen | ↓ / S |
| Pause | Knopf oben rechts | P / Esc |

Unter SETTINGS lassen sich stattdessen große Steuerflächen einschalten („Tasten“).

## iPad-Kompatibilität
Ausgelegt auf das **iPad 6** (A10, 2 GB RAM, 2048 × 1536, 60 Hz) wie Snake Adventure und Pfoten-Patrouille. Benötigt Safari mit WebGL 2 (iPadOS 15 oder neuer). Neuere iPads laufen ebenso. Die Grafik-Einstellung „Auto“ senkt zuerst die Schärfe und dann Schatten/Gras, falls das Gerät nicht nachkommt.
**Auf einem echten iPad noch nicht getestet** – siehe TEST_REPORT.md.

## Entwicklung
Kein Build-Schritt, keine Installation: HTML, CSS und JavaScript-Module, three.js liegt im Ordner.
```
python3 -m http.server 8080      # dann http://localhost:8080 öffnen
npm test                         # Physik- und Level-Tests (Node 20+)
node tests/browser.mjs <Pfad zu playwright/index.mjs> http://localhost:8080/
```

## Veröffentlichen (GitHub Pages)
Repository → Settings → Pages → Source „Deploy from a branch“ → `main` / `(root)`.
Bei jeder Änderung `VERSION` in `js/config.js` **und** `sw.js` erhöhen, neue Dateien in `sw.js` eintragen.

## Projektstruktur
```
index.html, manifest.webmanifest, sw.js   Startseite, App-Angaben, Offline-Speicher
css/style.css                             Menüs und Anzeige
js/main.js                                Ablauf, Menüs, Ergebnis
js/config.js                              Version, Physikwerte, Welten- und Levelliste
js/audio.js · js/storage.js               Musik/Geräusche · Spielstand
js/levels/                                Leveldaten (reine Daten)
js/world/track.js · env.js                Streckengeometrie · Gelände, Himmel, Tunnel, Bewuchs
js/models/                                Pinguin, Tiere, Requisiten (prozedural)
js/game/sim.js · colliders.js             Spielregeln, Physik, Kollision (ohne Grafik)
js/game/stage.js · fx.js · input.js       Darstellung, Kamera, Licht · Partikel · Touch
js/three/                                 three.js r187 (MIT)
tests/ · tools/                           Tests · Bilderzeugung, Entwicklungsansicht
```

## Lizenzen
three.js © three.js authors, MIT (`js/three/LICENSE.txt`). Figur, Tiere, Welt, Musik und Geräusche sind eigens für dieses Spiel im Code erzeugt.
