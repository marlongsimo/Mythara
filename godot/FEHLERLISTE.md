# Fehlerliste Godot-App (Rolle Godot-Bugs)

## Übersicht (Übergabe an den Godot-Spiel-Chat, Stand 15.12.2026)

| Nr. | Kurz | Ursache | Zuständig | Stand |
|---|---|---|---|---|
| F1 | Tipp auf Boden → „Sprechen: Anselm“ | WebView-Trefferpaket (Hybrid) – mit der Abschaffung des WebView hinfällig | – | erledigt durch Umbau (reiner Godot-HUD-Betrieb) |
| F2–F5 | Lauf-Animation, Hieb-Timing, Baumstumpf, überlagerte Bodenbeschriftungen | Figuren/Welt (Details unten) | Godot-Lead | gemeldet; Stand beim Lead prüfen |
| F6, F7 | Rüstung am Helden unsichtbar; erster Sammel-Takt ohne Hieb | belegt (unten) | Godot-Bugs | behoben, gemergt |
| F8 | Kamera hakt beim Drehen | Kamera vor Heldenposition gesetzt | Godot-Bugs | behoben, gemergt |
| F9, F10 | Schild/Waffe bleiben beim Sammeln; Werkzeug zu klein | Werkzeug als Waffenteil | Godot-Bugs | behoben, gemergt |
| F11 | Heimteleport öffnet Wegstein-Menü | falsche Nachricht | Godot-Bugs | behoben, gemergt |
| F12 | NPC „Sprechen“ → „Hier ist niemand.“ | Händler sind keine Questfiguren; Server kennt sie nicht | Godot-Client | behoben (**#482**, vorher #476 nur Eintrag); Jori serverseitig nicht reproduzierbar → offen, falls der Nutzer sie noch trifft |
| F12b | Händler und Questfigur doppelt an einer Stelle | getrennte Einträge in npcs.json | Godot-Client | behoben (**#482**) |
| F-A | Aussehen beim Start nicht angewendet (Build 106 noch da: Standard-Held bis zum An-/Ablegen) | (1) leere Namensliste überschrieb held.aussehen; (2) Namensliste kam vor dem ersten Zustand, eigene Id noch unbekannt → übersprungen | Godot-Spiel | (1) #479; (2) behoben (PR „Held beim Start“), braucht Build, Test `ci/held_start_test` |
| F-B | Riesiger XP-Drop | Berufe kamen später, Basis war leer | HUD | behoben (**#479**) |
| F-C | Messanzeige ungefragt an | debug_hud Vorgabe true | Godot-Client | behoben (**#479**) |
| B1 | Tipp ins Haus ohne Bewegung/Marker | Lesetexte fingen Tipps ab (12/12 Felder im Bankhaus) | Godot-Client | behoben (**#483**) |
| B2 | Bankschalter nicht anklickbar | Treffer nur am Bodenpunkt, Modell 2,45 m hoch | Godot-Client | behoben (**#478**) |
| B3 | Bank durch die Wand | Server nahAnBank nur Abstand; Client Standfeld ohne Sichtlinie | Client + **Systeme** | Client behoben (**#478**), Server behoben (**#480**, Wandprüfung `nahAnBank`, live) |
| B4 | Minikarten-Symbole wandern | Symbole mit geglättetem Held, Bild = Schnappschuss | Godot-Client | behoben (**#478**) |
| B5 | Klick auf Minikarte läuft nicht | mouse_filter IGNORE, keine Eingabe | Godot-Client | behoben (**#478**) |
| B6 | Keine roten Gegnerpunkte | Punkte klein/unter anderen; Sichtbarkeit am Gerät nicht belegt | Godot-Client | behoben (**#483**), am Gerät prüfen |
| B7 | Keine Sprechblase beim Chat | Funktion fehlte in Godot | Godot-Client | behoben (**#508**), Build 106 |
| B8 | System-Texte zweisprachig „DE \| EN“ | Godot schreibt „DE \| EN“ in Chat/Meldungen, nichts wählte die Sprache | Godot-Client | behoben (dieser PR), Build 106 |
| B9 | Nach „Neue Inhalte“ bleibt die App stehen, erst Neustart hilft | Ladeanzeige in `start.gd`: Lambda kopierte die lokale Variable, jede Fortschrittsmeldung legte eine neue Anzeige an, keine wurde weggeräumt | Godot-Spiel | behoben (dieser PR), braucht Build; im Container nachgestellt und geprüft |
| – | Händler-Regale/alte Tresen in Waldmark | veraltete Weltdaten | Godot-Lead (baut neu) | offen beim Lead |
| – | Minikarte-Symbole „Minikarte fehlt“ (F10-Merkzettel) | siehe B4/B5 | – | erledigt |

Format je Eintrag unten: Befund · Ursache · Zuständig · Stand · Build.

## F1 – „Sprechen: Anselm“ bei Tipp auf freien Boden (Waldmark-Markt)
- **Befund:** Build 87. Tipp auf freien Boden links neben einem Marktstand → Aktion „Sprechen: Anselm“, der Held läuft in die andere Richtung. Anselm steht am anderen Ende des Dorfs.
- **Ursache:** noch nicht belegt. Geprüft und ausgeschlossen (Quelltext): Koordinaten Godot↔Seite (±6400, `_css`/`_aus_css`), Treffer-Paket-Abgleich `figurenAm` (gleicher px/py, Toleranz 2), Bodenpfad `anStelle(b)` (Quest-Radius 1,3 Felder, Anselm weit weg). Übrig: Die Liste `fig` des Treffer-Pakets enthält `npc:<Anselm>`, weil Godots Figur dieser id dort steht bzw. ein Rahmen sie trifft, während die Seite sie am anderen Ende führt (Godot-Figur und Seitenstelle gehen auseinander), oder die Brücke legt ein Paket für falsche Koordinaten ab. Entscheidet das Treffer-Log (siehe Stand).
- **Zuständig:** offen (Godot-Lead, wenn die Godot-Figur falsch steht; Brücke/Darsteller, wenn die Seite die Stelle falsch führt).
- **Systematischer Versatz geprüft (Leitstelle, 12.12.):** (1) Maßstab/(2) Ursprung: Treffer-Rechtecke und Tipp-Punkt entstehen beide in Godots Viewport-Koordinaten (stretch canvas_items/expand, Viewport = Fensterseitenverhältnis, kein Letterbox); CSS-Wert (`_css`) dient nur dem Abgleich px/py mit der Seite → kein Einfluss auf die Trefferwahl. (4) `stelleAmSchirm` im App-Betrieb rechnet nicht mit kam[16], sondern nutzt `figurenAm`; kam[16] betrifft nur Schilder und `kampfAmSchirm`/`spielerBei`. Offen (3): Rechteckgröße der Stellen (Union der 8 Modellecken, +10 px) – die Diagnose meldet jetzt `id[BreitexHöhe]`, dazu pos/css/vp/fenster/seite.
- **Fix (Leitstelle: Angleichen ans Web):** Trefferflächen für Figuren und Stellen sind jetzt die Säule am Fußpunkt wie in `stelleAmSchirm`/`kampf3d.amSchirm` (Breite min. 20 CSS-px, Radius, 0,35/0,4·Höhe; Ränder oben −8/unten +12 CSS-px; NPC 2,2 hoch r 0,45; Stellen Modellhöhe ≤6, r 0,8), Maße in CSS-Pixel über Viewport/Seitenbreite in Godot-Bildpunkte umgerechnet. `darsteller.gd` `_saeule()`. Nicht am Gerät geprüft.
- **Stand:** Diagnose erweitert (Zweig `claude/godot-bugs`): `tipp`/`lang` melden jetzt je getroffener Figur den Godot-Ort (`id@x,z`); die Brücke meldet die Seitenstelle und den Abstand zum Boden-Treffer (`Treffer …` in `__rmTreffer()`). Ein Tipp auf die Stelle genügt, danach beide Zeilen vergleichen.
- **Build:** 87 (Fehler); Diagnose ab nächstem Build.

## F2 – Held gleitet nach einigen Schritten ohne Lauf-Animation (Godot-Lead)
- **Befund:** Build 89. Der Held läuft ein paar Schritte mit Animation, dann gleitet er ohne Animation weiter.
- **Ursache:** `main.gd _anim` stellte nur die beiden Standard-Clips `ruhe`/`lauf` der Figur auf Schleife. Der Darsteller wählt aber je Waffenklasse Varianten (`gehen_2h`, `gehen_bogen`, `gehen_buch`, `laufen`, `laufen_*`); die liefen einmal durch (~1 s) und standen dann. Dazu konnte eine Einmal-Bewegung (`ueber`, z. B. angriff) die Geh-Animation überdecken, solange die Figur noch fuhr.
- **Fix:** Alle Clips mit Präfix gehen/laufen/ruhe/hieb/angeln/werk_/schild_laufen/block laufen in Schleife; solange die Seite die Figur bewegt (Ziel offen oder 260 ms Nachlauf), hat die Geh-/Lauf-Animation Vorrang vor jeder Einmal-Bewegung.
- **Beleg:** Selbsttest `dfix` – „Clips ohne Schleife nach _anim: keine (ok)“; „während Gehen läuft Clip gehen“ (trotz gesetztem `angriff`).
- **Stand:** behoben, Build 92.

## F3 – Hieb-Animation (Bergbau) startet zu früh (Godot-Lead)
- **Befund:** Build 89. Beim Bergbau startet die Hieb-Animation schon beim Losgehen, vor dem Ankommen an der Ader.
- **Ursache:** Godot spielte `fa{was:"beil"|"werken"|"angeln"}` sofort, auch wenn die Seite den Befehl noch während der Anlaufphase schickt.
- **Fix:** `fa` beil/werken/angeln wird ignoriert, solange die Figur mehr als 0,35 Felder vom Ziel entfernt ist (unterwegs); am Standplatz spielt er im Takt der Server-Befehle. Kein Werkzeug in der Hand beim Anlaufen.
- **Beleg:** `dfix` – „beil unterwegs → Werkzeug in der Hand: false“, „beil am Standplatz → true“.
- **Stand:** behoben, Build 92. Falls die Seite den Befehl SELBST zu früh schickt (vor dem Ankommen), liegt der Rest bei Brücke/Darsteller – dann bitte Sende-Zeitpunkt der Seite prüfen.

## F4 – Gefällter Baum: Stumpf so groß wie der Baum (Godot-Lead)
- **Befund:** Build 89. Der Stumpf ist so breit wie die Baumkrone und mannshoch.
- **Ursache:** `skilling.gd _bauen` skalierte das Leer-Modell auf die SOLL-Höhe des Baums (2,47 m). Im Web bekommt es den Maßstab des vollen Modells (`sammeln3d.ts`: gleicher Faktor f).
- **Fix:** Leer-Modell übernimmt `inst.scale` des vollen Modells (gilt auch für leere Erzadern/Pflanzen).
- **Beleg:** `dfix` – „Baum 2,47 m, Stumpf 0,85 m“.
- **Stand:** behoben, Build 92.

## F5 – Beschriftungen am Boden überlagern sich („TRAININGS“ über „LEDERPANZER“, „EICHENSTAMM“ über SOLO-Knopf)
- **Befund:** Build 89 (Screenshot des Nutzers).
- **Ursache:** Godot zeichnet keine Boden-Beschriftungen; die Namen kommen von der Seite (Boden-Beutelisten/Anzeigen der Seite, `bd`). Godot meldet nur `bd`-Stellen.
- **Zuständig:** Brücke/Godot-Bugs: Anordnung der Seitenbeschriftung bei Godot-Betrieb (Web ordnet sie über die Bildschirmprojektion an; die Godot-Kamera-Matrix `kam[16]` kommt jede 2. Frame). Prüfen: Position der Namen nach `aufEbene()` und ob Höhen `fig:{id:y}` auch für Bodenstellen gesendet werden müssten.
- **Befund Godot-Bugs:** Die Seite platziert die Namen im Godot-Betrieb wie im Web: `schildAn(nm, d, x, hoehe+0.75, y)` über `aufEbene()` (kam[16]); CSS `.ez-name3d` ist `nowrap`, kein Umbruch. Eine Überlappungsvermeidung gibt es auch im Web nicht: liegen mehrere Gegenstände auf demselben Feld (Training-Set), stehen ihre Schilder an derselben Stelle übereinander. Godot ist unbeteiligt. Vorschlag (Darsteller, `spielwelt.ts` bodenZeichnen): Schilder je Feld nach Reihenfolge um ~0,3 Höhe staffeln. „EICHENSTAMM über SOLO-Knopf“ ist ein HUD-Z-Order-Thema (Schilderebene über HUD): Prüfung bei der Brücke.
- **Z-Order (Brücke):** Nach den Stapelregeln liegt die Schilderebene unter dem HUD (`.ez-ebene3d` z=1 in `#ez-feld`, fixed; `#ez-kampfart` z=6/3 danach); belegt im Chromium-Test. Messung am Gerät fehlt: im Bau `web.js("__rmStapel(x,y)")` am SOLO-Knopf abfragen (Zeile an Brücke). Bis dahin keine Änderung.
- **Stand:** Überlappung: Fix bei Darsteller offen. Z-Order: wartet auf Gerätemessung.

## F6 – Rüstung/Helm am eigenen Helden nicht sichtbar (seit Build 84, auch 89)
- **Befund:** Held zeigt nur Grundkleidung plus Schwert und Schild, keine angelegte Rüstung, kein Helm.
- **Ursache (belegt):** Die Seite schickt `teile = angelegteEbenen()` = die `ebenen`-Namen der Gegenstände (z. B. `ruestung.brust.eisenwacht`). `Aussehen.ausr_aus_teilen` verlangte aber, dass ALLE Teile-Dateinamen aus `daten/ausruestung.json` gesendet wurden (z. B. `ruestung.brust.plattenpanzer.selten`; die Datei trägt die „ersetzt“-aufgelösten Namen). Abgleich aller 64 Gegenstände mit Ebenen aus `shared/gegenstaende.ts` (@f63b1e252) gegen die json: 14 passen nicht (lederpanzer, magiepanzer, eisenwacht + Helm + Beinschienen, jäger*, magier*, raben*), alle anderen (Eid-Waffen, Plattenpanzer.mythisch …, Name gleich) passen. Die Selbsttests liefen mit den Teile-Namen und blieben deshalb grün.
- **Zuständig:** Godot-Lead (Empfänger/Werkzeug, `figuren/aussehen.gd`, `bauen_ausruestung.py`).
- **Behoben (Zweig `claude/godot-bugs`):** `bauen_ausruestung.py` schreibt je Gegenstand zusätzlich `ebenen`; `ausr_aus_teilen` nimmt einen Gegenstand an, wenn alle seine Ebenen ODER alle seine Teile-Namen gesendet wurden. `daten/ausruestung.json` entsprechend nachgetragen (die Pipeline erzeugt sie ohnehin neu). Simulation über alle Gegenstände: jeder wird einzeln erkannt; Volloutfit Eisenwacht+Schwert+Schild ergibt Brust, Beine, Kopf, Waffe, Nebenhand.
- **Stand:** Fix liegt vor, nicht auf dem Gerät getestet (kein Godot im Container). Prüfung am Gerät: Eisenwacht-Set anlegen.
- **Build:** 84–89 betroffen.

## F7 – Erster Takt beim Sammeln ohne Hieb-Animation
- **Befund:** Gibt es an einer Sammelstelle sofort im ersten Takt Ertrag, läuft keine Hieb-Animation.
- **Ursache (belegt):** Die Reihenfolge ist richtig: Server sendet je Takt zuerst `hieb`, dann den Ertrag (`sammeln.ts:136`); die Seite schickt bei `hieb` `fa{beil}`. Der Ertrag ändert das Inventar → `ez-inventar` → `figur.ausruesten(...)`. Der Empfänger baute den Helden bei JEDEM `ausruesten` neu (`_fweg` + `_fig_bauen`), auch ohne Änderung der Teile: laufender Hieb und Werkzeug in der Hand gehen verloren. Im Web gibt es das nicht (three-Figur liest die Quelle selbst).
- **Zuständig:** Godot-Lead (`darsteller.gd` `_fa` „ausruesten“).
- **Behoben (Zweig `claude/godot-bugs`):** Ist der berechnete Figurenschlüssel (`_art_key`) unverändert, wird nicht neu gebaut. Zusätzlich: ein wegen „unterwegs“ ignorierter Hieb (beil/werken/angeln) wird gemerkt (1,5 s) und beim Ankommen nachgeholt.
- **Stand:** Fix liegt vor, nicht auf dem Gerät getestet. Prüfung: Baum fällen, Ertrag im ersten Takt, Hieb sichtbar.
- **Build:** alle mit Darsteller-Betrieb.

## F8 – Kamera fühlt sich beim Drehen unrund an, hakt (Build 96, Godot-HUD-Betrieb)
- **Befund:** Drehen der Kamera ruckelt.
- **Ursache (Quelltext, nicht gemessen):** `main._process` setzt die Kamera (`_kamera_setzen`) VOR dem Knoten `figuren.gd` (Kind von main, läuft danach): erst dort bekommt der Held seine Position (`Netz.darstell_pos`). Die Kamera folgt dem Helden also immer um ein Bild verspätet; beim Laufen oder Drehen entsteht Unruhe zwischen Held und Kamera. Eingabe selbst gleich dem Web (Gieren 0,006 rad/px, Neigung 0,25°/px ≈ 0,0044 rad/px gegen 0,004; Grenzen 22–82° gegen 24–77°) – unauffällig; es fehlt nur die Zwei-Finger-Drehung des Webs.
- **Zuständig:** Godot-Lead (`main.gd`/`figuren.gd`).
- **Behoben (Zweig `claude/godot-bugs2`):** `figuren.gd` ruft nach der Heldenposition `haupt._kamera_setzen()` auf. Messhilfe: Startargument `kamlog` gibt alle 2 s `KAMLOG Bilder, Bildzeit Ø/max, max Nachhängen` aus (Nachhängen soll ~0 sein).
- **Stand:** Fix liegt vor, nicht gemessen (kein Godot im Container). Prüfung am Gerät: mit/ohne `kamlog` laufen und drehen; bleibt es unrund, stimmt die Bildzeit (max) nicht.

## F9 – Beim Sammeln bleiben Schild und Waffe in der Hand (Build 96, Godot-HUD-Betrieb)
- **Befund:** Animation passt, aber kein Beil/keine Spitzhacke in der Hand.
- **Ursache (belegt):** Das Werkzeug-in-der-Hand lag nur im Darsteller-Betrieb (`darsteller.gd` `_werkzeug_an` auf Befehl `fa beil`); im HUD-Betrieb läuft Sammeln über `Spielzustand.sammeln` und `figuren.gd` (`_arbeit_anim`), dort gab es nichts.
- **Zuständig:** Godot-Lead (`figuren.gd`).
- **Behoben (Zweig `claude/godot-bugs2`):** `figuren.gd` `_werkzeug_pruefen`: solange `Spielzustand.sammeln.aktiv`, kommt das Werkzeug der Server-Kennung (`holzbeil_<stufe>`/`spitzhacke_<stufe>`, Standard `_training`; Angeln `angelrute`; Kraut/Pflanze/Licht/Wurm mit der Hand) aus `modelle/utensilien` in die rechte Hand, Waffe und Schild werden verborgen; nach dem Sammeln kommt alles zurück. Dateinamen wie im Web (BEIL_MODELL/HACKEN_MODELL), gegen die echten Dateien in `img/objekte3d/skilling/utensilien` geprüft. Selbsttest `pruefe_werkzeug.gd` (headless): `godot --headless --path . -s pruefe_werkzeug.gd`.
- **Stand:** Fix liegt vor, Namenszuordnung im Trockenlauf ok, Godot-Test und Sichtprüfung am Gerät offen.

## Für Montag (14.12.) – vom Nutzer gemeldet, NICHT jetzt umsetzen (Screenshot aus Build mit F8/F9-Stand)
- **F10 Minikarte fehlt weiterhin:** Der Kompassring oben rechts ist leer (nur „N“), die Karte darin wird nicht gezeichnet. Ursache offen; prüfen: `hud/minikarte.gd` (Karte im Ring, Daten/Textur), im Vergleich zum Web.
- **F11 Spitzhacke winzig in der Hand:** Das Werkzeug aus F9 ist viel zu klein (Skalierung `0,55 / größte Kante` in `figuren.gd` `_werkzeug_an`, evtl. Modell mit Fremdkörpern/Skalierung in der GLB oder Maß des Webs anders). Web-Größe der Werkzeuge nachmessen (held3d.ts beilHieb), Griffrichtung mitprüfen.
- **F12 Heimteleport öffnet Wegstein-Teleport:** Die Aktion „Heimteleport“ öffnet stattdessen das Wegstein-Teleportfenster. Ursache offen; prüfen: Verknüpfung Knopf/Aktion im HUD (`hud/…`) und `Netz`-Kennung, im Vergleich zum Web (Reisen/Wegstein-Menü).

## F10 – Werkzeug beim Sammeln zu klein in der Hand (Build 97, Godot-HUD-Betrieb) [Nummern der Leitstelle; mein Merkzettel F11/F12 = diese Fälle]
- **Ursache (belegt):** `figuren.gd` skalierte das Utensil-Modell frei auf 0,55 / größte Kante. Das Web (`held3d.ts beilAnhaengen`, `werkzeugTeil`) nimmt dagegen dasselbe **Waffenteil der Figur** (`waffe.holzbeil.<stufe>`, `waffe.spitzhacke.<stufe>`, `waffe.angelrute`, `waffe.hammer`, `waffe.messer`) – gleiche Lage und Größe wie angelegt in der Hand.
- **Zuständig:** Godot-Lead (`figuren/figuren.gd`, `bauen_ausruestung.py`).
- **Behoben (Zweig `claude/godot-bugs3`):** `_werkzeug_an` hängt das Waffenteil aus `modelle/figuren/held4<g>_teile/` über `main._teil_anhaengen` (wie die angelegte Waffe) an; Ersatz nur noch, wenn das Teil fehlt. `bauen_ausruestung.py` nimmt zusätzlich `waffe.angelrute/hammer/messer` ins Paket (Quelldateien in `img/figuren-echt3d/held4*.teile` vorhanden; Beil und Spitzhacke aller Stufen waren schon über `ausruestung.json` drin). Test `pruefe_werkzeug.gd` prüft nun auch die Teile-Dateien (wenn das Paket gebaut ist).
- **Stand:** Fix liegt vor, Namens- und Dateilage geprüft, Sichtprüfung am Gerät offen. Gilt für Beil, Spitzhacke und Angelrute.

## F11 – Heimteleport öffnet das Wegstein-/Bindestein-Menü (Build 97)
- **Ursache (belegt):** Der HUD-Knopf „Teleport“ öffnete `fenster_teleport.gd` (Wegstein-Menü). Im Web ist der Knopf/die Taste T der Heimteleport: `senden({t:"teleport"})`, Antwort `{t:"teleport", ok, rest, x, y, text}` (welt.ts `teleportFragen`, anschluss.ts `teleport`/`reise`): in der Waldmark Hinweistext, sonst Server prüft die Pause (5 Minuten), bei ok Versetzen zu (x,y) bzw. HEIM (6448 / 6437,5), sonst „Der Teleport sammelt noch Kraft – noch m:ss“.
- **Zuständig:** Godot-HUD/Netz (hier vom Bugs-Zweig behoben).
- **Behoben (Zweig `claude/godot-bugs3`):** `Netz.heimteleport()` + `_heimteleport_antwort()` (gleiche Nachricht wie das Web, `_versetzen` wie beim Wegstein); `hud.gd _menue("teleport")` ruft es direkt auf. Das Wegstein-Menü bleibt dem Wegstein-Reiben vorbehalten.
- **Stand:** Fix liegt vor, nicht am Gerät/Server geprüft (kein Godot/Server im Container). Gerätetest: außerhalb der Waldmark Knopf drücken → Reise zum Heimort; sofort nochmal → „sammelt noch Kraft“; in der Waldmark → Hinweis. Taste T im Godot-HUD nicht geprüft.

**F12 Nachtrag (Jori, Lene):** Lene (`laden_zunft_wache_kraeutergarten`) ist ein Händler → derselbe Fehler, mit dem lokalen Händlergespräch behoben. Jori (`jori`, Quest `die_gesperrte_strasse`): die echte Server-Logik (`questbau.ts dialog`/`figurDa` mit den Ständen neu/angeboten/auftrag_1/fertig/abholbereit) liefert für Jori in **jedem** Stand einen Dialog (fertig: „Die Wagen fahren wieder! …“). „Hier ist niemand.“ ist bei Jori daher aus dem Code nicht erklärbar – nicht reproduziert. Nötig: genaue Meldung/Zeit, ob wirklich Jori (nicht eine überlagerte Figur) angetippt wurde. 22 Figuren stehen doppelt (Händler + Questfigur am selben Platz); im Web fasst `anStelle` sie zusammen, in Godot liegen sie übereinander (offen, kein Fehlerbild „niemand“).
## F12 – NPC „Sprechen“ → „Hier ist niemand.“, kein Dialog (Meldung 15.12., Build 104)
- **Befund:** Im Aktionsmenü „Sprechen“ bei NPCs: Chat „Hier ist niemand.“, es öffnet sich kein Gespräch.
- **Ursache (belegt):** `figurenmenue.gd` schickte `{t:"rede", npc}` für JEDEN NPC. 125 von 228 NPCs sind Händler/Bewohner (`laden_*`), keine Questfiguren; der Server (`quests.ts reden`: `figurDa(id)`) kennt nur Questfiguren und antwortet „Hier ist niemand.“. Nachrichtentyp, Felder und ids sind korrekt (ids in `netz/quests.json`/`npcs.json` frisch aus `realtime/shared` erzeugt = unverändert; Server-Dateien seit 09.12 unverändert). Das Web redet mit Händlern LOKAL (`haendler3d.ts haendlerReden`).
- **Zuständig:** HUD/Godot (Client).
- **Behoben (Zweig `claude/npc-reden`):** Händler/Bewohner: lokale Rede wie im Web (`hud/haendlerrede.gd`, Daten `netz/haendler.json` aus `shared/laeden.ts`, EN in `hud/texte/haendler.json`): Gruß oder weitere Zeile, „Nein danke.“/„Laden ansehen“ (Bewohner: „Auf Wiedersehen.“), dann Abschied. Gilt für Menü „Sprechen“ und Antippen (vorher öffnete das Antippen direkt den Laden). Questfiguren bleiben beim Server. Test `ci/haendler_test.tscn`.
- **Stand:** Fix liegt vor. Questfiguren ohne aktuellen Dialog bekommen weiter „Hier ist niemand.“ (wie im Web). Client-Fix: kommt mit dem nächsten Build (GDScript, kein Nachladen).
- **F12 Doppelfiguren (behoben):** 23 Händler (`laden_*`) standen mit der Questfigur gleichen Namens an derselben Stelle. `Netz._npcs_setzen` fasst sie jetzt zusammen wie das Web (`anStelle`): die Questfigur bleibt, der Laden hängt an ihr. Kurzer Tipp = Händlergruß mit „Laden ansehen“, Menü „Sprechen“ = Quest-Gespräch, „Handeln“ = Laden. Test `ci/npcs_zusammen_test` 5/5.


## F-A – Beim Spielstart nicht das gewählte Aussehen (Meldung des Nutzers 15.12.)
- **Befund:** Beim Start Standardfigur (Irokese, helles Hemd); erst nach An-/Ablegen eines Ausrüstungsteils das gewählte Aussehen.
- **Ursache (wahrscheinlich, nicht am Gerät belegt):** `Netz.gd` (Namensliste) setzte `held.aussehen` bei jeder Liste neu aus `_aussehen(id)`; fehlt dort der Eintrag, ist das `{}` und überschrieb das gewählte Aussehen → `Aussehen.art_fuer` lieferte die Standardfigur. Erst die nächste Liste (nach Ausrüstungswechsel) enthielt es.
- **Behoben:** eine leere Meldung überschreibt ein vorhandenes Aussehen nicht mehr.
- **Zuständig:** Godot-Client (Netz). **Build:** ab 105. **Stand:** am Gerät zu prüfen (Start mit Nicht-Standard-Frisur).
- **Build 106 (Nutzer über Leitstelle):** Beim Start weiter der Standard-Held; Aussehen und Ausrüstung erst nach An-/Ablegen.
- **Zweite Ursache (belegt):** Die eigene Id (`Netz._held_id`) setzt erst der erste Zustand. Kommt die Namensliste vorher (Regelfall beim Betreten), wird sie für den Helden übersprungen; die nächste kommt erst, wenn sich die Ausrüstung ändert.
- **Fix:** Beim Anlegen des Helden im Zustand Aussehen, Waffe und Ausrüstungsnamen aus der schon vorhandenen Namensliste nachtragen. Test `ci/held_start_test.tscn` (ohne Fix rot, mit Fix grün). Am Gerät nicht geprüft.

## F-B – Riesiger XP-Drop bei der ersten Aktion (Meldung des Nutzers 15.12.)
- **Befund:** erste Aktion nach dem Start → riesiger XP-Drop.
- **Ursache:** `hud/xpdrops.gd` nahm den ersten Held-Stand als Basis. Berufe kommen aber erst mit dem Inventar (`Netz._inventar` setzt `held.berufe`), also nach dem Kampf-Stand: die Basis war leer, der Berufsstand wurde als Zuwachs aus 0 gewertet.
- **Behoben:** nur Werte, die in der Basis schon vorkamen, zählen als Zuwachs; ein nachgereichter Stand ist Basis. Test `ci/xpdrops_test` 3/3.
- **Zuständig:** HUD. **Build:** ab 105.

## F-C – Messanzeige oben links ungefragt an (Meldung des Nutzers 15.12.)
- **Ursache:** `Einstellungen.debug_hud` stand auf `true`; ältere Einstellungsdateien enthalten es mit true gespeichert.
- **Behoben:** Vorgabe `false`, neuer Speicherschlüssel `debug_hud_an` (alte Werte zählen nicht mehr); einschaltbar im Admin-Fenster (Reiter Spielstand, „Messanzeige an/aus“, wirkt für die Zahlen sofort, die Debug-Leiste beim nächsten Start).
- **Zuständig:** Godot-Client. **Build:** ab 105.


## B1 – Tipp ins Haus bewegt den Helden nicht, kein Zielmarker (Meldung des Nutzers 15.12., Build 104)
- **Ursache (belegt, gerechnet):** `orte.gd _interaktion_bei` fing jeden Tipp ab, der ≤ Radius+0,4 an einem Lesetext (Schild, Haustür, Bankschalter-Text) lag, zeigte nur den Text im Chat und kehrte mit „verarbeitet“ zurück – `_laufen_nach` (und damit der Marker) kam nie. Im Waldmark-Bankhaus lagen alle 12 Innenfelder im Radius der Interaktionen (Schalter links/rechts, bank_tuer): 12 von 12 → kein Tipp ging durch. Das Raster (Tür offen, Innenraum frei) und der Strahl (reine Bodenebene) waren nicht die Ursache.
- **Behoben:** Bankschalter-Texte entfallen (Station hat eigenen Treffer); Lesetexte fangen nur noch ≤ 1,0 Feld ab und lassen den Tipp danach weiterlaufen (Text im Chat + Held läuft hin); Türen/Eingänge mit Ziel behalten ihren Radius. Nach der Änderung: 0 von 12 Innenfeldern abgefangen.
- **Zuständig:** Godot-Client (orte.gd). **Build:** ab 105.

## B6 – Minikarte ohne rote Gegnerpunkte (Meldung des Nutzers 15.12.)
- **Befund/Ursache:** Das Zeichnen der Gegnerpunkte war da (`minikarte.gd`), aber klein (5 px), vor NPC/Spielern gezeichnet, ohne Leuchten; im Web sind sie 7 px mit schwarzem Ring und Leuchten (`#ez-karte u.feind`). Dass sie am Gerät gar nicht sichtbar waren, ist nicht belegt.
- **Behoben:** Gegner zuletzt gezeichnet, Radius 3,6 + Ring + Leuchten, Tote ausgelassen. **Stand:** am Gerät prüfen.

## B7 – Keine Sprechblase über der Figur beim öffentlichen Chat (Meldung des Nutzers, Build 104/105)
- **Ursache (belegt):** In Godot gab es Sprechblasen gar nicht (kein Code); das Web zeigt sie über `blase3d` (welt3d/mitspieler.ts). Nicht die Zuordnung war kaputt – es fehlte die Funktion.
- **Behoben:** `figuren.gd _blase` (auf `Spielzustand.chat_neu`): nur öffentlicher Chat, Absender-Kennung `i` per `int()` (Float-sicher) auf Held bzw. `Spieler_<id>`, Label3D mit Billboard über dem Kopf, höchstens 60 Zeichen, 3,5 s + 60 ms je Zeichen (max. 9 s), neue Blase ersetzt die alte. Test `ci/blase_test` 4/4. **Build:** 106.

## B8 – System-Texte im Chat zweisprachig („Deutsch | English“) (Meldung des Nutzers, Build 104/105)
- **Ursache (belegt):** Godot-eigene Texte (`Netz.gd _system(...)`, `orte.gd _chat(...)`, `Spielzustand.melden`) stehen als „Deutsch | English“; das Web trennt das nach Sprache, Godot zeigte den rohen Text. Vom Server kommende Texte sind schon in der Sprache des Spielers (`inSprache`).
- **Behoben:** `Tx.wahl()` (hud/sprache.gd) zeigt nur die Hälfte der gewählten Sprache; angewendet in `Tx.t` (alle Fenster/Meldungen/Titel), im Chat für Systemzeilen, in der Tatanzeige. Test `ci/zweisprachig_test` 6/6. **Build:** 106.
- **Offen/Hinweis:** Texte, die „ | “ aus anderem Grund enthalten und eine gerade Teilezahl haben, würden halbiert – bisher nicht gefunden.

## B9 – App bleibt nach „Neue Inhalte“ stehen (Build 106)
- **Befund (Nutzer):** Sind die neuen Inhalte geladen, bleibt die App beim Bildschirm „Neue Inhalte“ stehen. Erst nach Schließen und erneutem Öffnen geht es weiter.
- **Ursache (belegt):** `start.gd _inhalte_laden` legte die Anzeige in einem Lambda an und merkte sie in lokalen Variablen (`cl`, `balken`, `text`). GDScript-Lambdas kopieren lokale Variablen; die Zuweisung im Lambda kam nie nach außen. So entstand bei JEDER Fortschrittsmeldung (alle 0,1 s je Download) eine neue, fast schwarze Vollbild-Anzeige, und am Ende wurde keine weggeräumt (`cl` außen blieb `null`). Das Spiel lief dahinter weiter, war aber verdeckt. Beim Neustart gibt es nichts zu laden, also keine Anzeige.
- **Nachgestellt:** Pakete lokal gebaut (`ci/pakete_bauen.py --lokal`), lokaler Server, leerer Zwischenspeicher, App mit `-- inhalte`: nach 40 s noch „Inhalte aktuell“ über alten Texten. Mit Fix: Anmeldung erscheint direkt nach dem Laden.
- **Fix:** Anzeige in Feldern des Skripts (`_lade_cl`, `_lade_balken`, `_lade_text`), eine Anzeige, wird nach dem Laden entfernt. Test `ci/ladeanzeige_test.tscn`.
- **Verdacht Erststart-Absturz (#496):** Beim ersten Start mit großem Download stapelten sich hunderte durchsichtige Vollbild-Ebenen übereinander; das kann auf dem iPhone den Speicher bzw. die Grafik überlasten. Nicht belegt – nach dem nächsten Build beobachten.
- **Stand:** behoben, braucht neuen Build (GDScript, kein Nachladen).
