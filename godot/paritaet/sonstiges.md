# Parität – Sonstiges (Ton, Einstellungen, Anzeige, Ansichten, Konto, Kampagne, Steuerung)

Stand 14.12.2026, Rolle Godot-Lead (Untersuchung: Quelltext und Dokus, nichts am Gerät geprüft; „teilweise“ nur anhand von Dateiköpfen und Suche beurteilt).

| Bereich | Funktion (Web-Datei) | Stand in Godot | Zuständig | Aufwand | Bemerkung |
|---|---|---|---|---|---|
| Ton | Hintergrundmusik, Dauerschleife „Sanctuary of the Ancient“ (musik.ts) | fertig | Ton | – | autoload/Ton.gd, Paket „ton“ (ci/pakete.json), Lautstärke 0,35, nur im Spiel. Herkunft/Lizenz der Datei im Repo undokumentiert (Nutzer bestätigt). |
| Ton | Start erst nach erster Berührung/Taste (Autoplay-Sperre) (musik.ts) | fehlt | Lead | S | Nur für Web-Export relevant; auf Handy/PC nicht nötig. |
| Ton | Pause, wenn App im Hintergrund ist (musik.ts) | fertig | Ton | – | Ton.gd: APPLICATION_PAUSED/FOCUS_OUT. |
| Ton | Schalter „Musik“ in den Einstellungen | fertig | Ton | – | Wirkt auf den Bus „Musik“; dazu Schalter „Effekte“ und „Umgebung“ (rechte Spalte). |
| Ton | Lautstärke-Wert | fertig | Ton | – | Einstellungen.lautstaerke → Bus „Musik“ (0,8 ≙ Web 0,35). |
| Ton | Soundeffekte (Treffer, Schritte, Sammeln, Klicks, Level-Up) | teilweise | Ton | – | Wie im Web nur die fünf Kampfklänge (Würfel, Hieb, Zauber, Heilung, Schild; js/klang.js): Treffer/Kritisch → Hieb, Heilung → Heilklang. Schritte, Sammeln, Klicks, Level-Up, Beute, Boss-Ansagen gibt es im Web nicht (neuer Inhalt, Freigabe nötig). |
| Ton | Umgebungsgeräusche, Wetter-Ton | teilweise | Ton | – | Bus und Schalter „Umgebung“ da; das Web hat keine Umgebungsgeräusche. |
| Einstellungen | Sprache DE/EN im Spiel (domsprache.ts, shared/sprache/en.ts) | fertig | HUD | S | hud/sprache.gd (Tx), texte_en.json; fehlende Sätze fallen auf Deutsch zurück. |
| Einstellungen | Sprachwahl auf Start/Willkommen (seitensprache.ts) | fertig | HUD | S | willkommen.gd; ob auch in anmeldung.gd, nicht geprüft. |
| Einstellungen | Englische Texte vollständig | teilweise | HUD | M | Abdeckung nicht gezählt; Server-/Questtexte (netz/*.json) nur deutsch. |
| Einstellungen | Dächer ausblenden | fertig | HUD | S | Einstellungen.daecher_aus. |
| Einstellungen | XP-Drops, Kampfeffekte, Kamerawackeln, Grafik scharf/flüssig | teilweise | HUD | S | Speichern in user://hud_einstellungen.cfg; wer die Werte liest, nicht geprüft. |
| Anzeige | Oberflächenmaß / Pixeldichte (uimass.ts) | teilweise | HUD | S | hud/skala.gd skaliert auf Entwurfshöhe 390/923 – anderer Ansatz, Tablets/PC prüfen. |
| Anzeige | Oberflächen-Zoom 80–120 % (zoom.ts) | fehlt | HUD | S | Kamerazoom ist ein anderes Feature (vorhanden). |
| Anzeige | Querformat erzwingen (quer.ts) | teilweise | Lead | S | project.godot orientation=4 (Querformat), stretch canvas_items/expand; „Bitte drehen“-Hinweis fehlt. |
| Anzeige | Sicherer Bereich (Kerbe, Dynamic Island) | fertig | HUD | S | Skala.sicher (Godot weiter als Web). |
| Ladezeit | Ladebildschirm (ladezeit.ts, index.html) | fertig | HUD | S | hud/laden.gd, Spielzustand.ladefortschritt. |
| Ladezeit | Aufschieben bis „Welt bereit“ (nachWeltBereit) | teilweise | Lead | S | Signal in main.gd; keine allgemeine Schnittstelle. |
| Ladezeit | Bildzeit-Messung + Meldung an Server (bildzeit.ts) | teilweise | Lead | S | netz/messung.gd; Meldung an statBildzeit nicht belegt. |
| Ladezeit | Debug-HUD (FPS, Draw Calls, Chunks, hud_log) | fertig | Lead | S | Einstellungen.debug_hud; in Release aus (Offline-Test-Knopf nur Debug). |
| Ansichten | Filmmodus für Admins, F8-Menü (filmmodus.ts, filmansicht.ts, film.ts) | fehlt | Lead | M | |
| Ansichten | Adminmenü, Adminspeicher, Adminspielstand | fehlt | HUD | M | Nur Admin-Welt in der Weltenliste (fenster_welt.gd). |
| Ansichten | Figurentest-Seite (figurentest.ts) | teilweise | Lead | S | Ersatz: haus/figurenvitrine.gd, haus/vorschau.gd. |
| Ansichten | Heldeneditor mit Aussehen und Startwaffe (heldeneditor.ts) | fertig | HUD | S | hud/figurenwahl.gd; Nahansicht des Gesichts nicht geprüft. |
| Ansichten | Nias Salon, Aussehen gegen Splitter ändern (salon.ts) | teilweise | HUD | M | Keine eigene Salon-Szene; Preisabzug/Spiegelvorschau nicht belegt. |
| Ansichten | Heldenhalle (halle.ts) | fehlt | HUD | M | Gehört zur Kampagne. |
| Update/Offline | Update-Countdown-Band 10/5/1 Min (updateband.ts) | fehlt | HUD | S | Server-Meldung nötig. |
| Update/Offline | Service Worker, Erst-Download, Offline-Zwischenspeicher (sw.ts, download.ts) | fehlt | Lead | M | Für native Fassungen unnötig (App gebündelt). |
| Update/Offline | Export für Android/iOS/Windows/Linux/Mac | teilweise | Lead | M | Presets vorhanden; iOS-Workflow läuft; Android/Mac/Windows-Workflows neu (ungetestet), siehe PARITAET.md Teil B. |
| Update/Offline | Version/Build-Anzeige | teilweise | Bugs | S | fenster_fehler.gd schickt Version mit; sichtbare Anzeige nicht gefunden. |
| Freigabe | Freigabe-Schalter abgeschalteter Teile (freigabe.ts) | fehlt | Darsteller | S | Server-Nachricht „etappen“ nötig. |
| Spielzustand | Todesort / Todeshaufen auf Minikarte und Weltkarte (todesort.ts) | teilweise | Darsteller | S | Netz.gd verarbeitet „todeshaufen“, Beuteteile in boden.gd; keine Anzeige auf den Karten. |
| Spielzustand | Gefahranzeige (gefahranzeige.ts) | teilweise | HUD | S | hud/gefahr.gd Näherung über Stufendifferenz, Web rechnet Kampfschätzung (shared/gefahr). |
| Spielzustand | Sprint und Ausdauer (sprintzustand.ts) | fertig | HUD | S | |
| Spielzustand | Kampfzeit / Weltenwechsel-Wartezeit 10 s (kampfzeit.ts) | fehlt | Darsteller | S | |
| Spielzustand | Emotes | fehlt | Darsteller | M | Vor dem Planen klären, ob das Web überhaupt Emotes hat. |
| Spielzustand | Bestenliste | teilweise | HUD | S | Web: bestenliste.html (Seite); Godot: Link öffnen. |
| Hilfe | Einsteiger-Hilfe Ankerholm, Pfeil, Quest-Hinweise (einsteiger.ts) | teilweise | HUD | M | quests.gd zeichnet „!“/„?“; Hilfe auf Minikarte und Fußpfeil nicht belegt. |
| Hilfe | Einsteiger-Tipps einmalig (einsteigertipps.ts) | teilweise | HUD | S | hud/fenster_tipp.gd; Auslöser und „schon gesehen“ nicht belegt. |
| Hilfe | Hilfe-Fenster | fertig | HUD | S | hud/gh_hilfe.gd. |
| Konto | Abmelden mit Kontoname | fertig | HUD | S | |
| Konto | 5 Min Leerlauf → Willkommen mit Hinweis (abmeldung.ts) | teilweise | Darsteller | S | Netz.gd _aktiv_zuletzt; Client-Abmeldung nach 5 Min nicht belegt. |
| Konto | Ein Konto, ein Gerät, Code 4410 | teilweise | Darsteller | S | Behandlung von 4410 nicht gefunden. |
| Konto | Anmelden, Registrieren (konto.ts) | fertig | HUD | S | |
| Konto | Konto löschen | teilweise | HUD | S | Nur Willkommen-Bildschirm (Nutzerwunsch). |
| Konto | Fehler melden (fehlermelden.ts) | teilweise | HUD | S | Fenster fertig; Netz.fehler_melden und Kontextpaket zu prüfen. |
| Kampagne | Kampagnen (kampagne.ts) | fehlt | Darsteller | L | Nur Werbetext im Gruppenfenster. |
| Kampagne | Bosswahl öffentlich/eigene Instanz (bosswahl.ts) | fehlt | HUD | M | Server-Nachricht {t:"bosswahl"}. |
| Kampagne | Quest-Abschlussfenster (abschluss.ts) | teilweise | HUD | M | Abschnitt in fenster_quests.gd, kein eigenes Fenster. |
| Etappen | Etappenbrowser (etappenbrowser.ts) | fehlt | Darsteller | M | Nachricht „etappen“ wird nicht gelesen. |
| Etappen | Splitternetz, Wegsteine binden/reisen (splitternetz.ts) | teilweise | HUD | M | Wegstein-Menü da; Splitternetz-Anzeige fehlt. |
| Etappen | Jagdaufträge (jagd.ts) | fehlt | Darsteller | M | |
| Steuerung | Tastatur am PC (E/Enter, Esc, 1–9, Umschalt, +/−) | fertig | HUD | S | STEUERUNG.md; WASD aus. |
| Steuerung | Gamepad | fehlt | Lead | M | Auch im Web nicht belegt. |
| Steuerung | Touch: Tippen läuft, Ziehen dreht, Zwei-Finger-Zoom | fertig | Lead | S | |
| Barrierefreiheit | Beschriftungen, Screenreader, Kontrast | fehlt | HUD | M | Auch im Web nur title/aria-label. |
| Teilen | Zwischenablage, Link kopieren | fehlt | HUD | S | |
| Benachrichtigungen | Push/Systembenachrichtigungen | fehlt | Lead | M | |
| Recht | Datenschutz, Impressum (Links) | fertig | HUD | S | URL_DATENSCHUTZ/URL_IMPRESSUM. |
| Recht | Kontakt, Neuigkeiten-Seiten | teilweise | HUD | S | Neuigkeiten-Kasten in willkommen.gd; Kontakt nicht gesucht. |

Zahl: 14 fertig · 23 teilweise · 17 fehlt (54 Zeilen).
Die 5 größten Lücken: (1) Ton und Musik fehlen ganz; (2) Kampagne mit Bosswahl, Heldenhalle, Abschlussfenster; (3) Etappenbrowser, Splitternetz-Anzeige, Jagdaufträge („etappen“ nicht gelesen); (4) Update-Countdown-Band, Filmmodus, Adminmenü; (5) Netz-/Zustandslücken: Kampfzeit, Code 4410, Todeshaufen auf Karten, Gamepad, Oberflächen-Zoom.
