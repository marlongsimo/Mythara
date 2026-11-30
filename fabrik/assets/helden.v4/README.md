# Helden v4 – Helden-Remake (in Arbeit)

Ziel: Helden und Rüstungen als echter Baukasten. Alle Teile liegen auf **einem** Skelett und sind gemeinsam verwogen,
statt wie in v3 nachträglich an unser altes Skelett angepasst zu werden. Live ist weiterhin **Helden v3**
(`img/figuren-echt3d/base{mann,frau}3d*`).

![Grundkörper und die drei Grundsets](vorschau/mann_grundsets.png)

## Ordner

```
helden.v4/
  README.md                     diese Datei
  inhalt.json                   alle Dateien mit Rolle, Netznamen und Stand (für Werkzeuge)
  skelett/
    skelett_humanoid.glb        Skelett (43 Knochen mit Fingern) und die Bewegungen Idle, Walk, Run
  mann/
    grundkoerper/
      grundkoerper.glb          Grundkörper in 5 Teilen: Head, UpperBody, LowerBody, Hands, Feet
      quelle/plainmale_modular.blend   Arbeitsdatei (Slot-Sammlungen) – nur lokal, *.blend ist in fabrik/.gitignore
    ruestung/
      nahkampf/plattenpanzer/quelle.glb   Grundset Nahkampf (Tripo-Name M_PlateIron)
      fernkampf/waldlaeufer/quelle.glb    Grundset Fernkampf (M_Rangerplain)
      magie/magier/quelle.glb             Grundset Magie (M_plainMage)
      nahkampf/gladiator/quelle.glb       Set des Nahkampf-Bosses (M_Löwenwacht, Netze heißen Gladiator)
      nahkampf/rabenmoor/quelle.glb       Quest-Rüstung aus Rabenmoor (M_Ravenplate)
      magie/frostmagier/quelle.glb        Set des Magie-Bosses (M_MageFrost), mit Leucht-Textur
      fernkampf/goldadler/quelle.glb      Set des Fernkampf-Bosses (M_adlerranger)
      fernkampf/trainingsleder/quelle.glb nur Oberteil (M_TrainingRange)
      magie/trainingsrobe/quelle.glb      nur Oberteil (M_Trainingsrobe)
    baerte/quelle.glb           5 Bärte (Beard_Short, Beard_Goatee, Beard_Full, Beard_Long, Beard_Braided)
    frisuren/quelle.glb         5 Frisuren (Hair_Flow, Hair_LongBraid, Hair_Spiky, Hair_TopKnot, Hair_Undercut), am Knochen Head
    entwuerfe/                  ältere Stände und Ideen, nicht für den Einbau
      plattenpanzer_alt.glb     erste Platte (Brust in zwei Farbhälften geteilt, ersetzt durch nahkampf/plattenpanzer)
      schwarzeisen.glb          Platte als dunkle Farbvariante (gleiches Netz)
      prototyp/                 erster Test: Körper und Platte auf 23-Knochen-Skelett, ohne Finger (rig.blend nur lokal)
  frau/
    grundkoerper/grundkoerper.glb   Grundkörper Frau (1,70 m), gleiches Skelett und gleiche Knochennamen, eigene Idle/Walk/Run
    frisuren/quelle.glb             5 Frisuren (Hair_Bob, Hair_Bun, Hair_Ponytail, Hair_SideBraid, Hair_Wavy)
    ruestung/                       wie beim Mann nach Weg sortiert; Netznamen enden auf _F (z. B. UpperBody_Ranger_F)
      nahkampf/plattenpanzer/quelle.glb   Grundset Nahkampf (ArmorSet_PlateIron_PlainFemale) – Pendant zum Mann
      nahkampf/gladiator/quelle.glb       Set des Nahkampf-Bosses (der drei Bosse)
      nahkampf/rabenmoor/quelle.glb       Quest-Rüstung: Belohnung der Quest in Rabenmoor
      fernkampf/goldadler/quelle.glb      Set des Fernkampf-Bosses (der drei Bosse)
      fernkampf/waldlaeufer/quelle.glb    Grundset Fernkampf (ArmorSet_Ranger_PlainFemale) – Pendant zum Mann
      fernkampf/trainingsleder/quelle.glb nur Oberteil (F_TrainingsRange)
      magie/magier/quelle.glb             Grundset Magie (ArmorSet_Magier_PlainFemale) – Pendant zum Mann
      magie/frostmagier/quelle.glb        Set des Magie-Bosses (der drei Bosse), mit Leucht-Textur
      magie/trainingsrobe/quelle.glb      nur Oberteil (F_Trainingsrobe)
  waffen/
    fernkampf/trainingsbogen/quelle.glb   Trainingsbogen (Weapon_Bow_Training, 1,26 m, mit Spann-Form Draw für die Sehne)
  vorschau/                     Prüfbilder (Stufen, Mattheit, Faust um den Schwertgriff)
```

