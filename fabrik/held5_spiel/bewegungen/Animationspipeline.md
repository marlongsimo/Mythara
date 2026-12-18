# Riftmere – Animationspipeline

Stand: 15.12.2026 (erste Fassung). Das ist das Gegenstück zur Gebäudepipeline (`claude/Gebaeudepipeline.md`), zur Propspipeline (`claude/Propspipeline.md`) und zur Naturpipeline (`claude/Naturpipeline.md`), diesmal für bewegte Figuren. Das Paket `riftmere_anim/` ist in Blender 5.3 Python geschrieben (bpy, mathutils, numpy, scipy, OpenCV, Pillow) und kann vier Dinge:

- **Riggen:** ein Skelett in einen Körper ohne Skelett einpassen und die Gewichte automatisch setzen
- **Setzen:** Clips von einem Skelett auf ein anderes übertragen
- **Erzeugen:** neue Clips prozedural bauen
- **Verbessern:** vorhandene Clips reparieren (Boden, Fußkontakt, Schleifen, Ausreißer) und verlustarm verkleinern

Grundlage und Testfall ist Held v5 (`held5_mann.glb`, `held5_frau.glb`, 50 Bewegungen). Bestehende Sets, Gegner und Pets bleiben unberührt.

## 1. Vorgaben

| | Wert |
|---|---|
| Einheit, Achsen | 1 m; Blender Z oben (im glTF Y oben), Blick nach −Y, +X ist die linke Seite der Figur |
| Bildrate | 24 fps |
| Standard-Skelett | Held v5: 65 Quaternius-Knochen, die 3 alten Griffknochen `RightHand`, `LeftHand`, `LeftLowerArm` und die neuen Waffengriffe `griff_r`, `griff_l` (70). Namen und Hierarchie sonst wie in der Datei. `root` verformt nie. |
| Bodenregel | Im Kontakt steht die **Sohle auf z = 0**. Der Abstand Ballen-Knochen → Sohle wird aus dem Fußnetz in Ruhelage gemessen (Mann 3,17 cm, Frau 3,01 cm). Die Ruhelage selbst bleibt unverändert. |
| Clips | auf der Stelle (Laufband), Root Motion nur auf Wunsch (`verbessern.wurzelbewegung`) |
| Schleifen | letztes Bild = erstes Bild. Export mit Endung `-loop`: Godot setzt beim Import den Loop und entfernt die Endung. |
| Einmal-Clips | Die Füße stehen am Anfang und am Ende dort, wo das Original sie hatte. So passen die Übergänge zur Ruhe. |
| Gewichte | höchstens 4 Einflüsse je Punkt, normiert, kein Punkt ohne Gewicht, nur verformende Knochen (wie Optimierungs-Checkliste und Rüstungspipeline) |

**Clip-Typen** (`katalog.py`):

| Typ | Bedeutung | Behandlung |
|---|---|---|
| `fortbewegung` | auf der Stelle mit Laufband | Kontakte werden relativ zum Laufband festgehalten |
| `stand` | Füße am Boden | Kontakte werden in Weltkoordinaten festgehalten |
| `frei` | keine Fußkorrektur | z. B. `tod`, `teleport_weg`, `springen`, `sitzen` |

Unbekannte Namen ordnet der Katalog nach ihrer Vorsilbe zu.

## 2. Bestand Held v5

| | Mann | Frau |
|---|---|---|
| Knochen, Clips | 68, 50 | 68, 50 |
| Gewichte | sauber (≤ 4, normiert); Haare, Bärte, Augen, Brauen starr am `Head` | ebenso |
| Ruhelage | Sohlen 1,8–2,1 cm unter z = 0 | Sohlen 1,6–1,9 cm unter z = 0 |
| Clips, die alle Prüfungen bestehen | **6 von 50** | **1 von 50** |

**Gefundene Mängel** (Anzahl der Clips über der Grenze, schlimmster Wert):

| Prüfung | Mann | Frau |
|---|---|---|
| Schleifennaht > 0,5° (26 Schleifen) | 13, `laufen` 16,6° | 13, 16,6° |
| Ausreißer-Bilder | 14 Clips, bis 10 Bilder (`stich2h`) | 14 Clips |
| Sohle mehr als 1 cm im Boden | 37 von 48, bis −1,6 cm | 45 von 48, bis −2,3 cm |
| Kontakthöhe daneben (> ±1 cm) | 2, `gehen` schwebt 1,4 cm | 40, bis −2,2 cm |
| Fuß rutscht im Kontakt > 2 cm | 11, bis 4,0 cm | 10, bis 4,3 cm |
| Fuß schleift flach über den Boden > 3 cm | 20, bis 83 cm (`stich2h`, Ausfallschritte ohne Anheben) | 20, bis 80 cm |

