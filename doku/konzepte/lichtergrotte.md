# Die Lichtergrotte: Gameplay und Design

*Konzeptfassung für Etappe 2 (Ziel 30.12.), 07.12.2026. Entwurf zur Abnahme durch Julian, noch nichts gebaut, nichts live.*
Baut auf diesen Beschlüssen auf: `KANON.md` (Fahrplan, Lore-Kern, Etappe-2-Entscheidungen 03.12./07.12.), `splitterbinden-minispiel.md` (Grundidee), `etappe2-werte.md` (Laden und Werte), `doku/quests/lichtergrotte.md` (Liams Texte). Eigener Riftmere-Entwurf. Vom Vorbild (Runenhandwerk-ähnliche Minispiele in OSRS) ist nur das Prinzip „sammeln, verarbeiten, abliefern, in der Instanz“ übernommen.

Zeichnung der Grotte: `doku/konzepte/lichtergrotte/grotte-skizze.png`

## 1. Kurz gesagt

Eine ruhige Höhle am Rand des Rabenmoors. Seelenlichter, die ihren Weg verloren haben, steigen aus dem Wasser. Der Spieler sammelt sie, bindet sie an einem leuchtenden Stein zu Kristallen und trägt die Kristalle zu den Laternen, damit die Laternen nicht ausgehen. Brennt nach 10 Minuten noch mindestens eine Laterne, ist der Durchgang geschafft.

- **Wozu:** Splitterbinden trainieren, ohne Waffen zu laden. Das ist langsamer, aber billiger als das Laden (Beschluss 30.11.).
- **Gefühl:** ruhig, aber immer etwas zu tun. Kein Kampf, kein Tod, kein Stress, nur Aufmerksamkeit.
- **Lohn:** XP, Lichtmarken (für Handschuhe und Schuhe), Lichtkiste mit Rohstoffen.
- **Erzählung:** Splitterbinden ist Erlösung, nicht Raub. Wer ein Licht bindet, trägt es ein Stück weiter zur Ruhe (Lore-Kern).

## 2. Ort und Weg dorthin

- **Lage:** Rand des Rabenmoors, am Weg der Quest „Was die Lichter wissen“. Den genauen Platz legt Welt fest (Platzhalter im Code: 6330/6690).
- **Vor der Grotte (Welt, sicher, kein Kampf):**
  - **Liam der Weise** (Lichterhüter): nimmt den Eintritt, erklärt, führt den Laden.
  - **Lichtkiste:** hier löst man die Lootchancen ein.
  - **Bankkiste** in der Nähe (Vorschlag, wie schon im Konzept).
  - Ein paar leuchtende Pilze und Moos als Wegweiser, dazu ein Lagerfeuer, an dem Liam sitzt.
- **Zugang:** Quest „Was die Lichter wissen“ (Agnes schickt zu Liam). Ab Splitterbinden Stufe 1 und nach der Quest „Der Wegstein“. Wer die Quest nicht hat, kann nicht hinein (Vorschlag: Liam sagt „Erst zu Agnes, Kind“).
- **Eintritt:** 15 Splitter je Durchgang (Beschluss 03.12.). Bezahlt wird beim Betreten, keine Erstattung.

## 3. Der Durchgang im Detail

Jeder Spieler hat seine eigene Instanz (Vorschlag, siehe Frage 1). Der Durchgang dauert 10 Minuten (1200 Spielschritte im Takt von 0,5 s). Man kann jederzeit gehen, dann endet er ohne Erstattung und ohne End-Lohn.

### 3.1 Die Karte
Eine Höhle, etwa 26 × 20 Felder (Richtwert, Welt entscheidet), alles begehbar außer dem Wasser:
- **Eingang** unten in der Mitte.
- **Wasserbecken** in der Mitte und links. Hier steigen die Lichter auf. Man läuft drum herum, nicht hindurch.
- **Vier Bindesteine** in den Ecken und an den Seiten. Immer nur einer leuchtet.
- **Fünf Laternen** im Halbkreis oben und an den Wänden.
- Wege so breit, dass man beim Tragen nicht hängen bleibt (am Handy wichtig).

