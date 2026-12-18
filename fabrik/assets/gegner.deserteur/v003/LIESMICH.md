# Deserteur (normaler Gegner, mit Waffen zum Wechseln)

Ein entlaufener Soldat. Er trägt einen verblichenen graublauen Waffenrock mit rotem Mittelstreifen über einem Kettenhemd und dazu:
- eine verbeulte Eisenschulter und Kniekacheln,
- einen zerrissenen roten Heeresumhang mit Fellkragen,
- einen hohen Lederkragen und Lederarmschienen,
- Stoppelbart und zerzaustes Haar.

Gebaut aus **deinem Modell** `vorlage/Deserteur.glb`. Die Form ist unverändert übernommen, nur auf Spielgröße skaliert: ×1,85, also etwa 1,85 m hoch, Boden z = 0, vorn = -y. Außerdem ist das Modell 6 cm nach hinten gerückt, damit Rumpf und Hände genau wie beim Bandit sitzen.

Dazu kamen:
- ein Skelett, Farben je Fläche und eingebackenes Licht,
- zwei Augen,
- auf der linken Brust ein heller Fleck, wo das **Rangabzeichen abgerissen** wurde, mit einem schiefen Messingrest,
- ein schmutziger **Verband** um den linken Oberarm,
- eine **Feldflasche** aus Blech an der linken Hüfte und ein zweiter Beutel,
- **fünf Waffen als eigene Teile**, alle in abgenutzter Heeresausrüstung.

**Dateien:** `deserteur3d.glb` + `deserteur3d.json`

## Waffen

Alle fünf Waffen liegen in **einer** Datei. Jede ist ein eigenes Teil ohne Haut, das direkt an einem Knochen hängt. Namen, Plätze und Knochen sind dieselben wie beim Bandit und beim alten Deserteur.

| Teil | Halteplatz (`platz`) | hängt an | Dreiecke | Aussehen |
|---|---|---|---|---|
| `waffe.schwert` | `hand_r` | `hand.R` | 66 | gerades Soldatenschwert mit Eisenparier, Rost am Klingenansatz |
| `waffe.dolch` | `hand_r` | `hand.R` | 66 | Kampfmesser |
| `schild.beute` | `arm_l` | `unterarm.L` | 144 | Heeresschild, graublau mit rotem Streifen, Eisenrand, Kratzer bis aufs Holz, rostiger Buckel |
| `waffe.bogen` | `hand_l` | `hand.L` | 66 | Kurzbogen |
| `waffe.armbrust` | `hand_r` | `hand.R` | 130 | Armbrust mit Eisenkappe, aufgelegter Bolzen |

Der Körper (`koerper`) hat 1422 Dreiecke. Davon stammen 1304 aus deiner Vorlage, der Rest sind die Ergänzungen. In der JSON stehen alle Teile mit `art: starr` und ihrem `platz`.

## Arten

Die Zuordnung steht auch in der JSON unter `varianten`. Die beiden alten Spieldateien sind damit abgedeckt.

| Art (`varianten`) | Teile zeigen | Bewegungen |
|---|---|---|
| **deserteur_schwert** (wie die alte Datei) | `schild.beute` + `waffe.dolch` | ruhe, gehen, laufen, stich, block, schild_laufen, treffer, tod |
| **deserteur_armbrust** (wie die alte Datei) | `waffe.armbrust` | ruhe, gehen, laufen, zielen, schiessen, nachladen, treffer, tod |
| schwertkaempfer | `waffe.schwert` + `schild.beute` | ruhe, gehen, laufen, schild_laufen, hieb1h, block, treffer, tod |
| messerstecher | `waffe.dolch` | ruhe, gehen, laufen, stich, dolchwurf, treffer, tod |
| bogenschuetze | `waffe.bogen` | ruhe_bogen, gehen_bogen, laufen, bogen_spannen, bogen, treffer, tod |

`ruhe`, `gehen`, `laufen`, `treffer` und `tod` passen zu jeder Waffe.

## Bewegungen (24 Bilder/s)

Die Namen und Bildzahlen sind dieselben wie beim Bandit. Alle Namen der beiden alten Deserteur-Dateien sind dabei.

