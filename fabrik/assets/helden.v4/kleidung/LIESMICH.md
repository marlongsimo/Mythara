# NPC-Kleidungsbibliothek für das Heldenskelett (v4)

Stand 12.12.2026, Figuren. **Erste Fassung, nicht im Spiel, nicht vom Nutzer abgenommen.** Gebaut mit `fabrik/npc_kleidung.py`.

Aufbau wie bei den Rüstungssets: je Set eine `quelle.glb` mit dem Heldenskelett (`Skeleton_Humanoid`, 43 Knochen) und den Teilen
`Helmet_<E>`, `UpperBody_<E>`, `LowerBody_<E>`, `Feet_<E>` (Frau: Endung `_F`). Ein Teil ersetzt den Körperteil gleichen Namens
(Oberkörper, Unterkörper, Füße); Kopf und Hände bleiben vom Körper. Alle Bewegungen des Helden gelten damit auch für NPCs.

| Set | Mann | Frau | Inhalt |
|---|---|---|---|
| `bauer` | ja | – | Kittel, Weste, Gürtel, Hose, Stiefel, Strohhut |
| `baeuerin` | – | ja | Mieder, Ärmel, langer Rock mit Schürze, Schuhe, Haube |
| `handwerker` | ja | ja | Hemd, Lederschürze, Hose, Stiefel, Mütze |
| `moench` | ja | ja | Kutte mit Strick, langer Rock, Sandalen, Kapuze |
| `buerger` | ja | ja | Wams, Kragen, Gürtel, Hose, Strümpfe und Schuhe, Barett |

## Dreiecke (nur Kleidung, ohne Kopf 400 und Hände 717 des Körpers)
Bauer 2.221, Bäuerin 1.738, Handwerker 2.150 / 2.192, Mönch 1.688 / 1.726, Bürger 2.082 / 2.142.
Mit Kopf und Händen liegt ein NPC bei etwa 2.900 bis 3.300 Dreiecken. **Budget des Nutzers: 3.500 (12.12.).**

## Bauweise
- Jedes Kleidungsstück ist eine Schale aus der Körperoberfläche (1,2 bis 3 cm dick, Rand fast auf der Haut) und bekommt die Gewichte des Körpers darunter.
- Röcke sind eigene Schläuche um beide Beine. Der untere Teil hängt je nach Seite am linken oder rechten Bein (sonst durchstoßen die Beine den Rock).
- Matte Einzelfarben aus dem Stil-Leitfaden (Erdtöne), keine Textur. Eine Textur je Teil kommt später über die Stufen-/Färbewerkzeuge.
- Vorschau: `vorschau_alle.png` und `<geschlecht>/<set>/vorschau.png` (Ruhe von vorn, 3/4, Seite, hinten, dann Meshy-Gehen).

## Offen
- Röcke und Kutten sind noch kantig, die Schürze der Bäuerin hat an der Unterkante Zacken.
- Kein Umhang, keine Taschen, keine Handschuhe. Kinder, Alte, dicke und dünne Körper fehlen (Körperformen).
- Kopf, Gesicht und Haare kommen vom Heldenkörper. Eigene NPC-Frisuren sind ein eigener Schritt.
- Im Client sind die Sets nicht eingebunden (Eintrag `kleidung` in `inhalt.json`, Anbindung durch Systeme).
