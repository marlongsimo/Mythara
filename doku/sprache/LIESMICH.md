# Sprache (Deutsch/Englisch) – Anleitung für alle Rollen

Stand: 9.12.2026. Deutsch ist Grundsprache und Rückfall. Fehlt ein englischer Text, erscheint der deutsche.

## Prinzip „Deutsch als Schlüssel“
- Der deutsche Satz ist der Schlüssel. Die englischen Texte stehen in `realtime/shared/sprache/en.ts` (`"deutscher Satz": "English sentence"`).
- **Client**: `t("Satz")` (in `hud.ts` als `ue(...)`, wo `t` schon vergeben ist). **Mit Werten**: `t("Du hast {n} Splitter.", { n: 5 })` – immer ein ganzer Satz mit Platzhaltern, nie Satzteile zusammenkleben.
- **Server**: Chat-Systemmeldungen (`t: "chat", kanal: "system", text: "…"`) werden beim Senden automatisch in die Sprache der Verbindung gesetzt. Mit Zahlen oder Namen: `text: vorlage("Du hast {n} Splitter.", { n })` (aus `shared/sprache`).
- Sprache: je Gerät (`localStorage` „ez_sprache“), Standard Gerätesprache (de → Deutsch, sonst Englisch). Der Browser nennt sie dem Server in der Anmeldung. Wechsel in den Einstellungen lädt das Spiel neu.

## Was du bei neuen Texten tust
1. Den deutschen Satz wie gewohnt schreiben, aber über `t(...)` bzw. als Chat-Text/`vorlage(...)` ausgeben.
2. Den englischen Satz in `en.ts` eintragen. Begriffe aus `doku/sprache/glossar.md` verwenden (Ton: Fantasy, leicht altertümlich, gut verständlich). Keine Begriffe oder Namen aus anderen Spielen.
3. `node test/sprache.test.mjs` laufen lassen (Teil der Server-Tests). Er meldet: fehlenden Eintrag, **verwaisten** Eintrag (der deutsche Satz steht nirgends mehr – etwa weil jemand den deutschen Text geändert hat), verschiedene Platzhalter, leere Texte.
4. Wer einen deutschen Satz ändert, ändert den Schlüssel in `en.ts` mit.
5. Kann ein Text nicht gleich übersetzt werden, steht er mit Begründung in `test/sprache-offen.txt` (eine Zeile je Satz). Die Liste soll schrumpfen.

## Wo die englischen Texte liegen
`realtime/shared/sprache/en.ts` fügt zusammen: `en/ui*.json` (Oberfläche), `en/dat*.json` (Gegenstände, Gegner, Läden …), `en/q*.json` (Quests, Dialoge), `en/s*.json` (Servermeldungen), `en/laufzeit.json` (erst zur Laufzeit zusammengesetzte Texte und Einzelwörter, vom Waisen-Test ausgenommen), `en/neu.json` (**hier tragen andere Rollen neue Sätze ein**). Alle Dateien sind flache Objekte `{"deutscher Satz": "English sentence"}`.
- Zahlen/Namen im Satz: `{1}`, `{2}` (Reihenfolge der `${…}`), in Quests auch `{n:id}` und `{reihe}`. Ein Schlüssel mit Platzhaltern passt auch auf den fertig zusammengesetzten Text.
- Zusammengesetzte Anzeigetexte („Name: Text“, „A · B“, „Karte (K)“) werden an diesen Trennern geteilt und die Teile einzeln übersetzt.
- Mehrzahl immer als ganze Wörter wählen (`n === 1 ? "Ladung" : "Ladungen"`), keine Endungen mit Platzhalter („Ladung{2}“).
- Tests: `cd realtime && node test/sprache.test.mjs`. Fehlende Texte als Liste: `FEHLENDE=/pfad/liste.json node test/sprache.test.mjs`. Browser-Tests laufen mit `LANGUAGE=de` (macht `test/parallel.mjs`).
- Laufende Spieldaten (Gegenstände, Fangstellen …) liest der Sprachtest direkt aus den geladenen Modulen (`test/sprache-laufzeitdaten.mjs`).
- Vorschau-Bilder: `node test/sprache-vorschau.mjs <ordner>` (nach `node build.mjs`; `SPRACHEN=en GERAET=pc`).

## Stand der Übersetzung
Oberfläche, HUD, Heldeneditor, Startbildschirm, Gegenstände, Gegner, Fähigkeiten, Läden, Quests und Dialoge, Servermeldungen. Website (Startseite, Download, Bestenliste, Kontakt), Wiki, Neuigkeiten und Rechtstexte (Impressum, Datenschutz): übersetzt über `seitensprache.js` (Schalter unten rechts; Startseite/Bestenliste/Willkommen laden beim Wechsel neu, weil sie Daten und Zeiten per Skript formatieren). Die englischen Rechtstexte sind eine Lesehilfe; maßgeblich bleibt die deutsche Fassung. Neue Wiki-Texte: in `wiki/vorlagen.mjs`/`bauen.mjs` deutsch schreiben, den englischen Satz in `en/neu.json` ergänzen (der Sprachtest meldet fehlende).
