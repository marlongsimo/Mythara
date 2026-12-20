# Riftmere · Übergabe

Basis ist `feature/realtime-engine` bei `0820a251`. Die sechs Rollen haben sechs Ausbaustufen für die Umstellung
auf konfigurierbare Inhalte und kontrollierte Updates lokal umgesetzt.

| Bereich | Verantwortlich | Stand |
|---|---|---|
| Kampfwerte | kampf | Kampfformeln, 52 Bossangriffe und Darstellung |
| Berufe | fortschritt | 45 Sammelarten, 91 feste Rezeptwerte und Grundwerte für weitere Rezepte |
| Quests | welt | 59 Questdefinitionen mit 377 Schritten |
| Handel | server | Sechs Schalter, Auftragswert und zeitgesteuerte Systemmeldungen |
| Inhaltsupdates | client und qa | HUD, Klangregeln, App-Grenzen, Cache und Paketbau lokal geprüft |
| Integration | Leitung | Weltansicht, Sammelstellenabgleich, Updateplan und gemeinsamer CI-Build |

## Vor einer Freigabe

Inhalte in der Vorschau mit den tatsächlich installierten Builds je Plattform prüfen.
Kein Upload und kein Deployment erfolgt. Die Laufnummern der Plattformen sind unabhängig.
Der zusätzliche Test handwerkteilung meldet auch am Ausgangsstand 16 Felder Abstand
zwischen Werkbank und Schneidertisch im Osthof. Platzierung separat mit der Weltplanung abgleichen.

## Angriffsanimationen

Die dritte Ausbaustufe ergänzt Clipfolgen, Zufallsauswahl, Bossphasen und visuelles Timing.
Die Tabellen sind zunächst leer. Bei neuen Zuordnungen beide Heldenmodelle und die
Mobilvarianten prüfen. Anleitung in `godot/ci/INHALTE.md`. Keine produktiven Modelle geändert.

## Vierte Ausbaustufe

Kampf und Fortschritt haben Gegnerprofile, Fähigkeiten, Spezialangriffe und ein
Gegenstandsregister ergänzt. Welt hat 59 Questabläufe mit geschützten Schrittfolgen
ausgelagert. Server und Client unterstützen zeitlich begrenzte Boni, mehrseitige
Fenster und Hilfe. QA und Leitung haben Paketvergleich, Linux-Vorschau, lokale
Inhaltswerkstatt und Rollback mit Wiederanlauf ergänzt. Anleitung und Beispieldaten
in `godot/ci/INHALTE.md` und `godot/ci/ROLLBACK.md`.

Vor Freigabe vollständige Modelle und Ton erzeugen, die echte Paketablage samt
bedingtem Schreiben in einer Testumgebung und alle vier Plattformen prüfen.
Kein automatischer Upload. Keine Migration von Spielständen vorgenommen.

## Fünfte Ausbaustufe

Kampfphasen und Effekte, Waffenarchetypen und Angebote, Weltzusätze, Zeitaufgaben,
Lernmenüs und gestaffelte Freigaben sind lokal integriert. Beispiele, Grenzen und
Auslieferungswege stehen in `godot/ci/STUFE5.md`. Keine Produktivfreigabe und
keine gemessene 98-Prozent-Quote. Die nächste App-Version bündelt die neuen
Freigabe-, Clip- und Menüfunktionen. Vor dem Ausrollen alle vier Geräteklassen,
echte R2-Zugriffe und alte Clients mit den endgültigen Build-Grenzen prüfen.

## Sechste Ausbaustufe

Gemeinsame Verwaltung für 24 Tabellen mit serverseitiger Prüfung und Patch-Export.
Freiwillige Update-Meldungen und bestätigte Betriebsdaten haben getrennte Rechte.
Die Wache darf nur mit einem vorab genehmigten Ziel und unabhängig bestätigten Daten
auf R2 zurücksetzen. Dienste, Geräteabnahme und Messung in `godot/ci/STUFE6.md`.
Bisher ausschließlich lokal getestet. Keine Übernahme in die Produktion, keine gemessene Quote.

## Abnahme auf codex/riftmere-stufen-1-6

