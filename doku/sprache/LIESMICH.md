# Englisch im Spiel – Anleitung für alle Rollen

Stand: 9.12.2026. Deutsch ist Grundsprache und Rückfall: fehlt ein englischer Satz, erscheint der deutsche. Der Spielablauf ist in beiden Sprachen gleich.

## Was du bei neuen deutschen Texten tust (Regel A)
1. **Deutschen Satz wie gewohnt schreiben** – im Quelltext, in Quests, Spieldaten, Wiki-Vorlagen, HTML-Seiten. Nichts weiter am Code ändern.
2. **Englische Fassung gleich mit eintragen**: in `realtime/shared/sprache/en/neu.json`, ein Eintrag je Satz:
   `"Der deutsche Satz genau so.": "The English sentence."`
   (Eine Zeile je Satz, am Ende kein Komma nach dem letzten Eintrag.)
3. **Prüfen**: `cd realtime && node test/sprache.test.mjs`
4. **Deutschen Satz geändert?** Dann den Schlüssel in der `en/*.json` mit ändern (Suche nach dem alten Satz), sonst fällt er still auf Deutsch zurück.

## Schreibregeln
- **Platzhalter**: Zahlen/Namen als `{1}`, `{2}` (Reihenfolge der `${…}` im Satz), in Quests `{n:id}` und `{reihe}`. Beide Seiten brauchen **dieselben** Platzhalter.
- **Ganze Sätze**, keine zusammengeklebten Satzteile und keine Mehrzahl-Endungen mit Platzhalter. Mehrzahl als ganze Wörter wählen: `n === 1 ? "Ladung" : "Ladungen"`.
- **Ton**: Fantasy, leicht altertümlich, gut verständlich; amerikanisches Englisch (color, armor, gray).
- **Begriffe**: `doku/sprache/glossar.md` (z. B. Splitterstein → Shardstone). Keine Begriffe oder Namen aus anderen Spielen. Siedlungsnamen bleiben deutsch.

## Was der Test sagt
- **Warnung** (blockiert nichts): englischer Eintrag fehlt oder ist verwaist (der deutsche Satz steht nirgends mehr). Der **Nachtlauf um 03:17** übersetzt und vereinheitlicht das und stellt einen kleinen PR. Trag den Satz trotzdem gleich ein (Regel A).
- **Rot** (bricht ab): falsche Platzhalter oder leerer englischer Text. Das muss repariert werden.

## Technik in Kürze
- `realtime/shared/sprache/en.ts` fügt `en/*.json` zusammen: `ui*` Oberfläche, `dat*`/`lz*` Spieldaten, `q*` Quests und Dialoge, `s*` Servermeldungen, `web*` Website/Wiki/Rechtstexte, `laufzeit.json` (erst zur Laufzeit zusammengesetzte Texte und Einzelwörter, vom Waisen-Test ausgenommen), **`neu.json` (hier tragen alle neue Sätze ein)**.
- Deutsch ist der Schlüssel. Schlüssel mit Platzhaltern passen auch auf den fertig zusammengesetzten Text. Zusammengesetzte Anzeigen („Name: Text“, „A · B“, „Karte (K)“) werden an diesen Trennern geteilt.
- Sprache: Wahl auf dem Startbildschirm und oben in Website/Wiki (DE | EN), je Gerät gespeichert, Standard Gerätesprache. Im Spiel gibt es keinen Wechsel; Client und Server bekommen die Sprache beim Verbinden.
- Browser-Tests laufen mit `LANGUAGE=de` (macht `test/parallel.mjs`; bei direktem `node test/x.mjs` selbst davorsetzen).
- Hilfen: `FEHLENDE=/pfad/liste.json node test/sprache.test.mjs` schreibt die fehlenden Texte; `WARNUNGEN=/pfad.json` die Warnungen. Vorschaubilder: `node test/sprache-vorschau.mjs <ordner>` (nach `node build.mjs`).

## Stand
Übersetzt: Oberfläche, HUD, Heldeneditor, Startbildschirm, Gegenstände, Gegner, Fähigkeiten, Läden, Quests und Dialoge, Servermeldungen, Website (Startseite, Download, Bestenliste, Kontakt), Wiki, Neuigkeiten, Impressum und Datenschutz.
Die englischen Rechtstexte sind eine Lesehilfe (Hinweis „The German version prevails.“ steht oben auf der Seite); maßgeblich bleibt Deutsch.
