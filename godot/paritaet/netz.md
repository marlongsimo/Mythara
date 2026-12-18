# Parität Netz und Server-Nachrichten (Web ↔ Godot)

Stand: 14.12.2026, Netz.gd/Konto.gd auf `claude/godot-netz-2` @7fa6ab9a. Entstanden per Textabgleich: Server-Eingang (`server/src/welt.ts`, `kanal.ts`) gegen die Web-Dateien in `realtime/client/src` und gegen `godot/autoload`. **Teilweise = was fehlt steht in der Bemerkung.** Aufwand: S < 1 h · M 1–3 h · L > 3 h (je mit Test gegen den Live-Server). Leer = nichts zu tun.

| Bereich | Nachricht / Funktion (Web-Datei) | Stand in Godot | Zuständig | Aufwand | Bemerkung |
|---|---|---|---|---|---|
| Konto | Anmelden mit Name/E-Mail + Passwort (konto.ts, Supabase rpg_login_email) | fertig | Netz |  | Konto.gd anmelden; Name → Adresse über anonyme Sitzung |
| Konto | Registrieren (rpg_set_profile + Passwort setzen) | fertig | Netz |  | Konto.registrieren |
| Konto | Name frei? Live-Prüfung (rpg_handle_frei) | fertig | Netz |  | Konto.handle_frei (12.12.); HUD muss noch anbinden |
| Konto | Sitzung merken/auffrischen (Refresh-Token), Sitzung ungültig → zurück zur Anmeldung | fertig | Netz |  | Konto.gd, verschlüsselt in user:// |
| Konto | Abmelden (abmeldung.ts, ez-abmelden) | fertig | Netz |  | Netz.abmelden |
| Konto | Abmeldung nach 5 Min ohne Eingabe (abmeldung.ts) + Hinweis | teilweise | Netz | S | Netz sendet „da“-Pulse nach Eingaben; Auto-Abmeldung und Hinweis auf der Willkommensseite nicht geprüft/gebaut |
| Konto | Ein Konto – ein Gerät (Close 4409/4410, sitz.ts) | fertig | Netz |  | endgültig, Meldung, keine Wiederholung |
| Konto | Konto löschen (Passwort, POST /konto/loeschen) | fertig | Netz |  | live getestet |
| Konto | Fortschritt je Konto laden/speichern (konto.ts rpg_echtzeit_stand, ez_*-Speicher) | fehlt | Netz | M | Web gleicht lokalen Speicher mit dem Konto ab; Godot liest alles vom Server (Held, Inventar, Quests) – lokale Einstellungen/Skills-Cache fehlen |
| Konto | Heldenliste laden, Held erstellen/speichern (held.ts, heldeneditor.ts: rpg_held, rpg_held_speichern) | fertig | Netz |  | Netz.helden_laden/held_erstellen; Editor-UI liegt beim HUD |
| Konto | Held wechseln im Spiel (t:held) | teilweise | Netz | S | nur beim Anmelden (Startwaffe), kein Wechsel im Spiel |
| Konto | Welten der Liste holen (Riftmere 1 / Admin, POST /konto/welten) | fertig | HUD |  | willkommen.gd (HUD-Zweig) |
| Konto | Welt wählen und beitreten (weltid=admin, Server-Antwort weltid, rift_welt) | fertig | Netz |  | Netz.beitreten/verlassen, weltid-Antwort (12./14.12.); echte Admin-Welt nicht getestet |
| Konto | Welt wechseln / Welt verlassen (Netz.verlassen) | fertig | Netz |  | live getestet |
| Konto | Fehler melden (fehlermelden.ts, rpg_feedback_send art bug) | fertig | Netz |  | Netz.fehler_melden; Fenster beim HUD |
| Konto | Spieler melden (welt.ts meldenFenster) | fertig | Netz |  | Netz.spieler_melden; Fenster beim HUD |
| Verbindung | WebSocket ?welt=1&ort=…&weltid, Anmeldung {t:anmeldung} mit Token | fertig | Netz |  |  |
| Verbindung | Wiederverbinden mit Wartezeiten 1/2/4/8/10 s bis 60 s, Hintergrund-Puls (welt.ts, netz.ts) | fertig | Netz |  | Netz.gd _verloren/_wachhund |
| Verbindung | Ping/Puls und Zeit (t:puls) | fertig | Netz |  | alle 2 s, Neuverbindung nach 3 verlorenen |
| Verbindung | Kanal der Kampfwelt über die Welt-Verbindung (auf/zu, kanal.ts) | fertig | Netz |  | K-Rahmen |
| Verbindung | Sprache an den Server (anmeldung.sprache) | fertig | Netz |  | Einstellungen.sprache |
| Verbindung | Zustandsdeltas (zd), Gleiten, Namensliste (namen) | fertig | Netz |  | gleiten.gd, delta_leser.gd |
| Verbindung | Update-Ankündigung (t:update, updateband.ts: Countdown vor 19:00) | fehlt | Netz | S | Nachricht auswerten + HUD-Band; Neustart-Hinweis |
| Verbindung | Gast-Modus (gast_aus, Gäste ohne Konto) | entfällt (Nutzer 15.12.) | Netz | S | Kein Gast-Modus in der App (Entscheidung des Nutzers 15.12.). |
| Telemetrie | Bildzeiten (bildzeit.ts, t:bildzeit alle 2 Min, Statistik) | fehlt | Netz | S | Godot misst lokal (messung.gd), sendet nichts |
| Telemetrie | Ladezeit beim Einstieg (ladezeit.ts, t:ladezeit) | fehlt | Netz | S |  |
| Telemetrie | Lebenspunkte melden (t:leben) | fehlt | Netz | S | für Statistik; wirkt nur auf Server-Anzeige |
| Bewegung | pos (Welt) / lauf (Kampfwelt), Sprint, Richtung, halt | teilweise | Netz | S | lauf/pos/sprint fertig; richtung/halt fehlen |
| Bewegung | Hingehen, dann handeln (Laden, Bank, Gespräch, Quest) | fertig | Netz |  |  |
| Bewegung | Ausdauer/Laufenergie (sprintzustand.ts) | fertig | Netz |  | held.ausdauer |
| Bewegung | Region/Ort wechseln (t:ort), Zonen | fertig | Netz |  |  |
| Bewegung | Wegstein, Reisekarte, Schmuck reiben, Lichtsäule (t:wegstein, t:schmuck, t:teleport) | teilweise | Netz | M | wegstein fertig; schmuck (Etappe 1) und teleport (Rückfrage/5-Min-Pause) fehlen |
| Bewegung | Fähre/Schiff (t:faehre, t:schiff) | fertig | Netz |  | Ziele, Preis, Fahrt |
| Bewegung | Tod: Todeshaufen, Todesort, Wiederbeleben (todesort.ts, t:todeshaufen) | teilweise | Netz | S | Haufen/Restzeit fertig; Todesort-Zeichen auf Karten beim HUD |
| Chat | Chat öffentlich/Gruppe/Flüstern (t:chat) | fertig | Netz |  | chat_senden(text, kanal) |
| Chat | Chat-Empfang, Systemzeilen, Kanal-Farben | fertig | Netz |  | Spielzustand.chat |
| Chat | Blockieren/Blockierliste (t:blockiert) | fertig | Netz |  | Netz.blockierte/blockieren |
| Chat | Spielerkarte (Flüstern, Freund, Blockieren, Melden) | fertig | Netz |  | Netz.spieler_karte; Karte beim HUD |
| Chat | Emotes | entfällt (Nutzer 15.12.) | Netz |  | Keine Emotes (Entscheidung des Nutzers 15.12.). |
| Chat | Sprechblasen über Köpfen | fertig | Darsteller |  | blase3d, auch App |
| Gruppe | Koop-Gruppe gründen/beitreten/verlassen (gruppe.ts, Server: Gruppe, Code aus 6 Buchstaben) | fehlt | Netz | L | Nur Chat-Kanal „gruppe“ vorhanden; Gründen/Code/Beitreten/Anführer, Mitspieler in den Kampf holen fehlt |
| Freunde | Freundesliste, Anfragen (rpg_my_friends, rpg_request_friend, rpg_answer_friend) | fertig | Netz |  | Netz.freunde_* |
| Freunde | Online-Status/Ort/Kampf der Freunde (t:freunde) | fertig | Netz |  |  |
| Freunde | Zu Freund springen (t:zufreund) | fehlt | Netz | S |  |
| Freunde | Freundesanfrage live über den Weltserver (t:freundanfrage, ez-freundanfrage) | fehlt | Netz | S | Anfrage geht heute über Supabase; Live-Hinweis fehlt |
| Handel | Spieler-Handel (handel.ts: Anfrage, Angebot, annehmen, ablehnen) | fertig | Netz |  | Netz.handel_* |
| Laden | Kaufen/Verkaufen am Händler (t:kaufen, t:verkaufen, laden.ts) | fertig | Netz |  | Fenster beim HUD |
| Bank | Einzahlen/Abheben/Alles einzahlen (t:bank, bank.ts) | teilweise | Netz | S | Netz.bank_bitten sendet; Antworten/Mengen in der UI beim HUD prüfen |
| Inventar | Anlegen/Ablegen/Trinken/Fallen lassen/Tauschen (t:inv) | fertig | Netz |  | tauschen ohne Wirkungstest (Konto ohne Gegenstände) |
| Inventar | Aufheben vom Boden, Beute (t:aufheben, t:boden) | fertig | Netz |  |  |
| Inventar | Benutzen auf (Gegenstand auf Gegenstand), Mengenfenster | fertig | Netz |  | benutzen_auf, menge_fragen |
| Inventar | Pet rufen/wegschicken (t:pet) | fehlt | Netz | M | plus Pet-Figur beim Darsteller |
| Inventar | Reise-Schmuck/Ladungen am Bindestein (t:schmuck, t:splitterstein) | fehlt | Netz | M | Etappe 1 (Schalter) |
| Inventar | Wirkungen/Tränke (getrunken, wirkanzeige.ts) | fertig | Netz |  |  |
| Sammeln | Holz, Bergbau, Kräuter, Pflanzen, Fischen, Würmer, Seelenlichter (t:holz … t:licht, start/stop/Moment) | fertig | Netz |  | Listen und Ereignisse; Arbeits-Schleife für Godot (lokal, ungetestet) fehlt noch im Netz-Stand |
| Handwerk | Herstellen (t:handwerk start/glut/stop), Werkstätten, Kochen, Rezepte | fertig | Netz |  | Netz.herstellen* |
| Handwerk | Arbeit melden/anzeigen für andere (arbeit.ts, Fremder.w) | fehlt | Netz | M | Godot meldet die eigene Arbeit nicht (pos-Feld w) und liest die der anderen nicht |
| Quests | Quest-Stände, Marker, Objekte, Verfolgen (t:quests, qtext) | fertig | Netz |  | questlogik.gd |
| Quests | Quest-Dialoge (t:rede, t:antwort, t:dialogzu, t:dialog) | fertig | Netz |  |  |
| Quests | Quest abholen (t:abholen), Abschlussfenster (abschluss.ts) | fertig | Netz |  | Fenster beim HUD |
| Quests | Quest-Details/Schritte (Quest-Tab) | teilweise | Netz | S | quest_details mit Ids; Schritt-Texte fehlen in quests.json |
| Quests | Questobjekte benutzen (t:qding), Gegner untersuchen (t:untersucht) | teilweise | Netz | S | qding fertig, untersucht fehlt |
| Quests | Kampagnen (kampagne.ts: Gespräche und Kämpfe als Abfolge) | entfällt (Nutzer 15.12.) | Lead | M | Kampagnen bleiben abgeschaltet (Entscheidung des Nutzers 15.12.). |
| Quests | Boss-Eingang: öffentlich oder eigene Instanz (bosswahl.ts, t:bosswahl) | fehlt | Netz | M |  |
| Quests | Jagdaufträge (jagd.ts, t:jagd: Tafel, Wahl, Abbruch, Stand) | fehlt | Netz | L | Etappe 1; plus Fenster und Leistensymbol beim HUD |
| Kampf | Ziel wählen, Autoangriff, Stil, Spezial (t:ziel, t:auto, t:stil, t:spezial) | teilweise | Netz | S | spezial fehlt |
| Kampf | Kampf-Ereignisse (hieb, schaden, heil, block, ansage, bossphase …) | teilweise | Netz | M | Netz reicht kampf_ereignis durch; Darstellung/Effekte beim Darsteller/HUD |
| Kampf | Kampfwelt wechseln (t:welt, t:betreten) | fehlt | Netz | M | Godot hat nur die Kampfwelt „welt“; Instanzen (Boss, Kampagne) fehlen |
| Kampf | Rüstung/Waffe für Mitspieler teilen (t:ausruestung) | teilweise | Netz | S | Empfang (ang) fertig; Senden fehlt |
| Kampf | Gefahranzeige (gefahranzeige.ts: Stufe und Farbe) | teilweise | HUD | S | Daten da (held.level), Anzeige beim HUD |
| Kampf | Geschosse, Wirkungen, Todeshaufen, Boss-Ansagen | teilweise | Darsteller | M | Netz-Daten fertig; in der App übernimmt Godot die Darstellung (Boss-Ansagen/Effekte offen) |
| Spielwelt | Spielerliste der Welt (t:spieler/spielerd: Aussehen, Arbeit, Gast) | fehlt | Netz | M | Godot nutzt nur „namen“ der Kampfwelt |
| Spielwelt | Etappen/Stadtstufen/Ausbau (t:etappen, t:stufe, etappenbrowser.ts) | fehlt | Netz | M | wirkt auf Ausbau-Sichtbarkeit (ausbauDa) |
| Spielwelt | Aussehen ändern: Nias Salon (t:salon, t:aussehen) | fehlt | Netz | M |  |
| Spielwelt | Gebet/Heilstelle (t:beten) | fehlt | Netz | S |  |
| Spielwelt | Folge-Angriff: Figuren treten beiseite (t:fort) | fehlt | Netz | S |  |
| Spielwelt | Filmmodus (filmmodus.ts, t:film) | fehlt | Netz | S | Entwickler-/Marketing-Funktion |
| Sonstiges | Sammelbuch (sammelbuch.ts, Migration 058) | fehlt | Netz | M | Daten per Supabase; plus Fenster beim HUD |
| Sonstiges | Bestenliste | entfällt (Nutzer 15.12.) | Netz |  | Bestenliste nicht im Spiel, nur auf der Website (Entscheidung des Nutzers 15.12.). |
| Sonstiges | Skills/Berufe-Anzeige (skills.ts, skillfuehrer.ts) | teilweise | Netz | S | Werte aus ich/inventar; Skill-Führer-Texte beim HUD |
| Sonstiges | Einsteigertipps, Hilfen (einsteigertipps.ts) | fehlt | HUD | S | Oberfläche |
| Sonstiges | Service Worker / Erst-Download (sw.ts, download.ts) | fehlt | Lead |  | entfällt in der App (Daten im App-Paket) |
| Admin | Admin-Teleport/Ziele (t:admin_ziele, t:admin_teleport, adminmenue.ts) | fehlt | Netz | L | nur Admins in Riftmere Admin |
| Admin | Admin-Spielstand (t:admin_stand, adminspielstand.ts, Voreinstellungen) | fehlt | Netz | L |  |
| Admin | Eigener Spielstand der Admin-Welt (adminspeicher.ts: Namensraum adm:) | fehlt | Netz | M | Godot-Spielstand liegt auf dem Server; der lokale Namensraum betrifft nur Web-Speicher |

## Zusammenfassung

- Zeilen: 85 · **fertig 41 · teilweise 14 · fehlt 30**
- Die 5 größten Lücken: 1. Gruppen (Gründen, Code, Beitreten, Anführer) – L; 2. Jagdaufträge – L; 3. Admin-Menüs (Teleport, Spielstand) – L; 4. Welt-Spielerliste mit Arbeit anderer Spieler, Arbeit melden (Animation der Mitspieler) – M; 5. Etappen/Stadtstufen, Salon, Pet, Schmuck/Splitterstein, Boss-Instanzen, Kampfwelt-Instanzen – je M.
- Hinweis: Zählung per Hand klassifiziert; Zeilen „im Web-Client nicht gefunden“ (Emotes, Bestenliste) sind keine Lücke, sondern offene Fragen an die Leitstelle.
