# App-Store-Bilder Riftmere (Godot-Fassung 2.0)

Alle Bilder sind **Querformat, PNG ohne Transparenz** und kommen aus der **echten Godot-Fassung** (Godot 4.6.2, Stand `feature/realtime-engine`, Welt „Waldmark“, echtes HUD, echte Figuren). Gerendert ohne Grafikkarte, daher etwas weichere Darstellung als auf dem Gerät. Beispiel-Zustand (Held „Aldric“, Rüstung, Rucksack, Trefferzahlen) wurde dem Spiel direkt eingegeben, ohne Server und ohne Konto. Rahmen mit Zierecken, Werbezeile (Cinzel, Gold wie im HUD) und leicht kräftigere Farben wurden danach in Python/Pillow ergänzt (Stil nach Vorlage des Nutzers, ohne erfundene Effekte). Hintergrund und Handy-Bild des Titelbilds stammen ebenfalls aus dem Spiel; das Logo ist `godot/hud/theme/riftmere-logo.png`.

| Nr. | Datei | Werbezeile | Zeile darunter |
|---|---|---|---|
| 1 | `*_1_wald.png` | Titelbild: Logo, „Deine Welt. Dein Abenteuer.“, Handy mit Spielbild und vier Merkmalen (Riesige Welt, Epische Kämpfe, Vielseitige Berufe, Spannende Quests) | Texte nach Vorlage des Nutzers |
| 2 | `*_2_kampf.png` | Kämpfe mit Schwert, Bogen und Magie | Wähle deinen Kampfstil: Nahkampf, Fernkampf oder Magie |
| 3 | `*_3_skill.png` | Meistere 9 Berufe | Holzfällerei, Bergbau, Schmieden, Fischen, Kochen und mehr |
| 4 | `*_4_inventar.png` | Finde seltene Beute | Von gewöhnlich bis mythisch – rüste deinen Helden aus |
| 5 | `*_5_karte.png` | Erkunde eine große Weltkarte | Orte, Läden, Banken und Dungeons auf einen Blick |
| 6 | `*_6_boss.png` | Stell dich den drei Hütern der Hochlande | Grumhold, Sturmschwinge und Frostwitwe warten auf dich |

## Maße
- `iphone/`: 2556 × 1179 px (iPhone 6,1"/6,3")
- `ipad/`: 2732 × 2048 px (iPad 12,9"/13")

## Geprüfte Angaben
- **9 Berufe** (Holzfällerei, Bergbau, Schmieden, Holzkunst, Schneiderei, Splitterbinden, Fischen, Kochen, Kräuterkunde) + 6 Kampf-Skills = 15 Skills. „20 Berufe“ gibt es im Spiel nicht.
- Hüter der Hochlande: Grumhold, Sturmschwinge, Frostwitwe (KANON, 27.11.). Hauptstädte Steinhag und Kielmund (KANON); sie stehen bewusst nicht in Bild 5, weil die Weltkarte der Godot-Fassung heute nur die Waldlande zeigt.
- Seltenheiten bis mythisch: KANON (Legendär und Mythisch als Beute).

## Hinweis
Gerendert mit einem Aufnahme-Skript, das nicht im Repo liegt (es ändert nichts am Spiel). Bei Änderungen am Spiel können die Bilder neu erzeugt werden.
