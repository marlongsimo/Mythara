# Der Kranke Kernbaum (Holzfäller-Boss, neu)

Ein alter Baumriese, krank und verdorben. Der Stamm ist verdreht, die Rinde braun und kantig. Er hat Krallenarme aus Ästen und eine kahle Geweihkrone. Gelbgrünes Moos mit herabhängenden Fäden wächst auf ihm, an der linken Seite sitzen Baumschwämme. Augen, Maul und die Spalten zwischen den Wurzeln glühen giftgrün.

Gebaut aus **deinem Modell** `vorlage/Kernbaum.glb` (Meshy). Die Form ist unverändert übernommen und nur skaliert (×8,4, Boden z = 0, vorn = -y). Dazu kamen:
- ein Skelett,
- Farben je Fläche, eingebackenes Licht und Leuchtstellen,
- Lider und ein beweglicher Kiefer,
- eine Splitterwunde und die Splitterwurzel,
- abschlagbare Rindenplatten, ein Erdfleck
- und die Effekte.

Die neuen Dateien ersetzen die alten `kranker_kernbaum3d.glb`/`.json`. Die Namen der Bewegungen, ihre Bilderzahl und `mehr` sind gleich geblieben.

**Dateien:** `kranker_kernbaum3d.glb` + `kranker_kernbaum3d.json`
- Höhe 6,3 m, Breite etwa 8,4 m (die Krallenarme reichen weit hinaus).
- 4162 Dreiecke insgesamt (Körper 3994, Rindenplatten 168). Davon sind 2920 deine Vorlage (nach dem Schnitt), dazu kommen Gesicht, Wunde, Rindenplatten und Erdfleck. Die Effekte unter dem Boden sind mitgezählt.
- Ein Material mit Farbtafel (`kernbaum_palette.png`) und Leuchttafel (`kernbaum_leuchten.png`).

```bash
./ansicht.sh                                                                # Modell aus der Vorlage bauen, Ansichten nach drei.png
Blender -b modell.blend --python rig_kernbaum.py -- $PWD/kernbaum.blend     # Skelett und Bewegungen
Blender -b kernbaum.blend --python ../../rabenkoenig/export.py -- kernbaum.blend kranker_kernbaum3d.glb echtzeit=1 webp
python3 json_nachtragen.py                                                  # mehr und punkte in die JSON
```

## Abschlagbare Rinde (Holzfällen)
Die vier Rindenplatten `rinde.1` bis `rinde.4` sind eigene Teile (`art: rinde`). Sie sind aus den Flächen des Stamms selbst gebaut und liegen deshalb genau auf der Form. Alle sind vom Boden aus erreichbar, in 1,3 bis 2,4 m Höhe.

Blendet das Spiel eine Platte aus, sieht man darunter giftgrün glühendes Holz.

| Teil | Lage |
|---|---|
| rinde.1 | vorn links am Stamm |
| rinde.2 | vorn rechts |
| rinde.3 | hinten |
| rinde.4 | linke Seite |

## Merkmale
- **Gesicht:** Die Maske mit Brauenwulst stammt aus deiner Vorlage. Dazu kommen:
  - schräge, glühende Augen mit Lidern zum Blinzeln,
  - ein glühendes Maul hinter den Zahnzacken; die Zacken hängen am Kiefer und klappen beim Brüllen herunter.
- **Glühende Spalten:** Tiefe Ritzen zwischen den Wurzeln leuchten von selbst. Dazu kommen glühende Risse am Stammfuß.
- **Splitterwunde** vorn unten am Stumpf: dunkles Loch, aufgesplittertes Holz, zwei leuchtende Splitter und Adern.
- **Splitterwurzel:** die freiliegende Wurzel vorn rechts. Sie hat helles Holz, eine Ader und kleine Splitter, einen eigenen Knochen und zuckt.
- **Moos und Moosfäden** auf Armen und Krone, **Baumschwämme** an der linken Seite.
- **Stumpf:** Der Stamm ist bei 1,15 m sauber getrennt. Beim Tod bricht er dort ab, kippt nach hinten, und der Stumpf bleibt stehen. Die beiden Bruchflächen sind in Ruhe im Stamm verborgen.
- **Erdfleck** am Fuß: bleibt liegen, wenn er sich eingräbt.

## Bewegungen
| Name | Bilder | Schleife | mehr | Inhalt |
|---|---|---|---|---|
| schlafen | 49 | ja | | zusammengesunken, Augen zu – vor dem Kampf |
| erwachen | 73 | | | beginnt in der Schlafhaltung: zittert, öffnet die Augen, richtet sich auf, brüllt |
| ruhe | 73 | ja | | Wiegen, Äste im Wind, Blinzeln, Krallen greifen |
| gehen | 33 | ja | | watschelt auf vier Wurzelfüßen |
| treffer | 13 | | | |
| angriff | 25 | | treffer 13 | Krallenhieb rechts |
| wurzelpeitsche | 41 | | treffer 22 | schlägt auf den Boden, die Peitschenwurzel bricht vorn heraus, dann folgt eine Dornenreihe |
| blaetterwirbel | 49 | | treffer 24 | Arme ausgebreitet, eine Spirale aus kranken Blättern steigt um den Baum |
| ruf | 41 | | | Brüllen (Bossphase) |
| eingraben | 49 | | halten 48 | versinkt im Boden (der Erdfleck bleibt) |
| auftauchen | 41 | | | bricht wieder heraus |
| tod | 73 | | halten 72 | bricht über dem Fuß ab, der Stamm kippt nach hinten, der Stumpf mit der Splitterwunde bleibt stehen |

## Punkte in der JSON (`punkte`)
Positionen im Modellraum (vorn = -y), für Trefferzonen, Klickzonen und Effekte:
- `splitter`: die Wunde.
- `splitterwurzel`: die Spitze der Wurzel.
- `gesicht`.
- `rinde.1` bis `rinde.4`: Mitte der jeweiligen Platte.

## Vorschau
- `kernbaum-vorschau.mp4` (480×480) zeigt alle Bewegungen. Nach dem Treffer fehlt zur Vorführung Rindenplatte 2.
- `drei.png` zeigt vorn, seite, hinten und das Gesicht.
- `posen.png` zeigt Schlüsselbilder.

## Schwachstellen
- **Arme heben:** Die Krallenarme sind sehr lang. Beim Hochreißen (`ruf`, `erwachen`) stehen sie fast senkrecht wie Geweih nach oben.
- **Schnittlinie:** Am Schnitt bei 1,15 m sieht man in Bewegung eine feine Fuge, weil der Stamm dort für den Tod getrennt ist.
- **Rindenplatten:** Sie folgen der kantigen Stammform. Sie sind weniger auffällig als die alten Platten, nur der Glutrand macht sie kenntlich.
- **Nahaufnahme:** Die Splitterwunde und die glühenden Spalten am Fuß wirken aus der Nähe etwas unruhig.