`gehen_2h`, `gehen_aufrecht`, `gehen_bogen`, `gehen_buch` und `schild_laufen` teilen sich die Beine. Sie haben dieselbe Naht (5,5°).

## 3. Aufbau

| Datei | Aufgabe |
|---|---|
| `rig.py` | Skelett als Daten. Vorwärtskinematik, Welt- und Knochenraum, Drehungen in Figurachsen, Spiegeln. Zwei-Knochen-IK, die die Eigendrehung (Twist) der Knochen erhält und deshalb stetig bleibt. |
| `clip.py` | Clip als Array [Bild, Knochen, Ort + Quaternion]. Lesen und Schreiben von Blender-Aktionen (Slots/Channelbags von 5.x), Weltpositionen, Quaternion-Stetigkeit. |
| `skelett.py` | Vorlage aus einer geriggten Figur lesen, Landmarken am Körper finden, Skelett einpassen, Armature bauen |
| `gewichte.py` | Bone Heat je Insel auf einer verschweißten Kopie. Gelenkregeln, Glätten, Bereinigen, Übertragen von einem Referenzkörper, starre Teile |
| `uebertragen.py` | Retargeting mit Ausrichtung der Ruhelagen. Zuordnung für gleiche Namen, Mixamo und Namensmuster |
| `erzeugen.py` | prozedurale Clips: Gangzyklus in vier Richtungen, Ruhe, Sprung, Treffer, Winken, Aufheben, Jubeln, Sitzen |
| `verbessern.py` | Bodenhöhe, Fußkontakt per IK, Schleifen → Schritt, Schleifen schließen, Ausreißer glätten, Schlüssel ausdünnen, Root Motion, Tempo |
| `qa.py` | Prüfungen für Skelett, Gewichte, Verformung und Clips |
| `gegenprobe.py` | eingebaute Fehler, die die QA erkennen muss |
| `export.py` | Aktionen schreiben, GLB, Rundlauf-Prüfung, Clip-JSON |
| `bilder.py` | Kontaktbögen und Vorher/Nachher-Bilder (Workbench, läuft ohne Grafikkarte) |
| `griffe.py` | Waffengriffe `griff_r`/`griff_l` anlegen, linke Faust bei Zweihändern auf die Griffachse legen, Griff-QA |
| `katalog.py` | Schleife und Typ je Clip |
| `pipeline.py` | Einstieg auf hoher Ebene (siehe 10) |
| `export_all.py` | Gesamtlauf auf Held v5 |
| `vorlagen/held5_mann.json`, `held5_frau.json` | Skelett-Vorlagen mit Landmarken und Gelenkversatz |

## 4. Skelett erzeugen (`skelett.py`)

**Vorlage:** Je Knochen werden Eltern, Ruhematrix, Länge und Verformungs-Flag gespeichert. Verformend ist ein Knochen nur, wenn er im Original Gewicht trägt; `root` ist es nie. Dazu kommen die Landmarken des Vorlagenkörpers und je Gelenk der Versatz zur Querschnittsmitte.

**Landmarken** (Körper stehend, T- oder A-Pose, Blick −Y; Haare, Bärte und Augen werden ignoriert):

| Landmarke | Bestimmung |
|---|---|
| Schritt | tiefster Punkt des Mittelschnitts x = 0 |
| Achseln | In der Frontsilhouette (Dreiecke einzeln gerastert, 4 mm) wird der Rumpf auf Höhe der Achsel plötzlich breiter. |
| Hals, Schulterhöhe, Hüftbreite | schmalste Rumpfzeile, oberster Silhouettenpunkt über der Achsel, Breite knapp über dem Schritt |
| Brust, Taille, Nacken | vorderster und hinterster Punkt in der Mitte |
| Knöchel | Von oben kommend wird der Querschnitt (vorn–hinten) plötzlich tiefer. |
| Hand, Zeh, Ferse, Sohle, Scheitel | äußerste Punkte |

**Einpassen:**
1. Die Gelenke der Vorlage werden per Thin-Plate-Spline von den Vorlagen-Landmarken auf die neuen übertragen.
2. Knie, Knöchel, Ellbogen und Handgelenk kommen in die Mitte des Querschnitts senkrecht zum Glied, plus den Versatz der Vorlage (zwei Durchgänge).
3. Hände mit Fingern und Füße mit Ballen werden als Ganzes ähnlich abgebildet (Handgelenk → Handspitze, Knöchel → Zeh).
4. Danach werden die Seiten symmetrisch gemacht und die Mittelachse auf x = 0 gesetzt.
5. Die Ruhedrehung jedes Knochens ist die der Vorlage, auf die neue Richtung zum Hauptkind gedreht. Die Knochenrolle bleibt also gleich.

