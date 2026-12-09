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

## Stand der Übersetzung
Gerüst, Einstellungen, einige Chat-Meldungen. Folgen: Oberfläche/Hilfe, Gegenstände/Gegner, Dialoge, Quests (Reihenfolge laut Auftrag).
