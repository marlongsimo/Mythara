# NPC-Baukasten v4 (Stand 12.12.2026, Figuren)

Löst `fabrik/npc_baukasten_neu` ab: NPCs sind jetzt Heldenkörper (v4) mit Kleidung, Frisur und Bart aus den NPC-Bibliotheken und laufen auf dem **Skelett des Helden** (43 Knochen). Damit gelten Bewegungen des Helden für NPCs (`ruhe` stammt aus der Heldendatei, `gehen` aus Meshy).

## Was wo liegt
- `npc_bau.py`: baut NPCs aus Rezepten (Blender-Skript). Aufruf in der Kopfzeile.
- `bausteine.py`: Körper laden, Schalen aus der Körperoberfläche, Röcke, Hüte, allgemeine Kleidungsstücke (auch von `fabrik/npc_kleidung.py` benutzt).
- `npc_bewegungen.py`: eine GLB je Geschlecht mit Skelett und den Bewegungen `ruhe` (aus `held4<g>.glb`) und `gehen` (Meshy walking, `fabrik/v4_meshy_umlegen.py`, auf **1,8 m/s** geeicht: NPCs gehen mit 2 Feldern/s bei Abspieltempo 1,0).
- `npc_spiel.sh`: die ganze Kette in einem Lauf (Bewegungen, alle NPCs bauen, Meshopt, Handy-Fassung, json).
- `konfig.json`: Pfade und Hautfarben. `komprimieren.mjs`, `entpacken.mjs`: Meshopt ein/aus.
- `fabrik/assets/npc.baukasten.v4/rezepte.json`: alle 82 Rezepte (Format wie im alten Baukasten), `bewegungen/{mann,frau}.glb`.
- Quellen: Körper `fabrik/assets/helden.v4/{mann,frau}/grundkoerper/`, Frisuren und Bärte `…/frisuren_npc/`, `…/baerte_npc/`, Hauttöne `img/figuren-echt3d/held4<g>.haut.<ton>.webp`.

## Rezept
`{"koerper": "mann|frau", "haut": 0-4, "frisur": "kurz|lang|zopf|dutt|glatze", "haarfarbe": "#…", "bart": "voll|schnurr", "teile": [["tunika", {"farbe1": "#…", "farbe2": "#…"}], …]}`

| Teil | Farben | wird gebaut als |
|---|---|---|
| hemd, hemd_kurz | farbe1 | Oberteil mit langen oder kurzen Ärmeln (kurz: Haut an den Unterarmen) |
| tunika | farbe1 (Rumpf, Ärmel), farbe2 (Schoß) | Oberteil plus Schoß bis über den Oberschenkel |
| kleid | farbe1 (Mieder, Rock), farbe2 (Ärmel) | Mieder, Ärmel, langer Rock |
| rock | farbe1 | langer Rock (Zylinder, folgt den Beinen) |
| weste | farbe1 | Weste um den Rumpf |
| schuerze | farbe1 | mit Rock/Kleid: Latz und Rockschürze; sonst Schürze vorn über Rumpf und Beine |
| guertel | leder, metall | Gürtel mit Schnalle |
| armbaender | leder | Bänder an den Handgelenken |
| tasche | leder | Tasche an der rechten Hüfte |
| hose | farbe1 | Hose (bis zum Knöchel, wenn keine Stiefel) |
| stiefel, schuhe | leder | hohe Stiefel, niedrige Schuhe |
| hut, kappe, kopftuch | farbe1 | Hut mit Krempe, Kappe, Tuch (liegt über der Frisur, wenn eine sichtbar bleibt) |

Frisur und Bart: Mann kurz → Kurz oder Scheitel (nach Name), lang → Lang, zopf → Zopf, glatze → keine; Frau dutt → Dutt, kurz → Kurz, lang → Lang, zopf → langer Zopf. Mit Kopfbedeckung bleibt nur lang/zopf sichtbar. Bart voll → Vollbart, schnurr → Schnurrbart. Hautton 0 hell, 1 mittel, 2 oliv, 3 braun, 4 dunkel. Nicht umgesetzt: `augen` (die Augen sind in die Kopftextur gemalt), `farbe2` bei hut/rock (kein Besatz mehr), `metall` bei weste.

## Eigenschaften
- Ein Netz je NPC (`NPC_<name>`), etwa 2.700 bis 3.400 Dreiecke, 7 bis 10 Werkstoffe; Kopf und Hände mit der Hauttextur des Helden, Kleidung in Flächenfarben, Haare grau-neutral eingefärbt. Hände auf 45 % vereinfacht.
- Bewegungen: `ruhe` (8 s, der Client spielt sie mit Tempo 0,5), `gehen` (rund 0,85 s). Keine `reden`/`winken`: der Client ruft sie nicht auf.
- Größe: Mann 1,80 m, Frau 1,70 m (die alten NPCs: 1,78 und 1,68); der Client skaliert mit 2,0/1,8.
- Handy-Fassung `<name>.mobil.glb` (eigener Bau mit `MOBIL=1`): rund 1.500 bis 1.900 Dreiecke, Bild 256 px, in den Bewegungen nur Drehungen und der Hüftweg (keine Fingerknochen, keine Maßstab-Kanäle), vereinfachte Kurven; gleiche Knoten und Namen wie die volle Fassung. Etwa 130 KB je NPC (voll 340 KB), alle 82 zusammen 10,4 MB.

## Grenzen
- Röcke sind Zylinder um beide Beine und wirken beim Gehen steif und kantig.
- Schürzen an Hose und Rumpf folgen dem groben Körpernetz und haben unregelmäßige Ränder.
- Kein Besatz, keine Knöpfe, keine Gesichtszüge je NPC (Gesicht = Heldenkopf), Arme und Schultern des Helden sind kräftig.
- Hüte: Krempe ist eine flache, leicht hängende Scheibe.

## Test: Heldenskelett an humanoiden Gegnern (12.12.2026)
`gegner_auf_held.py` bindet einen Gegner mit eigenem Skelett an das Heldenskelett (Arme in die Armhaltung des Helden schwenken und backen, Gewichte auf v4-Namen, v4-Skelett an die Gelenke des Gegners anpassen). Danach laufen die Bewegungen des Helden auf dem Gegner.
Getestet mit `kerkermeister3d` (32 Knochen, 954 Dreiecke), `wuestenkaempfer3d` (21, 1.341), `bandit3d_schlaeger` und `deserteur_schwert3d` (17, je 10.498): Gehen, Laufen, Hieb (`hieb1h`) und Tod sehen auf allen vieren natürlich aus, auch bei Mantel und Rock des Kerkermeisters. Nicht übernommen: Waffen und Schilde des Gegners (eigene Netze mit Knochenbindung; müssten an `RightHand`/`LeftLowerArm` hängen), Röcke teilen sich 50/50 auf beide Oberschenkel. Noch nicht im Spiel; ein Gegner bräuchte dazu `namen`-Zuordnung seiner Bewegungen (held3d.ts `gegner.namen`) auf die Namen des Helden.
