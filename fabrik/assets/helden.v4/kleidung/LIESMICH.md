# NPC-Kleidungsbibliothek für das Heldenskelett (v4)

Stand 12.12.2026, Figuren. **Nicht im Spiel, vom Nutzer nicht abgenommen.** Gebaut mit `fabrik/npc_kleidung.py`.

Aufbau wie bei den Rüstungssets: je Set eine `quelle.glb` mit dem Heldenskelett (`Skeleton_Humanoid`, 43 Knochen) und den Teilen
`Helmet_<E>`, `UpperBody_<E>`, `LowerBody_<E>`, `Feet_<E>` (Frau: Endung `_F`). Ein Teil ersetzt den Körperteil gleichen Namens
(Oberkörper, Unterkörper, Füße); Kopf und Hände bleiben vom Körper. Alle Bewegungen des Helden gelten damit auch für NPCs.
Einträge in `../inhalt.json` unter `kleidung`.

| Set | Mann | Frau | Dreiecke (Kleidung) | Inhalt |
|---|---|---|---|---|
| `bauer` | ja | – | 2221 | Kittel, Weste, Gürtel, Hose, Stiefel, Strohhut |
| `baeuerin` | – | ja | 1738 | Mieder, Ärmel, langer Rock mit Schürze, Schuhe, Haube |
| `handwerker` | ja | ja | 2150, 2192 | Hemd, Lederschürze, Hose, Stiefel, Mütze |
| `moench` | ja | ja | 1688, 1726 | Kutte mit Strick, langer Rock, Sandalen, Kapuze |
| `buerger` | ja | ja | 2082, 2142 | Wams, Kragen, Gürtel, Hose, Strümpfe und Schuhe, Barett |
| `fischer` | ja | ja | 1760, 1796 | Pullover, Gürtel, Hose, hohe Stiefel, Strickmütze |
| `jaeger` | ja | ja | 2195, 2255 | Wams, Gürtel, Hose, Stiefel, Umhang, Filzhut |
| `wache` | ja | ja | 2173, 2238 | Gambeson, Brustplatte, Schulterstücke, Hose, Stiefel, Eisenhut |
| `adel` | ja | ja | 2093, 1648 | Mann: Samtwams, Goldkragen und -gürtel, Umhang, Barett. Frau: Kleid mit Goldärmeln, Haube |
| `haendler` | ja | ja | 2189, 1737 | Mann: Hemd, Weste, Umhang, Filzhut. Frau: Kleid, Schultertuch, Kopftuch |
| `gelehrter` | ja | ja | 1673, 1710 | Robe mit weißem Kragen, Gürtel, Schuhe, Gelehrtenkappe |
| `hirte` | ja | ja | 2066, 2079 | Hemd, Fellweste, Hose, Stiefel, breiter Hirtenhut |
| `priester` | ja | ja | 1679, 1728 | Albe, rote Stola, Goldgürtel, Schuhe, rote Kappe |

## Dreiecke
Zahlen ohne Kopf (400) und Hände (717) des Körpers. Mit beiden liegt ein NPC bei etwa 2.100 bis 3.400 Dreiecken.
**Budget des Nutzers: 3.500 (12.12.).**

## Bauweise
- Jedes Kleidungsstück ist eine Schale aus der Körperoberfläche (1,2 bis 4,6 cm dick, Rand fast auf der Haut) und bekommt die Gewichte des Körpers darunter.
- Röcke sind eigene Schläuche um beide Beine. Der untere Teil hängt je nach Seite am linken oder rechten Bein (sonst durchstoßen die Beine den Rock).
- Umhänge sind starre Halbschalen am Rücken (Gewichte am Rücken und an der Hüfte, kein Schwingen).
- Matte Einzelfarben aus dem Stil-Leitfaden, keine Textur. Eine Textur je Teil kommt später über die Stufen-/Färbewerkzeuge.
- Vorschau: `vorschau_mann.png`, `vorschau_frau.png` und `<geschlecht>/<set>/vorschau.png` (Ruhe von vorn, 3/4, Seite, hinten, dann Meshy-Gehen).

## Offen
- Röcke, Kutten und Umhänge sind kantig; Umhänge wirken wie Bretter am Rücken.
- Brustplatte der Wache und Schürze der Bäuerin haben unruhige Ränder.
- Keine Taschen, Handschuhe, Kopftuch-Varianten. Kinder, Alte, dicke und dünne Körper fehlen (Körperformen).
- Kopf, Gesicht und Haare kommen vom Heldenkörper. Eigene NPC-Frisuren sind ein eigener Schritt.
- Im Client nicht eingebunden (Anbindung durch Systeme).
