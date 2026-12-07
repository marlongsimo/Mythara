# Schau-Szenen (Figuren & 3D)

Szenen zum Filmen, gebaut auf dem echten 3D-Motor des Spiels (`realtime/client/src/welt3d/motor.ts`) mit echten Modellen, Bewegungen, Licht und Einblendungen.
Weltdaten und Modelle kommen aus dem Repo (`echtzeit/welt3d/`, `img/`), es gibt keine Kopien. Ohne Netz zum Spielserver, ohne Konto und ohne Spielerdaten.

## Starten

Im Repo-Wurzelordner:

```
npx serve .
```

Danach im Browser `http://localhost:3000/schau/<name>` öffnen, z. B. `http://localhost:3000/schau/holz?auto=1&format=hoch`. `serve` leitet `…/holz.html` auf `…/holz` um, deshalb die Adresse am besten ohne `.html` und mit den Parametern direkt dahinter angeben.

- **Von Hand:** Start drücken. Die Kamera bleibt frei: ziehen = drehen, Rechtsklick oder Umschalt + ziehen = verschieben, Rad = zoomen, R = Kamera zurück. Esc holt die Bedienung zurück.
- **Aufnahme:** `?auto=1` startet ohne Bedienung, sobald alles geladen ist, und zeigt eine feste Kamerafahrt.
  - `&format=quer` gibt 16:9 (Fenster z. B. 1920×1080), `&format=hoch` gibt 9:16 (z. B. 1080×1920). Die Bühne füllt das Fenster im gewählten Seitenverhältnis.
  - Nach der Dauer steht `window.SZENE_FERTIG = true`, dazu einmal `console.log("SZENE_FERTIG")`. Die Szene läuft danach weiter, die Aufnahme kann also mit etwas Nachlauf enden.
  - Der Ladeschirm steht vor dem Start. Erst aufnehmen, wenn die Startkarte verschwunden ist, also ab `window.__b.laeuft === true`.

## Szenen