### 3.2 Schritt 1: Sammeln
- Alle paar Sekunden steigt ein **Seelenlicht** an einer Stelle über dem Wasser auf. Es schwebt und **verlischt nach etwa 12 Sekunden** (24 Schritte).
- Man sammelt es ein, indem man **dicht daran vorbeiläuft** (Feld berühren), kein Klicken nötig. Das hält die Hand frei für den Irrwisch.
- Man trägt **höchstens 12** (Lichter und Kristalle zusammen).
- **Stufen der Lichter** (nach Splitterbinden-Level):

| Licht | Ab Stufe | Farbe | Wert beim Binden |
|---|---|---|---|
| Irrlicht | 1 | grünlich-weiß, klein | 1 Punkt |
| Nebellicht | 30 | blaugrün, weicher Dunst | 2 Punkte |
| Mondlicht | 50 | kühles Silber | 3 Punkte |
| Sternlicht | 70 | warmes Goldweiß, selten | 5 Punkte |

  Höhere Lichter sieht man früher, sie tragen ein Schloss und lassen sich nicht aufnehmen. So sieht man, was kommt.
- Wer höhere Stufen hat, sieht eine Mischung, nicht nur die höchste. Der Anteil der höheren Lichter steigt mit der Stufe (Richtwert: Hälfte Irrlichter, Rest verteilt).

### 3.3 Schritt 2: Binden
- Am **leuchtenden Bindestein** stehen bleiben. Der Reihe nach wird jedes getragene Licht zu einem **Kristall** (etwa alle 1,5 Sekunden eins, also 3 Schritte).
- **Der aktive Stein wandert** alle 35 bis 50 Sekunden. Der nächste glimmt etwa 5 Sekunden vorher, damit man sich darauf einstellen kann.
- Verlässt man den Stein, pausiert das Binden, nichts geht verloren.
- Lichter in der Hand verlöschen **nicht**, nur Lichter, die noch im Wasser schweben. So gibt es keinen Zeitdruck beim Tragen, nur beim Einsammeln.

### 3.4 Schritt 3: Bringen
- Die Kristalle trägt man zu den **Laternen**. Jede Laterne hat eine **Helligkeit** (0 bis 100 %), die langsam sinkt (Richtwert: in etwa 3 Minuten von 100 auf 0).
- **Ein Kristall** füllt eine Laterne um einen festen Teil auf (Richtwert 20 %, höhere Lichter mehr). Wer eine **fast erloschene Laterne rettet** (unter 15 %), bekommt doppelte Punkte.
- **Erlischt eine Laterne**, entstehen weniger Lichter, bis man sie mit **3 Kristallen** wieder entzündet. Die Grotte wird dann spürbar dunkler, auch auf dem Bildschirm.

### 3.5 Störung: der Irrwisch
- Ab Minute 2 erscheint gelegentlich ein **Irrwisch** (trüb, grau-gelber Dunst mit müden Augen). Er schwebt zu einer **zufälligen Laterne** und lässt sie doppelt so schnell dunkel werden.
- **Antippen oder anklicken** (am Handy Antippen) verscheucht ihn. Das gibt Punkte.
- **Er tut dem Spieler nichts.** Kein Schaden, kein Tod (siehe Frage 3). Er ist eine Aufgabe, kein Gegner.
- Im Laufe der 10 Minuten kommen sie öfter, zum Schluss zwei gleichzeitig.

### 3.6 Verlauf eines Durchgangs
| Zeit | Was passiert |
|---|---|
| 0:00 bis 1:00 | Ruhiger Einstieg: wenige Lichter, alle Laternen voll. Zeit zum Lernen. |
| 1:00 bis 4:00 | Lichter häufiger, erster Irrwisch ab Minute 2. |
| 4:00 bis 8:00 | Volle Menge, Laternen sinken schneller, der Stein wandert. |
| 8:00 bis 10:00 | Schlussspurt: Lichter am dichtesten, bis zu zwei Irrwische. Die letzten 30 Sekunden gibt Liam ein leises Signal. |

### 3.7 Gewonnen oder verloren
- **Geschafft:** nach Ablauf brennt noch mindestens eine Laterne. Dann gibt es End-XP, Lichtmarken und eine Lootchance.
- **Verloren:** sind **alle Laternen aus**, endet der Durchgang sofort. Man steht wieder vor der Grotte. Die XP aus den Aktionen sind schon gutgeschrieben, aber es gibt **keine End-XP, keine Marken, keine Lootchance**. Eintritt bleibt weg.
- Liams Sätze dazu stehen schon in `quest_lichtergrotte.ts` (`erfolg`, `verloren`).

