# Neuer NPC-Baukasten (Meshy-Grundkörper)

Die Helden (held4mann/held4frau) bleiben unverändert. Dieser Baukasten baut nur NPCs, und zwar auf deinem Meshy-Körper „NPCGeschlechtsneutral“ (1100 Dreiecke).

## Ergebnis

| NPC | Körper | Dreiecke | Teile |
|---|---|---|---|
| schmied | Mann | 1892 | hemd_kurz, hose, stiefel, schuerze, guertel, armbaender, Vollbart |
| marktfrau | Frau | 1296 | kleid, schuerze, schuhe, Zopf |
| baeuerin | Frau | 1574 | hemd, rock, weste, schuhe, kopftuch |
| wanderer | Mann | 1907 | tunika, hose, stiefel, guertel, tasche, hut, armbaender, Schnurrbart |
| haendler | Mann | 1950 | tunika, hose, schuhe, weste, guertel, tasche, hut, Vollbart |
| wache_dorf | Mann | 1994 | hemd, hose, stiefel, weste, guertel, kappe |

- Jeder NPC besteht aus einem Mesh mit einem Palettenmaterial (`<name>_palette.png`), genau wie im alten Baukasten.
- Der nackte Grundkörper hat bei Mann und Frau dieselbe Topologie. Roh sind es 1100 Dreiecke, nach den Gesichtsplatten 1160.
- Der Mann ist 1,78 m groß, die Frau 1,68 m. Die Füße stehen auf z = 0, vorne ist −y.

## Dateien

- `npc.<name>.glb` / `.json`: zum Einbauen. Jede Datei hat 31 Knochen und die Bewegungen ruhe, gehen, reden und winken. Das JSON-Format ist dasselbe wie beim alten Baukasten (`teile.koerper`, `aktionen`).
- `standbild.png`: alle sechs NPCs.
- `ansichten.png`: Mann und Frau nackt, jeweils von vorn, von der Seite und das Gesicht von nah.
- `vergleich.png`: oben der alte Baukasten (2,9 m groß), unten der neue.
- `posen.png`: ein Bild aus jeder Bewegung.
- `npc-vorschau.mp4`: 480×480, alle NPCs gehen und winken.

## Selbst bauen

```
./alle.sh            # alle Rezepte bauen, riggen und exportieren
./alle.sh schmied    # nur einen NPC
./bilder.sh          # Vorschaubilder und Video neu erzeugen
```

Neue NPCs legst du in `rezepte.json` an. Ein Rezept besteht aus:

- `koerper`: `mann` oder `frau`
- `haut`: 0–5
- `haarfarbe` und `augen`
- `frisur`: kurz, zopf, lang, dutt oder glatze
- `bart`: voll, schnurr oder keiner
- `teile`: eine Liste aus `[baustein, {farbe1, farbe2, farbe3, leder, metall}]`

Diese Bausteine gibt es: hemd, hemd_kurz, tunika, kleid, rock, hose, stiefel, schuhe, weste, schuerze, guertel, armbaender, tasche, hut, kopftuch, kappe.

## Wie es funktioniert (und was automatisch passt)

- **Gewichte:** Der Körper bekommt sie automatisch per Bone-Heat über ein Hilfsskelett. Pro Punkt zählen höchstens 3 Knochen.
- **Frau:** Sie entsteht durch Verschieben der Punkte des Mannes. Schultern und Arme werden schmaler, die Hüfte breiter, dazu kommen Brust, ein schmalerer Hals und ein schmalerer Kiefer. Danach wird sie verkleinert und neu gewichtet.
- **Kleidung:** Sie wird aus den Körperflächen selbst gebaut. Die Flächen werden kopiert, entlang der Normalen nach außen geschoben und übernehmen dieselben Gewichte. Deshalb passt jedes Teil ohne Nacharbeit auf Mann und Frau und verformt sich beim Bewegen mit dem Körper.
- **Säume:** Sie sind echte Schnitte im Körper. Haut unter der Kleidung wird gelöscht, und Schichten, die doppelt verdeckt sind, fallen weg. So bleibt jeder NPC unter 2000 Dreiecken.
- **Röcke, Kleider, Tuniken:** Sie hängen an den Knochen rock_v und rock_h.
- **Gürtel und Armbänder:** Das sind einfache Ringe statt Hüllen, damit sie wenig Dreiecke kosten.
- **Gesicht:** Augen, Brauen und Mund sind flache Platten, die auf das Gesicht projiziert werden. Ihre Farben kommen aus dem Rezept.

## Für das Spiel

- Die Figuren sind jetzt in echter Größe (1,7–1,8 m) und nicht mehr 2,9 m groß. Wenn das Spiel NPCs mit einem festen Faktor skaliert, muss dieser Faktor angepasst werden. In `ARM['hoehe']` steht die Höhe.
- Knochennamen und Bewegungsnamen sind dieselben wie beim alten Baukasten. Die alten Spieldateien `npc.*.glb` (17 Knochen) wurden nicht angefasst.
- Es wurde nichts in mythara/engine kopiert. Zum Einbauen tauschst du die glb- und json-Dateien selbst aus.

## Schwächen (ehrlich)

- Die Frau wirkt immer noch etwas kräftig, weil der Meshy-Körper sehr muskulös ist. Das Gesicht sieht eher neutral bis männlich aus, und die Brauen sind recht dick.
- Haare sind eine anliegende Haube. Zopf und Dutt sind klein, und lange Haare bestehen nur aus einfachen Strähnen-Blättern.
- Bei kurzen Tuniken schauen beim Gehen manchmal die Oberschenkel durch den Rock. Die Schürze ist eine flache Platte und von hinten sichtbar, wenn Backface-Culling aus ist.
- Die Westen sind recht kastig. Der Kragen ist ein einfacher Schnitt ohne eigenes Band.
- Die Bewegungen sind dieselben wie beim alten Baukasten und nur auf die neue Größe umgerechnet. Die Armhaltung in der Ruhe ist etwas steif.
