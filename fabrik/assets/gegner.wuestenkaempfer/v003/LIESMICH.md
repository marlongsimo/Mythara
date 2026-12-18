# Wüstenkämpfer (normaler Gegner, mit Waffen zum Wechseln)

Ein Krieger aus der Wüste:
- indigoblauer Turban mit Bronzeschmuck und rotem Stein,
- rotes Halstuch, sandfarbener Schulterumhang,
- dunkle Lederweste, rote Schärpe, Lederbeutel,
- ockerfarbener Rock mit indigoblauem Vorderlatz,
- weite Leinenhose, gewickelte Unterarme, Bronze-Armreifen und Lederstiefel.

Gebaut aus **deinem Modell** `vorlage/Wuestenkaempfer.glb`. Die Form ist unverändert übernommen, nur auf Spielgröße skaliert (×1,8, also etwa 1,8 m hoch, Boden z = 0, vorn = -y). Dazu kamen:
- ein Skelett,
- Farben je Fläche,
- eingebackenes Licht,
- Augen, Turbanschmuck und zwei Armreifen,
- **sechs Waffen als eigene Teile.**

Bewegungen, Skelett und Waffenaufbau sind dieselben wie beim modularen Bandit. Dazu kommen der Speer und seine drei Bewegungen.

**Dateien:** `wuestenkaempfer3d.glb` + `wuestenkaempfer3d.json`

## Waffen

Alle sechs Waffen liegen in **einer** Datei. Jede Waffe ist ein eigenes Teil ohne Haut, das direkt an einem Knochen hängt. Das ist dieselbe Art, wie das Spiel heute schon `waffe.dolch` und `schild.beute` anhängt.

Je Kämpfer-Art blendet das Spiel nur die passenden Teile ein und alle anderen aus.

| Teil | Aussehen | Halteplatz (`platz`) | hängt an | Dreiecke |
|---|---|---|---|---|
| `waffe.schwert` | Krummsäbel, breiter werdende Klinge, Bronzegriff | `hand_r` | `hand.R` | 68 |
| `waffe.dolch` | Krummdolch | `hand_r` | `hand.R` | 68 |
| `schild.beute` | kleiner Rundschild: Bronzerand, Lederfeld mit rot-blauem Muster, Nieten, Buckel | `arm_l` | `unterarm.L` | 144 |
| `waffe.bogen` | Reflexbogen, Enden nach vorn geschwungen | `hand_l` | `hand.L` | 82 |
| `waffe.armbrust` | Armbrust mit Bronzebeschlägen | `hand_r` | `hand.R` | 130 |
| `waffe.speer` | etwa 2 m, Bronzeschuh, Lederwicklung, Blattspitze aus Stahl | `hand_r` | `hand.R` | 72 |

Der Körper (`koerper`) hat 1341 Dreiecke. In der JSON stehen alle Teile mit `art: starr` und ihrem `platz`.

## Kämpfer-Arten

Die Zuordnung steht auch in der JSON unter `varianten`.

| Art (`varianten`) | Teile zeigen | Bewegungen |
|---|---|---|
| **Säbelkämpfer** (`saebelkaempfer`) | `waffe.schwert` + `schild.beute` | ruhe, gehen, laufen, schild_laufen, hieb1h, block, treffer, tod |
| **Speerträger** (`speertraeger`) | `waffe.speer` + `schild.beute` | ruhe_speer, gehen_speer, laufen, schild_laufen, speer_stoss, block, treffer, tod |
| **Messerstecher** (`messerstecher`) | `waffe.dolch` | ruhe, gehen, laufen, stich, dolchwurf, treffer, tod |
| **Bogenschütze** (`bogenschuetze`) | `waffe.bogen` | ruhe_bogen, gehen_bogen, laufen, bogen_spannen, bogen, treffer, tod |
| **Armbrustschütze** (`armbrustschuetze`) | `waffe.armbrust` | ruhe, gehen, laufen, zielen, schiessen, nachladen, treffer, tod |

`ruhe`, `gehen`, `laufen`, `treffer` und `tod` passen zu jeder Waffe:
- Die rechte Hand hält die Klinge locker nach vorn.
- Die Armbrust hängt dabei mit dem Schaft nach unten neben dem Bein.
- Der Speer zeigt in diesen Bewegungen waagerecht oder schräg nach vorn. Für den Speerträger deshalb in Ruhe und beim Gehen `ruhe_speer` und `gehen_speer` nehmen.

## Bewegungen (24 Bilder/s)