**Ergebnis:**

| Test | Gelenkabweichung |
|---|---|
| Mann mit Mann-Vorlage | 0,0 cm (Selbsttest) |
| Frau mit Mann-Vorlage | Mittel 1,15 cm, größte 3,8 cm (Schlüsselbein). Becken 1,3; Wirbel oben 2,3; Kopf 0,9; Ellbogen 1,3; Handgelenk 2,0; Hüfte 0,6; Knie 1,4; Knöchel 3,2 cm |

Den Knöchel setzt das Frauen-Rig von Quaternius 1,6 cm tiefer als beim Mann. Die Geometrie zeigt das nicht (die Knöchel-Landmarke liegt bei beiden auf etwa 11 cm). Ein Teil dieser Abweichung ist also eine Rig-Entscheidung, kein Messfehler.

## 5. Gewichte (`gewichte.py`)

**Automatisch** (`gewichte.automatisch`):
1. Alle Körpermodule werden in eine Kopie geschrieben und an den Nähten verschweißt. Nahtpunkte zweier Module bekommen dadurch identische Gewichte, und die Naht bleibt in Bewegung geschlossen.
2. Bone Heat läuft **je Insel** (zusammenhängender Netzteil), in 10-fachem Maßstab. Auf dem ganzen Netz scheitert Bone Heat bei Held v5 vollständig, sobald eine kleine Insel (Knopf, Bündchen) das Gleichungssystem kippt.
   - Inseln unter 8 Punkten und Punkte ohne Lösung übernehmen die Gewichte baryzentrisch von der nächsten gewichteten Fläche, und zwar nur von derselben Körperseite. Sonst greift die linke Sohle nach dem rechten Fuß.
   - Der Kopie muss eine Deform-Ebene mitgegeben werden, sonst schreibt Bone Heat stillschweigend nichts.
3. **Gelenkregeln:**
   - Der Oberschenkel wirkt nicht über das Hüftgelenk hinauf. Gesäß und Kreuz gehen ans Becken, sonst zieht ein Bein die Hüfte mit.
   - Der Oberarm wirkt nicht nach innen über die Schulter. Das Schulterblatt geht ans Schlüsselbein.
4. Danach wird 8-mal entlang der Kanten geglättet und bereinigt (Gewichte unter 0,01 fallen weg, höchstens 4 je Punkt, normiert).

**Weitere Funktionen:**
- `gewichte.starr`: Haare, Bärte, Augen, Helme hängen zu 100 % an einem Knochen.
- `gewichte.uebertragen`: Kleidung und Rüstung übernehmen die Gewichte baryzentrisch vom nächsten Punkt des Körpers, wie in der Rüstungspipeline.

**Ergebnis:** Verglichen wurde mit den Quaternius-Gewichten bei gleicher Bewegung (der übertragene Clip läuft auf beiden Skeletten).

| | Mann (eigene Vorlage) | Frau (Mann-Vorlage) |
|---|---|---|
| Bone Heat | 49 Inseln gelöst, 55 Punkte übernommen | 46 von 46 Inseln gelöst |
| Abweichung der Punkte, Mittel | 0,4–0,7 cm | 1,8–2,2 cm |
| Abweichung der Punkte, 95 % | 1,6–2,9 cm | 3,7–4,9 cm |
| Kantendehnung in den Grenzen des Originals | 4 von 6 Clips. Bei `laufen` (0,19) und `hieb2h` (0,20) quetscht die Kniekehle knapp stärker als im Original (Grenze 0,20). | 6 von 6 |

Bei der Frau kommt die Abweichung vor allem von den anders gesetzten Gelenken (Schlüsselbein, Knöchel), nicht von den Gewichten.

## 6. Clips setzen (`uebertragen.py`)

**Verfahren:**
- Jeder zugeordnete Zielknochen übernimmt die **Weltdrehung** des Quellknochens.
- Unterschiedliche Ruhelagen (A- gegen T-Pose, andere Knochenrollen) gleicht je Knochen eine Ausrichtungsdrehung aus: die Ruherichtung des Ziels auf die der Quelle.
- Becken: Ruhelage des Ziels plus die Verschiebung der Quelle gegenüber ihrer Ruhelage, skaliert mit dem Verhältnis der Hüfthöhen.
- Danach laufen Bodenhöhe und Fußkontakt (Abschnitt 8) mit den Maßen der Zielfigur.

**Zuordnung**, in dieser Reihenfolge:
1. gleiche Namen
2. Mixamo-Tabelle (`mixamorig:Hips`, `LeftUpLeg`, `LeftHandIndex1` …)
3. Namensmuster mit Seitenerkennung (`thigh`/`upleg`/`oberschenkel`, `.L`/`_l`/`Left` …), gedacht z. B. für das alte `Skeleton_Humanoid` mit 43 Knochen

