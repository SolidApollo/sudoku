# Sudoku

Werbefreie Sudoku-App für Mama und Oma. Läuft im Browser und lässt sich auf den Homebildschirm legen (funktioniert danach auch offline).

Alles steckt in `index.html`, `sw.js` sorgt für den Offline-Betrieb. Nach Änderungen an der App die Versionsnummer `CACHE` in `sw.js` hochzählen.

## Rätsel und Stufen

`puzzles.js` enthält 300 geprüfte Rätsel je Stufe (Leicht, Mittel, Schwer, Experte, Meister, Extrem). Jedes hat genau eine Lösung und ist ohne Raten lösbar; das prüft `tools/core.js`, ein Löser, der wie ein Mensch vorgeht (Singles bis XY-Ketten). Die App mischt jedes Rätsel beim Start zufällig (Ziffern tauschen, Zeilen/Spalten verschieben), sodass es immer neu aussieht.

Stufen: Leicht/Mittel nur Singles, Schwer braucht Paare/Locked Candidates, Experte Tripel/X-Wing, Meister XY-Wing/Swordfish, Extrem Coloring/XY-Ketten. Freischalten: je 5 gelöste Spiele der Stufe davor. Pro Rätsel gibt es höchstens 3 Tipps. 7 × aufs Logo tippen schaltet zum Testen alles frei.

Neu erzeugen: `node tools/gen.js hard 150 /tmp/h1.json` (mehrfach parallel), `node tools/gen.js easy 40 /tmp/e.json`, dann `node tools/build.js puzzles.js`.