| Datei | Dauer (`?auto=1`) | Inhalt |
|---|---|---|
| `fern.html` | 20 s | Fernkämpferin in Sturmfeder-Rüstung schießt mit dem Seelenbogen auf die Zielscheibe der Waldmark (Pfeilflug, Treffer). |
| `holz.html` | 20 s | Held in Waldläufer-Rüstung fällt eine Eibe: Schläge, Kernschlag, XP-Anzeige, Banner „Holzfällerei Stufe 30“, die Eibe wird zum Stumpf. |
| `schmiede.html` | 29 s | Schwarzeisen bei Lehmfurt abbauen, in der Schmiede (ohne Dach) an der Esse schmelzen und am Amboss einen Eiddolch schmieden. |
| `grumhold.html` | 30 s | Held in Löwenwacht mit Eidzweihänder gegen Grumhold in der Trollhalle: Ansagefelder, Ausweichen, Grumhold fällt. |
| `rabe.html` | 30 s | Magierin im Frostschleier mit Sternenszepter gegen den Obersten Rabenpriester: Zauberkugeln, Rundumschlag, Splitterbecken, er fällt. |
| `pet.html` | 25 s | Held geht eine Runde über den Waldmark-Markt, das Pet Steinbert läuft hinterher. |
| `markt.html` | 25 s | Spieler am Markt mit Sprechblasen; zwei handeln Schwarzeisenbarren gegen Splitter im echten Handelsfenster. |
| `montur.html` | 19 s | Held in Löwenwacht mit Eidschwert und Sternenschild: Schritte, drei Hiebe, Schild hoch (vorher Mann/Frau und Helm wählbar). |
| `kreuzwald.html` | 27 s | Werbevideo A, Spielansicht: Held mit Eidschwert und Sternenschild auf der Lichtung im Kreuzwald, der erste Bandit fällt, Beute aufheben, zwei weitere stürmen heran. |
| `kreuzwald_film.html` | 26 s | Dieselbe Handlung filmisch: Abendlicht, Nahaufnahme beim Erheben des Schwerts, Ansturm aus der Tiefe, Zeitlupe und Funken beim tödlichen Hieb, Kranfahrt. |
| `angeln.html` | 25 s | Anglerin am Steg des Schilfsees im Abendlicht: Auswerfen, Strömung, drei Mühlbarsche, XP, „Fischen Stufe 20“. |
| `reise.html` | 22 s | Wegstein: an der Linde von Weidenhain leuchtet der Stein auf, Lichtsäule, Ankunft am Wegstein von Kielmund, er läuft los zum Hafen. |
| `welt.html` | 25 s | Ruhige Kamerafahrten im Abendlicht über den Markt der Waldmark und über Weidenhain bis zur Linde, Helden unterwegs. |
| `fuchs_erscheinen.html` | 12 s | Video B: der Gründer-Splitterfuchs erscheint aus einem Splitterleuchten neben dem Helden (Nahaufnahme). |
| `fuchs_abend.html` | 18 s | Held und Splitterfuchs gehen im Abendlicht durch Weidenhain, Kamera tief neben dem Fuchs. |
| `fuchs_stein.html` | 14 s | Der Splitterfuchs sitzt auf dem Bindestein, Kristalle funkeln, Kreisfahrt. |
| `fuchs_kampf.html` | 18 s | Der Splitterfuchs schaut dem Kampf im Kreuzwald zu und freut sich, als der Bandit fällt. |
| `fuchs_schluss.html` | 12 s | Schlussbild: Held und Fuchs von hinten vor der Weite, viel Himmel für Text („Gründer-Begleiter – nur bis 31.12.“). |
| `hauptstaedte.html` | 30 s | Überflug über Steinhag, Kielmund, Grauwacht (je 10 s, geführte Kamera). |
| `regionen.html` | 28 s | Überflug: Glutsande (Morgen), Hochlande (Schneetreiben), Smaragdküste (Leuchtturm), Rabenmoor (Nacht, Nebel). |
| `heldeneditor.html` | 24 s | Sechs Zusammenstellungen im Editor (Aussehen, Startwaffe), Auswahlkarte, kreisende Kamera. |
| `gruppenkampf.html` | 30 s | Krieger, Magierin und Bogenschützin gegen Grumhold (Ansagefelder, Ausweichen, er fällt). |
| `kochen.html` | 24 s | Lindenblüten pflücken an der Linde, Hasenbraten am Feuer von Weidenhain. |
| `binden.html` | 24 s | Splitterbinden am Bindestein: Resonanz, Ladungen, Leuchten (Nacht). |
| `levelup.html` | 20 s | Stufenaufstieg groß: Lichtsäule, Ringe, Funken, Kranfahrt (mit `ui=1` das Banner). |
| `bankdialog.html` | 39 s | Echtes Bankfenster, Gespräch mit Agnes (Gesprächskasten), Questbuch-Karte „Der Wegstein“ (mit `ui=1` sichtbar sind Fenster und Dialog; ohne alles aus). |
| `npc_vergleich.html` | 60 s | Vorschau Umstellung aller NPCs auf den Baukasten: alt links, neu rechts, mit Namen und Dreieckszahl (15 schon umgestellte, 13 Questgeber); die Vergleichsdateien `npcalt.*`/`npcneu.*` in img/figuren-echt3d sind nur dafür da und werden nach der Freigabe entfernt. |

## Filmsequenzen (Mini-Handlung aus mehreren Einstellungen)

Ohne Spiel-Einblendungen (`&ui=1` zeigt sie). Die ganze Sequenz: `<datei>?auto=1&format=quer` (bzw. `hoch`). Eine Einstellung allein: `&shot=<name>` dazu; die Handlung wird bis dahin vorgespult.

