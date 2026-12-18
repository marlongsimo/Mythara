# Offene Punkte und Bugs – Stand 15.12.2026 (für den Chat-Umbau)

Quelle der Bugs im Godot-Client: `godot/FEHLERLISTE.md` (pflegt Godot-Bugs, später Godot-Spiel). Diese Datei ist die Übersicht der Leitstelle.

## Bugs, offen bzw. für Build 106
- Sprechblase über Figuren beim Chatten fehlt.
- System-Nachrichten zweisprachig („deutsch | englisch“), nur die eingestellte Sprache zeigen.
- Salon nur über Nia (Tür öffnet nicht mehr), GDScript der Godot-Lead.
- Kollision an Stationen online (Server-Raster), Systeme, nach 104/105.
- Erststart-Absturz: Marker drin (#496), Ursache noch offen. Bei neuem Absturz den TestFlight-Bericht holen.
- Doppelte Figuren (Händler und Questfigur) zusammengefasst (#482), bitte im Gerät prüfen.

## In Build 105 behoben (bitte auf dem Gerät prüfen)
Kampf (Blick, Angriff, Trefferzahlen, Stil), Gehen-Clip, Häuser betreten, Minikarte (Symbole fest, Klick, rote Punkte), Bank (Schalter, nicht durch die Wand), Händler sprechen, Aussehen beim Start, XP-Drop, Messanzeige aus, Inaktivität im Hintergrund.

## Geplant, Reihenfolge laut Nutzer
1. Chats auf 5 reduzieren.
2. Haus-Generator in der Werkstatt.
3. Automatischer Ablauf Werkstatt → Godot-Daten → Nachladen.
4. Bugs (oben).
Danach: Figuren-Werkstatt, Rüstungs-Werkstatt, Lore v2 umsetzen (`doku/konzepte/lore-riftmere-v2.md`), Intro-Film, Mauer ziehen, nahtloses Bearbeiten.

## Nach der Chat-Umstellung (Nutzer 15.12.)
- **Code-Lager in die Lager-Datei umziehen** (Server & Systeme): Feste Lager aus `realtime/werkzeug/weltzonen.py` nach `realtime/welt/lager.json` oder in eine eigene Datendatei im selben Format, Quest-Lager mit `"quest": true`. Betroffen: Osthof (10 Mooshocker am Moosrain für „Der stille Rain“, 10 Kühe im Kuhgehege), Waldmark (Zielscheiben), Ankerholm (Plünderer, Schwarzer Ole, Puppen), SUEDEN (fl_201_211 …). Danach zeigt die Werkstatt sie ohne eigene Änderung, mit Reglern. Befund der Werkstatt.

## Vom Nutzer vorgemerkt (15.12., abends) – für die neuen Chats
- **Bug Nachladen (Godot-Spiel):** Sind die neuen Inhalte geladen, bleibt die App beim Bildschirm „Neue Inhalte“ stehen. Erst nach Schließen und erneutem Öffnen geht es weiter. Nach dem Laden muss es direkt ins Spiel gehen.
- **Ladebildschirm schöner (Godot-Spiel):** Den Bildschirm „Neue Inhalte laden“ ansprechender und mehr im Riftmere-Stil gestalten (Hintergrund, Logo, Fortschrittsbalken im Spielstil). Entwurf mit Bild an den Nutzer.
- **Veröffentlichung unter „Riftmere“ (Integration & Builds + Leitstelle):** Sobald keine gravierenden Bugs mehr da sind, nicht mehr als „Riftmere Probe“ (de.riftmere.godotprobe) hochladen, sondern den Godot-Build unter der echten App „Riftmere“. Dafür braucht der Nutzer neue App-Store-Bilder aus der Godot-Fassung in iPhone- und iPad-Größe (Mockups bzw. Screenshots). Vorher mit dem Nutzer klären, wann es so weit ist.
- **Quest-Pfeil am Boden (Godot-Spiel, nach Build 2.0, Nutzer 15.12.):** Den vorhandenen Zielpfeil am Fuß des Helden (darsteller.gd, fx „pfeil“) für die verfolgte Quest einschalten. Er zeigt zum nächsten Ziel, verschwindet in Zielnähe, ohne verfolgte Quest gibt es keinen Pfeil.
- **Mehr App-Store-Bilder und Werbezeilen:** siehe Chat „App-Store-Bilder“.
- **Lore-Film 4–5 Min. (nach Build 2.0, Nutzer 15.12.):** Ein Video über die Lore von Riftmere nach `doku/konzepte/lore-riftmere-v2.md`: Wie Riftmere wurde, was passiert ist, der Weg des Gerufenen. Gemischt aus Szenen aus dem Spiel (Godot-Aufnahmen) und gezeichneten bzw. animierten Szenen, z. B. auf dem Schiff, das in den Splittersturm gerät. Eigener Chat „Video“ nach Build 2.0. Zuerst ein Drehbuch mit Szenenliste und Sprechertext an den Nutzer. Entschieden (Nutzer 15.12.): gezeichnete Szenen als schlichte 2D-Animation per Code; keine Stimme, sondern Texttafeln und Musik (nur CC0 oder vom Nutzer selbst).

## Nächste Phase nach Build 113 (Nutzer 16.12.)
1. **Etappe 1 in Godot** vollständig (alles, was Etappe 1 im Web freischaltet, auch in der App).
2. **Etappe 2**: Skilling-Bosse und Lichtergrotte, samt allem, was dafür nötig ist (Server-Stand in PR #315, bisher nur Admin).
3. **Lagerscheine** in Godot (Konzept doku/konzepte/lagerscheine.md, Regeln vom 30.11.).
4. **Großmarkt / Handelskontor** in der Wüste: Siedlung „Sandwaage“, Spieler handeln miteinander über Kauf- und Verkaufsaufträge (Konzept doku/konzepte/handelskontor.md, Entscheidungen vom 30.11.: keine Gebühr, 6 Auftragsplätze, Splitterstein 30–40 Felder vor der Siedlung, Meldungen im Chat, anonym).
- **Ankerholm: Schritt „Siegelstein berühren“ (nach dem großen Update, Nutzer 16.12.):** Neuer letzter Schritt vor dem Ablegen: Hauke ruft den Helden zum Leuchtfeuer, der Held tippt den Siegelstein am Fuß des Turms an (Modell Wahrzeichen Lieferung 1, Knoten Leuchtfeuer.siegel, Punkt stehplatz). Das Zeichen glüht, das Leuchtfeuer wechselt von licht_oel auf licht_erwacht, Hauke: „Du bist kein Schiffbrüchiger. Du bist gerufen worden. Die Wacht hat dich gerufen.“ (Lore v2, Abschnitt 5). Danach legt das Schiff bei Telse ab. Aufgaben: Quests (Schritt + Dialog in quest_ankerholm.ts), Godot (Interaktion am Siegelstein, Umschalten an diesen Schritt statt an den Quest-Abschluss hängen).
- **Bugs 16.12. (Build 114, Foto des Nutzers):** Stab steckt im Boden (senkrecht halten); Trainingshose ohne Bild im Ausrüstungsfenster; Osthof-NPCs: Aktion angezeigt, aber kein Dialog („Zugang in der App noch nicht verfügbar“); Werkbank und Stoffbank in Osthof draußen statt in den Gebäuden, Minikarten-Symbole falsch. Verteilt an Godot-Spiel und Welt & Werkstatt.
