# Parität – Welt, Figuren, Kampf, Skilling, Orte, Kamera, Effekte

Stand 14.12.2026, Rolle Godot-Lead (Untersuchung durch Quelltext-Suche und Dateiköpfe, nichts am Gerät geprüft; „fertig“ nur, wenn die Umsetzung im Godot-Code gefunden wurde).

| Bereich | Funktion (Web-Datei) | Stand in Godot | Zuständig | Aufwand | Bemerkung |
|---|---|---|---|---|---|
| Welt | Gelände aus Höhen-/Splatmap, Chunk-Streaming (motor.ts, welt3d.ts) | fertig | Lead | S | skripte/gelaende.gd, welt.gd; iPhone-Bestätigung offen |
| Welt | Wasserflächen, Gewässer (motor.ts) | fertig | Lead | S | WASSER_SHADER in szene.gd; Wellen/Schaum nicht mit Web verglichen |
| Welt | Brücken, Straßen, Wege | fertig | Lead | S | Szenen-Dump + Splatmap |
| Welt | Himmel, Nebel, Sonne, Umgebungslicht | fertig | Lead | S | main.gd _umgebung_bauen; zusätzlich Stil „Modern“ |
| Welt | Schattenfleck unter Figuren (fleck.ts) | teilweise | Lead | S | Godot hat echte Schatten; Handy-Tragfähigkeit ungetestet |
| Welt | Wetter: Schneesturm Frostkrone (wetter3d.ts) | fehlt | Lead | M | darsteller.gd: "wetter": pass |
| Welt | Tageszeit | fehlt | Lead | S | Im Web nicht belegt; nur Abend im Vorspann; eher kein Ziel |
| Welt | Gehraster, Kollision, Wegsuche A* (spielwelt.ts) | fertig | Lead | S | main.gd _frei, _weg_suchen |
| Welt | Weltwechsel, Ausgänge zwischen Regionen | teilweise | Lead | M | Netz.verlassen/Weltwahl da; Orts-Ein-/Ausgänge fehlen (nur Oberwelt) |
| Welt | Untergrund, Höhlen, Türme, Eingänge mit Treppen | fehlt | Lead | L | Weltdaten nur Oberwelt |
| Gebäude | Gebäude außen aus Bauplänen (bauten.ts) | fertig | Lead | S | welt.gd MultiMesh, Shader „klar“ |
| Gebäude | Innenräume betretbar | teilweise | Lead | M | Nur Waldmark; keine Obergeschosse |
| Gebäude | Dächer beim Betreten ausblenden + Schalter | fertig | Lead | S | main.gd _daecher_pruefen |
| Gebäude | Türflügel öffnen bei Nähe | fehlt | Lead | M | Türen stehen starr |
| Gebäude | Windmühlenflügel drehen | fehlt | Lead | S | Flügel-Modell da (bauten_klar.py), keine Drehung |
| Gebäude | Zaun und Palisade mit Drehung (reihe.ts) | teilweise | Lead | S | Ausrichtung nach Nachbarn ungeprüft |
| Gebäude | Weltobjekte mit eigenem glb (weltglb.ts) | fertig | Lead | S | Kleinteile/Sonderorte |
| Gebäude | Esse und Amboss der Schmiede (werkstatt.ts) | fertig | Lead | S | skilling.gd, flammen.gd |
| Gebäude | Heldenhalle, Dorf-Platzhalter, gemalte Stadt (halle/dorf/stadt/ort.ts) | fehlt | Lead | S | Alter 2D-Bestand, in Godot nicht nötig |
| Natur | Bäume und Büsche instanziert (deko3d.ts, natur.ts) | fertig | Lead | S | mit Server alle, offline 30 % |
| Natur | Felsen, Kleinteile, Pflanzen als Deko | fertig | Lead | S | |
| Natur | Gras und Blumen im Wind | fertig | Lead | S | nur Godot (modern.gd) |
| Natur | Baum durchsichtig, wenn Held unter der Krone steht (holz3d.ts) | fehlt | Lead | S | |
| Natur | Wind in Baumkronen, pulsierende blaue Adern | teilweise | Lead | M | Modell steht; Wind/Pulsieren nicht gefunden |
| Figuren | Held v4: Mann/Frau, Frisur, Bart, Haar, Haut | fertig | Lead | S | aussehen.gd, main.gd _held_bauen |
| Figuren | Ausrüstung am Held, Helm-Verdeckung | fertig | Lead | S | |
| Figuren | Amulett am Helden (amulett.ts) | fehlt | Lead | M | |
| Figuren | Rüstung anderer Spieler | teilweise | Lead | S | Code fertig, wartet auf Server (PR #383) |
| Figuren | Mitspieler als Figur | fertig | Lead | S | figuren.gd |
| Figuren | Namensschild Mitspieler | fertig | HUD | S | hud/ueberkopf.gd |
| Figuren | Sprechblasen über Figuren | fehlt | HUD | M | Chat nur im Chatfenster |
| Figuren | Feste NPCs: Händler, Questgeber, Wachen | fertig | Lead | S | |
| Figuren | Wandernde NPCs, Handwerker mit Hammer | teilweise | Lead | M | Wanderer Deko; Handwerker fehlt |
| Figuren | Namensschilder NPCs/Händler | teilweise | HUD | S | nur Questfiguren |
| Figuren | Gegner: alle 83 Arten | fertig | Lead | S | bauen_gegner.py |
| Figuren | Lebensbalken über Gegnern und Mitspielern | fertig | HUD | S | am Gerät ungetestet |
| Figuren | Schadens- und Heilzahlen | fertig | HUD | S | |
| Figuren | Gefahrenfarbe und Stufe des Gegners | fertig | HUD | S | hud/gefahr.gd (Näherung) |
| Figuren | Tiere: Ziegen, Schafe, Murmeltiere | fertig | Lead | S | skripte/tiere.gd |
| Figuren | Haustiere / Pets | teilweise | Darsteller | M | nur Neutral-Modell; Pet-Modelle/Folgen fehlen |
| Figuren | Animationen Gehen/Laufen/Ruhe, Tempo-Skalierung | fertig | Lead | S | ×1,12 / ×0,86 |
| Figuren | Waffenklassen: Hieb, Stich, Zweihand, Bogen, Stab, Haltung | fertig | Lead | S | |
| Figuren | Tod-Animation | fertig | Lead | S | |
| Figuren | Hit-Reaktion und Angriffsbewegung | teilweise | Lead | S | figuren/kampf.gd neu, ungetestet |
| Figuren | Figur kommt / tritt beiseite (quest3d.ts) | fehlt | Lead | M | |
| Figuren | Arbeitsbewegungen fremder Spieler (arbeit3d.ts) | teilweise | Darsteller | M | nur Darsteller-Betrieb |
| Figuren | Figurenwahl, Heldeneditor, Vorschau | fertig | HUD | S | |
| Figuren | Salon / Spiegel: Aussehen ändern | teilweise | HUD | M | kein eigener Salon |
| Figuren | Kopfbilder / Chatheads im Dialog | teilweise | HUD | S | |
| Figuren | Ausrüstungs-Vorschaubilder (teilbild/heldbild) | teilweise | HUD | S | nur Symbolbilder |
| Figuren | Modulare 2D-Figuren (modulfigur/figuren3d) | fehlt | Lead | S | Altbestand, nicht nötig |
| Kampf | Zielwahl per Tipp, Server-Kampf | fertig | Lead | S | |
| Kampf | Zielring am Boden | teilweise | Lead | S | Netz-Betrieb ungeprüft |
| Kampf | Geschosse: Pfeil, Bolzen, Zauber-/Feuerkugel | fertig | Lead | S | geschosse.gd vereinfacht |
| Kampf | Spezial-Effekte: Wirbelwind, Arkansiegel, Eisenschuss | fehlt | Lead | L | nur Lichtsäule/Treffer/Späne/Pfeil |
| Kampf | Treffer-Funke | teilweise | Lead | S | |
| Kampf | Leichen: Beute erst nach Verschwinden antippbar | fertig | Lead | S | |
| Kampf | Beute am Boden, Aufheben | fertig | Lead | S | boden.gd |
| Kampf | Todeshaufen | teilweise | Lead | S | Karten-Markierung ungeprüft |
| Kampf | XP-Drops | fertig | HUD | S | hud/xpdrops.gd |
| Kampf | Aktionsanzeige oben | fertig | HUD | S | |
| Kampf | Wirkungen/Tränke unter der Minikarte | fehlt | HUD | M | |
| Kampf | Sprint und Ausdauer | fertig | HUD | S | |
| Kampf | Aktionsmenü per langem Drücken | teilweise | HUD | S | Netz-Betrieb ungeprüft |
| Skilling | Holzfällen: Bäume, Stumpf, Hieb | fertig | Lead | S | |
| Skilling | Bergbau: Erzadern voll/leer | fertig | Lead | S | F10 Werkzeugteile behoben |
| Skilling | Kräuter pflücken | fertig | Lead | S | Tau-Schnellmoment fehlt |
| Skilling | Flachs und Hanf | fertig | Lead | S | |
| Skilling | Fischen mit Wellenkreisen, Wurmacker | teilweise | Lead | M | Wellenkreise/Strömungsmoment fehlen |
| Skilling | Seelenlichter einfangen | fertig | Lead | S | |
| Skilling | Aktiver Moment: Kernschlag, Riss, Tau, Glut | fehlt | Lead | M | Quick-Tap-Boni fehlen |
| Skilling | Späne und Funken beim Schlag | teilweise | Lead | S | nur Darsteller-Betrieb |
| Skilling | Werkzeug in der Hand beim Sammeln | teilweise | Lead | S | Darsteller; HUD-Betrieb F10 |
| Skilling | Handwerk-Stationen (Esse, Amboss, Werkbank, Herd, Kessel, Feuer, Räucherhütte, Backofen) | fertig | Lead | S | |
| Skilling | Schneidertisch | teilweise | Lead | S | Modell-Eintrag; Datei/Optik ungeprüft |
| Skilling | Bindestein, Waffe laden | teilweise | Lead | S | Rezeptauswahl HUD |
| Skilling | Hammer-Schlag am Amboss, Glut-Moment | teilweise | Lead | S | Glut-Schnellmoment fehlt |
| Skilling | Sammelstellen-Anzeige und Tat-Text | fertig | HUD | S | |
| Skilling | Wegsteine antippen | fertig | Lead | S | wegstein_antippen |
| Orte | Bank: Bankmitarbeiter und Schalter | fertig | Lead | S | |
| Orte | Händler am Marktplatz, Laden öffnen | fertig | Lead | S | |
| Orte | Schiffe, Kapitäne, Fähren | teilweise | Lead | M | am Gerät ungeprüft |
| Orte | Schilder, Wegweiser, Lesesteine | fertig | Lead | S | |
| Orte | Deko: Rauch, Flammen, Funken | teilweise | Lead | S | Fahnen/Fackelfeuer fehlen |
| Orte | Fahnen, Brunnenwasser | fehlt | Lead | S | |
| Orte | Quest-Marker „!“ und „?“ | fertig | Lead | S | |
| Orte | Questobjekte, Leuchtringe, Pfeil, Sperren | teilweise | Lead | M | Stamm-/Gehraster-Sperren nicht gefunden |
| Orte | Lichter: Esse-Glut, Fackeln, Licht-Pool | teilweise | Lead | S | max. 3 dynamische; Fensterlicht/Laternen fehlen |
| Orte | Splittersteine und Jagdtafeln als Fenster | fehlt | HUD | M | |
| Kamera | Antippen und Gehen zum Punkt | fertig | Lead | S | |
| Kamera | Wegsuche um Hindernisse | fertig | Lead | S | |
| Kamera | Stick und Tastatur | fertig | Lead | S | |
| Kamera | Zoom: Pinch und Mausrad | fertig | Lead | S | |
| Kamera | Drehen: Ziehen, rechte Maustaste | fertig | Lead | S | Neigung fest 54,4° |
| Kamera | Kamera folgt dem Helden, Neigung | fertig | Lead | S | |
| Kamera | Tippen auf Figuren/Objekte, Treffer-Auswahl | fertig | Lead | S | |
| Effekte | Aufladung der Waffe, Splitterbinden (aufladung.ts) | fehlt | Lead | M | |
| Effekte | Teleport-Lichtsäule | fertig | Lead | S | |
| Effekte | Teleport-Blende, Ankunft | teilweise | HUD | S | Blende nicht gefunden |
| Effekte | Amulett-Leuchten | fehlt | Lead | M | |
| Film/Foto | Filmmodus für Admins, freie Kamera | fehlt | HUD | M | |
| Film/Foto | Namensschilder aus im Film | fehlt | HUD | S | |
| Film/Foto | Minikarte ohne Figuren/Pets (karteverbergen.ts) | teilweise | HUD | S | |
| Film/Foto | Weltkarte, Legende, Zoomstufen | fertig | HUD | S | |

Zahl: 51 fertig · 31 teilweise · 17 fehlt (99 Zeilen, davon 3 Altbestand/nicht nötig: Halle/Dorf/Stadt, Modulfiguren, Tageszeit). Die Lückenliste vom 11.12. ist teils überholt: Schiffe, Geschosse, Leichen, XP-Drops, Tat-Anzeige und Gefahrenfarbe sind im Code da.
Die 5 größten Lücken: (1) Spezial-Effekte der Angriffe, Aufladung, Amulett; (2) Untergrund/Höhlen/Türme/Orts-Ein-/Ausgänge (keine Weltdaten); (3) Wetter und lebendige Welt (Türen, Windmühle, Fahnen, Fackeln, Baumwind, Handwerker); (4) Skilling-Feinheiten (Kernschlag/Riss/Tau/Glut, Wellenkreise, Späne/Werkzeug im Netz-Betrieb, Arbeit fremder Spieler); (5) Überkopf-/Fremdansichten (Sprechblasen, NPC-Namen, Pet-Verhalten, Filmmodus).