| Name | Bilder | Schleife | mehr | Inhalt |
|---|---|---|---|---|
| ruhe | 49 | ja | | atmet, verlagert das Gewicht, schaut sich um |
| gehen | 33 | ja | | lockerer Gang, Arme schwingen |
| laufen | 21 | ja | | vorgebeugter Laufschritt |
| treffer | 13 | | | zuckt zurück |
| tod | 41 | | halten 40 | sackt in die Knie und kippt nach hinten |
| hieb1h | 21 | | treffer 11 | holt über die rechte Schulter aus, schräger Säbelhieb nach vorn unten, der Schild bleibt vorn |
| block | 17 | | | reißt den Schild vor die Brust |
| schild_laufen | 21 | ja | | Laufschritt mit dem Schild vorn |
| stich | 17 | | treffer 9 | zieht den Dolch zurück, Ausfallschritt, Stich nach vorn |
| dolchwurf | 25 | | treffer 13 | holt hinter dem Kopf aus und wirft nach vorn |
| ruhe_bogen | 49 | ja | | wie ruhe, der Bogen ist schräg gesenkt |
| gehen_bogen | 33 | ja | | Gang mit gesenktem Bogen |
| bogen_spannen | 21 | | | hebt den Bogen, legt an und zieht bis unters Kinn (endet gespannt) |
| bogen | 25 | | treffer 14 | anlegen, ziehen, Schuss bei Bild 14, Bogen sinkt wieder |
| zielen | 17 | | | reißt die Armbrust in den Anschlag (endet im Anschlag) |
| schiessen | 13 | | treffer 3 | Auslösen mit Rückstoß, danach wieder im Anschlag |
| nachladen | 33 | | | senkt die Armbrust, spannt, legt einen Bolzen auf, wieder im Anschlag |
| **ruhe_speer** | 49 | ja | | steht mit dem Speer senkrecht neben dem rechten Fuß |
| **gehen_speer** | 33 | ja | | Gang, der Speer wird senkrecht getragen |
| **speer_stoss** | 21 | | treffer 11 | senkt den Speer, zieht ihn an die Hüfte zurück und stößt mit einem Ausfallschritt nach vorn. Der Schild bleibt vorn |

Übergänge:
- `zielen` endet im Anschlag, `schiessen` und `nachladen` beginnen und enden dort.
- `bogen` beginnt und endet in der Haltung von `ruhe_bogen`.
- `speer_stoss` beginnt und endet in der Haltung von `ruhe_speer`.

## Punkte in der JSON (`punkte`)

Positionen im Modellraum (vorn = -y):
- `gesicht`, `kopf_oben`
- `hand_r`, `hand_l`: Griffmitte in Ruhe
- `schild`
- `pfeil_bogen`: Bogenhand beim Schuss, Startpunkt für den Pfeil
- `bolzen_armbrust`: Armbrust-Spitze beim Schuss
- `dolch_wurf`: Dolchspitze beim Loslassen
- `schwert_treffer`: Säbelspitze kurz nach dem Treffer
- `speer_treffer`: Speerspitze beim Treffer, etwa 1,9 m vor dem Kämpfer

## Bauen

```bash
./ansicht.sh                                                                               # Modell aus der Vorlage bauen, Ansichten nach drei.png
Blender -b modell.blend --python rig_wuestenkaempfer.py -- $PWD/wuestenkaempfer.blend       # Skelett und Bewegungen
Blender -b wuestenkaempfer.blend --python ../../rabenkoenig/export.py -- wuestenkaempfer.blend wuestenkaempfer3d.glb echtzeit=1 webp
Blender -b wuestenkaempfer.blend --python punkte.py -- $PWD/punkte.json                     # Punkte berechnen
```

Der Export schreibt `mehr`, `punkte` und `varianten` nicht. Diese werden danach in die JSON nachgetragen.

## Bekannte Schwächen
- **Bogen:** Die Sehne bleibt gerade, weil der Bogen starr ist. Es gibt keinen Pfeil, das Spiel muss einen an `pfeil_bogen` erzeugen.
- **Dolchwurf:** Der Dolch bleibt beim Wurf in der Hand. Das Spiel sollte `waffe.dolch` ab Bild 13 ausblenden und ein Geschoss starten.
- **Speer in den gemeinsamen Bewegungen:** In `treffer` und `tod` zeigt der Speer nach vorn bzw. liegt am Boden. In `laufen` und `block` zeigt er schräg nach vorn oben.
- **Speerspitze beim Stoß:** Sie zielt leicht zur Mitte (x ≈ +0,28 bei 1,9 m Abstand).
- **Bart:** Der dunkle Bart ist nur an wenigen Flächen am Kinn zu sehen.

## Vorschau
- `wuestenkaempfer-vorschau.mp4` (480×480) zeigt nacheinander alle Arten mit ihren Waffen und Bewegungen.
- `ansichten.png`
  - oben: Säbel + Schild, Speer + Schild, Dolch, Bogen
  - unten: Armbrust im Anschlag, Seite, hinten, Gesicht
- `posen.png`: Schlüsselbilder mit der jeweils passenden Waffe.
