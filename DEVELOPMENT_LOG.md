# Entwicklungstagebuch

## 31.12.2026 – Version 0.5.0
* Freischaltung nur noch mit allen 3 Sternen des vorherigen Levels, getrennt je Schwierigkeitsstufe. Auswahl der Stufe oben in Welt- und Level-Auswahl.
* Sterne sind jetzt Pflicht: an freie Stellen gerückt (nicht in Flugbahnen, nicht direkt an Hindernissen) und etwas großzügiger einzusammeln.
* Alte Spielstände: vorhandene Sterne werden der leichtesten gespielten Stufe gutgeschrieben.

## 30.12.2026 – Version 0.4.0
* 14 neue Level in fünf Welten, Baukasten für Strecken, neue Hindernisse, Musik je Welt, Vorschaubilder aus dem Spiel.
* Behoben: Endlosschleife im Hauptmenü (Zuschauer auf endloser Menüstrecke), Speicher wird beim Weltwechsel freigegeben, Schanzen mit genug Auslauf, Rollfelsen bleiben nach 28 m liegen, passierte Hindernisse verdecken die Kamera nicht mehr.
* „Goldrausch“ gibt es ab 80 % der Münzen (vorher 90 %).

## 30.12.2026 – Version 0.3.0
* Messung auf dem iPad 6 (Fotos, 0.2.0): 44–47 Bilder/s während der Fahrt bei Schärfe 0,80, Rechnen 2,7–3,0 ms. Gebremst wird also beim Zeichnen, nicht beim Rechnen.
* Weniger Eckpunkte (gemeinsame Punkte in Gras, Bäumen, Münzen), sparsamerer Himmel und Wind, kürzere Sicht in der leichten Stufe. Software-Vergleich der leichten Stufe: rund 28 % weniger Zeit je Bild.
* Automatik prüft jede Stufe und merkt sich das Ergebnis.
* SETTINGS → „Grafik-Test“: misst auf dem Gerät, welcher Bildteil wie viel kostet.
* Blauer Streifen am unteren Rand der installierten App: Höhe wird jetzt aus der Bildschirmgröße bestimmt (im Browser nachgestellt, auf dem iPad noch zu bestätigen).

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
* Schwierigkeit der neuen Level ist nur mit dem Testfahrer geprüft, noch nicht von Menschen gespielt.
* Der Speicher von Safari kann vom System geleert werden; einen Export des Spielstands gibt es noch nicht.