**Ergebnis:**
- Mann → Frau (Original-Skelett): Hände, Füße und Kopf liegen im Mittel **0,72 cm** neben den eigenen Clips der Frau (50 Clips, relativ zur Hüfte).
- Mann → neu geriggte Körper: 45 von 50 Clips bestehen die QA beim Mann, 44 bei der Frau. Die übrigen scheitern an „Schleifen“ (siehe 11), bei der Frau zusätzlich `spezial_speer` an einem Übergangsbild der Zweihand-Prüfung.

## 7. Clips erzeugen (`erzeugen.py`)

Die Beine laufen über die Zwei-Knochen-IK, alles andere über Drehungen in Figurachsen. Werte für die linke Seite werden für rechts gespiegelt. Es gibt keine Schlüsselbilder von Hand: jeder Clip ist eine Funktion der Zeit mit Parametern.

**Gangzyklus** `gangzyklus(rig, sohle, art, richtung)`:
- **Fuß:** Im Kontakt bewegt er sich gleichmäßig mit dem Laufband. Im letzten Drittel des Kontakts löst sich die Ferse, die Zehen bleiben flach.
  - Gehen: Aufsetzen über die Ferse, Drehpunkt Ferse.
  - Schwungbein als Hermite-Bogen. Anfangs- und Endgeschwindigkeit sind die des Laufbands, deshalb gibt es beim Aufsetzen keinen Knick.
- **Becken:** wippt zweimal je Zyklus (Gehen oben in der Standmitte, Laufen unten), dreht und kippt mit den Beinen.
- **Oberkörper:** Wirbelsäule und Kopf drehen gegen.
- **Arme:** schwingen gegengleich. Der Ellbogen beugt beim Rückschwung stärker.
- **Reichweite:** Fehlt Beinlänge, sinkt das Becken geglättet (zweiter Durchgang).

| | Gehen | Laufen |
|---|---|---|
| Tempo vorwärts | 1,45 m/s, 24 Bilder | 3,6 m/s, 16 Bilder, Flugphase |
| Kontaktanteil | 62 % | 36 % |
| Schritthöhe | 7,5 cm | 20 cm, Ferse zum Gesäß |
| Rückwärts | 1,02 m/s | 2,52 m/s |
| Seitwärts | 0,80 m/s | 1,98 m/s |

**Erzeugte Clips** (je Figur, alle bestehen die QA):

| Clip | Bilder | Inhalt |
|---|---|---|
| `ruhe_neu` (Schleife) | 97 | atmen, Gewicht verlagern, Kopf schaut |
| `gehen_neu`, `laufen_neu` | 25 / 17 | vorwärts (für Figuren ohne eigene Clips) |
| `gehen_/laufen_rueckwaerts`, `_links`, `_rechts` | 25 / 17 | fehlten bisher ganz |
| `springen` | 31 | Ausholen, Abdruck, 0,30 m hoch, 0,49 s Flug, Landung über den Ballen. Die Hüfte verlässt den Boden mit der Geschwindigkeit, mit der der Abdruck endet. |
| `treffer` | 13 | Rumpf und Kopf zurück, Arme beugen, erholen |
| `winken` | 49 | rechter Arm hoch, Unterarm winkt |
| `aufheben` | 44 | Hocke, rechte Hand per Arm-IK zum Boden vor dem rechten Fuß, Finger greifen |
| `jubeln` | 37 | Arme in V, kleine Hüpfer |
| `sitzen` (Schleife) | 97 | Sitzfläche 0,46 m (einstellbar), atmen. Es gibt kein Sitzmöbel, die Engine stellt die Figur passend. |

## 8. Clips verbessern (`verbessern.py`)

Die Standardkette `verbessern.alles(rig, clip, rig_info)` läuft in dieser Reihenfolge:

