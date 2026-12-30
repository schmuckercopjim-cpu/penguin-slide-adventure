# Technische Architektur

## Zielkonfiguration
Bestätigtes Zielgerät (30.12.2026): iPad (6. Generation), iPadOS 17.7.11, 32 GB Speicher.
| Bereich | Vorgabe |
|---|---|
| GPU / Bildrate | A10, Ziel 60 Bilder/s; Schärfe startet bei 1,5 × und regelt bis 0,8 × herunter |
| Zeichenlast | ca. 180–400 Tsd. Dreiecke inkl. Schatten, 80–280 Zeichenaufrufe je Bild (gemessen im Browser) |
| Grafikstufen „Auto“ | jede Stufe wird nachgemessen: Schärfe 1,5 → 1,25, dann „leicht“ (ohne Schatten/Relief, weniger Gras, kürzere Sicht), dann Schärfe bis 0,9. Bringt weniger Schärfe unter 7 %, wird sie zurückgenommen. Ergebnis wird gespeichert |
| Schatten | eine Karte 1024 × 1024, nur rund um den Pinguin |
| Speicher | immer nur eine Welt geladen; keine großen Texturen (256er-Kacheln) |
| Download | ca. 3 MB, danach offline |
| Format | Querformat bevorzugt, Hochformat funktioniert |

## Entscheidungen
* **JavaScript-Module ohne Build statt TypeScript + Vite.** Gewünscht war der gleiche Aufbau wie bei Snake Adventure: Dateien liegen direkt im Repository, GitHub Pages liefert sie aus. Ein Umstieg auf TypeScript bleibt möglich, die Module sind sauber getrennt.
* **Streckenkoordinaten (s, x, h).** Physik, Kollision und Leveldaten rechnen auf einer „geraden“ Bahn. `Track.pos()` biegt sie in die Welt: Kurven, Gefälle und Röhren. Deshalb funktioniert die Wandfahrt im Tunnel mit derselben Physik.
* **Spiellogik ohne Grafik** (`sim.js`): läuft auch in Node, ein Testfahrer fährt jedes Level automatisch ab.
* **Fester Rechenschritt 1/120 s:** bei 36 m/s 0,3 m Weg je Schritt, kleiner als jeder Kollisionskörper – es wird nichts übersprungen.
* **Prozedurale Modelle:** Distanzfelder werden beim Laden in Gitternetze verwandelt; Fellmuster entstehen im Shader. Kein Fremdmaterial.
* **localStorage mit Sicherungskopie** statt IndexedDB: der Spielstand ist winzig.
* **Checkpoints:** Nach dem Game Over darf man ab dem letzten Checkpoint weiter (Bonus „Ohne Zusammenstoß“ entfällt).
* **Streckenrand:** Die Böschung schiebt sanft zurück und beendet die Fahrt nicht (fair für Kinder).

* **Himmel wird einmal in ein Bild gerechnet,** der Boden bekommt keine Spiegelungs- und Lampenberechnung mehr: Beides war auf dem iPad 6 der größte Bremser.
* **Tiere:** Außen-Gruppe steht auf der Strecke, Innen-Gruppe wird animiert. Beides am selben Objekt ließ gespiegelte Tiere im Boden verschwinden (Fehler in 0.1.0).

## Ein neues Level bauen
Datei nach dem Muster `js/levels/safari1.js` anlegen, in `js/levels/index.js` eintragen, in `js/config.js` `ready: true` setzen, in `sw.js` ergänzen, `npm test`.
