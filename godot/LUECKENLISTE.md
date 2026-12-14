# Lückenliste Web-Spiel ↔ Godot-Fassung (Stand 11.12., Lead)

Quelle der Web-Seite: `realtime/client/src` (Module `welt3d/*`, `hud.ts`, `kampf`, …). Godot-Seite: eigener Stand `claude/godot-probe`.
Zeichen: ✓ vorhanden · ~ teilweise · ✗ fehlt · ? ungeprüft (nicht am Gerät getestet). **Am iPhone ist bisher nichts bestätigt.**

## Welt
| Web | Godot | Anmerkung |
|---|---|---|
| Gelände, Wasser, Brücken, Straßen | ✓ | ganze Oberwelt, Streaming |
| Gebäude außen, Kleinteile, Bäume, Felsen | ✓ | Bäume mit Server alle, offline 30 % |
| Betretbare Häuser (Dach aus) | ~ | Innenräume der Waldmark; Dächer-Schalter in den Einstellungen wirkt jetzt |
| Untergrund, Höhlen, Türme, Eingänge (Treppen, Türen mit Ortswechsel) | ✗ | Weltdaten enthalten nur die Oberwelt; Tipp auf Eingang zeigt nur den Text |
| Schilder, Wegweiser, Steine zum Lesen (1010) | ✓ | Text im Chat |
| Schattenfleck unter Figuren (Handy) | ✗ | Godot hat echte Schatten |
| Wetter (Schneesturm Frostkrone), Tageszeit | ✗ | |
| Deko (Rauch, Flammen, Fahnen, Lichter) | ~ | Esse/Glut ja; Rauch/Fahnen/Fackelfeuer nein |
| Schiffe, Kapitäne, Fähren | ✗ | |
| Handwerker der Waldmark (belebt, Hammer) | ✗ | |
| Splittersteine, Jagdtafeln (Fenster) | ✗ | |

## Figuren
| Web | Godot | Anmerkung |
|---|---|---|
| Held v4 (Mann/Frau, Frisur, Bart, Haar, Haut, Startwaffe) | ✓ | Hautton über Körpertextur |
| Angelegte Rüstung/Waffe/Schild (eigener Held) | ✓ | aus dem Inventar |
| Rüstung anderer Spieler | ~ | Code fertig, wartet auf Server (PR #383) |
| Mitspieler (Name, Stufe, Lebensbalken) | ~ | Figur ja; Namensschild/Stufe ? |
| NPCs: feste Händler/Questgeber (227) | ✓ | Web-Modelle; ohne Modell: Marktfrau |
| Wanderer (Waldmark) | ✓ | nur Deko |
| Quest-Marker über NPCs, Figuren „kommt/beiseite“ | ✗ | |
| Tiere (Ziegen, Schafe, Murmeltiere) | ✓ | wie Web nach der Uhr |
| Gegner: alle 83 Arten mit Modell | ✓ | vorher nur 43 (Kuh = Bandit) |

## Kampf
| Web | Godot | Anmerkung |
|---|---|---|
| Angreifen per Tipp, Server-Kampf | ✓ | |
| Angriffs-/Trefferbewegungen, Tod | ~ | neu, am Gerät ungetestet |
| Trefferzahlen, Lebensbalken über Gegnern | ~ | HUD-Fehler behoben, am Gerät ungetestet |
| Gefahrenfarbe/Stufe des Gegners | ✗ | |
| Geschosse (Pfeile, Bolzen, Zauberkugeln), Spezial-Effekte | ✗ | |
| Leichen/Beute erst nach Verschwinden antippbar | ✗ | |
| Todeshaufen auf Karte | ✗ | |
| Wirkungen unter der Minikarte (Tränke …) | ✗ | |
| Sprint, Ausdauer | ✓ | Knopf im HUD |
| Aktionsmenü (lange drücken) | ? | Fenster da, Verdrahtung nicht geprüft |

## Berufe / Handwerk / Wirtschaft
| Web | Godot | Anmerkung |
|---|---|---|
| Holz, Erz, Kräuter, Fischen, Würmer, Lichter, Pflanzen (988 Stellen) | ✓ | Zustände vom Server |
| Hieb-/Angelbewegung | ~ | ja; Späne/Funken, Werkzeug in der Hand fehlen |
| Arbeitsbewegungen anderer Spieler | ✗ | |
| Handwerk/Kochen (Stationen, Rezepte) | ~ | Esse/Amboss/Werkbank/Herd …; Rezeptfenster neu, ungetestet |
| Schneidertisch, Bindestein | ✗ | Modelle fehlen |
| Laden (kaufen/verkaufen) | ✓ | |
| Bank (Bankmitarbeiter, Schalter) | ✓ | neu |
| Gegenstände am Boden, Aufheben | ✓ | neu |
| Handel mit Spielern | ~ | Netz fertig, HUD-Abfrage neu |
| Gruppe, Freunde, Flüstern | ~ | Freunde/Flüstern ja, Gruppe fehlt (nicht für Sonntag) |
| Quests (Dialog, Annahme, Verfolgen) | ~ | Netz ja; Marker in der Welt fehlen |
| Sammelbuch | ✗ | keine Servernachricht, Web rechnet selbst |
| Jagdaufträge | ✗ | |
| Haustiere (Pets) | ✗ | |

## Oberfläche
| Web | Godot | Anmerkung |
|---|---|---|
| Anmelden/Registrieren, Willkommen, Figurenerstellung, Konto löschen | ✓ | Konto löschen nur auf Willkommen |
| HUD (Leiste, Minikarte, Chat, Fenster) im Leder-Look | ✓ | Sicherheitsbereich (Insel) eingebaut |
| Karte (Übersicht), Legende | ✓ | |
| XP-Drops | ✗ | in Arbeit (HUD) |
| Aktionsanzeige oben | ✗ | in Arbeit (HUD) |
| Einsteiger-Tipps | ? | |
| Skill-Übersicht (Skillführer) | ~ | |
| Musik, Sounds | ✗ | |
| Filmmodus, Adminmenü | ✗ | nur Admins |

## Reihenfolge (Vorschlag)
1. Spielfluss am iPhone bestätigen (Anmelden → Welt → Kampf → Sammeln → Laden/Bank).
2. XP-Drops, Aktionsanzeige, Gegner-Stufe/Farbe, Quest-Marker.
3. Geschosse/Zauber-Effekte, Späne/Werkzeug beim Sammeln, Leichen.
4. Schneidertisch/Bindestein, Wetter, Schiffe, Musik.
5. Untergrund/Eingänge (Welt-Daten), Gruppe, Sammelbuch, Jagd, Pets.
