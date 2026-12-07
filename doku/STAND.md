# Stand – wo wir im Fahrplan stehen

Gepflegt von der Leitstelle. Zuletzt aktualisiert: **07.12.2026, nachmittags**. Ältere Abschnitte weiter unten sind Verlauf.

## Aktuell (07.12.2026)

**Heute live gegangen**
- Hosting: riftmere.de läuft komplett über Cloudflare Pages (05.12.), Spieldaten kommen von R2, www wird umgeleitet. Die GitHub-Pages-Sperre ist damit behoben.
- Server-Leistung: räumliches Raster (#244), Änderungsversand (Bandbreite etwa −80 %), NODE_OPTIONS 320 MB. Render Starter trägt jetzt etwa 80–120 Spieler.
- Modelle: Hand-Korrektur von 102 Modellen, neue NPCs mit dem Baukasten (82 Modelle), Skilling-Bäume mit kräftigerem Stamm (268–366 Dreiecke), Handy-Fassungen, Bandit-Varianten, Moorleiche, Deserteure, Karawanenräuber.
- Admin-Werkzeuge: Admin-Welt „Riftmere Admin“ (Weltenwahl), Filmmodus #212 (F8) mit Statisten und Ausrüstung zur Ansicht, Admin-Teleport (103 Ziele), OSRS-Takt nur in der Admin-Welt zum Testen.
- Website: Startseite SEO 2, Wiki mit 78 Ortsseiten, Kartenausschnitten und Beutetabellen je Wurf, 8 neue Filmszenen, NPC-Vorschau.
- Teaser Etappe 1 im Newsfeed.

**Heute nachmittag dazu** (Stand 16:50)
- Admin-Teleport mit Menü: live.
- Migration 061 rpg_admin_stand: vom Nutzer eingespielt (07.12.).
- Gerade auf dem Weg live (Admin-Hotfix, ohne Etappe 1):
  - eigener Spielstand der Admin-Welt mit Menü (Voreinstellungen frisch/mittel/max, Werte setzen)
  - Weltzustand je Welt (Bäume, Adern, Fanggründe, Bodenbeute)
  - Tod je Welt: Haufen nur in der Welt des Todes
  - Fix gegen eine Doppelung beim Weltwechsel
- Danach: OSRS-Takt (2 Schritte/s) für das ganze Spiel (Live-Wort des Nutzers). Rückweg: Render-Variable zurück auf admin.

**Noch zu erledigen, dann Pause** (Nutzer 07.12.: alle laufenden Arbeiten fertigstellen, danach erstmal nichts Neues)
1. **10.12. (Erinnerung Integration 09:37):** Ausgabe vorab live, Etappe 1 nur in der Admin-Welt (ETAPPE1_WELTEN=admin, etappeAn je Welt), vorher Gegenprobe Riftmere 1. Danach testet der Nutzer in der Admin-Welt.
2. **11.12.:** Gesamttest.
3. **Etappe 1 „Die Wacht ruft“ live Mo 14.12. 19:00** auf das Wort des Nutzers. Wiki- und Newsfeed-Einträge erst dann.
4. OSRS-Takt: Feinschliff nach Rückmeldungen.
5. Nutzer: Videoschnitt (Video B, Trailer „Die Wacht ruft“), Bogensehne am Handy prüfen.

**Etappe 1: Stand der Vorbereitung** (Entwicklungsabteilung, 07.12. abends)
- Admin-Spielstand und Admin-Menü sind in der Ausgabe zusammengeführt (Arbeitszweig `claude/project-thread-372ze9`, voller Lauf lokal grün: 196 Server-, 58 Browser-Tests). Die Hotfix-Kopien auf `feature/realtime-engine` haben 11 Konflikte mit der Ausgabe, Lösung vor dem 10.12.
- Neu in Etappe 1 (Entscheidung 07.12.): vier Nischenwaffen mit Animationen, Spezialangriffe, Sandfürst und Turmmeister, nur hinter dem Etappe-1-Schalter. Spezial-System und Bosse sind übernommen. Waffen- und Bossmodelle sowie Animationen (Zweige `claude/figuren-…`) fehlen noch.
- Test-Fixes: `laden-ui` (vier Händler), `musik-ui` (wartet auf Ladeschirm).

**Geparkt**
- Etappe 2 (Lichtergrotte, Grotte und Arenen gebaut). Der Spezialangriff und die Nischenwaffen sind seit 07.12. in Etappe 1. Wieder aufnehmen nach dem 14.12.
- Hetzner-Umzug (vorbereitet auf claude/hetzner). Vorerst bleibt Render. Vor einer zweiten Welt auf eigenem Server braucht es eine kontoweite Gerätesperre (Migration).
- Hofmauer-Baukasten nur abgelegt (img/objekte3d/hofmauer, Figuren 85e4d9c8b), nicht eingebaut.
- Spielergrenze je Welt (Vorschlag 150 Render bzw. 250 nach OSRS-Takt) und Sichtgrenze am Handy: Entscheidung nach dem Takt-Test.
- Drehbuch „Was ist Riftmere?“: Die Frage zur Stimme ist offen.

**Sitzungen** (seit Neustart 07.12.): Übergaben in doku/uebergabe/<rolle>.md. IDs siehe doku/uebergabe/leitstelle.md.

## Verlauf (Stand 28.11.)

### Fahrplan (Grenzland)

| Phase | Inhalt | Stand |
|---|---|---|
| 0 | Gerätesperre (ein Konto, ein Gerät) | ✅ live |
| — | Zonen-Umbau (eine Kampfwelt, eine Verbindung je Gerät) | ✅ live |
| — | Fix: Held bewegt sich nach App-Hintergrund wieder | ✅ live |
| 1 | Fundament: Quest-Baukasten (1a–1c), alle drei alten Quests als Daten, Abschluss v2 (Migration 048), Berufe-Liste, Schmieden als Beruf, eigene XP-Kurve | ✅ live |
| — | Fix: Questpunkte aus dem Queststand (Migration 049) | ✅ live |
| 2 | Waldland: Quests A1–A3, Zielscheibe, Kapelle, Bäckerei, Brot, Golem-Beute, Mühle je Spieler | ✅ live |
| 3 | Weidenhain & Riedwiesen – 3a Splitterbinden + Wegstein + B1 · 3b Wirkungen, Fischen, Kochen · 3c B2, Werkstatt Weidenhain, Sterneisen/Kernbaum | ✅ live und vom Nutzer getestet (26.11.) |
| 4 | Westmark & erster Boss: Banditen-Varianten, B3, Boss-Baukasten, Instanzen, B4 Rotmantel | ✅ live (27.11.) – bitte im Spiel testen |
| **5** | **Vorbereitung Moor**: Kräuterkunde, geladene Waffen, Set-Bonus | ✅ live und vom Nutzer getestet (27.11., „ganz gut“) |
| 6 | Raben-Trilogie & Aschenwerth: Rabenpriester, C1–C3, Rabengrund, Bossing | ✅ live (27.11., main 2fbe914b) – **bitte testen**: C1–C3, Federmutter, Oberster Rabenpriester, Kerkermeister |
| 7 | Graufurt zur Stadt, Fährkette, Ostufer, Grüner Turm | ✅ live (27.11., main e53962ed) – alle Quests im Spiel; Welt-Tests zum Durchspielen folgen (Quests) – **bitte testen** |
| 8 | Der Weg nach Grauwacht: Fahle Weiten (W3), Grauwacht im Wiederaufbau, Quests E1–E4, Wachtrüstung | ✅ live (27.11., main e53962ed) – alle Quests im Spiel; Welt-Tests zum Durchspielen folgen (Quests) – **bitte testen** |
| 9 | Glut und Strom: Glutsande (W2), Glutbrunn, Quests F1–F4, Quer-Quest „Die Karte des Boten“ | ✅ live (27.11., main e53962ed) – alle Quests im Spiel; Welt-Tests zum Durchspielen folgen (Quests) – **bitte testen** |
| 10 | Salz und Segel: Smaragdküste (W4), Kielmund, Quests G1–G4, Fischen an der Küste | ✅ live (27.11., main e53962ed) – alle Quests im Spiel; Welt-Tests zum Durchspielen folgen (Quests) – **bitte testen** |
| 11 | Über den Pass: Hochlande (W5), Hauptort Steinhag, Bergwerk, Almen, Hochpass | ✅ live (27.11., main 4186a172): Block H (H1–H4, Einsiedler, drei Hüter mit Boss-Regeln, Rüstung Stufe 70), Steinhag als Hauptstadt, Zunfthäuser, Pets – **bitte testen**. Rest: 7 Sammelgruppen in Steinhag (#177) |
| Süden | Dörfer, Arbeits- und Gegnerplätze, kurze Quests S1–S9 entlang der Südstraße | ✅ live (27.11.): Orte, Gegner, Fleisch/Gerichte, Reisende, S1–S9 |
| — | Ganze Welt als Kampfwelt, Gegnerplätze über die ganze Welt (#122, #130), 10 neue Gegner aus Modellen des Nutzers (#138) | ✅ live: Kampfwelt, 10 neue Gegner, Streifgebiete (#143), Orte Haferstedt/Netzbucht/Sandquell (#140/#141), 158 Holz-/Erzstellen (#142) |
| 12 | Ockerland: Ockerlande besiedeln (Rotlehm, Dornhag, Tafelrast, Brunnenkreis) | 🟡 freigegeben, Welt baut (#172) |
| — | Hauptstädte Steinhag (#167) und Kielmund (#174), Zunfthäuser (#168), Zunft-Rohstoffe (#176), Fahle Weiten Schritt 1 mit Grauwacht (#171) | ✅ live (27.11., main 4d61e702) – offen: Grauwacht-Läden je Stadtstufe, Kielmund-Stationen (Systeme), Kielmund-Stadtquests (Freigabe), Reifbach (Schritt 2) |

## Festland (Weltkonzept)

| Stufe | Inhalt | Stand |
|---|---|---|
| Entwurf | Festland als Gelände und Höhen, Minikarten; Unterschlupf und Ratssaal verlegt | 🟡 im Spiel, ohne Orte, Gegner, Wege |
| W1–W8 | Großregionen mit Großstädten | ⬜ – wartet auf Entscheidungen im Weltkonzept |

## Daneben fertig
- Hintergrundmusik mit Schalter in den Einstellungen
- Förster als eigenes Modell, Splitter-Obelisk als Wahrzeichen
- Waffen und Rüstungen nach Material benannt

## Prozess
- Automatische Server-Tests nach jedem Push: Workflow „Tests“ (35 Tests). 4 rote Tests ausgenommen → Issue #10.
- Issue-Brett mit Rollen-Labels eingerichtet; Startnachrichten und Dauerauftrag je Rolle in `doku/ARBEITSWEISE.md` Abschnitt 6.

## Offen beim Nutzer (`für-dich`)
- Issue #9 erledigt (26.11.): Migrationen 048/049 eingespielt, Grenzland-Lage fix, Namen bestätigt, Wegstein-Abklingzeit, Tränke-Regeln.
- Noch offen: Entscheidungen aus dem Weltkonzept (Namen, Gebirge A–D, Reihenfolge W2/W3, Splitterinsel).

## Die Chats
| Chat | Rolle | Zweig |
|---|---|---|
| Riftmere · Leitstelle | Konzept, Review, Verteilen, Takt stündlich | `claude/relaxed-sagan-erl6lf` |
| Riftmere · Integration | Zusammenführen, Live, Inhalte einbauen, Oberfläche | `claude/welt3d` → `feature/realtime-engine` |
| Riftmere · Aufräumen | Altbestand aufräumen (einmalig, seit 26.11., session_01TxcDgEcDbLo7f245QtC2EJ) | `claude/aufraeumen` |
| Riftmere · Konzept | Konzepte mit dem Nutzer ausarbeiten; meldet nur Abgesegnetes an die Leitstelle; ändert KANON/STAND nicht (seit 27.11., session_01TxcDgE1pPWKZD7XQMv1y1A) | `claude/konzept` |
| Riftmere · Oberfläche | HUD und Fenster überarbeiten (seit 26.11., session_01TxcDgB4mevNoCcMXvpgjvs) | `claude/oberflaeche` |
| Riftmere · Bugs | Fehler beheben (seit 26.11., session_01TxcDgCbmWBUtRdqteuxHgV) | `claude/bugs` |
| Riftmere · Systeme | neue Mechaniken (seit 26.11., session_01TxcDgE5j3LqSdTzrgFQR7Y) | `claude/systeme` |
| Riftmere · Quests | Quests als Daten (seit 26.11.) | `claude/riftmere-quests` |
| Riftmere · Figuren | Figuren, Modelle, Bilder | `claude/tender-heisenberg-bruby2` |
| Riftmere · Welt | Welt, Orte, Karten | `claude/mythara-world-pipeline-z4ynx5` |

## Wer gerade woran arbeitet
| Rolle | Arbeitet an |
|---|---|
| Integration & Inhalte | Phase 3a abgeschlossen, Tests stabilisieren; danach 3b (#4) |
| Figuren & 3D | Symbole neu (#30, #32, #33 fertig); HUD-Prototyp nur zum Ansehen (Wunsch, kein Commit) |
| Worldbuilding | #25 (Orte für Fischen, Taverne) |
| Konzept & Review | Takt, Stand, Kanon |
| Quests | Entwürfe B2, Schilf und Schnur, Taverne (#5, #6) |

- **27.11.:** Neue Startseite riftmere.de live, Würfelspiel entfernt (main 8abfbb68).

## Ausgaben (ab 27.11.: gesammelt live, nur Bugfixes einzeln)

**29.11.: Großes Update live** (main 53b5fc03f): Ausgabe 3 + 4 + 5 und der Helden-Baukasten in einem Livegang. Als Nächstes kommen die Weiler (kleines Update), danach Bosse/Endgame.

**30.11.: Helden v4 live** (main f0a953708, Migration 052 aktiv, ohne Newsfeed). iOS-App im App Store, Download-Seite mit iPhone-Karte (main 52d3c9c58).

**29.11.: Helden-Hotfixe 1–4 live** (zuletzt Helden v3, main 67c0c0119). **Weiler live** (main d611750f2, Newsfeed „Weiler am Wegesrand“); danach Pipeline-Fix --no-renames, 7 fehlende Minikarten-Kacheln nachgeliefert (main e4ce22347). Alle Chats pausieren auf Wunsch des Nutzers. Nächstes: Bosse/Endgame (A6), später Helden v4.

| Ausgabe | Inhalt | Stand |
|---|---|---|
| **1 – App-Start** | Ockerlande, Kielmund-Quests, Gegnerstufe + Gefahrenfarbe, Pets als Gegenstände, Sperren + Schneesturm, Weltkarte mit Zoomstufen, Händler-Staffel, Legendär-/Mythisch-Drops, Quest-Waffen, Brücken, Kielmund-Mole, Grenzland-Verdichtung | ✅ **live** (28.11., main 9582f6a60) |
| Hotfixes 28.11. | Rucksack #188 (img-Fächer: e48078655; WebKit-Größe 188-3 folgt), Nachrichten geleert (d9f500370), Newsfeed Ausgabe 1 (8bb35c438) | 🟡 188-3 noch offen |
| **1b** ✅ live 28.11. (main b85b2cfd0) | volle Verdichtung (Leistung feb2bce3), Kleinorte Schritt 1 (167), Ockerton C, Pechtann + 2 Aufgaben, Waffen-Quests + I3, Joris Ankunftsrede, Oberfläche (Ladebild, Bank #117, Pets, Grafik-Schalter, Boss-Eingang, neue Weltkarte), Kennungen, Modelle wieder komprimiert | ✅ **live** |
| **2 – Reisen & Bosse** | Schiffslinien (5 Häfen inkl. Rotbucht), 7 Midgame-Bosse (#178, ohne Umhang-/Amulett-Drops), Ockerlande Schritt 2 (5 Siedlungen + 124 Kleinorte), 3D-Modelle Moor-Gegner, Karte ohne Ortsumrisse | ✅ **live** 28.11. (main 576990cfa) |
| **3 – Neue Spieler** | Ankerholm (#190, zählt nicht als Quest), Heldeneditor nur Aussehen, Einsteiger-Hilfen, Wege sind sicher, Tod-Regeln mit Boss-Einstufung, Download-Zeile | 🟡 in Arbeit (Welt/Figuren/Quests Entwurf fertig, Systeme folgt) |
| **4 – Welt & Karte** | Kleinorte 3 + 4 (freigegeben, als Entwurf gebaut), Fahle Weiten lichter (Kochstellen/Symbolgröße schon mit 1b live) | 🟡 freigegeben, wartet auf A3 |
| **5 – Handwerk & Skills** | Skilling-Orte ausgedünnt (203 von 367), Gegnerbeute #180 komplett, Rabenküken-Pet, Kräuter ohne Sichel, Angeln unregelmäßig, Wachtsiegel | 🟡 weit, auf claude/ausgabe-5 |
| **6 – Geschichte** | Ockermutter (I4), Boss-Beute Hals/Ring/Umhang, ggf. Dorfaufgaben Ockerlande | ⏳ |
| **danach** | Endgame-Inhalte | ⏳ |
| Außerhalb der Ausgaben | Apps 1.0.3: Mac (signiert), Windows, Android-APK; Download-Seite; Startseite nur „Herunterladen“ (iPhone folgt); Hotfixes Rucksack #188, Gäste sichtbar, Boden-Bilder #196, Besonderheiten im Infofenster #197 | ✅ live 28.11. (main b3e47e0fa) |
| läuft | Leere Flächen füllen (KANON 28.11.): Dorf Pechtann im Westwald, danach die größten Flächen der Reihe nach; Dichte nach MMO-Vorbild | 🟡 Welt baut |
| später | übrige Midgame-Bosse, Block I I3/I4 (Ockermutter), Gegnerbeute #180, weitere Verdichtung | ⏳ |