Jede Rüstungsdatei (`quelle.glb`) enthält das Skelett und die Netze `Helmet_*`, `UpperBody_*`, `LowerBody_*`, `Hands_*`, `Feet_*`,
jedes mit eigener Textur (BaseColor, ORM, beim Waldläufer auch Normal).

## Regeln (Entscheidungen des Nutzers)

- **Ein Skelett für alles** (`skelett/skelett_humanoid.glb`, Knochennamen Hips, Spine, Chest, UpperChest, Neck, Head,
  Left/Right Shoulder, UpperArm, LowerArm, Hand, Finger 1–2, UpperLeg, LowerLeg, Foot, Toes). Neue Sets werden auf genau diesem Körper
  und Skelett erzeugt und mit ihm verwogen.
- **3 Rüstungsplätze: Kopf, Brust, Beine.** Vorerst keine Handschuhe und keine Schuhe als eigene Plätze. Für den Übergang gilt:
  - Oberteile ohne Hände, Unterteile ohne Füße. Die Netze `Hands_*` und `Feet_*` der Sets bleiben für später liegen.
  - Hände und Füße kommen immer vom Grundkörper und werden nie ausgeblendet.
- **Damit Handschuhe und Schuhe später nahtlos kommen können:**
  - Alle Oberteile enden an derselben Handgelenk-Linie, alle Unterteile an derselben Knöchel-Linie (wie der Grundkörper).
  - Oberteile verdecken nie die Hände, Unterteile nie die Füße.
- **Stufen nur über die Textur:** dasselbe Netz, neu eingefärbt mit `fabrik/v4_stufe.py` (alle Grundsets auf einmal: `fabrik/v4_stufen.sh`).
  Jeder Werkstoff wird eigens behandelt und wirkt mit der Stufe wertiger (gewöhnlich → selten → episch → legendär → mythisch):
  Stoff bekommt die Stufenfarbe (graubraun, waldgrün, königsblau, karmesin, schillerndes Violett), Leder wird dunkler und satter,
  Platte geht von rostigem Eisen über blanken und gebläuten Stahl zu Obsidian, Beschläge, Borten und Randleisten von Eisen über Silber
  zu Gold und Weißgold und leuchten ab episch. Vergleich: `vorschau/stufen_mann.png`, `vorschau/stufen_frau.png` (noch nicht vom Nutzer abgenommen).
  Die gefärbten Dateien sind erzeugt und liegen nicht im Repo.
- **Mattheit** (`fabrik/matt.py`):
  - Metall: nur die Rauheit anheben (`rau=0.25 metall=1.0`). Den Metallanteil zu senken lässt Metall wie Gips aussehen.
  - Leder und Stoff vertragen deutlich mehr (`rau=0.7`).
  - Die Werte werden noch im Spiel-Licht geprüft.
- **Grundhaltung in allen Bewegungen** (Entscheidung des Nutzers):
  - Beine wie im Idle des Modells: Oberschenkel etwa 7° nach außen (gegen die Senkrechte), Unterschenkel etwa 5°,
    Hüftgelenke 19 cm und Füße 35 cm auseinander (Mitte zu Mitte).
  - Arme 12° weiter vom Körper weg als im Idle des Modells (Drehung an der Schulter, Oberarm dann etwa 15° von der Senkrechten).
  Beim Übertragen bleibt diese Grundhaltung bestehen, die Bewegung kommt dazu. Geprüft von vorn, Seite und hinten: keine Risse an Achsel und Schritt
  (`vorschau/grundhaltung.png`).
