# Schnittaufträge für die PC-Sitzung (Stand 07.12.2026)

Diese beiden Aufträge kopiert der Nutzer in die Sitzung auf seinem PC/Mac. Jeder Block ist ein eigener Prompt.
Werkzeuge im Repo: `doku/werkzeug/video/` (`rec.cjs` = Bild-für-Bild-Aufnahme der Schau-Shots, `schnitt.py` / `film.py` = Schnitt, `zeit.js` = Zeitdehnung). Musik: CC0, z. B. „A Legend Will Rise“ wie bei Video A. Andere Musik nur mit CC0- oder freier Lizenz.

---

## Auftrag 1: Video B „Gründer-Begleiter“ (Splitterfuchs)

```
Auftrag: Schneide Video B „Gründer-Begleiter“ für Riftmere, je einmal hoch (1080×1920) und einmal quer (1920×1080), 20–30 Sekunden.

Material: die Schau-Szenen auf riftmere.de/schau/<id>, geführte Kamera, ohne Oberfläche:
- fuchs_erscheinen (Splitterfuchs erscheint)
- fuchs_abend (mit dem Fuchs durch Weidenhain)
- fuchs_stein (Fuchs am Bindestein)
- fuchs_kampf (Fuchs schaut beim Kampf zu)
- fuchs_schluss (Schlussbild)
Aufnahme mit doku/werkzeug/video/rec.cjs (auto=1, ui=0, saat=1), quer und hoch getrennt aufnehmen, nicht zuschneiden.

Ablauf (ca. 25 s):
0–3 s   fuchs_erscheinen, Lichtblitz → Text: „Ein Begleiter für die Ersten.“
3–9 s   fuchs_abend → Text: „Der Splitterfuchs.“
9–14 s  fuchs_stein
14–19 s fuchs_kampf → Text: „Nur für Helden, die vor dem 31.12. in Riftmere waren.“
19–25 s fuchs_schluss → Endtafel: Riftmere-Logo, „Kostenlos spielen · riftmere.de“, klein: „Rein optisch · nicht handelbar“

Stil: ruhig und warm, weiche Überblendungen (8–12 Frames), kein hektischer Schnitt. Schrift im Stil der Startseite (Cinzel für Überschriften). Text unten mittig, im Hochformat oberhalb der Plattform-Bedienleisten (unten ≥ 320 px frei). Musik leise einblenden, am Ende ausklingen.

Ausgabe: videos/riftmere-gruender-hoch.mp4 und videos/riftmere-gruender-quer.mp4 (H.264, 30 fps, ca. 8–12 Mbit/s), dazu je ein Vorschaubild (PNG) aus fuchs_schluss. Schick mir beide Videos.
```

---

## Auftrag 2: Update-Trailer „Die Wacht ruft“ (Etappe 1, live Mo 14.12. 19:00)

```
Auftrag: Schneide den Update-Trailer „Die Wacht ruft“ für Riftmere (Etappe 1, live Montag, 14. Dezember, 19 Uhr), je einmal hoch (1080×1920) und einmal quer (1920×1080), 35–45 Sekunden. Mischung aus filmischen Sequenzen und echtem Spiel.

Material: Schau-Szenen auf riftmere.de/schau/<id>, geführte Kamera, ui=0 (filmisch) bzw. ui=1, wo angegeben:
- riss (Filmsequenz: nacht, gang, haende, saeule, ankunft, weite)
- aufbruch (Filmsequenz: morgen, hervor, runa, auftrag, fuchs, weg)
- reise (Reise mit dem Wegstein)
- fuchs_stein (am Bindestein)
- hinterhalt (Filmsequenz)
- grumhold (film_hieb, film_faellt)
- rabe (film_zauber, film_faellt)
- welt (Die Welt im Abendlicht)
- montur (Held in voller Montur, ui=1 für einen kurzen Gameplay-Moment)
Aufnahme mit doku/werkzeug/video/rec.cjs, quer und hoch getrennt.

Ablauf (ca. 40 s):
0–5 s    riss nacht/gang → Text: „Die Wacht ist zerfallen.“
5–10 s   riss haende/saeule → Text: „Doch die Splittersteine erwachen.“
10–16 s  fuchs_stein + reise → Text: „Binde die Steine. Reise durch Riftmere.“
16–24 s  hinterhalt (ansturm, erster) + grumhold film_hieb → schneller Schnitt im Takt der Musik
24–29 s  rabe film_zauber + montur (ui=1, 2 s) → Text: „Neue mythische Beute.“
29–33 s  aufbruch fuchs + weg → Text: „Und ein Begleiter für die Ersten.“
33–40 s  welt (Abendlicht, Weite) → Endtafel: Logo, „Die Wacht ruft“, „Ab Mo, 14. Dezember, 19 Uhr“, „Kostenlos · riftmere.de“

Stil: ruhiger, epischer Anfang, Mitte mit Tempo, ruhiges Ende. Harte Schnitte im Mittelteil auf die Taktschläge (beats.json nutzen oder neu ermitteln). Schrift Cinzel, Text unten mittig, im Hochformat unten ≥ 320 px frei. Keine Werte, Zahlen oder Namen von Gegenständen einblenden, die sich bis zum Start noch ändern könnten.

Ausgabe: videos/riftmere-wacht-ruft-hoch.mp4 und videos/riftmere-wacht-ruft-quer.mp4 (H.264, 30 fps), dazu je ein Vorschaubild (PNG, z. B. riss weite mit Titel „Die Wacht ruft“). Schick mir beide Videos.
```

---

### Hinweise für den Nutzer
- Video B kann sofort veröffentlicht werden, denn das Gründer-Pet ist bereits entschieden.
- Den Update-Trailer am besten am **Fr 11.12. oder Sa 12.12.** posten. Den Countdown dann Mo 14.12. vormittags noch einmal als Short.
- Falls die Mac-Sitzung wieder nach vielen Erlaubnissen fragt, sie einmal auf „auto“ stellen, wie am 04.12. besprochen.
