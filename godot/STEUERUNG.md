# Riftmere – Datenblatt Steuerung und Bedienung

Stand: 11.12.2026. Beschrieben ist das heutige Spiel. Der Godot-Client übernimmt diese Bedienung 1:1.
Quellen: `doku/KANON.md` (K:Zeile) und der Client-Code (`realtime/client/src`, `realtime/shared`).
Markierungen: **✅** entschieden und gebaut · **⚠️** anders gebaut als entschieden · **❌** entschieden, aber noch nicht gebaut · **(C)** nur im Code, ohne KANON-Eintrag.

---

## 1. Grundtakt und Bewegung
| Was | Wie | Werte |
|---|---|---|
| Spieltakt ✅ | Der Server rechnet alles im festen Takt. | 0,5 s je Tick (K:584, K:607) |
| Laufen ✅ | Boden antippen oder links anklicken → der Held geht hin, am Ziel erscheint eine Laufmarke. | Antippen heißt: unter 500 ms und weniger als 12 px Bewegung |
| Felder | Bewegung von Feldmitte zu Feldmitte, 8 Richtungen, keine Ecken schneiden, schräg kostet gleich viel. | Gehen 1 Feld je Tick (2 Felder/s) |
| Weg ✅ | Der Server sucht den Weg und bewegt den Helden, der Client zeigt die Bewegung nur weich an. | ⚠️ In sicheren Regionen läuft der Weg heute noch im Client. |
| Rennen ✅ | Umschalttaste oder Sprint-Knopf unter der Minikarte. | 2 Felder je Tick (4 Felder/s); möglich ab **3 %** Laufenergie (K:710) |
| Laufenergie | Verbrauch je Tick: 67 × (1 − Geschick/300). Erholung je Tick: Geschick/6 + 8, beginnt 1,5 s nach dem Rennen. | etwa 75 s Sprint bei Geschick 1, etwa 112 s bei Geschick 99; unter 3 % kommt „Zu erschöpft …“ |
| WASD und Pfeiltasten | abgeschaltet, nur Tippen bzw. Klicken | |
| Darstellungs-Puffer ❌ | als Einstellung entschieden (0,15 / 0,3 / 0,5 s, K:476) | heute fest 1,25 Ticks; Godot hat ihn umschaltbar |

## 2. Kamera (C)
- **Drehen und Neigen:** mit einem Finger ziehen (ab 10 px), am PC mit der linken, rechten oder mittleren Maustaste. Die Neigung ist begrenzt.
- **Zoom:** Mausrad (±10 % je Raste) oder zwei Finger, die zoomen und drehen zugleich. Der Abstand reicht von 9 bis 60, Start ist 26.
- Hilfetext im Spiel: „Tippen: dorthin gehen · ziehen: Kamera drehen · zwei Finger: Zoom“.

## 3. Minikarte und Weltkarte
- **Minikarte antippen:** Der Held geht dorthin. Ist das Ziel zu weit, geht er schrittweise 48 → 32 → 20 → 12 Felder in die Richtung. Die Karte dreht sich mit der Kamera.
- **Weltkarte ✅ (K:131):** drei Stufen (Welt, Gegend, Nah); sie öffnet mit „Gegend“.
  - Bedienung: Lupe +/−, Doppeltipp für eine Stufe näher, Mausrad, Tasten + und −, Ziehen verschiebt die Karte.
  - Schließen mit M oder Esc.
  - Auf der Weltkarte kann man **nicht** per Klick hinlaufen.

## 4. Antippen in der Welt
| Ziel | Kurz tippen | Werte und Hinweise |
|---|---|---|
| **NPC** ✅ (K:665) | hinlaufen und sprechen | Der Held geht auf das nächste freie Nachbarfeld und dreht sich zur Figur. ⚠️ Bei Questfiguren mit Laden öffnet sich heute noch der Laden. |
| **Gegner** ✅ | angreifen | Ist er zu weit weg, läuft der Held hin (Weg alle 0,4 s neu). Nahkampf nur von N, O, S oder W aus, Fernkampf nur im Stehen. |
| **Mitspieler** | Menü öffnet sich | siehe Aktionsmenü |
| **Gegenstand am Boden** | hinlaufen und aufheben | Suchradius 1,2 Felder. Liegen mehrere da: je ein Knopf und „Alles aufheben“; am eigenen Todeshaufen „Alles nehmen“. |
| **Tür, Treppe, Ausgang** | hingehen, dann Übergang | Abblenden 260 ms, Aufblenden 320 ms |
| **Bankschalter** | Bank öffnet | Nur ein direkter Treffer zählt (0,6 Felder), damit sie nicht schon beim Hinlaufen aufgeht. |
| **Arbeitsstelle** (Baum, Erz, Kraut, Fang …) ✅ | hingehen und anfangen | Alle 3 Ticks (1,5 s) ein Hieb. |
| **Moment** (Kernschlag, Riss) ✅ | rechtzeitig erneut antippen | Chance 12 %, Fenster 1,5 s → 2 Stück und 50 % mehr XP |
| **Handeln** ✅ (K:70) | Der Held läuft bis auf ≤ 1,6 Felder heran und fragt an. | Abbruch nach 15 s |
| Taste **E** oder **Enter** | Handlung der Stelle in der Nähe | |

