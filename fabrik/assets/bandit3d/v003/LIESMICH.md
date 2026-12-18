# Bandit (normaler Gegner, mit Waffen zum Wechseln)

Ein Wegelagerer mit grüner Kapuze und Umhang, Lederweste mit Schulterstücken, rotem Halstuch vor dem Gesicht, Gürtel mit Beuteln und Messingschnalle und hohen Lederstiefeln.

Gebaut aus **deinem Modell** `vorlage/Bandit.glb`. Die Form ist unverändert übernommen, nur auf Spielgröße skaliert (×1,85, also etwa 1,85 m hoch, Boden z = 0, vorn = -y). Dazu kamen:
- ein Skelett,
- Farben je Fläche,
- eingebackenes Licht,
- zwei Augen unter der Kapuze und ein zweiter Gürtelbeutel,
- **fünf Waffen als eigene Teile.**

**Dateien:** `bandit3d.glb` + `bandit3d.json`

## Waffen

Alle fünf Waffen liegen in **einer** Datei. Jede Waffe ist ein eigenes Teil ohne Haut, das direkt an einem Knochen hängt. Das ist dieselbe Art, wie das Spiel heute schon `waffe.dolch` und `schild.beute` anhängt.

Je Bandit-Art blendet das Spiel nur die passenden Teile ein und alle anderen aus.

| Teil | Halteplatz (`platz`) | hängt an | Dreiecke |
|---|---|---|---|
| `waffe.schwert` | `hand_r` | `hand.R` | 66 |
| `waffe.dolch` | `hand_r` | `hand.R` | 66 |
| `schild.beute` | `arm_l` | `unterarm.L` | 108 |
| `waffe.bogen` | `hand_l` | `hand.L` | 66 |
| `waffe.armbrust` | `hand_r` | `hand.R` | 130 |

Der Körper (`koerper`) hat 1293 Dreiecke. In der JSON stehen alle Teile mit `art: starr` und ihrem `platz`, genau wie beim alten Bandit.

## Bandit-Arten

Die Zuordnung steht auch in der JSON unter `varianten`.

| Art | Teile zeigen | Bewegungen |
|---|---|---|
| **Schwertkämpfer** | `waffe.schwert` + `schild.beute` | ruhe, gehen, laufen, schild_laufen, hieb1h, block, treffer, tod |
| **Messerstecher** | `waffe.dolch` | ruhe, gehen, laufen, stich, dolchwurf, treffer, tod |
| **Bogenschütze** | `waffe.bogen` | ruhe_bogen, gehen_bogen, laufen, bogen_spannen, bogen, treffer, tod |
| **Armbrustschütze** | `waffe.armbrust` | ruhe, gehen, laufen, zielen, schiessen, nachladen, treffer, tod |

`ruhe`, `gehen`, `laufen`, `treffer` und `tod` passen zu jeder Waffe:
- Die rechte Hand hält die Klinge locker nach vorn.
- Die Armbrust hängt dabei mit dem Schaft nach unten neben dem Bein.

## Bewegungen (24 Bilder/s)

| Name | Bilder | Schleife | mehr | Inhalt |
|---|---|---|---|---|
| ruhe | 49 | ja | | atmet, verlagert das Gewicht, schaut sich um |
| gehen | 33 | ja | | lockerer Gang, Arme schwingen |
| laufen | 21 | ja | | vorgebeugter Laufschritt |
| treffer | 13 | | | zuckt zurück |
| tod | 41 | | halten 40 | sackt in die Knie und kippt nach hinten |
| hieb1h | 21 | | treffer 11 | holt über die rechte Schulter aus, schräger Hieb nach vorn unten, der Schild bleibt vorn |
| block | 17 | | | reißt den Schild vor die Brust, das Schwert ist bereit |
| schild_laufen | 21 | ja | | Laufschritt mit dem Schild vorn |
| stich | 17 | | treffer 9 | zieht den Dolch zurück, Ausfallschritt, Stich nach vorn |
| dolchwurf | 25 | | treffer 13 | holt hinter dem Kopf aus und wirft nach vorn |
| ruhe_bogen | 49 | ja | | wie ruhe, der Bogen ist schräg gesenkt |
| gehen_bogen | 33 | ja | | Gang mit gesenktem Bogen |
| bogen_spannen | 21 | | | hebt den Bogen, legt an und zieht bis unters Kinn (endet gespannt) |
| bogen | 25 | | treffer 14 | anlegen, ziehen, Schuss bei Bild 14, Bogen sinkt wieder |
| zielen | 17 | | | reißt die Armbrust in den Anschlag (endet im Anschlag) |
| schiessen | 13 | | treffer 3 | Auslösen mit Rückstoß, danach wieder im Anschlag |
| nachladen | 33 | | | senkt die Armbrust, spannt mit der linken Hand, legt einen Bolzen auf, wieder im Anschlag |