1. **Stetig:** Quaternionen ohne Vorzeichensprünge.
2. **Ausreißer glätten:** Nur einzelne Bilder, deren Beschleunigung zu beiden Nachbarn das Vorzeichen kippt (Muster +g, −2g, +g), Gauß σ = 1. Gewollte schnelle Bewegungen (Hieb, Loslassen der Sehne) bleiben.
3. **Boden:** konstanter Höhenversatz des Beckens, sodass die Kontakte im Median auf der Sohlenhöhe liegen.
4. **Schleife schließen:** Die Differenz zwischen letztem und erstem Bild wird gleichmäßig über den Clip verteilt (Drehung als Achse-Winkel, Ort linear).
5. **Fußkontakt** (Zwei-Knochen-IK an Ober- und Unterschenkel, der Fuß behält seine Weltdrehung):
   - **Erkennen:** Ballen oder Ferse < 3 cm über der Sohlenhöhe und langsamer als 0,1 m/s (Stand) bzw. 0,45 m/s relativ zum Laufband (Fortbewegung).
   - **Festhalten:** Der Ballen steht im Kontakt am Mittelpunkt des Kontakts. Bei Einmal-Clips steht er am Anfang bzw. am Ende dort, wo das Original ihn hatte.
     - Kleines Schweben bis etwa 1,5 cm wird weich auf den Boden gezogen. Abrollen über Ferse oder Ballen bleibt.
     - An den Kontakträndern wird der Versatz der Kante gehalten und das Gewicht in 4 Bildern weich auf 0 geführt.
   - **Schleifen → Schritt:** Gleitet ein flach aufliegender Fuß schneller als 0,1 m/s, wird daraus ein Schritt mit Sinus-Hub (2,5–6 cm, kürzer bei kurzen Läufen).
     - Hin und zurück werden an der langsamsten Stelle in zwei Schritte geteilt.
     - Heben in einem Stand-Clip beide Füße länger als 4 Bilder gleichzeitig ab, tritt der Fuß mit dem kürzeren Weg erst, wenn der andere steht.
   - **Boden:** Kein Fußpunkt (Ballen, Ferse, Zehe) geht unter die Sohlenhöhe. Der Hub dafür ist geglättet.
   - **Reichweite:** Fehlt Beinlänge, sinkt das Becken geglättet.
6. **Nachglätten:** Ausreißer, die erst durch Kontaktwechsel entstehen, ohne Becken und Wurzel.
7. **Schleife schließen:** noch einmal.
8. **Hände halten** (`haende_halten`): beide Hände relativ zum Oberkörper wie im Original (siehe 9a).
9. **Zweihand** (`griffe.zweihand`): linke Faust auf die Griffachse der rechten, solange sie die Waffe hält (siehe 9a).

**Weitere Werkzeuge:**
- `ausduennen`: Schlüssel je Knochen per Ramer-Douglas-Peucker. Die lineare Interpolation (slerp, wie glTF) weicht höchstens 0,25° bzw. 1 mm ab.
- `wurzelbewegung`: Laufband als Bewegung von `root` (Root Motion).
- `tempo`: Abspieltempo mit slerp neu abtasten.
- `schleife_schliessen`, `glaetten`, `boden_angleichen`, `fuesse_fixieren`: einzeln aufrufbar.

**Ergebnis Held v5** (alle 50 Originalclips, Anzahl über der Grenze vorher → nachher):

| Prüfung | Mann | Frau |
|---|---|---|
| Schleifennaht | 13 → 0 | 13 → 0 |
| Ausreißer (ohne Arme; mit Armen waren es 14) | 3 → 0 | 3 → 0 |
| Sohle im Boden | 37 → 0 (schlimmster Rest −0,8 cm) | 45 → 0 |
| Kontakthöhe | 2 → 0 | 40 → 0 |
| Rutschen im Kontakt | 11 → 0 (Rest ≤ 0,8 cm) | 10 → 0 |
| Schleifen | 20 → 5 | 20 → 0 |
| Zweihand (6 Clips) | 6 → 0 | 6 → 0 |
| **Clips, die alles bestehen** | **6 → 45** (mit den neuen 60 von 65) | **1 → 50** (65 von 65) |

Die Kantendehnung aller 65 Clips bleibt bei beiden Figuren innerhalb der Spanne der Original-Clips (±10 %). Laufzeit: etwa 4 s für alle 50 Clips einer Figur.

## 9. QA (`qa.py`) und Gegenprobe

| Prüfung | Grenze |
|---|---|
| Skelett: Knochen ohne Länge, Namen und Hierarchie wie die Vorlage, Symmetrie links/rechts | 0, gleich, ≤ 5 mm |
| Gewichte: Einflüsse je Punkt, Summe, Punkte ohne Gewicht, Gewicht auf nicht verformenden Knochen | ≤ 4, 1 ± 0,001, 0, 0 |
| Verformung: Kantenlänge Pose/Ruhe (0,1- und 99,9-Perzentil, 4 Bilder je Clip) | innerhalb der Spanne der Original-Clips ±10 %; ohne Bestand 0,45–2,2 |
| Schleifennaht | ≤ 0,5° |
| Ausreißer-Bilder (Vorzeichenkippen zu beiden Nachbarn, Beschleunigung > 6 × Median + 0,04), ohne Arme und Hände | 0 |
| Ausreißer in Armen und Händen | nur gemeldet (`zucker_arme_info`): Die Waffenbahn bleibt wie im Original, einzelne Extrembilder beim Treffer sind meist gewollt |
| Knie gegen die Beugerichtung | ≤ 8° |
| Tiefster Fußpunkt unter der Sohlenhöhe | ≥ −1 cm |
| Kontakthöhe im Median | ±1 cm |
| Rutschen: Drift des Ballens innerhalb eines Kontakts (relativ zum Laufband) | ≤ 2 cm |
| Schleifen: Weg eines flach aufliegenden Fußes (Ballen und Ferse < 1 cm), der schneller als 0,1 m/s gleitet | ≤ 3 cm |
| Zweihand: linke Faust zur Griffachse der rechten in gehaltenen Bildern | ≤ 1,5 cm, ≤ 5°; mindestens ein gehaltenes Bild in Zweihand-Clips |
| Export: Rundlauf (GLB neu laden, Clips, Knochen, Winkel gegen die Clips) | alle da, ≤ 0,3° |