## 4. Punkte und XP (Wunsch von Julian 07.12.)

Zwei Teile: kleine XP sofort, der große Batzen als Bonus nach einem geschafften Lauf, und der Bonus wächst mit dem Level.

- **Punkte** zählen mit: Sammeln (1 je Licht), Binden (Wert des Lichts), Bringen (Wert plus Rettungsbonus), Verscheuchen (3).
- **Aktions-XP, sofort:** Jede Aktion gibt gleich XP, sichtbar im XP-Tropfen: Sammeln, Binden, Bringen, Verscheuchen. Sie sind klein und machen zusammen nur etwa **30 %** der XP eines guten Durchgangs. Auch bei einem verlorenen Lauf bleiben sie.
- **Bonus-XP, nur bei Erfolg (etwa 70 %):** Am Ende kommt ein eigener großer XP-Drop. Er wächst mit dem Level:
  - Bonus = Punkte × Faktor(Splitterbinden-Level) × Laternen-Zuschlag.
  - Der Faktor steigt mit dem Level, ungefähr im Gleichschritt mit der XP-Kurve des Berufs. So bleibt der Bonus auf Stufe 80 so viel wert wie auf Stufe 10 und zählt nicht auf hohen Stufen zu wenig.
  - Laternen-Zuschlag: je brennende Laterne etwa +10 % (5 Laternen = +50 %). Ein knapper Sieg gibt also deutlich weniger als ein glatter.
  - Aktions-XP wachsen nur leicht mit dem Level, damit der Unterschied zwischen Erfolg und Misserfolg groß bleibt.
- **Folge:** Es lohnt sich, den Lauf zu schaffen, nicht nur Lichter zu sammeln. Wer nach 8 Minuten aufgibt, behält nur die kleinen XP.
- **Ziel:** insgesamt etwa 60 bis 70 % der XP des Waffenladens in gleicher Zeit (Beschluss 30.11.) und im Schnitt so schnell wie Holz und Fischen (KANON 02.12.). Die Feinwerte (Faktor je Level, XP je Aktion) stellt Systeme nach einer Simulation ein, nicht nach Gefühl. Die Aufteilung 30/70 ist die Vorgabe.

## 5. Belohnungen

### 5.1 Lichtmarken
- Ein guter Durchgang bringt etwa 15 bis 25 Marken (1 Marke je 4 Punkte, +1 je brennende Laterne).
- Gegenstand: stapelbar, in Rucksack und Bank, **nicht handelbar, nicht auf den Boden**. Ablegen zerstört sie nach Rückfrage. Beim Tod gehen sie nie verloren.

### 5.2 Liams Laden (6 Teile, Beschluss 03.12.)
Handschuhe und Schuhe für Stärke, Magie und Waldläufer, nur T1, moderate Werte. Preis laut Vorschlag `etappe2-werte.md`: 200 Marken je Teil, ein Paar 400 Marken, also etwa 20 Durchgänge (3 bis 4 Stunden).
Der frühere Entwurf nannte noch Seelenlichter und eine Wohnschmuck-Laterne im Laden. Der Beschluss vom 03.12. („nur 6 Teile“) geht vor, siehe Frage 5.

### 5.3 Lichtkiste
Nach jedem **geschafften** Durchgang bekommt der Held eine **Lootchance** (ein Zähler, kein Gegenstand). An der Lichtkiste löst man eine je Öffnen ein.
- Erster Wurf: **1 Wurf (50 %), 2 Würfe (35 %), 3 Würfe (15 %)**.
- Dann wird so oft in der Tabelle gewürfelt: Erz, Holz, rohe Fische, Kräuter (nach den eigenen Berufsleveln, höchste Stufe, die man selbst abbauen kann; 25 % eine Stufe darunter), Lichtmarken, Seelenlichter, Splitter, Splitterkern, ganz selten der **Lichtschweif** (kosmetisch, 0,2 %). Genaue Tabelle in `splitterbinden-minispiel.md`.
- Ergebnis erscheint gesammelt im Belohnungsfenster. Große Mengen als **Lagerscheine**, dazu „Alles in die Bank“.
- **Kein Pet** aus der Kiste. Das Rabenküken gibt es nur beim Obersten Rabenpriester.

### 5.4 Einmalig
Die Einführungsquest „Was die Lichter wissen“ gibt 20 Lichtmarken, 600 Splitterbinden-XP und 1 Questpunkt.