Übergänge:
- `zielen` endet im Anschlag, `schiessen` und `nachladen` beginnen und enden dort.
- `bogen` beginnt und endet in der Haltung von `ruhe_bogen`.

## Punkte in der JSON (`punkte`)

Positionen im Modellraum (vorn = -y):
- `gesicht`, `kopf_oben`
- `hand_r`, `hand_l` (Griffmitte in Ruhe)
- `schild`
- `pfeil_bogen`: Bogenhand beim Schuss, Startpunkt für den Pfeil
- `bolzen_armbrust`: Armbrust-Spitze beim Schuss
- `dolch_wurf`: Dolchspitze beim Loslassen
- `schwert_treffer`: Klingenspitze kurz nach dem Treffer

## Bauen

```bash
./ansicht.sh                                                                  # Modell aus der Vorlage bauen, Ansichten nach drei.png
Blender -b modell.blend --python rig_bandit.py -- $PWD/bandit.blend          # Skelett, Waffen an die Knochen, Bewegungen
Blender -b bandit.blend --python ../../rabenkoenig/export.py -- bandit.blend bandit3d.glb echtzeit=1 webp
```

Der Export schreibt `mehr`, `punkte` und `varianten` nicht. Sie werden danach in die JSON nachgetragen.

`posen_bandit.py` rendert Schlüsselbilder mit der jeweils passenden Waffe. `vorschau_anim.py` rendert die Vorschau mit `folge=bew:waffe,...`.

## Wie das Skelett sitzt

- **Knochennamen** wie im Spiel:
  - becken, bauch, brust, hals, kopf
  - oberarm, unterarm, hand je .L/.R
  - oberschenkel, unterschenkel, fuss je .L/.R
- **Hilfsknochen**, die nicht verformen: `boden`, `wurzel`, `fussziel.L/.R`.
- **Arme:** Sie werden je Bild genau gelöst: Griffpunkt, Handdrehung, Ellbogenrichtung und Unterarmdrehung. So sitzen Waffen und Schild genau.
- **Beine:** Sie haben IK, die beim Bewegen eingebacken wird.

## Vorschau

- `bandit-vorschau.mp4`: alle vier Arten nacheinander mit ihren Bewegungen.
- `ansichten.png`:
  - obere Reihe: alle vier Arten von vorn
  - untere Reihe: Seite, hinten, Gesicht, Armbrust im Anschlag
- `posen.png`: Schlüsselbilder mit der passenden Waffe.

## Schwächen

- Die Bogensehne ist starr. Beim Spannen zieht die Hand also ein Stück hinter der geraden Sehne. Es gibt keinen Pfeil im Modell, den setzt das Spiel als Geschoss (`pfeil_bogen`).
- Bei `dolchwurf` bleibt der Dolch in der Hand. Das Spiel kann `waffe.dolch` ab Bild 13 kurz ausblenden und einen Wurfdolch fliegen lassen.
- An wenigen Übergangsbildern streifen Waffe oder Schild kurz Umhang oder Weste:
  - beim Ausholen in `hieb1h`
  - beim Heben und Senken in `block`
  - beim Rückstoß in `schiessen`
