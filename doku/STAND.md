# Stand – wo wir im Fahrplan stehen

Gepflegt von der Leitstelle. Zuletzt aktualisiert: **18.12.2026, abends**. Ältere Abschnitte weiter unten sind Verlauf.

## Aktuell (18.12.2026)

**Die App ist das Spiel**
- Gespielt wird in der **Godot-App Riftmere** (`godot/`, iOS, Android, Mac, Windows). Der Web-Client (`realtime/client`, `echtzeit/`) ist eingefroren und wird nur noch mitgebaut.
- **App Store:** 2.0 (114) live. **2.1 (122) am 18.12. vom Nutzer eingereicht**, wartet auf die Prüfung. Test-Builds laufen jetzt als **2.2** (erster: 123, interne TestFlight-Gruppe). Status bei Apple: Workflow „ASC Status“ (nur lesend).
- **Nachladen ohne Build:** Inhalte, Modelle, Welt, Werte und Texte kommen per Nachlade-Paket (godot-inhalte, pflicht=nein), Basis je Build in `godot/ci/pakete_vergleich.json`. Einstellungen in `netz/einstellungen.json`.
- **Grundsätze (KANON 17./18.12.):** Server statt App-Code; die App fragt überall das Aktionsmenü beim Server an (2.2); neue Fenster als Server-Fenster; Effekte als nachladbare Rezepte und Szenen (keine Skripte, Apple 2.5.2); jeder Bugfix möglichst gleich nachladbar.

**Ablauf**
- Ein Zielzweig: `feature/realtime-engine`, alles per PR, nur die Integration mergt. Ein Merge stellt den Server (welt.riftmere.de) automatisch nach. `ausgabe/naechste` ist abgeschafft.
- Sichtbares erst nach Vorschau und Wort des Nutzers, Bugfixe sofort.

