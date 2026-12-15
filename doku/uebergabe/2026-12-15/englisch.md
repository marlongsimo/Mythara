# Übergabe Englisch (15.12.2026)

**Stand:** Englisch ist live (PR #343, 10.12.; Nachlesen #360, #380). Etwa 8.750 englische Einträge. Deutsch ist Grundsprache und Rückfall. Anleitung für alle Rollen: `doku/sprache/LIESMICH.md`, Begriffe: `doku/sprache/glossar.md`.

## Wo was liegt
- `realtime/shared/sprache/`: `index.ts` (`t()`, Muster, Zerlegung), `en.ts` fügt `en/*.json` zusammen. Deutscher Satz = Schlüssel.
- `en/`: `ui*` Oberfläche · `dat*`/`lz*` Spieldaten · `q*` Quests/Dialoge · `s*` Servermeldungen · `web*` Website/Wiki/Rechtstexte · `laufzeit.json` (erst zur Laufzeit zusammengesetzt, Einzelwörter; vom Waisen-Test ausgenommen) · **`neu.json` (hier tragen alle Rollen neue Sätze ein)**.
- Umsetzung: Client `client/src/domsprache.ts` (DOM + Phaser-Text), `seitensprache.ts` (Schalter DE | EN auf Anmelden/Willkommen/Website/Wiki), Gespräche in `dialog.ts`; Server übersetzt Chat je Verbindung (`welt.ts`). Sprache je Gerät: `ez_sprache`.
- Tests: `realtime/test/sprache.test.mjs` (Quelltext, HTML, Wiki, JSON, geladene Spieldaten), `sprache-startseiten-ui.test.mjs`. **Fehlende/verwaiste Einträge = nur Warnung**, rot nur bei falschen Platzhaltern/leerem Text. Tests laufen mit `LANGUAGE=de` (macht `parallel.mjs`).
- Hilfen: `FEHLENDE=/pfad.json` bzw. `WARNUNGEN=/pfad.json node test/sprache.test.mjs`; Vorschau: `node test/sprache-vorschau.mjs <ordner>`.

## Glossar-Kern
Amerikanisches Englisch. Siedlungsnamen bleiben deutsch (Graufurt, Grauwacht, Rabenmoor …). Splitterstein Shardstone · Splitter Shards · Bindestein Bindstone · Wegstein Waystone · Seelensplitter Soul Shards · Gruppe Party · Konto Account · Lebenspunkte Health · Jagdauftrag Hunt Contract · Holzkunst/Schneiderei Woodcraft/Tailoring (Schneidertisch Tailor's Table). Kampfstile Precise/Even/Fierce/Swift/Ranged/Guarded. Keine Begriffe aus anderen Spielen.

## Nachtlauf (03:17 Berlin, geplante Aufgabe, zielt auf diese Sitzung)
Zweig `claude/englisch-nacht` von `feature/realtime-engine`, Sprachtest mit `WARNUNGEN=`/`FEHLENDE=` laufen lassen, Fehlendes in `neu.json` übersetzen, Verwaistes bereinigen, Sprachtest + tsc, dann kleiner PR „Englisch nachts <Datum>“ und Kurzmeldung an die Leitstelle. Ist nichts zu tun: keine Meldung. Vorab übersetzte Einträge für unveröffentlichte Etappen stehen bis zum Merge als „verwaist“-Warnung – nicht löschen. Nach einer Textänderung im Deutschen den Schlüssel in `en/*.json` mitändern.

## Offen
- **Godot-Texte** (App/Client): kommen nicht über `shared/sprache`; Quelle und Schlüssel-Format mit der Integration klären, englische Einträge dann in dieselben JSON-Dateien oder eine eigene Tabelle.
- **Lore v2** (neue Namen/Begriffe): Glossar ergänzen, Quests/Dialoge nachziehen; Namen aus Lore v2 gegen „keine Fremdbegriffe“ prüfen.
- Rechtstexte englisch nur als Lesehilfe (Hinweis „The German version prevails.“), juristisch nicht geprüft.
- Stichproben im Spiel auf Englisch: Einzelwörter ohne typische deutsche Wörter werden vom Test nicht immer erkannt (zuletzt „Weiter“, „Du“).
