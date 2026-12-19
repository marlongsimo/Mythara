# Riftmere · Inhalte aktualisieren

## Erste Auslieferung

Die neuen Leser für gestaffelte Freigaben, Lernwege, Clipübergänge und Effekte kommen
gemeinsam in eine App-Version für iOS, Android, Windows und macOS. Vorher die
Gerätetests mit vollständigem Datenbau durchführen. Die serverseitigen Regeln brauchen
einen Server-Deploy. Kein automatischer Upload aus der Werkstatt.

## Spätere Änderungen

| Beispiel | Wo ändern | Auslieferung und Grenze |
|---|---|---|
| Angriffsfolge eines Gegners | `realtime/shared/gegnerki.json` | Server, bei neuen Clips auch Modellpaket. Reichweite und Ausholen bleiben beim Grundangriff. |
| Heilung und Brand kombinieren | `spezialangriffe.json` in `rezepte`, Feld `effekte` | Server. Beispiel in `realtime/test/kampfphasen.test.mjs`. Für klassische Helden gibt es `beiEinsatz` in `faehigkeiten.json`. |
| Waffe anlegen | `gegenstaende_archetypen.json`, `gegenstaende_neu.json`, `gegenstaende_angebote.json`, `angriffsclips.json` | Server und geänderte Datenpakete. Waffentypen und Skelett der Vorlage bleiben maßgeblich. |
| Waffeneffekt am Kontakt | `godot/netz/kampfbild.json`, `godot/netz/effekte.json` | Clientdatenpaket. Unter `clips.held.stich` etwa `{"blende":0.08,"kontakt":0.4,"effekt":"funken"}` verwenden. Das Rezept `clip.funken` legt Teile fest. Mit `"bei":"ende"` spielt der Teil zum berechneten Kontaktzeitpunkt. Für Mitspieler und Gegner eigene Rollen konfigurieren. |
| Lager, Reiseziel und Questobjekt | `realtime/shared/welt_zusatz.json` | Server und geänderte Datenpakete. Ziele erfordern Questabschluss. Das Beispiel in `realtime/test/welt-zusatz.test.mjs` nutzt begehbare Orte bestehender Regionen. |
| Neue Quest samt eigenen Figuren | `quest_zusatz.json` und `quest_stand.json` | Server, geänderte Daten und Modelle. Bei bestehenden Quests die gespeicherte Schrittfolge beachten. |
| Tages- und Saisonaufgaben | Spielschalterdatei des Servers, Vorlage `realtime/server/spielschalter.beispiel.json` | Nach der Serverumstellung im laufenden Betrieb. Tagesgrenze UTC, bis zu drei Tages- und drei Saisonplätze. Slots innerhalb einer Periode nicht umwidmen. Bei vollem Inventar mit `/aufgaben` noch in der Periode erneut abholen. Kein verteilter Schreibschutz für mehrere gleichzeitige Weltserver desselben Kontos. |
| Tutorial und Menü | `godot/netz/lernwege.json` | Clientdatenpaket. Einstellungen → Hilfe → Spiel lernen. Bis 24 Seiten und 24 Kurse mit jeweils maximal 32 Schritten. Fortschritt lokal je Konto, Figur und Kursrevision. Nur zugelassene Fenster und Aktionen. |

### Eine Waffe im Editor anlegen

1. `godot/werkstatt/inhalte.html` lokal öffnen und den Abschnitt für eine neue Waffe aufklappen.
2. Aus `realtime/shared` gemeinsam `gegenstaende_neu.json`, `gegenstaende_angebote.json` und `angriffsclips.json` wählen. Für die neu erzeugte ID einen freien Namen verwenden. Die Vorlage muss zu den verfügbaren Modellen passen.
3. Stärke, Namen, Beschreibung, Laden, Preis und eine kommagetrennte Folge bereits verfügbarer Clips eintragen. Entwurf prüfen und den Patch speichern.
4. Im Projektstamm mit `git apply --check datei.patch` prüfen, anschließend mit `git apply datei.patch` lokal anwenden. Alle drei Tabellen gemeinsam prüfen. Die Werkstatt prüft Eingabeform und Konflikte in den ausgewählten Tabellen. Das Projekt prüft den Grundbestand und den Laden beim Laden der Daten.
5. Mit `bash godot/ci/daten_frisch.sh` neu erzeugen. Bei Meldung veralteter Daten den Diff kontrollieren und nur beabsichtigte Änderungen übernehmen. Die Modelle beider Geschlechter, Mobilvarianten und die Darstellung für andere Spieler prüfen. Erst die Pakete, dann die neue Auswahl auf dem Server aktivieren.

### Gestaffelte Freigabe

Der Workflow **Godot Inhalte** erzeugt je Plattform ein Paketset. `hochladen = nein` erzeugt
nur Artefakte. Die Prozentzahl allein aktiviert keinen Upload. Bei einer Teilfreigabe
von 0 bis 99 erhält ausschließlich die neue App einen gültigen Verweis über
`manifest_v3`. Einmal lokal ausgeloste Gruppen 0 bis 99 bleiben bis zum Löschen der
App-Daten erhalten. Es wird keine Geräte-ID übertragen. Bei 10 Prozent nehmen
Gruppen 0 bis 9 teil. Die tatsächliche Spielerzahl kann abweichen. Andere Installationen
verbleiben auf ihrem bisherigen Stand. Die App-Versionen müssen auch bei 100 Prozent
die Daten verstehen. Dafür die Build-Grenzen je Plattform setzen.

Für einen bereits veröffentlichten Teilstand im Workflow **Godot Inhalte prüfen,
erweitern oder zurücksetzen** unter `ziel` die exakte aktuelle Version eintragen und
`erhoehen` auf den gewünschten höheren Prozentsatz setzen. Zunächst ohne Freigabe
prüfen. Nach Prüfung denselben Lauf mit dem ausgegebenen Prüfwert starten. Es
ändert sich nur der Zeiger, ohne erneuten Export. Zum Rückbau `erhoehen` leer lassen
und [ROLLBACK.md](ROLLBACK.md) beachten. Alte Clients ohne Rollback-Unterstützung
brauchen gegebenenfalls eine neue reguläre Veröffentlichung.

[ROLLOUT.md](ROLLOUT.md) erläutert den davon getrennten lokalen Test mit einem
Staging-Verzeichnis, Messwerten und automatischem Rückfall bei einem Prüflauf.
Keine produktive Telemetrie oder automatische Umschaltung des R2-Speichers.

### Zielwert messen

Eine Zeile pro tatsächlich ausgelieferter fachlicher Änderung in einer Kopie von
`godot/ci/buildquote.csv.example` pflegen. Stabile Vorgangs-ID und Freigabeprotokoll angeben.
Jede betroffene Plattform mit `app`, `paket` oder `server` kennzeichnen, unbetroffene
mit `-`. Bei mehreren Wegen hat `app` Vorrang, danach `paket`. Auch Fehlerkorrekturen,
neue Mechaniken und Engine-Updates mitzählen. Keine Aufteilung nach Dateizahl,
Testfällen oder Anzahl der Rollout-Stufen. Mit `python3 godot/ci/buildquote.py protokoll.csv`
den Anteil auswerten. Nur Änderungen, die auf allen betroffenen Plattformen ohne
App-Build auskamen, zählen zum Ziel. Ein Testlauf liefert keine Produktionsquote.