## 6. Einbindung in vorhandene Systeme

| System | Wie die Grotte daran hängt |
|---|---|
| **Instanzen** (`bosse.ts`, `InstanzDef`) | Eintritt je Versuch mit Gegenstand gibt es schon (Federsiegel). Hier bezahlt man Splitter statt eines Gegenstands. Ein Durchgang ist eine Kopie je Spieler. Neu: eine Instanzart ohne Gegner, mit eigenem Ablauf. |
| **Takt** | Alles in Spielschritten zu 0,5 s (OSRS-Takt). Zeiten oben sind daraus gerechnet. |
| **Etappen-Schalter** | `LICHTERGROTTE=an/aus`, `ETAPPE2_WELTEN=admin`: zuerst nur Admin-Welt, in den normalen Welten unsichtbar (Gegenprobe wie bei Etappe 1). |
| **Admin-Welt** | Admin-Teleport bekommt Ziele „Lichtergrotte (davor)“ und „Grotte innen“. Admin-Spielstand: Voreinstellung mit Splitterbinden-Stufen zum Testen aller Licht-Stufen. |
| **Splitterbinden** | XP laufen über den vorhandenen Beruf. Bestenliste und Sammelbuch zählen mit, ohne Änderung. |
| **Quests** | Ereignisse `grotte_betreten` und `grotte_erfolg` (kommen von Systeme). Quest „Was die Lichter wissen“ wartet darauf, liegt als Entwurf bereit. |
| **Hände und Füße** | Der Laden braucht die neuen Plätze und die sechs Modelle von Figuren. Ohne sie ist die Belohnung leer. Das ist die wichtigste Abhängigkeit. |
| **Lagerscheine, Bank** | Die Lichtkiste nutzt das vorhandene Belohnungsfenster (`belohnungswahl.ts`) und Lagerscheine. |
| **Lore** | Seelenlichter, Splitterkraft grün, Orden violett: die Grotte bleibt grün-blau, nie violett. |
| **Spielstand/Tod** | Kein Tod in der Grotte. Marken sind nicht handelbar, also nie im Todeshaufen. |

## 7. Look und Stimmung

- **Gefühl:** wie eine Kirche bei Nacht. Still, tief, ein wenig traurig, aber tröstlich. Nicht gruselig.
- **Farben:** dunkles Blaugrau und Schwarzgrün für Fels und Wasser. Die Lichter sind das Einzige, was strahlt: Grünweiß, Blaugrün, Silber, Goldweiß. Die **Laternen** sind warmes Bernstein als Gegenfarbe, so findet das Auge sie sofort.
- **Nie violett**, das gehört dem Rabenorden. Der Irrwisch ist trübes Grau-Gelb, nicht lila.
- **Material:** nasser Fels, Moos, Glimmpilze, flaches schwarzes Wasser, das die Lichter spiegelt, Wurzeln an der Decke. Die Bindesteine sind alte, runenlose Steine mit grünem Kern. Er füllt sich sichtbar, wenn man bindet.
- **Licht:** kaum Umgebungslicht. Jedes Seelenlicht wirft einen kleinen Schein. Sinkt eine Laterne, wird ihr Bereich dunkler, das gibt dem Spieler ohne Zahlen eine Warnung.
- **Ton:** leises Tropfen, tiefer Hall, ein weicher Klang beim Einsammeln, ein heller, kurzer Ton beim Binden, ein warmer beim Anzünden. Musik: sehr leise, wenige Töne, zum Schluss etwas dichter. Bestehende Musikschalter gelten auch hier.
- **Liam:** alter Mann mit Laterne, graue Kutte, ein Stock. Modell vorerst `npc.wanderer`.
- **Handy:** große Lichter, gut sichtbare Ringe um aktiven Stein und Laternen, Antippen des Irrwischs mit großer Trefferfläche. Kein Text, den man im Spiel lesen muss, alles läuft über Bild und Ton. Ein kleiner Streifen oben zeigt Zeit, Tragevorrat und Laternen.

## 8. Schutz vor Automaten und Missbrauch

- Lichter entstehen an **wechselnden Stellen**, der Bindestein wandert, Irrwische wählen **zufällige Laternen**. Ein starres Muster ist unmöglich.
- Wer nur steht (länger als etwa 60 Sekunden ohne Bewegung und Aktion), wird freundlich hinausgebeten (Durchgang endet, keine Erstattung).
- Eintritt, Instanz und Wertung laufen auf dem Server. Der Client zeigt nur an.
- Die Marken sind an das Konto gebunden. Verbindungsabbruch: der Durchgang endet nach 30 Sekunden ohne Verbindung (Vorschlag).