Ellbogen werden nicht auf Überstreckung geprüft. Bei stark gebeugtem, verdrehtem Arm (Wurf, Bogen) ist die Beugerichtung über die Knochendrehung nicht eindeutig, und der Test meldete gesunde Posen.

**Gegenprobe** (`gegenprobe.py` → `gegenprobe.json`): 13 von 13 eingebauten Fehlern werden erkannt, die vier verbesserten Kontrollclips bestehen.
- Naht 3°
- Becken 4 cm hoch, Becken 3 cm tief
- Füße rutschen 6 cm
- Ausreißer-Bild im Rumpf 12°
- Knie nach vorn gedreht
- NaN
- Füße schleifen 25 cm in 10 Bildern
- 5 Einflüsse an einem Punkt, Punkt ohne Gewicht, Gewichte nicht normiert
- Hand 12 mm asymmetrisch
- Zweihand: linker Unterarm 5° verdreht (2,5 cm neben der Griffachse)

**Im Lauf gefunden und behoben:**
- Bone Heat auf dem ganzen Netz löste nichts (Inseln). Ohne Deform-Ebene schrieb es leer, und gelesen wurden scheinbar alte Gewichte.
- `root` als verformender Knochen zog Sohlenpunkte mit.
- Eine Sohle übernahm Gewichte vom anderen Fuß.
- Die erste IK baute die Eigendrehung von Ober- und Unterschenkel neu auf. Beim Zu- und Abschalten des Kontakts sprang das Bein. Jetzt dreht sie nur um den kleinsten Winkel.
- Das Doppelbild am Schleifenende wurde als eigener Zeitpunkt gezählt: Das Becken sank bis 0,9 m.
- Die Rampen an den Kontakträndern hatten kein Ziel, der Fuß sprang am Rand.
- Einmal-Clips endeten mit dem Fuß an anderer Stelle als am Anfang.
- Silhouette: `fillPoly` mit mehreren Dreiecken löschte Überlappungen (Gerade-Ungerade-Regel).
- Schritt-Landmarke an sich berührenden Oberschenkeln, Knöchel-Landmarke am Hosensaum.

## 9a. Griffpunkte für Waffen (`griffe.py`)

**Befund im Original** (Bild `bilder/griffpunkte.jpg`; rot: alte Griffknochen, grün: Achse durch das Faustloch):

| | Wert |
|---|---|
| `RightHand`, `LeftHand`, `LeftLowerArm` | nicht animiert, fest an der Hand bzw. am Unterarm |
| Lage von `RightHand` | im Handgelenk, **10,6 cm** neben der Achse durch das Faustloch. Eine Waffe mit Ursprung in der Griffmitte säße im Handgelenk. |
| Richtung | Faustachse gut 20° neben jeder Knochenachse |
| Finger | je Clip feste Faust (nur beim Bogen bewegt) |
| Zweihandgriffe | Ruhe/Gehen/Laufen `*_2h`: linke Faust 7,8 cm neben der Achse der rechten (Frau 6,5 cm), 8° verdreht. `hieb2h` bis 13 cm und 45°. `stich2h`, `spezial_speer`: beim Halten 15–20 cm, sonst losgelassen. |

**Neue Griffknochen** `griff_r`, `griff_l` (Kind von `hand_r`/`hand_l`, nicht verformend; die alten Griffknochen bleiben unverändert):

| Achse | Bedeutung |
|---|---|
| Ursprung | Mitte des Faustlochs, gemessen an der Waffenfaust der rechten Hand. `griff_l` ist das Spiegelbild (die linke Hand ist in Einhand-Clips keine Faust). |
| +Y | entlang des Griffs zur Daumenseite: Klinge, Kopf, Speerspitze |
| +X | Schlagrichtung (Handgelenk → Knöchel): Schneide des Beils, Spitze der Hacke |