| Sequenz | Dauer | Shots (Beginn–Ende in Sekunden) |
|---|---|---|
| `aufbruch.html` – Der Aufbruch | 36 s | `morgen` 0–6 Totale Morgengrauen · `hervor` 6–11 der Held kommt hervor · `runa` 11–15 Runa an der Jagdtafel · `auftrag` 15–19 über Runas Schulter, das Pergament · `fuchs` 19–23 der Fuchs springt heran · `weg` 23–36 über die Brücke, Kran in den Morgen |
| `hinterhalt.html` – Der Hinterhalt | 33 s (mit Zeitlupe gut 36 s) | `anmarsch` 0–6 · `lauschen` 6–9 der Fuchs lauscht · `ansturm` 9–11,2 · `erster` 11,2–13,6 Kreisfahrt, Zeitlupe · `zuschauer` 13,6–17 über den Fuchs · `letzter` 17–21,5 letzter Hieb in Zeitlupe · `ruhe` 21,5–33 Beute, Freude, Kran |
| `riss.html` – Der Riss | 34 s | `nacht` 0–6 · `gang` 6–11 · `haende` 11–15 Hände auf dem Bindestein · `saeule` 15–18,6 Lichtsäule, Weißblende · `ankunft` 18,4–24 Morgengrauen in der Glutsande-Steppe · `weite` 24–34 Kran über die fremde Gegend |

Die neuen Szenen (ab 3.12.) haben eine **geführte, filmische Kamera** (keine freie Kamera): Sie läuft auch beim Abspielen von Hand, nicht nur mit `?auto=1`. Filmische Szenen haben keine `shot`-Liste; ihre Einstellungen sind feste Abschnitte der Gesamtfahrt.

`szenen.json` (erzeugt von `bauen.mjs`) listet alle Szenen für die Wache (Tab „Filmszenen“): `id`, `datei`, `titel`, `beschreibung`, `dauer` (Sekunden mit `?auto=1`), `art` (`spiel`, `film` oder `gemischt`), `datum` (erstes Einchecken der Quelle) und die Aufnahme-Adressen `quer` und `hoch`.

## Für die Aufnahme Bild für Bild

Parameter, kombinierbar, z. B. `/schau/grumhold?auto=1&shot=ring&ui=1&b=1920&h=1080`:

| Parameter | Wirkung |
|---|---|
| `auto=1` | Aufnahme-Modus: ohne Bedienung, Start sobald geladen. `window.SZENE_LAEUFT = true` und `console.log("SZENE_LAEUFT")` beim Start, `window.SZENE_FERTIG = true` und `console.log("SZENE_FERTIG")` nach der Dauer. |
| `shot=<name>` | Eine Kameraeinstellung aus der Liste unten. Die Handlung wird bis zum Beginn des Shots ohne Bild vorgespult. Fahrt und Dauer gehören zum Shot. Ohne `shot` läuft die ganze Szene mit der Gesamtfahrt. |
| `ab=<Sekunde>` | Beginn der Handlung selbst setzen (überschreibt den Beginn des Shots). |
| `ui=0` / `ui=1` | `0` blendet alle Spiel-Einblendungen aus: Trefferzahlen, Lebensbalken, Namen, Sprechblasen, Banner, XP, Handelsfenster. Die roten Ansagefelder am Boden bleiben, sie gehören zur Welt. `1` (Standard) zeigt sie wie im Spiel. |
| `saat=<n>` | Zufalls-Saat (im Aufnahme-Modus immer gesetzt, Standard 1): jeder Lauf sieht gleich aus. |
| `b=<px>&h=<px>` | Feste Bildgröße in Bildpunkten mit Pixelverhältnis 1, z. B. 1920×1080, 1080×1920, 3840×2160. Das Browserfenster muss mindestens so groß sein. |
| `format=quer` / `hoch` | Ohne feste Größe: 16:9 bzw. 9:16 im Fenster. |
| `zl=<von>,<bis>,<faktor>` | Zeitlupe für jede Szene, z. B. `zl=23.8,25.2,0.3` (Szenensekunden, Faktor 0,3 = gut dreimal langsamer). Die Shots `film_…` bringen ihre Zeitlupe schon mit. |

Zeit: Szene, Kamera und alle Abläufe der Szene laufen über `requestAnimationFrame` und `performance.now`, dazu ein eigener Planer in Szenenzeit. `page.clock` (Playwright) kann sie anhalten und Bild für Bild weiterschalten. Einzelne Effekte des Spiels (Banner-Dauer, Sprechblasen, Werkzeug wegstecken) nutzen `setTimeout`, das `page.clock` ebenfalls steuert.