- **Schild:** hängt am linken Unterarm. Die Schildmitte liegt am Handgelenk auf der Außenseite des Unterarms (Handrücken-Seite), 8,5 cm vom Knochen ab,
  damit der Rand nicht in die Schulterplatte schneidet. Der Buckel zeigt nach außen.
- **Bogen** (Entscheidung des Nutzers): liegt starr in der linken Hand. Im Stehen, Gehen und Laufen hängt der Arm und der Bogen liegt parallel zum Boden
  (`ruhe_bogen`, `gehen_bogen`, `laufen_bogen`). Zum Schießen hebt sich der gestreckte Arm gerade nach vorn bis in die Waagerechte, der Bogen steht dann senkrecht.
  Die Sehne spannt über die Form `Draw` des Bogens (siehe `inhalt.json`), Prüfbild `vorschau/trainingsbogen.png`.
- **Waffen** sitzen später an einem festen Griffpunkt in der rechten Hand. Die Fingerknochen schließen sich in den Bewegungen zur Faust
  (getestet: `vorschau/faust_test.png`).

## Stand und offene Punkte

| Teil | Stand |
|---|---|
| Skelett, Grundkörper Mann | da |
| Grundsets Mann: Nahkampf, Fernkampf, Magie | da, alle auf demselben Skelett (geprüft, 0 mm Abweichung) |
| Frau: Grundkörper und 5 Frisuren | Grundkörper am 30.11. durch die richtige Fassung des Nutzers ersetzt (`PlainFemale_Base`, gleiches Skelett, anderer Ober- und Unterkörper – mit der ersten fehlte unter den Rabenmoor-Beinen der Hosenbund); da, gleiches Skelett (43 Knochen, gleiche Namen), kleiner und schmaler als der Mann |
| Frau: Rüstungen | 7 Sets und 2 einzelne Oberteile da (`frau/ruestung/`), alle auf dem Skelett der Frau (geprüft, 0 mm Abweichung). Der Mann hat dieselben 7 Sets und 2 Oberteile |
| Frisuren Mann | 5 da (`mann/frisuren/`), sitzen ohne Durchstechen; Textur grau → Haarfarbe per Multiplikation, getestet (`vorschau/haarfarben_test.png`). Grau wirkt zu hell, Zopf (LongBraid) mit Rüstung und Kapuzen noch prüfen |
| Bärte Mann | 5 da (`mann/baerte/`), Farbe wie Frisuren getestet. Lange Bärte (Long, Braided) liegen über Platte und Waldläufer; im hohen Kragen der Magierrobe stecken sie – **so gewollt** (Entscheidung des Nutzers), keine eigene Regel, Kragen bleibt |
| unsere 26 Bewegungen (+ `schild_laufen`, `ruhe_bogen`, `gehen_bogen`, `laufen_bogen`) | neu gebaut für dieses Skelett: `fabrik/v4_bewegungen.py` beschreibt jede Bewegung einmal und rechnet sie für Mann und Frau aus. **Alle vom Nutzer abgenommen (30.11.)** |
| Hautfarben | die 5 Hautfarben des Heldeneditors für beide Körper: `fabrik/hautfarben.py <grundkoerper.glb> <ziel> <name> groesse=2048 bezug=85` (eine Körpertextur je Hautfarbe, Kleidung bleibt), Bild `vorschau/hautfarben.png` |
| Stufen-Skala für die drei Grundsets | gebaut (`fabrik/v4_stufe.py`), Abnahme durch den Nutzer offen; Boss-Sets, Rabenmoor und Trainings-Oberteile bleiben wie geliefert |
| Mattheit im Spiel-Licht prüfen | offen |
| Spieldateien | gebaut und im Repo: `img/figuren-echt3d/held4mann.*`, `held4frau.*` (Grundfigur, Rüstungsteile in Stufen, Waffen, Schilde, Umhänge, Hauttexturen, Handy-Fassungen) – siehe `UEBERGABE.md` |
| Ins Spiel | Client eingebaut von Systeme (Commit 9a6f4e1a3 auf `claude/systeme`, laut Systeme 30.11.): Issue #204; Gegenstände zuordnen: Issue #205 (Integration); Fellhaube als neues Modell des Nutzers eingebaut (`ruestung/fernkampf/fellhaube`, nur Helm); Trainingsbogen ersetzt als `waffe.bogen.jagd` den Einsteigerbogen (Entscheidung des Nutzers) |