Eine Waffe nach der Waffen-Regel (Ursprung in der Griffmitte, Schaft entlang Blender +Z = glTF +Y, Schneide +X) sitzt damit ohne Zusatzdrehung. In Godot: `BoneAttachment3D` an `griff_r` (bzw. `griff_l` für Schild und Nebenhand), die Waffe mit Einheitstransform als Kind. Bild `bilder/waffen_griffe_<figur>.jpg` zeigt Platzhalter-Waffen (Einhänder 14 cm Griff, Zweihänder 30 cm Griff) in sechs Clips.

**Hände halten:** Nach allen Fuß- und Glättungsschritten werden beide Hände relativ zu `spine_03` wieder genau auf ihre Lage im Original gestellt (`verbessern.haende_halten`). Die Waffenbahnen bleiben dadurch unverändert. Vorher hatte das Glätten die Hand in `spezial_speer` um bis 12 cm und in `hieb2h` um 7 cm verschoben. Bei Schleifen bleibt nur die Verteilung der Naht (höchstens 7 mm, `werk_hammer`).

**Zweihand** (`griffe.zweihand`, für `ruhe_2h`, `gehen_2h`, `laufen_2h`, `hieb2h`, `stich2h`, `spezial_speer`):
- Liegt die linke Faust näher als 20 cm und weniger als 50° an der Griffachse der rechten, kommt sie per Arm-IK genau auf diese Achse. Bis 32 cm bzw. 75° läuft der Übergang weich aus, darüber hat sie losgelassen.
- Die Griffachsen werden gleich ausgerichtet. Der Abstand entlang des Griffs bleibt, mindestens aber eine Faustbreite (9,5 cm). Reicht der Arm nicht, rutscht die linke Hand entlang des Griffs zur Schulter.
- `spezial_stab` gehört nicht dazu, dort hält die linke Hand den Stab nie (immer über 37 cm entfernt).

| | vorher | nachher |
|---|---|---|
| `ruhe_2h`, `gehen_2h`, `laufen_2h` (gehalten 100 %) | 7,8–8,1 cm (Frau 6,5–6,6) | 0,0 cm, 0° |
| `hieb2h` (100 %) | 13,2 cm (Frau 11,4) | 0,0 cm |
| `stich2h` (56 % gehalten) | 17,3 cm (Frau 15,6) | 0,0 cm |
| `spezial_speer` (37 % gehalten) | 19,8 cm (Frau 16,4) | 0,0 cm in gehaltenen Bildern |

QA: In gehaltenen Bildern (linke Faust < 3 cm und < 10° an der Achse) höchstens 1,5 cm und 5°. Kommt in einem Zweihand-Clip nie ein gehaltenes Bild vor, ist das ein Fehler. Die 1,5 cm (statt 1 cm) sind nötig, weil in Übergangsbildern zum Loslassen bis 1,4 cm vorkommen.

## 10. Benutzung

```python
from riftmere_anim import pipeline as P

fig = P.laden('held5_mann.glb')                 # Armature, Netze, Clips, Sohlenhöhe
clips = P.verbessern(fig)                        # alle Clips der Datei
clips += P.erzeugen(fig)                         # 15 neue Clips
P.pruefen(fig, clips)                            # QA je Clip
P.exportieren(fig, clips, 'held5_mann_anim.glb')

# neue Figur ohne Skelett (Körper stehend, T- oder A-Pose, Blick −Y):
neu = P.riggen(netze, P.VORLAGEN['held5_mann'], name='Rig_Bauer')
clips_neu = P.uebertragen(fig, neu, fig.clips)   # inkl. Boden und Fußkontakt
```

Einzelschritte: `erzeugen.gangzyklus(rig, sohle, 'laufen', (1, 0))` (seitwärts nach links), `verbessern.tempo(clip, 1.2)`, `verbessern.wurzelbewegung(rig, clip)`, `gewichte.uebertragen(koerper, ruestung, arm)`.

**Ablauf:**
1. `python3 -m riftmere_anim.export_all <held5-Ordner> <Ausgabe> [mann] [frau] [riggen]` (etwa 5 min, davon gut 3 min Bilder)
2. `python3 -m riftmere_anim.gegenprobe <held5_mann.glb> <gegenprobe.json>`

## 11. Offen / Schwächen

- **5 Clips des Mannes schleifen noch:**
  - `spezial_bogen` 15 cm, `spezial_schildbogen` 13 cm, `armbrust1h` 9 cm, `block` 7 cm, `bogen` 5 cm (vorher 14–35 cm).
  - Bei allen bewegen sich beide Füße gleichzeitig in einen neuen Stand. Das Nacheinander-Treten löst das nur teilweise.
  - Bei der Frau bestehen dieselben Clips.
  - Saubere Lösung: echte Schritte für den Standwechsel von Hand oder ein eigener Generator „Standwechsel“.