## 9. Grober Aufwand

Gesamt etwa **3 bis 4 Wochen** verteilter Arbeit, ohne Modelle. Grob:

| Teil | Rolle | Aufwand |
|---|---|---|
| Ablauf, Instanz, Punkte, XP, Lootchance, Kiste | Systeme | groß (etwa 1,5 Wochen) |
| Bedienung und Anzeige (Streifen oben, Belohnungsfenster) | Oberfläche | mittel |
| Grottenkarte, Liams Platz, Kiste | Welt | mittel |
| Plätze Hände und Füße, 6 Teile in den Daten | Systeme, Integration | mittel |
| Liam, Laden, Lichter, Laternen, Bindesteine, Irrwisch (Modelle) | Figuren | mittel bis groß |
| Quest „Was die Lichter wissen“ | Quests | klein (liegt als Entwurf bereit) |
| Feinabstimmung der XP (Simulation) | Systeme | klein bis mittel |
| Test in der Admin-Welt | Julian, Integration | klein |

**Kritischer Weg:** Modelle von Figuren und die Plätze Hände und Füße. Der Spielablauf lässt sich vorher mit Platzhaltern bauen und in der Admin-Welt testen.

**Reihenfolge-Vorschlag:** (1) Ablauf mit Platzhaltern in der Admin-Welt, (2) Feinabstimmung mit Messwerten, (3) echte Modelle und Grotte, (4) Laden und Kiste, (5) Quest, (6) Gesamttest vor dem 30.12.

## 10. Offene Fragen an Julian

Mit Empfehlung. Wo du nichts sagst, gilt die Empfehlung.

1. **Allein oder in der Gruppe?** Empfehlung: **nur allein** für den Start. Jeder hat seine eigene Grotte. Später kann man zu zweit zulassen, wenn der Takt sitzt.
2. **Wie lang ist ein Durchgang?** Empfehlung: **10 Minuten** fest. Kurz genug für „nur einen“, lang genug für einen Spannungsbogen.
3. **Darf der Irrwisch Schaden machen?** Empfehlung: **nein**. Kein Kampf, kein Tod. Das macht die Grotte zum entspannten Training. Wenn du mehr Druck willst, lieber mehr Irrwische statt Schaden.
4. **Eintritt 15 Splitter, auch wenn man verliert?** Empfehlung: **ja, kein Rückgeld**. Aber der erste Durchgang je Konto ist kostenlos, damit Neulinge ohne Angst lernen.
5. **Was gehört in Liams Laden?** Empfehlung: **nur die 6 Teile** (Beschluss 03.12.). Seelenlichter gibt es über die Lichtkiste, die Wohnschmuck-Laterne später als Extra.
6. **Preis der Teile:** Empfehlung: **200 Marken je Teil** (etwa 20 Durchgänge für ein Paar), wie im Wertevorschlag. Wenn dir 3 bis 4 Stunden zu kurz oder zu lang sind, ändern wir die Zahl in einer Zeile.
7. **Wie viele Lootchancen darf man sammeln?** Empfehlung: **höchstens 10** auf Vorrat. Sonst wird die Kiste zum Berg, und man spielt nur noch Wartezeiten ab.
8. **Der Lichtschweif (0,2 %)** als kosmetisches Extra: Empfehlung **ja**, als Sammelbuch-Eintrag. Er kostet kaum Aufwand.
9. **Quest-Pflicht:** Empfehlung: Zutritt **erst nach „Was die Lichter wissen“**. So wird die Grotte erklärt, bevor man 15 Splitter zahlt.
10. **Abwehr- und Leichtigkeitsschuhe** (andere Quellen, Beschluss 03.12.): nicht Teil dieses Konzepts, nur zur Erinnerung. Abwehrschuhe: Wiedergänger-Drop. Leichtigkeit: Kielmund-Quest „Der Brief des Ratsherrn“.

## 11. Nicht dabei (bewusst)

- Kein Kampf, keine Gegner, kein Tod.
- Keine Gruppe im ersten Schritt.
- Kein Pet aus der Kiste, keine Handelbarkeit der Marken.
- Nichts davon geht vor dem Livegang von Etappe 2 in eine normale Welt. Pause für alles Neue gilt bis nach dem 14.12.

