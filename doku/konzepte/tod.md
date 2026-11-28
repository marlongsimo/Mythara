# Was passiert beim Tod

*Konzept-Chat, 28.11.2026. Die Regeln in Abschnitt 1 hat der **Nutzer vorgegeben** (28.11.). Die Ausarbeitung und die mit „Vorschlag“ markierten Punkte sind noch nicht abgesegnet.* Eigene Riftmere-Lösung.
Heute (`realtime/client/src/welt/anschluss.ts`): Man wacht immer in der Waldmark auf, verliert nichts, und die Beute bis dahin wird gutgeschrieben. Kanon (26.11.): Eine Strafe beim Tod soll kommen.

## 1. Die Regeln (Nutzer, 28.11.)

| Punkt | Regel |
|---|---|
| Aufwachen | **immer in der Waldmark** |
| Schonzeit für Anfänger | **keine** |
| Behalten | die **5 wertvollsten Gegenstände** |
| dazu immer behalten | **alles Nicht-Handelbare** (gebundene Gegenstände, Questgegenstände, gebundene geladene Waffen), zusätzlich zu den 5 |
| Splitter | **fallen immer ab**, alle getragenen |
| geladene „(s)“-Waffen | Die **Splitter-Ladung geht verloren**, die **Waffe bleibt** |
| Rest | landet auf einem **Todeshaufen** an der Stelle des Todes |
| Todeshaufen | **30 min nur für einen selbst** sichtbar, danach **30 min für alle**, dann ist er weg |
| Karte | Die **Todesstelle wird auf der Karte angezeigt** (Minikarte und Weltkarte) |
| Todesfenster | **keins** |
| Bosse | Es gibt **sichere Bosse** (man verliert nichts) und **Bosse, bei denen man alles verliert** |

## 2. Ausarbeitung

### Was „die 5 wertvollsten“ heißt (Vorschlag)
- Gezählt wird der **Ladenwert** (`wert` des Gegenstands) **je Stück**. Ein Stapel zählt als ein Platz, gewertet wird der Wert eines Stücks.
- Angelegte Ausrüstung und Rucksack zählen zusammen.
- Bei gleichem Wert gewinnt, was angelegt ist.
- Die **Bank** ist immer sicher. Was dort liegt, zählt nicht mit.

### Der Ablauf
1. Man fällt. Im Chat steht: „Du bist gefallen. Deine Sachen liegen bei [Ort]. Du hast 30 Minuten, bevor andere sie sehen.“ Ein Fenster gibt es nicht.
2. Man wacht sofort in der Waldmark auf, mit den 5 wertvollsten Gegenständen, allem Nicht-Handelbaren und leeren geladenen Waffen.
3. Am Todesort liegt der **Todeshaufen** (ein Haufen Habseligkeiten mit einem kleinen Splitter-Leuchten). Auf der Karte erscheint ein **Totenkopf-Zeichen** mit der Restzeit.
4. Man läuft hin (oder nutzt den Wegstein) und hebt alles mit einem Tippen auf („Alles nehmen“), oder einzeln.
5. Nach **30 min** wird der Haufen für **alle** sichtbar. Wer zuerst kommt, nimmt. Das Kartenzeichen bleibt beim Besitzer.
6. Nach weiteren **30 min** ist alles weg.

### Sonderfälle (Vorschlag)

| Fall | Regel |
|---|---|
| **Sicherer Boss** | Man verliert nichts. Kein Haufen, man wacht in der Waldmark auf. |
| **Gefährlicher Boss** | Man verliert **alles außer dem Nicht-Handelbaren**, also auch die 5 wertvollsten. Der Haufen liegt **am Eingang der Boss-Instanz** (draußen), damit man ihn ohne neuen Kampf holen kann. |
| **Quest-Fassung eines Bosses** | immer **sicher** (man kämpft allein und lernt den Boss). |
| **Minispiele** (Rissgrube, später Raid) | sicher, wie in ihren Konzepten (Gegenstände bleiben). |
| **Gruppe** | Jeder hat seinen eigenen Haufen. Die ersten 30 min kann ihn auch die Gruppe **nicht** nehmen. |
| **Erneuter Tod** | Ein neuer Haufen entsteht, der alte läuft mit seiner eigenen Zeit weiter. |
| **PvP** | gibt es nicht, darum keine Regel. |

### Welche Bosse sicher sind (Vorschlag)
- **Sicher:** alle Midgame-Bosse (Rotmantel bis Sandmutter). Dort lernt man das Bossen.
- **Gefährlich:** die **starken Fassungen der Hüter der Hochlande** und alle späteren Bosse außerhalb von Minispielen.
- Jeder Boss zeigt vor dem Eintritt deutlich an, ob er **sicher** oder **gefährlich** ist (z. B. ein Schild am Eingang: „Wer hier fällt, verliert alles“).

## 3. Wer was baut

| Rolle | Aufgabe |
|---|---|
| Systeme | Tod auf dem Server: 5 wertvollste und Nicht-Handelbares behalten, Splitter und Rest auf den Todeshaufen, Ladung der „(s)“-Waffen leeren; Haufen mit 30 + 30 min (allgemeine Boden-Regeln nutzen); sichere/gefährliche Bosse (Feld am Boss); Haufen bei gefährlichen Bossen am Instanz-Eingang |
| Oberfläche | Kartenzeichen der Todesstelle mit Restzeit (Minikarte, Weltkarte), „Alles nehmen“ am Haufen, Chatzeile |
| Figuren | Modell Todeshaufen (Bündel mit Splitter-Leuchten), Kartensymbol |
| Integration | Einstufung je Boss (sicher/gefährlich), Schilder am Eingang |
| Quests | Text der Warnschilder |
| Bugs | Tests für den Tod (5 behalten, Haufen, Zeiten) |

## Offen (an den Nutzer, höchstens 3)
1. Welche Bosse sind **sicher**, welche **gefährlich**? Vorschlag: Midgame-Bosse sicher, Hüter (starke Fassung) und alles danach gefährlich.
2. Verliert man bei einem **gefährlichen Boss** wirklich **alles** (auch die 5 wertvollsten), und liegt der Haufen dann am **Eingang der Instanz**?
3. Zählen die „5 wertvollsten“ nach **Ladenwert je Stück**, und ist ein Stapel ein Platz?