Alle sechs Rollen haben den Stand geprüft. Der geprüfte Paketstand ist
`4daf997db8241906b8695dddf24468c514f3addc`. Der Entwicklungszweig blieb unverändert.

- Server und Welt bestanden 273 Einträge der Testliste (266 verschiedene Tests, sieben Dopplungen). 261 waren im ersten Lauf grün. Die zwölf nach Korrektur von Startzeit und Weltdaten wiederholten Tests bestanden vollständig. TypeScript war fehlerfrei.
- 83 Gegnertypen, 35 Quest-Kampforte und 1.451 Wegabschnitte geprüft. Zwei veraltete Eisgolem-Plätze entfernt. Aktive Lager unverändert.
- 59 Quests mit 377 Schritten, 422 Gegenstände, 589 Angebote in 93 Läden und 273 Rezepte aus neun Berufen geprüft. Bei Spezialangriffen Energiekosten und Schwelle in Server und Godot gemeinsam pflegen.
- Godot 4.6.2 prüfte 319 Skripte ohne Parserfehler. Von 75 Client-Prüfungen bestanden 72 sofort. Jagdtafel, Startwiederholung und Salon bestanden im Nachtest. Einzelne Godot-Tests melden beim Beenden noch Ressourcenwarnungen. Beim stillgelegten Webclient wurden nur acht Browserproben durchgeführt.
- Inhaltsupdates auf [Windows, Linux und macOS](https://github.com/marlongsimo/Mythara/actions/runs/50525138693) und [Serverpaket unter Node 22](https://github.com/marlongsimo/Mythara/actions/runs/50525574673) bestanden. Lokal zusätzlich beide Verwaltungstests im entpackten, schreibgeschützten Paket bestanden.
- Alle zwölf Pflichtwerte waren in GitHub Actions belegt. Keine Prüfung auf Gültigkeit. Optional nicht verfügbar waren INHALTE_MESS_URL, WERKSTATT_SCHLUESSEL, HETZNER_DOMAIN und ERLAUBTE_HERKUNFT. Die letzten beiden haben Standardwerte. Einen eigenen Verwaltungsschlüssel nur am Server erzeugen.

Vor der Freigabe [Anleitung](../hetzner/inhalte/README.md) verwenden. Zuerst nur vorschau,
danach Testdatenbank mit dauerhaften Spielständen und echte Android- und iOS-Geräte prüfen.
Messziel vor dem Basis-Build entscheiden. Kein Live-Deployment, kein R2-Schreibtest
und keine gemessene Quote für Updates ohne App-Build.

## Dedizierte Admin-Welt und TestFlight

Alle sechs Rollen beteiligt. [Serverinstallation](https://github.com/marlongsimo/Mythara/actions/runs/50547790252)
auf rift@admin mit Stand 92e0ab66 bestätigt. Riftmere 1 blieb auf b0a6a0a5.
Die vorherige Einschätzung zur Vorschau ist überholt. Die Testwelt ist /admin.
Der Prozess behält sein Supabase-Projekt und den Dienstschlüssel. Nur rpg_admin_stand
ist über den gefilterten Datenbankzugriff beschreibbar. Bei fehlender Rolle, Wahl
oder fehlerhaftem Lesen bricht der Login ab. Beim Speichern wird die Rolle neu geprüft.
Keine sofortige Sitzungstrennung bei Rollenentzug voraussetzen. Ein separater
Datenbankbenutzer wäre eine weitere Schutzebene. Alte Clients auf /r1 bleiben unverändert.

Der vollständige Lauf bestand 274 Einträge (267 verschiedene Tests), ohne Nachläufe.
Der neue Test protokolliert die Datenbankzugriffe einschließlich negativer Fälle.
320 Godot-Skripte fehlerfrei geladen. Der Test für Laden und Bank benötigt POSITION_APP=1
ausschließlich am simulierten Testserver. Im ausgelieferten Prozess ist der Schalter aus.

Apple lehnte die veraltete Version 2.0 in Build 125 ab.
[Version 2.2, Build 126](https://github.com/marlongsimo/Mythara/actions/runs/50550418927)
aus Commit 0f464bf3b wurde erfolgreich hochgeladen. [Alle 50 Pakete](https://github.com/marlongsimo/Mythara/actions/runs/50552614538)
aus godot/admin-test/ios/20261219230742 wurden erneut direkt von R2 geprüft.
Keine Veröffentlichung im App Store, keine Änderung des regulären Paketzeigers.
Der Testkanal gilt für diese gesamte App. Nur die Admin-Welt für Testaktionen auswählen.
Echte Geräte und ein angemeldetes Administratorkonto sind noch nicht abgenommen.
Optionale Werkstatt auf Port 8975, Messdienst und automatische Rückkehr bleiben aus.
Den Ablauf für Folgeupdates beschreibt [die Betriebsanleitung](../hetzner/inhalte/README.md).

[App Store Connect](https://github.com/marlongsimo/Mythara/actions/runs/50552617792)
bestätigte Build 126 als VALID. Testgruppen und App-Store-Freigabe wurden nicht geändert.

## Drei Gegner für TestFlight 126

Alle sechs Rollen beteiligt. [Zusatzpaket](https://github.com/marlongsimo/Mythara/actions/runs/50554500262)
20261219233556-a0f5338f mit 2.603.840 Bytes ausschließlich im Testkanal godot/admin-test/ios.
Die 50 ursprünglichen Pakete von 20261219230742 bleiben unverändert. [51 Pakete geprüft](https://github.com/marlongsimo/Mythara/actions/runs/50554674297).
Die Paketgrenzen stehen auf 126 bis 126. Kein App-Build. Neuere Pakete müssen die drei Modelle
und das Rezept enthalten oder bewusst wieder entfernen. Für die Rückkehr zum Basisstand den
Trockenlauf für 20261219230742 auf demselben Testzweig prüfen und nur nach Freigabe umschalten.
Bei Rückbau auch den serverseitigen Impuls entfernen.

[Admin-Server](https://github.com/marlongsimo/Mythara/actions/runs/50554670547) auf 98da0fd0.
Nur hier erhält eine Moorleiche bei Annäherung (neun Felder, 500 ms) und bestehender Wiederbelebung
das Aufsteh-Rezept. Keine Kampf- oder Spielstandänderungen. Die Test-App verwendet die Modelle
weltübergreifend. Build 126 stellt auch Strand- und Karawanenräuber über bandit_dolch dar.
Teststellen in Weltfeldern sind Kreuzwald 6550/6586, Frostkrone 6609/5174 und Osthang 6621/6539.
Lokal mit Godot 4.6.2 wurden Download über Loopback, erneutes Laden ohne Netzwerk und
Ruhe → Rise → Ruhe geprüft. Die importierten Texturen wurden trotz UID-Warnung über ihre
Pfade geladen. Geräteprüfung mit iPhone und Admin-Konto offen. Riftmere 1 unverändert b0a6a0a5.

## Alle Modelle aus beiden Archiven für TestFlight 126

[Zuordnungen und Beispielorte](Modelle-126.csv) in Weltfeldern nach den Lagerdaten.
Die Gegner können umherwandern. Zwei Wächter erscheinen erst in Bossphasen.
Waldhueter_V2 ersetzt den Waldgolem. Die älteren Aliase in Build 126 bleiben bestehen.

[Inhaltspaket 20261219234945-d4556ceb](https://github.com/marlongsimo/Mythara/actions/runs/50555771179)
ersetzt ausschließlich das letzte Paket der vorherigen Probe. 36.203.424 Bytes, SHA-256
`4a3a417a00372543a0c5b67a5f75d1905145844e6a6663340f6979d1eede8c09`.
Die Test-App nutzt die Modelle in allen Welten. Die 50 Basispakete sind unverändert.
Der öffentliche Download wurde geprüft und lokal über Loopback mit dem bisherigen
Drei-Gegner-Stand und beim nächsten Start offline getestet. Godot 4.6.2 lud alle
49 Figuren und spielte die fünf Standardclips je Figur ab. UID-Warnungen beim Import
wurden über die Ressourcenpfade aufgelöst. Die Sichtprüfung auf dem iPhone steht aus.

Der Wiedergänger nutzt wie die Moorleiche Rise. Wurfstein und Glutkugel erscheinen bei
bestätigten Treffern als kurze Szenen am Ziel. Die Gegner treffen direkt, die im Client
programmierten Flugbahnen bleiben unverändert. Nur der Adminprozess sendet die neuen Effekte.

[Admin-Installation](https://github.com/marlongsimo/Mythara/actions/runs/50555951308)
und [Paketprüfung](https://github.com/marlongsimo/Mythara/actions/runs/50555954519) erfolgreich.
Admin isoliert auf d4556ceb, Riftmere 1 unverändert auf b0a6a0a5. Kein App-Build.

## Bossmodelle und Kuh in TestFlight 126

[Inhaltsupdate 20261220071251-e989b93e](https://github.com/marlongsimo/Mythara/actions/runs/50595097401)
hängt bossprobe.9e07a60f.pck nach den unveränderten 51 Paketen ein. Größe 46.066.564 Bytes,
SHA-256 `9e07a60ffe87825ae0ef7eb3944b4e6530812017d1dc325812b550b57b3d35f1`.
Die Reihenfolge ist wichtig, weil die zweite Ergänzung die gemeinsamen Gegnerdaten und
Effektrezepte der ersten fortschreibt. [Fundorte der 15 Bosse und der Kuh](Bossorte-126.csv).
Die Modelle sind in der Test-App weltübergreifend sichtbar. Der Kernbaum ruht statt zu gehen.
Sturmschwinge kreist und fliegt. Die Kuh grast im Stand.

Nur in der Admin-Welt ergänzen Stilwechsel des Turmmeisters kurz das passende Schutzzeichen
und Ravenas Wechsel den entsprechenden Clip. Danach gelten die normalen Grundclips von
Build 126. Keine dauerhafte Umschaltung aller Waffenvarianten. Der Chatbefehl `/morvath`
zeigt Morvath und den Knochenschleuderer am Standort des lebenden Admins für acht Sekunden.
Kampfeffekte müssen aktiv sein. Die private Vorschau hat zehn Sekunden Abklingzeit.
Die Katakombe liegt als morvath_katakombe.glb im Repository. Eine begehbare Arena und
ein neuer Bosskampf mit Phasen sind nicht enthalten. Die mitgelieferten Skripte und
Testszenen wurden nicht verteilt.

Lokale Prüfungen mit Godot 4.6.2 umfassten den veröffentlichten Download über Loopback,
Offline-Neustart, 65 Figuren und die Morvath-Vorschau. Die UID-Warnungen wurden durch
die Ressourcenpfade aufgelöst. Die Stilproben liefen gegen das lokal exportierte Paket.
Der lokale Adminserver mit simulierten Konten lieferte auf eine Chat-Anforderung genau
einen privaten Effekt und keine Chatnachricht. Sichtprüfung auf einem iPhone offen.

[Admin-Installation](https://github.com/marlongsimo/Mythara/actions/runs/50595263025)
und [Prüfung der 52 Pakete](https://github.com/marlongsimo/Mythara/actions/runs/50595259975) erfolgreich.
Admin isoliert auf e989b93e, Riftmere 1 unverändert auf b0a6a0a5. Kein App-Build.

## Federmutter Ravena – Waffe bis zum nächsten Stilwechsel

[Inhaltsupdate 20261220074812-c59daf59](https://github.com/marlongsimo/Mythara/actions/runs/50598234547)
für iOS-TestFlight 126. Das Paket ravena.3c23ddee.pck ergänzt die 52 unveränderten
Pakete um 4.829.024 Bytes. SHA-256 `3c23ddee9761e53fe9a10e69980855ef5651262b8c0c14b7c58aee0cbf378305`.
Die Bogen- und Speermodelle verwenden die stilbezogenen Clips der eingesendeten GLB
für Ruhe, Bewegung, Treffer, Tod, Ruf und Federsturm. Der Stab behält das bisherige Modell.
Bei der Übertragung bleibt die numerische ID gleich. Nur die Admin-Welt wählt nach
dem tatsächlichen Stil die passende Darstellung. Kampfwerte, Beute und Spielstände
bleiben unberührt. Build 126 meldet dem Spielserver keine Paketversion. Vor Betreten
die Test-App online neu starten, sonst fehlen älteren Installationen die Darstellungs-IDs.

Der Server lässt 1.167 ms für den Wechsel und nennt bei vorzeitigem Angriff den neuen Clip.
Ein zusätzlicher Darstellungsname für 180 ms gibt nach Godots verzögertem Löschen den
Knotennamen für die Lebensleiste frei. Währenddessen kann die Leiste kurz ausblenden.
Bei stark verzögerten, gemeinsam verarbeiteten Paketen kann die Zuordnung länger fehlen.
Die Drehung um einen vollen Umlauf in Netzwerkauflösung stellt auch bei unveränderter
Position die Übernahme des Modellwechsels durch Build 126 sicher.

Geprüft mit lokaler Simulation, Delta-Übertragung, Tod und spätem Sichtkontakt, Tests
der Admin-Isolation und Godot 4.6.2. Das veröffentlichte Paket wurde nach Download
über Loopback und bei erneutem Start offline getestet. Stab → Bogen → Speer → Stab
ergab die erwarteten Angriffe und nach jedem Übergang wieder einen HUD-Anker.
Texturen wurden trotz UID-Warnungen per Pfad geladen. Sichtprüfung auf iPhone offen.

[Admin-Installation](https://github.com/marlongsimo/Mythara/actions/runs/50598385026)
und [Prüfung der 53 Pakete](https://github.com/marlongsimo/Mythara/actions/runs/50598382280) erfolgreich.
Admin isoliert auf 3bc84929, Riftmere 1 unverändert auf b0a6a0a5. Kein App-Build.

## Zwölf Kreaturen an den bisherigen Tierplätzen

[Inhalt 20261220080355-ae8817f4](https://github.com/marlongsimo/Mythara/actions/runs/50599613248)
ergänzt die unveränderten 53 Pakete für TestFlight 126 um kreaturen.4a6fb506.pck
mit 29.795.104 Bytes. SHA-256 `4a6fb5063abbceead7b7c4b9b23454ec7c23000e89b00ad03aa88858b9ebe95c`.
Der Knochenschleuderer verwendet das bereits ausgelieferte identische Modell.
[296 Spawnpunkte](Kreaturen-126.csv) und [Zuordnung](../realtime/shared/wechselgegner.json).
Die beiden Größen des Sichelmauls übernehmen die bisherigen beiden Krötenplätze.
Kornsack, Zielscheibe und alle drei Puppen bleiben auf Nutzerwunsch unverändert.

Nur die Admin-Simulation wählt die neuen Angriffsarten und überträgt die neuen Gegnernamen.
Bei Umstellung auf Fernkampf oder Magie beträgt die neue Reichweite fünf Felder.
Die alten internen IDs erhalten Questfortschritt, Beute, Takt, Maximalschaden und
Aggressionsverhalten. Die bisherigen Modelle bleiben für andere Welten verfügbar.
Der Heckenhof-Eintrag nennt Knochenschleuderer und Schieferläufer für die Admin-Welt.
Ältere Dialoge und Gegenstände behalten ihre Tierbezeichnungen. Die zehn Geschosse
sind in Build 126 als kurze Effekte bei erfolgreichen Treffern eingebunden.

Geprüft mit lokaler Weltsimulation an einem Spawn pro Quell-ID, gepackten Deltas,
Admin-Isolation, Trainingszielen, Kampftests und Godot 4.6.2. Das veröffentlichte Paket
wurde über Loopback von der bisherigen Version geladen und nach Offline-Neustart getestet.
Alle 13 Zuordnungen, 12 Modelle und 10 Einschläge wurden geladen. Godot meldete
UID-Warnungen mit erfolgreichem Rückgriff auf Pfade. Sichtprüfung auf iPhone offen.

[Admin-Installation](https://github.com/marlongsimo/Mythara/actions/runs/50599765812)
und [Paketprüfung](https://github.com/marlongsimo/Mythara/actions/runs/50599750415) erfolgreich.
Admin isoliert auf ae8817f4, Riftmere 1 unverändert auf b0a6a0a5. Kein App-Build.

## Vorbereitung des nächsten TestFlight-Builds nach 126

Ziel ist iOS 2.2, voraussichtlich Lauf 127. Kein Upload, kein R2-Wechsel und
kein Deployment. Build 126 und die gemeinsame Admin-Paketadresse bleiben bestehen.
Vor dem Gerätetest den kompatiblen Server nur auf der Admin-Welt installieren.
Der neue Admin-Client fordert `bild=2` an. Die alte Darstellung bleibt für
bisherige Clients verfügbar. Keine Änderung an Spielständen oder Schadensberechnung.

Geprüft mit Godot 4.6.2 in einer lokalen Kopie mit importierten Figuren. Ravena
behält beim Stilwechsel den HUD-Anker, Sturmschwinge reagiert auf die Phase.
Zwölf Geschossmodelle und der Ersatzpfad sind getestet. Ein zusätzliches GLB
aus einem lokalen Paket funktionierte mit Pfadrückfall bei Textur-UID-Warnungen.
Der separate Effekttest meldet beim Beenden verbleibende ObjectDB-Instanzen.
Die lokale Teilmenge mit 16 Paketen prüfte die Build-Grenzen 127 bis 127.
Sie enthält keine vollständig erzeugte Welt. Der iOS-Workflow prüft vor dem
Upload Modelle, Admin-Welt und die 250-MB-Grenze des vollständigen Exports.
Die tatsächliche Größe, Apple-Verarbeitung und iPhone-Sichtprüfung stehen aus.
[Konfiguration und Ablauf](../godot/ci/INHALTE.md#kampfdarstellung-in-der-admin-welt-ab-dem-nächsten-testflight-build)

TypeScript, 13 Servertests einschließlich Isolation und Spielstand sowie alle 325 Godot-Skripte bestanden.

## TestFlight 2.2 (127)

[Build und Upload](https://github.com/marlongsimo/Mythara/actions/runs/50601740745)
aus f81e25f9e erfolgreich. Der vollständige iOS-Export umfasst 195,3 MB.
Formen, Flugbahnen und Admin-Welt bestanden die Prüfungen im macOS-Lauf.
[Apple-Verarbeitung](https://github.com/marlongsimo/Mythara/actions/runs/50603499145)
bestätigte VALID. Keine Änderung an Testgruppen, R2-Zeiger oder Servern.
Für den Gerätetest der neuen Funktionen steht das isolierte Admin-Serverupdate
mit Unterstützung für `bild=2` noch aus.

## Admin-Welt für Build 127

[Installation](https://github.com/marlongsimo/Mythara/actions/runs/50604264834)
auf abb2cd96 erfolgreich. Servercode identisch mit f81e25f9e. Sechs lokale
Kampftests sowie Isolation, Spielstand und Tabellenprüfung im Workflow bestanden.
Nach Neustart meldet /admin/ die neue Revision und aktive Isolation. /r1/
unverändert b0a6a0a5. Kein Paketwechsel. Sichtprüfung auf dem iPhone mit
angemeldetem Admin in Build 127 noch offen.

## Geschosse bis zum Ziel auf der Admin-Welt

[Installation 6153b99e](https://github.com/marlongsimo/Mythara/actions/runs/50604964669)
bestätigt, Admin isoliert und Riftmere 1 unverändert b0a6a0a5. Nur Server für
bild=2. Die letzte Position eines angekommenen Heldengeschosses wird noch einmal
gesendet. Gegner ohne lokale Flugbahn bekommen Pfeil oder Zauber mit Zielpunkt
im nächsten Zustand. Die 13 lokalen Gegnertypen zielen weiter auf die Position
beim Angriff. Neue lokale Flugregeln müssen in moorleiche.ts berücksichtigt werden.
13 Servertests bestanden, echte Simulationsdaten mit Build-127-Skripten in Godot
4.6.2 in beiden Richtungen geprüft. Sichtprüfung auf dem iPhone offen.
