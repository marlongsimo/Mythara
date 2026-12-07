# Moorleiche (normaler Gegner, neu aus deiner Vorlage)

Eine ausgemergelte, gebückte Leiche aus dem Moor:
- graugrüne, fleckige Haut, schwarze Krallen an langen Fingern,
- nasses schwarzes Haar mit Algen in den Spitzen,
- Lumpen aus Torf und Leinen, Schlamm bis über die Knöchel,
- Moos auf den Schultern, Schilfkolben im Rücken, Wurzeln um das rechte Schienbein und am linken Unterarm, Wasserpest an Armen und Rock,
- fahlgrün leuchtende Augen.

Gebaut aus **deinem Modell** `vorlage/Moorleiche.glb`. Die Form ist unverändert übernommen, nur auf Spielgröße skaliert (×1,8, also etwa 1,8 m hoch, Boden z = 0, vorn = -y).

**Dateien:** `moorleiche3d.glb` + `moorleiche3d.json`
- rund 1500 Dreiecke: 1205 aus deiner Vorlage, der Rest Augen, Moos, Schilf, Wurzeln, Wasserpest, Tropfen und die Schlammpfütze
- ein Teil (`koerper`)

Die Datei ersetzt die alte `mythara/img/figuren-echt3d/moorleiche3d.*` direkt: Die alten Bewegungsnamen sind alle da. Die alten Haar- und Bartteile (`kopf.haar.scheitel`, `kopf.bart.wikinger`) gibt es nicht mehr, weil die neue Leiche eigenes Haar hat. Wenn das Spiel diese Teile irgendwo fest erwartet, müssen sie dort raus.

## Bauen

```bash
./ansicht.sh                                                                        # Modell aus der Vorlage bauen, Ansichten nach drei.png
Blender -b modell.blend --python rig_moorleiche.py -- $PWD/moorleiche.blend          # Skelett und Bewegungen
Blender -b moorleiche.blend --python ../../rabenkoenig/export.py -- moorleiche.blend moorleiche3d.glb echtzeit=1 webp
```

Der Export schreibt `mehr` und `punkte` nicht. Sie werden danach in die JSON nachgetragen.

## Skelett

- **Knochennamen wie im Spiel:**
  - becken, bauch, brust, hals, kopf
  - oberarm, unterarm, hand je .L/.R
  - oberschenkel, unterschenkel, fuss je .L/.R
- **Zusätzliche Knochen, die verformen:**
  - `tropfen.L/.R`: je ein Wassertropfen an den Krallen. In `ruhe` schwillt er an, fällt und wächst nach.
  - `fx`: die Schlammpfütze. Sie liegt sonst 6 m unter dem Boden und kommt nur in `auftauchen` und `tod` hoch.
- **Hilfsknochen**, die nicht verformen: `boden`, `wurzel`, `fussziel.L/.R` (Bein-IK, eingebacken).
- **Gewichte:**
  - Haut, Beine und Haar sind weich nach Abstand zu den Knochen gewichtet.
  - Das Haar hängt am Kopf und auf dem Rücken an der Brust.
  - Die langen Rockfetzen hängen oben am Becken und unten zum Teil an den Beinen.

## Bewegungen

| Name | Bilder | Schleife | mehr | Inhalt |
|---|---|---|---|---|
| ruhe | 49 | ja | | schwankt, der Kopf baumelt und zuckt, die Schulter ruckt, Tropfen fallen von den Krallen |
| gehen | 33 | ja | | schlurft: links ein Schritt, das rechte Bein schleift mit der Fußspitze nach, Arme pendeln |
| laufen | 21 | ja | | torkelnder Lauf, stark vorgebeugt, Krallen voraus |
| faustschlag | 21 | | treffer 11 | holt mit der rechten Klaue weit über den Kopf aus und schmettert sie nach vorn unten |
| greifen | 25 | | treffer 14 | **neu:** duckt sich, springt vor, packt mit beiden Klauen zu und zerrt die Beute heran |
| treffer | 13 | | | wird zurückgeworfen, der Kopf schlägt nach hinten |
| tod | 41 | | halten 40 | die Knie geben nach, sie sinkt mit dem Gesicht voran in eine Schlammpfütze |
| auftauchen | 41 | | | **neu:** eine Pfütze öffnet sich, erst eine Klaue, dann die zweite und der Kopf, dann zieht sie sich heraus |

- **auftauchen:** beginnt komplett unter dem Boden (etwa 1,6 bis 1,9 m tief) und endet in der Ruhehaltung, sodass `ruhe` direkt anschließen kann.
- **tod:** Die Pfütze bleibt im letzten Bild liegen.

## Punkte in der JSON (`punkte`)

Positionen im Modellraum (vorn = -y):
- `gesicht`
- `kopf_oben`
- `hand_r`, `hand_l`: Mitte der Krallenhände in Ruhe
- `greifen_mitte`: wo sich die Klauen beim Treffer von `greifen` schließen

## Vorschau

- `moorleiche-vorschau.mp4`: auftauchen, dann alle Bewegungen bis zum Tod.
- `ansichten.png`: vorn, Seite, hinten, Gesicht.
- `posen.png`: Schlüsselbilder.