| Name | Bilder | Schleife | mehr | Inhalt |
|---|---|---|---|---|
| ruhe | 49 | ja | | atmet, verlagert das Gewicht, schaut sich um |
| gehen | 33 | ja | | lockerer Gang, Arme schwingen |
| laufen | 21 | ja | | vorgebeugter Laufschritt |
| treffer | 13 | | | zuckt zurück |
| tod | 41 | | halten 40 | sackt in die Knie und kippt nach hinten |
| hieb1h | 21 | | treffer 11 | holt über die rechte Schulter aus, schräger Hieb nach vorn unten |
| block | 17 | | | reißt den Schild vor die Brust |
| schild_laufen | 21 | ja | | Laufschritt mit dem Schild vorn |
| stich | 17 | | treffer 9 | Ausfallschritt, Stich nach vorn |
| dolchwurf | 25 | | treffer 13 | holt hinter dem Kopf aus und wirft |
| ruhe_bogen | 49 | ja | | wie ruhe, Bogen schräg gesenkt |
| gehen_bogen | 33 | ja | | Gang mit gesenktem Bogen |
| bogen_spannen | 21 | | | legt an und zieht bis unters Kinn (endet gespannt) |
| bogen | 25 | | treffer 14 | anlegen, ziehen, Schuss, Bogen sinkt |
| zielen | 17 | | | Armbrust in den Anschlag (endet im Anschlag) |
| schiessen | 13 | | treffer 3 | Auslösen mit Rückstoß |
| nachladen | 33 | | | senkt die Armbrust, spannt, legt einen Bolzen auf |

## Punkte in der JSON (`punkte`)

Positionen im Modellraum (vorn = -y):
- `gesicht`, `kopf_oben`
- `hand_r`, `hand_l`: Griffmitte in Ruhe
- `schild`
- `pfeil_bogen`: Bogenhand beim Schuss
- `bolzen_armbrust`: Armbrust-Spitze beim Schuss
- `dolch_wurf`: Dolchspitze beim Loslassen
- `schwert_treffer`: Klingenspitze kurz nach dem Treffer

`punkte.py` rechnet die Punkte aus `deserteur.blend` neu aus.

## Bauen

```bash
./ansicht.sh                                                                    # Modell aus der Vorlage bauen, Ansichten nach drei.png
Blender -b modell.blend --python rig_deserteur.py -- $PWD/deserteur.blend      # Skelett, Waffen an die Knochen, Bewegungen
Blender -b deserteur.blend --python ../../rabenkoenig/export.py -- deserteur.blend deserteur3d.glb echtzeit=1 webp
Blender -b deserteur.blend --python punkte.py -- $PWD/punkte.json               # Punkte für die JSON
```

Der Export schreibt `mehr`, `punkte` und `varianten` nicht. Sie werden danach in die JSON nachgetragen.

Mit `posen_deserteur.py` und `vorschau_anim.py` wählst du die Waffen so: `s` = Schwert + Schild, `k` = Dolch + Schild, `d` = Dolch, `b` = Bogen, `a` = Armbrust.

## Wie das Skelett sitzt

- **Knochennamen** wie im Spiel:
  - becken, bauch, brust, hals, kopf
  - oberarm, unterarm, hand je .L/.R
  - oberschenkel, unterschenkel, fuss je .L/.R
- **Hilfsknochen**, die nicht verformen: `boden`, `wurzel`, `fussziel.L/.R`.
- **Körper:** Waffenrock, Hose, Kragen, Arme und Umhang hängen weich an den nächsten Knochen.
- **Starre Teile:** Schulterplatten, Gurte, Gürtel, Beutel und Kniekacheln hängen starr an ihrem Knochen.

## Vorschau

- `deserteur-vorschau.mp4` zeigt die Arten nacheinander:
  1. Dolch + Schild
  2. Schwert + Schild
  3. Dolchwurf
  4. Bogen
  5. Armbrust
  6. Tod
- `ansichten.png`:
  - obere Reihe: vorn mit Dolch + Schild, Schwert + Schild, Bogen und Armbrust
  - untere Reihe: Seite, hinten, Gesicht, Armbrust im Anschlag
- `posen.png`: Schlüsselbilder mit der passenden Waffe.

## Schwächen

- Die Bogensehne ist starr. Es gibt keinen Pfeil im Modell, den setzt das Spiel bei `pfeil_bogen`.
- Bei `dolchwurf` bleibt der Dolch in der Hand. Das Spiel kann `waffe.dolch` kurz ausblenden.
- Die Fellspitzen des Umhangs über den Schultern bewegen sich mit der Brust, nicht mit den Armen. Bei weit gehobenen Armen, etwa beim Ausholen in `hieb1h`, gehen die Oberarme kurz hindurch.
- Der Fellkragen wirkt im hellen Licht eher wie braunes Leder.