## 5. Aktionsmenü (langes Drücken / Rechtsklick) ✅ (K:665)
- **Öffnen:** am Handy lange drücken, ab **450 ms**. Bewegt sich der Finger mehr als 9–10 px, öffnet kein Menü. Am PC per Rechtsklick, außer es wurde dabei mehr als 8 px gedreht.
- **Schutz vor Fehlbedienung (#136):** Wird zu früh losgelassen, schließt sich das Menü wieder. 1,5 s nach einem Menü öffnet kein neues.
- **Einträge:**
  - Mitspieler: Flüstern, Freund hinzufügen, Untersuchen, Folgen, Handeln
  - Gegner (mit Level-Farbe): Angreifen, Untersuchen
  - NPC: Sprechen sowie Laden ansehen, Bank, Überfahrt usw.
  - Boden: Liste mit Aufheben und Lupe, dazu „Alles aufheben“
  - Objekt: seine Handlung
  - immer dabei: „Hierhin gehen“
  - Pet: Wegschicken bzw. Rufen
- **Schließen:** daneben tippen, Esc oder eine Aktion wählen. Ein kurzer Tipp führt immer die **erste** Aktion aus.

## 6. Rucksack und Gegenstände
- **Größe:** 24 Plätze. ⚠️ `hud.md` nennt 4×7.
- **Kurz tippen:** führt die erste Aktion aus. **Lange drücken / Rechtsklick:** öffnet das Menü.
- **Reihenfolge der Aktionen:**
  1. Folgen lassen / Wegschicken (Pet)
  2. Ablegen bzw. Ausrüsten
  3. Essen bzw. Trinken
  4. Benutzen
  5. Reisen (Reisekarte, Wachtsiegel)
  6. Reiben (Wegstein, Reise-Schmuck)
  7. Herstellen / Sehne drehen
  8. Untersuchen
  9. Fallen lassen
  - Vergraben gibt es nicht.
- **Ziehen (C):** ab 10 px Bewegung. Auf ein belegtes Fach tauschen die beiden Gegenstände, auf ein leeres Fach wird verschoben. Der Server führt das aus.
- **„Benutzen auf“ ✅ (K:401, K:406):**
  - „Benutzen“ wählen, dann einen anderen Gegenstand antippen (geht in beide Richtungen, z. B. Messer ↔ Stamm) oder eine Werkstatt antippen.
  - Danach öffnet das **Mengenfenster** über dem Chat: Ergebnis wählen, Menge 1 / 5 / 10 / X / Alle. Die Menge wird gemerkt; gibt es nur ein Ergebnis, startet der Mengenknopf sofort.
  - 2 Ticks je Stück, nur im Stehen.
- **Fallenlassen per Tippen ✅ (K:411):**
  - Ein Symbol oben im Rucksack schaltet den Modus ein (roter Rand). Am PC geht auch Umschalt + Klick.
  - Geschützt sind Gegenstände ab Episch, nicht Handelbares und Splitter. Diese gehen nur über das Menü mit „Ja, fallen lassen“.
- **Scrollen:** mit dem Finger ziehen ab 6 px. Wer auf einem Gegenstand zieht, sortiert ihn stattdessen um.

## 7. Bank ✅ (K:145)
- **Kurz tippen:** in der Bank hebt es ab, im Rucksack zahlt es ein. Die Menge kommt aus der Wahl 1 / 5 / 10 / X / Alle, gemerkt je Gerät. X geht bis 999.999.999.
- **Lange drücken:** Menü mit allen Mengen, „In Reiter n“ und Untersuchen.
- **Weitere Funktionen:** Suche, Rucksack einzahlen, Ausrüstung einzahlen, Platzhalter, als Lagerschein abheben.
- **Umsortieren:** mit der Maus ab 10 px ziehen; am Handy erst **250 ms halten**, dann ziehen. Ziel ist ein Fach (tauschen) oder ein Reiter.
- **Werte:** 200 Plätze, 9 Reiter, nutzbar nur ≤ 3,5 Felder vom Schalter.

## 8. Laden und Handel
- **Laden ✅ (K:75):**
  - Ware kurz antippen = Untersuchen, lange drücken = Kaufen (◆ Preis).
  - Im Rucksack daneben: antippen zeigt den Verkaufspreis, lange drücken bietet Verkaufen mit 1 / 5 / 10 / X / Alle.
- **Handel:**
  - Platz im Rucksack antippen legt 1 Stück ins Angebot. Bei einem Stapel oder langem Drücken kommt das Mengenmenü.
  - Ein angebotenes Teil antippen nimmt es zurück. Das Fenster ist noch schlicht.

## 9. Kampf
- **Automatisch zurückschlagen (C):** standardmäßig an, Schalter im Angriffsstil. Wenn an: Wer steht, kein Ziel hat und angegriffen wird, schlägt zurück.
- **Kampfstil (C):** Wahl im Fenster Angriffsstil.
- **Essen und Trinken im Kampf ✅ (K:423–424):**
  - Der nächste Angriff verschiebt sich um 3 Ticks (1,5 s), das Ziel bleibt.
  - 1 Bissen je 3 Ticks, 1 Trank je 3 Ticks; beides im selben Takt möglich.
- **Spezialangriff ✅ (K:538–541):**
  - Der Knopf markiert den nächsten regulären Angriff der Waffe.
  - Die Energie lädt sich alle 30 s um 10 % auf.
- **Fliehen:** Es gibt keinen eigenen Befehl. Wegstein, Splitternetz und Reise-Schmuck wirken auch mitten im Kampf; der Heim-Teleport (T) hat 5 min Abklingzeit.
- **Tod ✅ (K:180–183):**
  - Man wacht in der Waldmark auf, im Chat steht der Todesort.
  - Die 5 wertvollsten Plätze bleiben erhalten. Der Rest liegt im Todeshaufen: 30 min nur für den Besitzer, danach 30 min für alle.

## 10. Dialoge ✅ (09.12.)
- **Feste Größe** wie das aufgeklappte Chatfenster und darüber gelegt. Nichts lässt sich scrollen, nichts wird abgeschnitten.
- **Langer Text:** wird an Satzgrenzen in Seiten geteilt, mit Anzeige „1/3“. **Weiter** mit Tippen, Leertaste oder Enter.
- **Antworten:** als Liste, auch mit den Tasten 1–9 wählbar. Passen nicht alle hinein, blättert „Mehr“ weiter. Esc schließt.
- Gilt für **alle** Dialoge: Quests, NPCs, Händler, Banker.

## 11. Chat
- **Reiter:** Alle, Öffentlich, Gruppe, System. Gesendet wird in Öffentlich oder Gruppe.
- **Flüstern:** über das Spielermenü oder einen angetippten Namen im Chat.
- **Grenzen:** höchstens 160 Zeichen, 120 Zeilen Verlauf. Enter setzt den Fokus in die Eingabe.
- **Handy:** Der Chat ist eingeklappt bei ≤ 700 px Breite oder ≤ 500 px Höhe.
- Gäste dürfen nicht schreiben. Slash-Befehle gibt es keine.

## 12. Tastatur am PC
| Taste | Funktion |
|---|---|
| B / I | Rucksack |
| C | Ausrüstung |
| P | Freunde |
| T | Heim-Teleport (5 min Abklingzeit) |
| K | Karte |
| M | Weltkarte |
| L | Quests (wenn freigeschaltet) |
| Umschalt | Rennen |
| E / Enter | Handlung in der Nähe |
| + / − | Weltkarte zoomen |
| 1–9 | Antwort im Dialog |
| Leertaste / Enter | Dialog weiter |
| Esc | schließt Menü, Fenster, Dialog, Karte, Mengenfenster |

## 13. Einstellungen und Sonstiges
- **Einstellungen:**
  - XP-Anzeigen, Dächer immer ausblenden, Musik, Kampfeffekte, Kamerawackeln
  - Grafik scharf/flüssig (auf dem Handy nur flüssig)
  - Welt, Blockierte Spieler, Fehler melden
- **Dächer:** In Godot gibt es zusätzlich „Automatisch“: Beim Betreten eines Hauses verschwindet das Dach.
- **Sprache ✅ (K, 10.12.):** Deutsch und Englisch. Gewählt wird auf der Anmelde- und der Willkommensseite, nicht im Spiel. In den Einstellungen steht: „Im Startbildschirm änderbar“.
- **Text markieren:** im Spiel gesperrt (kein Markieren beim Gedrückthalten), nur in Konto-Tafeln erlaubt.
- **Einsteiger-Tipps ⚠️ (K:665):**
  - Gebaut sind Rucksack, Aktionsmenü, Bank, Laden, Wegstein und Angriffsstil. Entschieden war „Handel“ statt „Laden“.
  - Jeder Tipp erscheint einmal je Gerät und verschwindet nach 12 s.
- **Konto löschen:** in der App möglich, mit Passwortabfrage (Pflicht bei Apple).

---

### Offene Abweichungen (zur Entscheidung)
1. **Wegsuche in sicheren Regionen:** Heute läuft sie noch im Client. Ziel laut KANON: überall der Server.
2. **NPC mit Laden:** Kurz tippen öffnet heute noch den Laden. KANON (09.12.) sagt: hinlaufen und sprechen.
3. **Darstellungs-Puffer:** fehlt im Live-Spiel noch als Einstellung, in Godot ist er vorhanden.
4. **Rucksack:** 24 Plätze im Code, `hud.md` nennt 4×7 = 28.
5. **Einsteiger-Tipp:** „Laden“ statt „Handel“.
