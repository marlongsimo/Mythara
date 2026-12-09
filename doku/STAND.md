# Stand – wo wir im Fahrplan stehen

Gepflegt von der Leitstelle. Zuletzt aktualisiert: **08.12.2026**. Ältere Abschnitte weiter unten sind Verlauf.

## Aktuell (08.12.2026)

**Hosting und Pipeline (neu)**
- **Hauptserver ist Hetzner (`welt.riftmere.de`).** Render ist pausiert (stillgelegt) und darf nicht parallel in dieselbe Datenbank schreiben.
- **Ein Zielzweig:** `feature/realtime-engine`. Jeder Thread liefert per PR und merged bei grünen Tests selbst. Ein Merge zieht den Hetzner-Server nach, das gebaute Spiel geht automatisch nach `main` (Regeln: `CLAUDE.md`, Stand 08.12.).
- Browser-Tests zählen für die Freigabe, wackelnde Tests stehen in `realtime/test/wackler.txt`.
- **Render ist pausiert (stillgelegt), Hetzner ist der einzige Server.**
- Arbeitsaufteilung ab 08.12.: Figuren & 3D sowie Welt laufen als externe Fach-Chats über die Leitstelle. Die Threads „Figuren“ und „Welt“ ruhen. Modelle und Welt kommen per PR auf `feature/realtime-engine`, Sichtbares erst nach Julians Freigabe. Bedarf: kurzer Auftrag an Julian. Spieldaten (z. B. Gegner-Einträge) bekommen die Fach-Chats als fertigen Text. Übergaben: `doku/uebergabe/figuren.md`, `doku/uebergabe/welt.md`.

**Heute (08.12.) umgesetzt**
- Weltauswahl mit Spielerzahl je Welt, Admin-Welt für Admins sichtbar (#254). Online-Anzeige auf der App-Startseite entfernt.
- iOS 1.1.1 (Build 13) in TestFlight.
- Neuigkeiten-Kasten (#262: im Querformat nicht mehr abgeschnitten).
- Menschliche Gegner auf Heldengröße, menschliche Bosse höchstens 2 m; Turmwächter mit Speer und Schild (#261).
- Neue Turm- und Grabwächter-Modelle, nur Admin-Welt (#263).
- Spezial-Bewegungen der Waffen werden im Client gespielt (#264); Spezial-Effekte und Partikel (#267).
- Etappe-1-Kacheln aller Regionen inklusive Jagdtafeln (#265, #266 Bau-Stand der Welt).
- Filmmodus: Pet-Wechsel, Unverwundbar/Angriff, Spezial ohne Waffe (#251, #252, #260).
- Kochen: leerer Krug kommt zurück (#247). Browser-Tests stabilisiert (#253).
- Etappe 2 vorbereitet (nur Admin-Welt): Lichtergrotte, Skilling-Bosse Kernbaum und Bohrwurm als Instanzen, Abwehrschuhe auch beim Bergtroll (1:200).

**Noch zu erledigen**
1. Etappe 1 „Die Wacht ruft“ live **Mo 14.12. 19:00** auf das Wort des Nutzers; bis dahin nur in der Admin-Welt (`ETAPPE1_WELTEN=admin`). Gesamttest 11.12. Wiki- und Newsfeed-Einträge erst zum Livegang.
2. Render: pausiert. Prüfen, dass es wirklich keine Merges mehr bekommt.
3. Etappe 2 (Lichtergrotte, Ziel 30.12.): weiter zuerst nur in der Admin-Welt.
4. OSRS-Takt: Feinschliff nach Rückmeldungen. Nutzer: Videoschnitt, Bogensehne am Handy prüfen.

**Geparkt**
- Kontoweite Gerätesperre (Migration) vor einer zweiten Welt auf eigenem Server.
- Hofmauer-Baukasten nur abgelegt (`img/objekte3d/hofmauer`).
- Spielergrenze je Welt und Sichtgrenze am Handy: Entscheidung nach dem Takt-Test.
- Drehbuch „Was ist Riftmere?“: Frage zur Stimme offen.

**Sitzungen:** Übergaben in `doku/uebergabe/<rolle>.md`.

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