## 12. Bau-Stand (08.12.2026)

Gebaut und getestet (Zweig `claude/project-thread-8mr6ll`, alles hinter dem Etappe-2-Schalter, Standard aus):

- **Regeln** (`realtime/shared/lichtergrotte.ts`, Karte `lichtergrotte_karte.ts`): sammeln, binden, bringen, Irrwisch, Laternen, Sieg und Niederlage, XP-Aufteilung 30 zu 70.
- **Server** (`realtime/server/src/grotte.ts`, Anschluss in `welt.ts`): Eintritt (erster Durchgang frei, danach 15 Splitter), eigener Durchgang je Spieler, Aktions-XP sofort, Bonus-XP, Lichtmarken und Lichtfunke nach Erfolg, Lichtkiste, Liams Laden (6 Teile, je 200 Marken).
- **Gegenstände:** Lichtmarke, Lichtfunke (die Lootchance, höchstens 10), die sechs Teile für Hände und Füße. Die Plätze Hände und Füße erscheinen, wo Etappe 2 an ist.
- **Browser** (`realtime/client/src/grotte.ts`): Fenster mit Einstieg, Kiste und Laden, dazu eine Draufsicht auf die Grotte mit Lichtern, Laternen, Steinen und Irrwisch. Das ist die spielbare Fassung für die Admin-Welt. Die 3D-Fassung mit den Modellen von Figuren (`img/objekte3d/lichtergrotte/`) kommt als Nächstes.
- **3D-Ansicht** (`realtime/client/src/grotte3d.ts`): die Grotte mit den Modellen von Figuren (Lichter, Laternen, Bindesteine, Irrwisch, Felsen, Pilze), im selben Fenster, mit Umschalter zur Draufsicht. Sie ist eine eigene Szene im Fenster, noch nicht in der Spielwelt.
- **Quest-Sperre:** Zutritt erst, wenn „Was die Lichter wissen“ angenommen ist (Agnes an der Linde). Die Quest ist eingebaut (Ereignisse `grotte_betreten`, `grotte_erfolg`). Zum Testen hebt `GROTTE_QUEST=aus` die Sperre auf.
- **Modelle:** Liam `npc.liam` (Quest und Texte umgestellt), die 6 Ladenteile sind noch nicht am Helden sichtbar eingebaut (Ebenen `ruestung.haende.*`, `ruestung.fuesse.*` liegen bei Figuren).

**Einschalten (nur Admin-Welt):** Server-Umgebung `ETAPPE2_WELTEN=admin` (Render). Dann erscheint in der Admin-Welt links der Knopf „Lichtergrotte“. In den normalen Welten bleibt alles unsichtbar.

**Noch offen:**
- Grotte als Raum in der 3D-Spielwelt und Liams Platz dort (Welt legt den Platz fest; im Code steht ein Platzhalter am Rabenmoor).
- Lichtschweif (kosmetisch) aus der Kiste, Symbole für die sechs Teile im Rucksack.
- Zahlenabgleich der XP gegen Holz und Fischen (Simulation).

### Stand 08.12. (Raum in der Spielwelt)
- Die Grotte ist ein eigener Raum (Region `lichtergrotte`, Weltfelder 12320|9600…), erreichbar nur durch den Grottenmund im Rabenmoor. Eingang, Liam und Kisten tragen die Stufe `etappe2` (shared/stadtstufen.ts) und zeigen sich nur in Welten mit Etappe 2 (`ETAPPE2_WELTEN`).
- Server rechnet Weltstelle minus Ursprung (shared/lichtergrotte_karte.ts); Start nur am Grottenmund, Verlassen des Raums beendet den Durchgang (6 s Gnade). Das Fenster mit Draufsicht/3D bleibt als Rückfall.
- Browser: welt3d/grotteimraum.ts zeichnet Lichter, Irrwische, Bindestein und Laternen in die Spielwelt; Irrwisch antippen verscheucht ihn. Lichtschweif: Streifen hinter dem Helden, wenn er im Rucksack liegt.
- Alle früheren Punkte „Noch offen“ zu Symbolen und Lichtschweif sind erledigt. Noch ungeprüft: Durchgang im echten Spiel mit Anmeldung (nur Einzelbilder der Szene und Server-Tests).
