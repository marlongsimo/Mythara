# Einen früheren Inhaltsstand wiederherstellen

Der manuelle Workflow **Godot Inhalte prüfen, erweitern oder zurücksetzen** stellt jeweils eine Plattform um. Er ändert ausschließlich `godot/<plattform>/aktuell.json`. App-Code, Spielstände und Server bleiben unverändert. Prüfe deshalb zuerst, ob der Zielstand zum laufenden Server und den installierten App-Builds passt.

1. Ermittle die vollständige Zielversion aus einem früheren erfolgreichen und freigegebenen Veröffentlichungslauf für diese Plattform. Verwende nur unveränderte Versionsordner. R2 speichert kein gesondertes Freigaberegister. Die Prüfung der ursprünglichen Freigabe erfolgt anhand des Laufprotokolls.
2. Wähle in GitHub Actions den Workflow und den Branch `feature/realtime-engine`. Wähle die Plattform und trage die frühere Version in `ziel` ein. Lass `freigabe` leer. Der Trockenlauf liest die Pakete aus R2 und schreibt nichts. Der Workflow muss auch im Standardbranch vorhanden sein, damit GitHub ihn manuell anbietet.
3. Vergleiche Plattform, bisherigen Stand, Ziel, Paketanzahl, Build-Grenzen und Pflichtstatus im Protokoll mit dem freigegebenen Stand. Starte denselben Workflow bei passendem Ergebnis erneut und trage den ausgegebenen Prüfwert in `freigabe` ein.
4. Prüfe nach erfolgreichem Wechsel mit einem kompatiblen Testgerät die Version in der App-Diagnose und starte die App vollständig neu. Godot kann bereits eingehängte Dateien erst beim Neustart entfernen. Wiederhole die Prüfung bei jedem weiteren Zielgerätetyp.

Die Prüfung liest alle Zielpakete und kontrolliert Dateinamen, Größen, SHA-256, Godot-Version, Manifestformat und verbotene Einträge. Versionsordner müssen unveränderlich bleiben. Der Prüfwert bindet die Freigabe an Plattform, Zeiger-ETag und Zielmanifest. Ein konkurrierender Upload führt durch das bedingte Schreiben mit `If-Match` zum Abbruch. Bei geänderten Daten erneut trocken prüfen. Bei fehlender Unterstützung für bedingte Schreibvorgänge abbrechen und die CLI bzw. den Speicherdienst prüfen.

Der Zeiger enthält ausschließlich `manifest_v2` als Manifestverweis und markiert die Rückkehr mit `rollback: true`. Alte Apps ohne Unterstützung für `manifest_v2` behalten ihren letzten Stand. Die Build-Grenzen des Zielmanifests gelten weiterhin. Die nächste reguläre Veröffentlichung kann den Zeiger erneut wechseln.

## Lokal prüfen

`python3 godot/ci/inhalte_rollback_test.py` simuliert den Speicher mit echten PCK-Dateien ohne Netzwerk oder Zugangsdaten. Die Tests benötigen Python ab 3.11. Für den Workflow gelten die R2-Zugangsdaten des Inhaltsworkflows und die AWS CLI mit Unterstützung für `s3api put-object --if-match`.

Mit der Voreinstellung `ziel = aktuell` und leerer Freigabe prüft der Lauf den
aktuellen Zeiger, das Manifest und alle referenzierten Pakete ausschließlich lesend.
Ein geänderter Zeiger während der Prüfung bricht den Lauf ab. Für ein Zurücksetzen
stattdessen die konkrete frühere Version verwenden.

Ein bereits aktives Paket lässt sich erst beim Neustart entfernen. Die neue App zeigt
dann nach erfolgreichem Download einen Neustarthinweis. Auf dem Gerät gilt die
gespeicherte Rückkehr nur für die damalige App-Buildnummer und Basisversion.
Ein weiterhin aktiver Rollback-Zeiger kann beim nächsten Online-Abruf auch an andere
kompatible Builds ausgeliefert werden. Daher vor der Freigabe die Build-Grenzen prüfen.