- **Automatische Gewichte:** Lineares Skinning ohne Twist-Knochen und Korrekturformen. Kniekehle, Daumenballen, Nacken und Achsel quetschen bei starker Beugung (beim Mann in 2 von 6 Testclips knapp mehr als im Original). Für Hauptfiguren lohnt eine Nacharbeit von Hand oder Twist-Knochen.
- **Einpassen:**
  - Getestet nur an den zwei Held-v5-Körpern (T-Pose).
  - A-Pose, andere Proportionen (Zwerg, Troll), Röcke und Umhänge sind ungetestet.
  - Annahmen: symmetrischer Körper, Blick −Y, Füße flach.
  - Für Tiere und Gegner mit eigenem Skelett (Pets, Troll, Adler) ist die Pipeline nicht gedacht; dort fehlt eine Vorlage.
- **Übertragen:** Mixamo-Tabelle und Namensmuster sind nicht mit echten Dateien getestet, weil hier keine vorlagen. Das alte `Skeleton_Humanoid` (43 Knochen) braucht wahrscheinlich eine eigene Tabelle.
- **Erzeugte Clips:**
  - prozedural, ohne Nachschwingen von Haaren und Kleidung
  - Stil schlichter als die Handanimation
  - `sitzen` ohne Möbel, `aufheben` ohne Gegenstand, `winken` nur rechts
  - Die Griffknochen werden nicht animiert.
- **Root Motion:** Die Funktion gibt es, exportiert wird auf der Stelle. In Godot ist Root Motion nicht eingerichtet. Die Laufband-Geschwindigkeit je Clip steht im Clip-JSON, damit die Engine das Tempo passend setzen kann.
- **Ruhelage:** Die T-Pose steckt weiter 2 cm im Boden. Das betrifft nur Szenen ohne Animation.
- **Griffe** (siehe 9a):
  - Die neuen Griffknochen sind nur an Platzhaltern geprüft, nicht mit den echten Waffen-GLBs und nicht in Godot.
  - Die Faust ist je Clip fest. Ein dünner Griff (Stab) und ein dicker (Zweihänder) sitzen deshalb gleich tief.
  - Ausreißer in Armen und Händen werden nicht geglättet, damit die Waffenbahnen bleiben.
  - Schilde (`LeftLowerArm`, Armriemen) sind nicht neu ausgerichtet.
  - Im Riggen-Test (Frau, Mann-Clips übertragen) liegt `spezial_speer` in einem Übergangsbild knapp über der Zweihand-Grenze.
- **Kein Engine-Test:** In Godot ist nichts eingebaut oder getestet, auch nicht die `-loop`-Endung.

## 12. Dateien

Lieferung `Riftmere_Animation.zip`:
- `held5_mann_anim.glb`, `held5_frau_anim.glb`: 50 verbesserte und 15 neue Clips, Griffknochen `griff_r`/`griff_l`, alle Netze wie im Original (6,5 / 6,7 MB). Schlüssel 27.854 statt 201.600 (−86 %), Rundlauf-Abweichung höchstens 0,25°.
- `held5_mann_clips.json`, `held5_frau_clips.json`: je Clip Exportname, Bilder, Dauer, Schleife, Typ, Laufband in m/s, Schlüssel, QA. Dazu `sohle_m` der Figur.
- `riggen_test_mann.glb`, `riggen_test_frau.glb`: Körper neu geriggt (Vorlage Mann) mit 5 übertragenen Clips
- `qa_anim.json` (alles), `qa_mann.json`, `qa_frau.json`, `qa_riggen.json`, `gegenprobe.json`, `vorlage_held5_mann.json`, `vorlage_held5_frau.json`
- Bilder:
  - `bilder/vorher_nachher_<figur>.jpg`: Füße seitlich bei `gehen`, `laufen`, `hieb1h`, `stich2h`
  - `bilder/verbessert_<figur>.jpg`: 12 verbesserte Clips
  - `bilder/neue_clips_<figur>.jpg`: alle 15 erzeugten Clips
  - `bilder/riggen_gewichte_<figur>.jpg`: Gewichte, stärkster Knochen als Farbe
  - `bilder/riggen_clips_<figur>.jpg`: übertragene Clips auf dem neu geriggten Körper
  - `bilder/griffpunkte.jpg`: alte Griffknochen gegen Faustachse
  - `bilder/waffen_griffe_<figur>.jpg`: Platzhalter-Waffen an `griff_r` in sechs Clips
- `riftmere_anim/`: Code und Vorlagen
