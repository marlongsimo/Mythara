# Clip-Log (Rolle Video) – damit sich nichts wiederholt
Stand 09.12.2026. Pro Clip: Name, Thema/Kategorie, Hook, Frage/CTA, Länge, Status. Werkzeug: `doku/werkzeug/video/wacht/` (plan.py, grafik.cjs, schnitt.py, phone.cjs); Szenen in `schau/`.

## Regeln (Nutzer, 09.12.)
- Kein „im Browser“, kein „ohne Download“, kein „sofort“. Plattformformulierung: „Ein MMORPG. Kostenlos. Am PC und am Handy.“
- Keine fremden Spielnamen (auch kein OSRS). Keine konkreten Zahlen oder Wahrscheinlichkeiten zu Beute.
- Etappe-1-Inhalte (Nischenwaffen, Sandfürst, Turmmeister, Jagdaufträge, Spezialangriffe) erst ab 14.12. veröffentlichen.
- Musik: nur CC0, „A Legend Will Rise“ (CodeManu, opengameart.org); gern leise.
- Format Tagebuch: Ich-Form, Texttafeln groß und mittig, am Ende eine Frage an die Zuschauer, kein Logo, höchstens klein riftmere.de.

- **Maximalstufe aller Skills und Berufe ist 100, niemals 99** (shared/kampfwerte.ts: SKILL_MAX = 100; Nutzer 10.12.). Das Wiki zeigt in den Levelguides „1 bis 99“ – für Clips auf 100 anpassen (letzte Stufe „… bis 100“).

## Geliefert
| Datei | Kategorie | Hook | Ende | Länge | Hinweis |
|---|---|---|---|---|---|
| riftmere-wacht-ruft-quer | Teaser Etappe 1 | „Die Wacht ruft.“ | Endtafel mit Datum | 1:55 | erst ab 14.12. |
| riftmere-wacht-ruft-{jagd,waffen,bosse}-hoch | Teaser-Shorts | Zeitlupe/Boss | Endtafel | ca. 19 s | erst ab 14.12. |
| riftmere-short-{boss,magie,welt,ruhe,fuchs}-hoch | Themen-Shorts | Textkarte | „Jetzt kostenlos spielen · riftmere.de“ | 15–19 s | neu geschnitten ohne Browser |
| riftmere-kino_{riss,aufbruch,hinterhalt,flug,fuchs}-hoch | Kino (Riss, Aufbruch, Hinterhalt, Überflug, Fuchs) | Textkarte | CTA | 23–38 s | neu geschnitten |
| riftmere-tiktok-w_download | Werbung „Kostenlos“ | „Ein MMORPG.“ / „Kostenlos.“ / „Am PC und am Handy.“ | riftmere.de · kostenlos spielen + Gründer-Zeile | 16 s | |
| riftmere-tiktok-w_boss | Werbung Boss (Sandfürst) | „Würdest du den schaffen?“ | CTA | 18 s | erst ab 14.12. |
| riftmere-tiktok-w_beute | Werbung Beute | „Endlich gedroppt 👀“ | CTA | 16 s | erst ab 14.12. |
| riftmere-tiktok-w_fuchs | Werbung Gründer-Fuchs | „Diesen Begleiter gibt's nur bis 31.12.“ | CTA | 15 s | |