**Live auf dem Server (Stand 18.12.)**
- Etappe 1 und 2 (Jagd, Kontor, Lagerscheine, Lichtergrotte, Skilling-Bosse, Ringe und Amulette, Wahrzeichen) **nur in der Admin-Welt**. Freischalten für alle: Server-Schalter auf Wort „Etappen freischalten“, ohne Build.
- Kampf-Fixes (Trefferzahlen, Tod, Tempo), Effekt-Baukasten mit roten Warnfeldern, Spezialknopf.
- **Waffen- und Stil-Balance** (#691): Rollen je Waffenklasse über Stärke, Takte siehe KANON 18.12.

**Gerade in Arbeit**
- **Aufräumen** (Vorrang, KANON 18.12.): veraltete App-Daten neu erzeugen und per CI „Daten frisch“ absichern (Godot-Spiel), Würfelspiel-Reste, alte Bodenbilder, render.yaml und alte Zweige löschen (Integration), Doku auf Stand bringen (Leitstelle).
- Gegenstand-Info, Aktionsmenü überall, Effekt-Baustein „szene“: in Build 2.2 (123).

**Konzepte, noch nicht beauftragt**
- Rissgrube neu als „Die Echogräber“ (`doku/konzepte/rissgrube.md`, Fassung 3), Raid „Das Sternwerk“ (`raid-sternwerk.md`), Dungeons im Untergrund (Lücke bei Gegnern der Stufe 40–59).

## Stand 09.12.2026 (Verlauf)

**Technik**
- Spielserver: VPS des Nutzers bei one.com (welt.riftmere.de, 4 vCPU, 8 GB). Render ist angehalten. Die Workflows heißen historisch „hetzner-…“.
- Spieltakt: 2 Schritte/s in allen Welten (Umgebung SPIELTAKT).
- Website, Spiel und Wiki laufen auf Cloudflare Pages (riftmere.de), die Spieldaten auf R2.
- Ablauf „Weg 1“: PRs bekommen nur einen Schnellcheck. Integration sammelt etwa 2× täglich, testet einmal lokal und stellt dann live. Bugfixe und „sofort live“ gehen einzeln.

**Live seit 08./09.12.**
- Beute in höchstens drei Würfen in allen Welten und im Wiki.
- Gegnermodelle: Low-Poly-Modelle mit ~1.000–1.200 Dreiecken statt bis zu 14.000. Neu dazu Rabenorden (Bogen, Speer, Kerkermeister) und der Schwarze Ole (3.164).
- Einsteigerinsel Ankerholm: 7 Sackgassen behoben. Tod auf der Insel ohne Verlust. Texte und Hilfe korrigiert.
- Quests: Umbau von 64 auf 51 plus 4 Aufgaben, Dialogprüfung (40 Punkte). Die Stände werden beim Login umgerechnet.
- Bedienung: Antippen = Sprechen, Einsteiger-Tipps. Festes Dialogfenster in Chatgröße mit Seiten, ohne Scrollen.
- Boss-Effekte: Effekte im Modell bei allen 13 Bossen mit Spezialangriffen. Einschlag-Effekte im Client, Kamerawackeln und Ansagefelder in Elementfarbe. Beides lässt sich abschalten.
- Recht: Impressum mit Kontaktformular (Migration 062). Datenschutz aktualisiert (one.com, Cloudflare, Supabase). Eigene Schriften statt Google Fonts.
- Werbe-Zählung über `?q=` ohne Gerätespeicher. Ansicht: Wache → Statistik → Herkunft.
- Keine Fremdnamen mehr im Repo.

**Termine**
1. **11.12.:** Gesamttest des Nutzers in der Admin-Welt (Etappe 1, Boss-Effekte).
2. **12.12.:** Integration bringt claude/etappe1-live auf den neuesten Stand und lässt die volle Suite laufen.
3. **13.12.:** Integration plant über „Update planen“ den Start ein: 14.12., 19:00, mit Countdown. Das Live-Wort des Nutzers liegt vor.
4. **14.12., 19:00:** Etappe 1 „Die Wacht ruft“ für alle (ETAPPE1_AN). Dazu Wiki, Schau-Szenen (#284) und Neuigkeiten. Ab da TikTok-Werbung.
5. **16.12.:** Auswertung der Testwoche „2 Clips pro Nacht“.
6. **30.12., 19:00:** Etappe 2, Teaser am 23.12.

**Fertig und wartend**
- **Etappe 2 (#315):** Lichtergrotte (Liam, Lichtmarken, Laden), Kranker Kernbaum und Steinbohrer (Stufe 143/144), Set-Boni, Pets 1:400, Beute laut KANON. Nach dem 14.12. zuerst in die Admin-Welt. Offen: Zugänge der Arenen (Welt), Gegenstände und Laden (Integration), Wiki und Teaser.
- **Lagerplan v2 freigegeben** (162 Lager, 1.344 Gegner, Splitterstadt). Die Gebäude liegen im Repo. Umsetzung nach dem 14.12.
- 13 neue Gegnermodelle liegen im Repo, noch nicht eingebunden.

**Vermarktung**
- TikTok und YouTube: täglich Clips seit etwa 02.12., je ~75–180 Aufrufe. Noch keine Anmeldungen.
- Neu: 5 Clips im Stil eines Entwickler-Tagebuchs. Ab 10.12. nachts automatisch 2 Clips (Testwoche).
- 4 TikTok-Werbeclips fertig. Werbung ab 14.12. auf riftmere.de/?q=tiktok1.
- Vorgeschlagen, noch nicht entschieden: Einstieg prüfen und „Direkt spielen“-Knopf, Android im Play Store, Discord-Server.

**Später**
- Performance-Paket (kompaktere Daten, Sichtgrenze), Spielergrenze je Welt.
- Etappe 3 am 18.01. (Umhänge, Rissgrube, Meister-Zeichen).
- Abo-Modell „Plus“: Idee besprochen, frühestens Ende Januar.
- Kontoweite Sperre vor einer zweiten Welt auf eigenem Server.

**Sitzungen:** Übergaben in doku/uebergabe/<rolle>.md. Die IDs stehen in doku/uebergabe/leitstelle.md.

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
