# Entwicklungstagebuch

## 30.12.2026 – Version 0.2.0
* **Fehler behoben: unsichtbare Hindernisse.** Von rechts kommende Zebras und Giraffen wurden kopfüber in den Boden gezeichnet; außerdem reichte die Trefferzone der Giraffe 1,7 m über den Kopf hinaus. Neuer Test `tests/visible.mjs` vergleicht jede Trefferzone mit dem sichtbaren Modell.
* Drei Schwierigkeitsgrade mit 3, 2 und 1 Leben, Rekorde je Stufe.
* Offline-Status im Menü und in den Einstellungen, Bitte um dauerhaften Speicher.
* Messung auf dem iPad 6 (Foto, 0.1.0): 34 Bilder/s im Menü bei Schärfe 0,80. Danach Grafik entlastet; im Software-Vergleich 20–25 % weniger Rechenzeit je Bild. Ergebnis auf dem iPad noch offen.

## 30.12.2026 – Version 0.1.0
* Bestandsaufnahme: Vorgaben aus Snake Adventure und Pfoten-Patrouille übernommen (iPad 6, GitHub Pages, Offline-App, three.js r187 von dort).
* Vorbild im Spielgefühl ist das Genre von „Sled Surfers“; Figur, Strecken, Modelle, Musik und Namen sind eigene Entwicklungen.
* Pinguin, Rodelteller, Fahrphysik, Touch, Kamera, Safari Level 1 (1680 m, 2 Schluchten, Tunnel, Elefanten, Zebras, Giraffen), Menüs, Speichern, Ton, Offline-Speicher.

### Behobene Fehler
* Giraffen hatten Zebrastreifen (gemeinsamer Shader-Speicher).
* Münzen verbrauchten über 500 Tsd. Dreiecke – jetzt werden nur sichtbare gezeichnet.
* Elefanten und Dornenbüsche kamen zu früh oder zu spät auf die Bahn.

### Bekannte Grenzen
* Bildrate von 0.2.0 auf dem iPad noch nicht gemessen; Wärme, Gestengefühl und Klang ohne Rückmeldung.
* 14 Level fehlen; Vorschaubilder der übrigen Welten sind nur Farbflächen mit Symbol.
* Der Speicher von Safari kann vom System geleert werden; einen Export des Spielstands gibt es noch nicht.