## Tagebuch (neues Format ab 09.12.)
| Nr. | Thema | Frage am Ende | Status |
|---|---|---|---|
| 1 | Vorher/Nachher Gegnermodell (bandit3d 34.431 → bandit_baukasten3d 1.729 Dreiecke, gemessen) | „Welches gefällt euch besser?“ | geliefert (tagebuch-tb1, 18 s) |
| 2 | So entsteht ein Boss (Grumhold: Modell, Bewegung, Kampf) | „Welcher Boss soll als Nächstes kommen?“ | geliefert (tagebuch-tb2, 29 s) |
| 3 | „Mein Spiel hatte 7 Sackgassen“ (Einsteigerinsel) | „Was nervt euch am meisten in MMOs?“ | geliefert (tagebuch-tb4, 33 s; Material: F1–F7 aus #311/#301/#306/#308, Ankerholm-Orte aus quest_ankerholm.ts) |
| 4 | „Eine Stadt für Gnome“ (Splitterstadt) | „Wie soll die Stadt heißen?“ | geliefert (tagebuch-tb5, 23 s; Plan aus Zweig claude/mythara-world-pipeline-z4ynx5, Modelle img/objekte3d/splitterstadt; als Plan erzählt, nicht spielbar) |
| 5 | 1 Mensch, 1 MMO (Zusammenschnitt) | „Würdet ihr das spielen?“ | geliefert (tagebuch-tb3, 22 s) |

## Ideen für Kategorie Tagebuch (noch nicht verwendet)
Wache und Filmmodus zeigen, Modellvergleich weiterer Gegner (held.mann 235.691 → 18.893 Dreiecke mobil), Beute-Würfe erklären (ohne Zahlen), Fehlersuche mit Humor.

## Nachtläufe
| Datum | Zeit | Kategorie | Thema | Datei | Hook | Ende | Neuer Inhalt |
|---|---|---|---|---|---|---|---|
| 10.12. | morgens | Bosskampf | Frostwitwe (Eishöhle): Eisfeld, Frostnova, sie fällt, Beute | riftmere-nacht-n1011 (27 s) | „Dieser Boss friert dich ein.“ | „Ein MMORPG. Kostenlos. Am PC und am Handy. riftmere.de“ | nein (nichts Passendes gemergt) |
| 10.12. | abends | Skilling-Guide (Levelguide) | Kochen 1–100: Fisch je Stufe nach Wiki-Levelguide, Tipp Garpunkt | riftmere-nacht-n1012c (31 s; echte Kochbewegung an 5 Feuerstellen, Szene kochorte; ersetzt n1012 und n1012b) | „Kochen 1–100: der Levelguide.“ | wie oben | nein |
Gemergt seit 09.12. (nicht gezeigt): Heidewolf-Modell (#348), Lager wachsen nach (#331), NPC-Test (#349). Schon verwendet (nicht wiederholen): Grumhold, Rabenpriester, Sandfürst (ab 14.12.), Holzfällen, Angeln, Ankerholm, Splitterstadt-Plan, Kochen, Frostwitwe.
| 11.12. | morgens | Entwickler-Tagebuch | Weltobjekte abgespeckt (#355), gemessen: Holzstapel 5.955→1.500, Kutsche 5.884→2.500, Fähre 12.536→3.000 Dreiecke; Szene modellschau | riftmere-nacht-n1101 (27 s) | „Holzstapel: 5.955 Dreiecke.“ | Frage „Merkt ihr den Unterschied?“ + klein riftmere.de | ja (#355) |
| 11.12. | abends | Filmischer Clip | Wegstein-Reise und Stufenaufstieg (Szenen reise, levelup) | riftmere-nacht-n1102-web (27 s) | „Ein Schritt genügt.“ | „Ein MMORPG. Kostenlos. Am PC und am Handy. riftmere.de“ | nein |
Gemergt seit 10.12. (nicht gezeigt): Gegner-Modelle Stufe A–C, Fuchs neu (#352), Gegenstände leichter (#356), Knochenfürst entfernt/Raveolo (#359), Regionsdeko (#374), Holzbauten Waldlande (#362). Schon verwendet (nicht wiederholen): Holzstapel/Kutsche/Fähre-Vergleich, Reise/Wegstein im Hochformat, Stufenaufstieg.
| 12.12. | morgens | Werbe-Clip | „Zeig, was du trägst“: fünf Helden in verschiedenen Rüstungen/Waffen, Kamerafahrt (Mitspieler sehen die Ausrüstung, #383); Szene parade | riftmere-nacht-n1201 (27 s) | „Zeig, was du trägst.“ | „Ein MMORPG. Kostenlos. Am PC und am Handy. riftmere.de“ | ja (#383) |
| 12.12. | abends | Entwickler-Tagebuch | „Ich habe die ganze Welt neu geordnet“ (#377): Überflüge über neue Orte der Blumeninsel (Ortsnamen vorläufig, nicht genannt); Szene flugort | riftmere-nacht-n1202 (26 s) | „Ich habe die ganze Welt neu geordnet.“ | Frage „Welches Dorf soll ich als Nächstes ausbauen?“ + klein riftmere.de | ja (#377) |
Gemergt seit 11.12. (nicht gezeigt): Quest-Texte nach Welt-Umbau (#378/#379), Weltpipeline (#382: 53 Bäume von Wegen entfernt), Englisch Etappe 1 (#380). Schon verwendet: Heldenparade Hochlande-Wiese, Überflüge Blütenhafen/Bienenau/Kleehof/Lindenhof.
| 14.12. | morgens | Bosskampf | Grauer Hauptmann (Gruft): Rundumschlag-Feld, Held fällt ihn, Beute; Szene nacht_boss ?boss=grauer_hauptmann | riftmere-nacht-n1402 (27 s) | „Grauer Hauptmann.“ | „Ein MMORPG. Kostenlos. Am PC und am Handy. riftmere.de“ | nein |
| 14.12. | abends | Skilling-Guide | Holzfällerei: Eiche ab 1, Eibe ab 20, Moorweide ab 35, Kernbaum ab 45, Weltenbaum ab 65, echtes Holzfällen an fünf Orten (Szene holzorte); Tannen fehlen (verdecken die Kamera) | riftmere-nacht-n1401 (31 s) | „Holzfällerei: fünf Bäume, fünf Orte.“ | wie oben | nein |
| 15.12. | morgens | Skilling-Guide | Fischen: Bachling ab 1 (Mühlgraben), Mühlbarsch ab 10, Klippenbarsch ab 35 (Leuchtturm), Graufurter Wels ab 45 (Fährhafen), Silberbarsch ab 70 (Steg Fischerzunft); Szene fischorte; Reusen-Fische (Moorhecht, Glutwels) fehlen | riftmere-nacht-n1501 (32 s) | „Fischen: fünf Fische, fünf Orte.“ → Endtafel Plattformformel |
| 15.12. | abends | Entwickler-Tagebuch | Vorher/Nachher Wegelagerer-Schleuderer 12.034→1.092 und Schlammkröte 14.015→996 Dreiecke (gemessen), solide und Drahtgitter; Szene modellschau | riftmere-nacht-n1502 (25 s) | „Wegelagerer: 12.034 Dreiecke.“ → Frage „Merkt ihr den Unterschied?“ + riftmere.de |

Gemergt seit 14.12. (nicht gezeigt): Questtexte Riftmere (#389), Trainingshose (#401, kein 3D-Teil, nicht zeigbar).
Gemergt seit 12.12. (nicht gezeigt): Position im Konto (#395), Rucksack-Kopf (#392), NPC-Kleidung (#391), Held gehen (#390), Angriffsknöpfe weg (#386). Schon verwendet: Grauer Hauptmann, Holzfällen an 5 Orten, Sandmutter-Test (verworfen, Boss zu groß für die Kamera).