Logo für die Endkarte: `schau/medien/riftmere-logo.png` (1670×724, transparent, aus dem Logo des Nutzers freigestellt). Im Repo liegt sonst nur das alte Mythara-Logo (`img/mythara/logo-neu.webp`).

Geräusche im Repo: `ton/fx/hieb.mp3` (Treffer mit Waffe/Pfeil), `ton/fx/zauber.mp3` (Zauber), `ton/fx/schild.mp3`, `ton/fx/heil.mp3`; Musik `ton/kampf.mp3`, `ton/dorf.mp3`, `ton/szene.mp3`, `ton/intro.mp3`, `echtzeit/musik/heiligtum.mp3`. Lizenzen stehen in `ton/fx/QUELLEN.md` und müssen vor einer Veröffentlichung geprüft werden (CC BY braucht Namensnennung). Für Hacken, Holzhacken und Level-Up gibt es keine Geräusche.

## Shots

Beginn = Sekunde der Handlung, ab der der Shot läuft (Höhepunkte mit ihrer Zeit in Klammern).

| Szene | Shot | Beginn | Dauer | Inhalt |
|---|---|---|---|---|
| `fern` | `totale` | 0 s | 6 s | Überblick: Schützin, Zielscheibe, Dorf der Waldmark |
| `fern` | `nah` | 1 s | 6 s | Schützin halbnah: Bogen spannen, Sehne, Schuss |
| `fern` | `detail` | 2.5 s | 5 s | Zielscheibe: Pfeile schlagen ein, Trefferzahlen |
| `fern` | `orbit` | 0 s | 8 s | langsame Kreisfahrt um die Schützin |
| `fern` | `tief` | 3 s | 6 s | Untersicht auf die Schützin beim Schießen |
| `holz` | `totale` | 0 s | 6 s | Überblick: Held geht an die Eibe, erste Schläge |
| `holz` | `nah` | 2 s | 6 s | Held halbnah, Beil und Späne |
| `holz` | `detail` | 5.6 s | 4.5 s | Kernschlag: die blauen Adern der Eibe glühen auf (6,7 s) |
| `holz` | `aufstieg` | 9.8 s | 6 s | Höhepunkt: Banner „Holzfällerei Stufe 30“ (11,2 s), die Eibe wird zum Stumpf (12,0 s) |
| `holz` | `orbit` | 1 s | 8 s | langsame Kreisfahrt um Held und Eibe |
| `schmiede` | `totale` | 0 s | 6 s | Überblick: Senke bei Lehmfurt, Held an der Schwarzeisenader |
| `schmiede` | `abbau` | 2 s | 6 s | Held halbnah: Hiebe mit der legendären Spitzhacke, Splitter |
| `schmiede` | `riss` | 5.8 s | 4.5 s | Riss: die Ader glüht auf (6,7 s), danach ist sie leer |
| `schmiede` | `esse` | 18.8 s | 5 s | in der Schmiede ohne Dach: Barren an der glühenden Esse (ab 19,4 s) |
| `schmiede` | `amboss` | 24.4 s | 4.6 s | Höhepunkt: Hammer am Amboss, die Glut (26,5 s), der Eiddolch ist fertig |
| `grumhold` | `totale` | 0 s | 6 s | Überblick: Trollhalle, Held und Grumhold |
| `grumhold` | `tief` | 1.5 s | 6 s | Untersicht auf Grumhold beim Keulenhieb |
| `grumhold` | `ring` | 7.6 s | 4.5 s | Spezialangriff Stampf-Ring: rote Felder um Grumhold (8,3 s), von oben |
| `grumhold` | `fels` | 8.6 s | 5 s | Felsbrocken (9,0 s): rotes Feld am Held, er weicht aus |
| `grumhold` | `nah` | 12 s | 6 s | Held halbnah mit dem Eidzweihänder, Treffer |
| `grumhold` | `faellt` | 22.5 s | 6 s | Höhepunkt: Grumhold fällt (24,0 s) |
| `grumhold` | `film_hieb` | 12.2 s | 6 s | filmisch: Untersicht ganz nah am Held, ein Hieb in Zeitlupe (13,2–14,4 s) |
| `grumhold` | `film_faellt` | 23.2 s | 7 s | filmisch: Grumhold fällt in Zeitlupe (23,8–25,2 s), tiefe Kreisfahrt |
| `rabe` | `totale` | 0 s | 6 s | Überblick: Thronsaal, Magierin und der Oberste Rabenpriester |
| `rabe` | `nah` | 1 s | 6 s | Magierin halbnah: Zauber mit dem Sternenszepter |
| `rabe` | `erhebt` | 8.2 s | 5 s | Höhepunkt: „erhebt sich!“ (8,9 s), er geht zum Splitterbecken und trinkt (10,4 s) |
| `rabe` | `rundum` | 11.8 s | 4.5 s | Spezialangriff Rundumschlag: rote Felder um ihn (12,6 s), von oben |
| `rabe` | `tief` | 15 s | 5 s | Untersicht auf den Obersten mit den Zwillingsklingen |
| `rabe` | `faellt` | 22.5 s | 6 s | Höhepunkt: der Oberste fällt (24,0 s) |
| `rabe` | `film_zauber` | 1.6 s | 6 s | filmisch: Magierin ganz nah von unten, eine Zauberkugel in Zeitlupe (2,4–3,4 s) |
| `rabe` | `film_faellt` | 23.2 s | 7 s | filmisch: der Oberste fällt in Zeitlupe (23,8–25,2 s), tiefe Kreisfahrt |
| `pet` | `totale` | 0 s | 6 s | Überblick über den Waldmark-Markt, Held und Steinbert losgehen |
| `pet` | `nah` | 3 s | 6 s | Held halbnah beim Gehen, Steinbert folgt |
| `pet` | `detail` | 6 s | 5 s | Steinbert nah (tief, an der Seite des Helden) |
| `pet` | `orbit` | 9 s | 8 s | Kreisfahrt um die beiden auf dem Markt |
| `markt` | `totale` | 0 s | 6 s | Überblick: Spieler am Markt, erste Sprechblasen |
| `markt` | `gespraech` | 4.5 s | 6 s | Arnulf und Mira verabreden den Handel (Sprechblasen) |
| `markt` | `handel` | 9.3 s | 8 s | Handelsfenster: Angebot, Zusammenfassung, Annehmen |
| `markt` | `abschluss` | 17.2 s | 6 s | Höhepunkt: Handel abgeschlossen (17,8 s), Dank und Glückwunsch |
| `markt` | `orbit` | 0 s | 8 s | Kreisfahrt über den Markt |
| `montur` | `totale` | 0 s | 5 s | Überblick: Held in voller Montur auf dem Marktplatz |
| `montur` | `nah` | 4.5 s | 6 s | drei Schwerthiebe mit dem mythischen Eidschwert, halbnah |
| `montur` | `detail` | 9.8 s | 4.5 s | Sternenschild hoch, nah |
| `montur` | `orbit` | 0 s | 8 s | Kreisfahrt um den Helden (Rüstung von allen Seiten) |
| `montur` | `tief` | 4.8 s | 5 s | Untersicht beim Hieb |

## Bauen

`node schau/quelle/bauen.mjs` (im Repo-Wurzelordner, braucht `realtime/node_modules`). Das Skript schreibt `schau/*.html` und `schau/js/`. Die Quellen liegen in `schau/quelle/`:

- `kern.ts`: Bühne, freie Kamera, Aufnahme-Modus
- `kampf.ts`: Treffer, Balken, Geschosse, Ansagen
- `film.ts`: geführte Kamera aus Stützpunkten (Shots mit harten Schnitten, Kreisfahrten), Abendlicht mit Himmelsverlauf und tiefer Sonne, Teilchen (Funken, Staub, Glanz)
- `kern.ts` dazu: `Buehne.zeitlupe` (Faktor der Szenenzeit), `Buehne.film` (Kamera je Bild), `Buehne.vorBild` (Licht und Himmel vor dem Zeichnen); `SZENE_FERTIG` zählt echte Sekunden, auch mit Zeitlupe
- je Szene eine `.ts`-Datei

Die Szenen nutzen den Spielcode nur. Geändert wird er nicht.
