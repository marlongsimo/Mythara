# Neuer Beruf „Trickserei“ (Big Update, Teil 3)

Stand 09.12.2026 · Rolle „Big Update“ · Konzept zur Freigabe durch den Nutzer · Spielcode unberührt.
Hängt zusammen mit `abkuerzungen.md` (Säule c, Karte `abkuerzungen-karte.png`) und `lager-quests.md` (Lager, in denen Truhen und Beute stehen).
Alles hier ist eigene Erfindung für Riftmere; Namen, Zahlen und Abläufe stammen aus keinem anderen Spiel. Gemeinsam mit anderen Spielen ist höchstens das Prinzip „etwas aus der Tasche ziehen“ und „ein Schloss öffnen“, das jeder Beruf-Fantasy-Welt kennt.

## Kurzfassung (Wichtigstes zuerst)

- **Ein Beruf, drei Säulen:** *Beklauen* (Gegner und friedliche Figuren), *Truhen knacken* (mit Dietrich), *Abkürzungen* (28 Stellen, Stufe 3–90).
- **Name, Empfehlung:** **„Gaunerei“ (englisch *Roguery*)**. Alternativen: „Streunerei“ (*Prowling*), „Fingerfertigkeit“ (*Nimble Hands*). „Trickserei“ (*Trickery*) bleibt Arbeitsname.
- **Baut auf Vorhandenem auf:** derselbe Sammel-Kern wie Holzfällen und Bergbau (`sammeln.ts`: Tick-Takt, Level, XP, Glücksgriff) für Beklauen und Truhen, dieselben sechs Werkzeugstufen (Training, Einfach, Selten, Episch, Legendär, Mythisch bei Stufe 1, 10, 20, 35, 45, 65) für den Dietrich.
- **Keine Goldquelle:** Was man einem Gegner abnimmt, fehlt in dessen Beutel (Taschen leer, gleiche Gesamtbeute). Truhen zählen etwa drei bis fünf Gegnerbeuten. Tagesdeckel auf Splitter aus dem Beruf.
- **Nichts geht kaputt:** Questfiguren, Läden, Banken, Jagdmeisterinnen und Meister sind **nie** Ziele (Weißliste statt Sperrliste). Folgen eines Fehlversuchs dauern 3 bis 60 Sekunden, nie länger.
- **Aufwand grob:** 45–60 Personentage über alle Rollen (Systeme 14, Welt 12, Figuren 14, Oberfläche 5, Quests 6, Test und Zahlen 4). Siehe Abschnitt 12.
- **Etappe:** Empfehlung **Etappe 4 am 08.02., geteilt in 4a (08.02.) und 4b (22.02.)**, Abschnitt 13.
- **Größtes Risiko:** Ab Beruf-Stufe 73 gibt es im heutigen Inhalt keine neuen Ziele (die Lager enden bei Gebietsstufe 72). Stufe 100 braucht Endgame-Ziele aus späteren Etappen (Abschnitt 6.1).

## 1. Name (zur Auswahl)

| Vorschlag | Englisch | Für | Gegen |
|---|---|---|---|
| **Gaunerei** (Empfehlung) | *Roguery* | kurz, klar, deckt Klauen und Schlösser, passt zu den Freien; „Gaunerwege“ für die Abkürzungen | ein wenig anrüchig für die Wacht-Lore |
| Streunerei | *Prowling* | betont Schleichen und Wege, klingt weniger nach Verbrechen | Klauen und Schlösser kommen im Wort nicht vor |
| Fingerfertigkeit | *Nimble Hands* | freundlich, familientauglich | Abkürzungen sind keine Fingerarbeit |
| (Arbeitsname) Trickserei | *Trickery* | alles ist ein Trick | klingt unfertig |

Im Folgenden steht **Gaunerei**, wo ein Name nötig ist.

## 2. Das Spielgefühl in einem Absatz

Man schleicht (neu: Duck-Zustand) an einem Bandenlager vorbei, greift einem Banditen in die Tasche, knackt in der Räuberhütte die Kiste und nimmt auf dem Rückweg den Baumstamm über den Fluss, statt eine Viertelstunde um die Furt zu laufen. Es gibt keinen Kampf-Zwang und keinen Wirtschaftsdruck: Gaunerei macht Wege schneller, Beute etwas reicher und die Welt interessanter. Ein Fehlversuch ist ein Schreck, nie eine Strafe.

## 3. Säule A: Beklauen

### 3.1 Ablauf

1. **Schleichen:** Taste/Knopf „Ducken“. Tempo halbiert, Aggro-Radius der Gegner halbiert (Aggro nach Kampfstufe, KANON 02.12.). Im Kampf nicht möglich, Schaden beendet es. Ab Stufe 1.
2. **Beklauen:** Ziel antippen, im Menü „Beklauen“ (Ring zeigt die Chance als Farbe: grün ≥ 70 %, gelb 40–69 %, rot < 40 %). **3 Takte** (1,5 s) stehen bleiben, wie die Hiebe beim Holzfällen.
3. **Wurf:** Chance = `45 + 2 × (Stufe − Zielstufe) (+10 beim Schleichen)`, begrenzt auf 10–95 %. Beispiel: Stufe 20 gegen Zielstufe 20 beim Schleichen: 55 %; Stufe 30 gegen Zielstufe 20: 75 %.
4. **Glücksgriff:** Nach einem Takt glimmt in 12 % der Fälle die Tasche auf. Wer binnen 1,5 s antippt, bekommt doppelte Beute und 50 % mehr XP (gleicher Mechanismus wie der Kernschlag beim Holzfällen).
5. **Erfolg:** Beute (3.4), XP, Ziel merkt nichts. **Fehlschlag:** Folge (3.2).

### 3.2 Folgen eines Fehlschlags

| Ziel | Folge | Dauer |
|---|---|---|
| Gegner im Lager | Gegner greift an; **Lager-Alarm:** Gegner im Umkreis von 8 Feldern greifen mit an. Kein Schleichen. | 10 s kein Schleichen |
| Einzelner Gegner (Tier, Streutier) | greift an | – |
| Bauer, Knecht, Reisender, Marktkundschaft | Schimpf-Sprechblase („Dieb!“), läuft 10 s weg. Dieser Held kann **diese Figur** 20 min nicht erneut beklauen | 20 min je Figur |
| Händler | „Heute nicht.“: der **Laden ist nur für diesen Helden 60 s zu**, danach wie immer. Preise, Waren und Bestand bleiben unberührt. | 60 s |
| Wache, Adliger | Wache ruft; die nächste Wache läuft hin und **hält den Helden 3 s fest**, danach frei. Buße: doppelter Beutewert (mindestens 5, höchstens 100 Splitter, nie Gegenstände). Wachen sprechen 60 s nicht mit ihm („Gesucht“). | 3 s fest, 60 s Gesucht |
| Splitterstadt (Gnome, Gegner) | Alarmglocke: alle Gnome der Stadt greifen an, 30 s | 30 s |

**Keine** Gefängnisstrafe, keine Sperre von Städten, kein Ruf-Verlust, kein Gegenstandsverlust, keine Lähmung über 3 Sekunden.

### 3.3 Schutzregeln (damit nichts kaputtgeht)

1. **Weißliste:** Beklaubar ist nur, was ausdrücklich `beklaubar: Stufe N` trägt (Passanten, Bauern, Marktleute, Wachen, Adlige, Reisende, die „Bürger“ der Städte). Standard ist **nie**.
2. **Questfiguren** sind nie Ziele, solange die Figur zu einer Quest gehört, die der Held offen oder laufend hat. Figuren, die Quests geben oder abnehmen, bleiben dauerhaft ausgenommen.
3. **Nie:** Banken, Meister-NPCs, Jagdmeisterinnen, Bindestein- und Wegstein-Figuren, Kinder, Tiere der Quests, Zielscheiben.
4. **Läden:** Beklauen verändert nie Warenbestand oder Preise. Die Börse am Gürtel eines Händlers enthält nur Splitter.
5. **Gespräche:** Das Gespräch mit einer Questfigur funktioniert immer, auch bei „Gesucht“ und „Laden zu“.
6. **Fehlerrobust:** Jede Folge endet von selbst (Zeiten oben) und wird nicht gespeichert. Ein Absturz oder Neustart löscht sie.

### 3.4 Beute

| Ziel | Beute je Erfolg | Hinweis |
|---|---|---|
| Gegner | **ein** Wurf aus der gewöhnlichen Beutetabelle des Gegners, dazu 0,5–1,0 × Zielstufe Splitter. **Der gewöhnliche Wurf entfällt beim Tod des Gegners** („Taschen leer“); selten, episch und Boss-Beute bleiben unberührt | gleiche Gesamtbeute, nur früher und mit Risiko |
| Passant | 1–3 Brot, Äpfel oder Garn, dazu 0,6–1,4 × Zielstufe Splitter | kleiner Wert |
| Händler | 1,0–2,0 × Zielstufe Splitter (Börse) | nie Waren |
| Wache, Adliger | 1,0–2,0 × Zielstufe Splitter, 5 % ein Siegelring (Zierde, Verkauf) | |
| Splittergnom | 1,0–2,0 × Zielstufe Splitter, 4 % ein Rohsplitter für das Handwerk | bester Fang, größtes Risiko |

Splitter-Richtwert: nie mehr als **60 % der Kampfbeute** eines gleich starken Gegners (Beute-Tabelle, `doku/konzepte/beute.md`; Systeme gleicht ab). **Tagesdeckel:** ab 2.000 Splitter am Tag aus Beklauen und Truhen sinkt der Splitter-Ertrag auf die Hälfte (Gegenstände nicht).

## 4. Säule B: Truhen knacken

### 4.1 Werkzeug und Ablauf

**Dietrich** (Werkzeug im Rucksack oder in der Hand, wie Beil und Spitzhacke): 6 Stufen. Ablauf wie Bergbau: Truhe antippen, alle 3 Takte ein „Griff“ am Schloss, Truhen haben 3–6 Schlösser-Takte. Glücksgriff 12 % (Schloss springt auf, ein Takt gespart). Fehlt die Stufe: Text „Braucht Gaunerei 20 und Dietrich Selten“.

**Fehlgriff:** 8–15 % je Griff „Das Schloss klemmt“: 3 Takte Pause, sonst nichts. **Fallen** gibt es nur dort, wo sie zur Welt passen: Banditenkisten („Pfeifenfalle“ ruft die Banditen des Lagers, 8-Feld-Alarm) und die Splitterstadt (Gnomenglocke). Fallen schaden dem Helden nie direkt.

### 4.2 Truhenarten

| Truhe | Stufe | Wo | Inhalt (Richtwert) |
|---|---|---|---|
| Holzkiste | 1 | Räuberhütte, Hasenwiese-Lager, Feldhütten der Waldmark | Brot, Garn, 5–15 Splitter, Anfängerwaffe selten |
| Beschlagene Truhe | 10 | Banditenlager (Dolchbande, Waldlager Nord, Banditenlager West, Räubergrund) | 1 Wurf gewöhnlich + 20–60 Splitter |
| Fischerkiste | 15 | Küstenlager, Möwenbucht | Netze, Köder, Fischerbeute |
| Eisentruhe | 20 | Wracks, Strandräuber-Lager, Banditenfeste | Wurf gewöhnlich + 1 Wurf selten (30 %), 60–150 Splitter |
| Verschlossene Kassette | 30 | Ruinen: Dschungelruine, Alter Kirchhof, Nebelmoor | Wurf selten, Seelenstaub (Splitterbinden) |
| Gnomenkiste | 40–55 | Splitterstadt, Gnomenmine, Gnomenwache Süd, Steinbruch | Splitter 100–300, Erz, 5 % Rissmetall-Stücke |
| Karawanentruhe | 45 | Wüstenlager (Räuberfestung Süd, Räuberoase), Glutbrunn-Umland | Wurf selten, Salz, Splitter |
| Tresor der Splittergrube | 55 | Splittergrube in der Stadt (mitten in der Stadt, Alarm) | Wurf selten + 1 Wurf episch (10 %), Splitter 300–600 |
| Rissstahl-Truhe | 65 | Drakling-Horste, Räuberfestungen Ockerlande | Wurf episch (15 %) |
| Frostkiste | 70–75 | Frostkrone-Lager | Wurf episch (20 %), Frostrohstoffe |
| Hortkiste | 75–85 | Drachenarm-Lager | Wurf episch (25 %), 1 % legendär |
| Meistertresor | 90–100 | Rissgrube und Endgame (spätere Etappe) | Wurf legendär (je 3 %) |

**Anzahl:** rund **80 Truhen**: 14 Banditenlager (14), 13 Grablager (6, jede zweite), 11 Küstenlager und Wracks (6), 31 Wüstenlager (10), Gnomenlager (18), Frostkrone und Drachenarm (8), dazu ein paar Holzkisten in der Waldmark (6).
**Nachwachsen:** wie Holzbäume, 30 bis 90 Minuten je nach Stufe. **Wert:** eine Truhe ist so viel wert wie drei bis fünf Gegnerbeuten ihres Lagers; kein Nachwachsen unter 30 Minuten.
**Beute-Tabellen:** Truhen nutzen vorhandene Tabellen (gewöhnlich, selten, episch, legendär) der Gegner des Lagers; keine neuen Gegenstände außer den Funden in Abschnitt 8.

### 4.3 Konflikte

Truhen stehen nie auf Questorten und nie in Quest-Kampforten (Prüfregel aus `lager-quests.md`, Abschnitt 5, gilt für Truhen gleich). Truhen in Räumen und Höhlen (Rabengrund, Wrack) sind nicht Teil der ersten Welle.

## 5. Säule C: Abkürzungen

Siehe `abkuerzungen.md`. 28 Stellen, Stufe 3 bis 90, Art: springen, Seil, schwimmen, klettern, Baumstamm, Spalte. Erste Benutzung gibt 5-fachen Entdeckerbonus, danach höchstens alle 30 Minuten XP je Abkürzung.

## 6. Stufentabelle 1–100

„Zielstufe“ = Gebietsstufe des Gegners bzw. Klasse der Figur (Lagerplan, `planStufe`). Ein Ziel ist **beklaubar ab Stufe = Zielstufe − 10**, aber mit sinkender Chance. XP gibt es nur, wenn die Zielstufe nicht mehr als 20 unter der eigenen Stufe liegt.

| Stufe | Beklauen: Gegner (Zielstufe) | Beklauen: Figuren | Truhen | Abkürzungen | Neu |
|---|---|---|---|---|---|
| **1–9** | Mooshocker, Bandit 1 · Feldhase 3 · Krähe 4 · Krötchen 6 · Wildbienen 8 | Bauern, Knechte, Fuhrleute 1–5 · Hirten 8 | Holzkiste 1 | Moorsteg **3** | Schleichen, Dietrich Training; Glückskiesel |
| **10–19** | Irrlicht 10 · Wolf, Schilfkröte 12 · Fuchs 14 · Waldgolem 15 · Moorleiche 16 · Wildschwein, Späher 18 | Marktkundschaft 10 · Angler 12 · Handwerker 15 · Händler Waldmark 15–18 | Beschlagene Truhe 10 · Fischerkiste 15 | Moorsee-Seil **12** · Kiesbank **15** | Dietrich Einfach (10); Glücksgriff-Funde |
| **20–29** | Wegelagerer 20 · Schläger, Strandkrabbe 22 · Armbrust 24 · Steinschlucker, Seevogel 26 | Wachen (Grauwacht, Furt) 22–25 · Fuhrleute Südstraße 20 | Eisentruhe 20 · Wrack-Truhe 25 | Mauer Ostufer **20** · Furtklamm-Seil **22** · Kielmund Süd **25** · Furtklamm-Sprung **28** | Dietrich Selten (20); Wurfseil |
| **30–39** | Strandräuber 30 · Heidewolf 32 · Riesenkrabbe 34 · Blattgehörn 36 · Lurch, Wiedergänger, Orakel 38 | Kielmund-Händler 30–35 · Torwachen 35 | Verschlossene Kassette 30 | Kielmund Ost, Fjord Josts Turm **30** · Südfluss **32**, **38** · Kalte Höhle **38** | Dietrich Episch (35) |
| **40–49** | Donnereber 40 · Deserteur 42/44 · Schlickkrebs 45 · Steppenwolf 46 · Skorpion, Grabwächter 48 | Karawanenleute 45 · Steinhag-Händler 40–45 | Gnomenkiste 40–48 · Karawanentruhe 45 | Steinhag-Strecke **42** · Strom Glutbrunn West **46** · Klamm **48** | Dietrich Legendär (45) |
| **50–59** | **Splittergnom 50** · Hochlandwidder 52 · Bär 54 · Klippenadler 56 · Bergtroll 58 | Adlige, Ratsherren Steinhag 55 · Hauptleute 55–59 | Gnomenkiste 50–55 · Tresor Splittergrube 55 | Strom Mitte **50** · Alter Stollen **52** · Strom Ost **54** · Grat, Sandquell **56** · Splitterfeld **58** | Fund: Gaunerlaterne |
| **60–69** | Tundraelch 62 · Frostwolf 64 · Drakling 66 · Ockerland-Gegner 60–68 | Karawanenführer 60 · Wachtmeister 65 | Rissstahl-Truhe 65 | Felsmassiv **62** · Drachenzahn **64** · Küstenwand **66** · Weißes Ende **68** | Dietrich Mythisch (65) |
| **70–79** | Eisgolem 72 · Eisbergtroll, Eisfang 70–72 | Hohe Adlige, Wachhauptleute 70–75 | Frostkiste 70–75 · Hortkiste 75 | Eisspalte **70** · Eiserne-Kreuz-Kluft **78** | Fund: Schattenband |
| **80–89** | *(keine neuen Ziele im heutigen Inhalt; Elite-Ziele und Boss-Taschen aus Etappe 3+, Abschnitt 6.1)* | | Hortkiste 80–85 | – | Fund: Elsternfeder |
| **90–99** | *(wie oben)* | | Meistertresor 90–99 | Eiswand Gletschersaum **90** | – |
| **100** | **Meister-Zeichen „Silberelster“** (Abschnitt 10) | | Meistertresor 100 | – | Titel „Silberelster“ |

### 6.1 Das Stufenband 73–100

Die Lager enden bei Gebietsstufe 72. Damit der Beruf bis 100 trägt, gibt es drei Wege (Entscheidung des Nutzers, Abschnitt 14):

1. **Elite-Ziele** (empfohlen): Elite-Gegner und die Gnomen-Elite der Splitterstadt Stufe 70–95, kommen mit Etappe 3 (Rissgrube) und später.
2. **Boss-Taschen:** Einmal je Boss-Kampf („Taschenstück des Bosses“, optisch, einmalig je Boss) für Stufe ab 80.
3. **Meistertresore** in Rissgrube und Endgame (Truhenart oben).
Ohne neue Ziele bleibt die Kurve bei **Stufe ~72** stehen; das ist ehrlich zu sagen und kein Fehler.

## 7. XP-Richtwerte

Aus der Riftmere-Kurve (`XP_KURVE`, Stufe 2 = 71, Stufe 10 = 981, Stufe 100 = 12.232.486), Ziel **12 Erfolge je Stufe bei Stufe 1, 42 bei Stufe 99** (`12 + 0,3 × Stufe`). XP je Erfolg = XP bis zur nächsten Stufe geteilt durch Erfolge je Stufe:

| Stufe | 1 | 10 | 20 | 30 | 40 | 50 | 60 | 70 | 80 | 90 | 99 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| XP je Erfolg | 6 | 12 | 26 | 59 | 140 | 334 | 809 | 1.979 | 4.882 | 12.129 | 27.655 |
| Erfolge je Stufe | 12 | 15 | 18 | 21 | 24 | 27 | 30 | 33 | 36 | 39 | 42 |

Quellen:

- Beklauen = 1,0 × Wert · Truhe = 1,5 × (seltener, mehr Takte) · Abkürzung = 0,8 × (erste Benutzung × 5, danach höchstens alle 30 min).
- Zielstufe unter eigener Stufe: Faktor `1 + (Zielstufe − Stufe)/20`, begrenzt 0,1–1,5 (ein leichtes Ziel gibt 10 %).
- **Hinweis für Integration:** Die anderen Berufe zahlen heute bis Stufe 65 höchstens 260 XP je Aktion und enden dort. Gaunerei braucht für Stufe 100 große Werte (oben); die Kurve aller Berufe ist abzugleichen (Frage 6, Abschnitt 14).

## 8. Werkzeuge und seltene Funde

**Werkzeug:** Dietrich Stufe 0–5 mit den Stufen der Axt und Spitzhacke (Level 1, 10, 20, 35, 45, 65); Herstellung beim Schmieden (Kopf) und in der Holzkunst (Griff; Handwerk ist in Holzkunst und Schneiderei geteilt, siehe `handwerk-teilung.md`). Höhere Stufe = schnellerer Griff (Takte), weniger Klemmer.
**Wurfseil** (Schneiderei, ab Stufe 20, verbrauchbar, 12 Splitter): senkt die nötige Stufe einer Seil- oder Kletter-Abkürzung um 5. Ohne Wurfseil ändert sich nichts.

**Seltene Funde** (je Erfolg, ab 1:300 bis 1:1.000; Zierde und Quatsch, kein Kampfwert):

| Fund | Art | Stufe | Wirkung |
|---|---|---|---|
| Glückskiesel | Taschen-Zierde | 1+ | Drehbarer Stein (Geste „Glück drehen“) |
| Gaunerlaterne | Handlicht | 50+ | grünes, leises Licht (Splitterkraft), nur Optik |
| Schattenband | Armband | 70+ | beim Schleichen ein dunkler Saum um die Füße |
| Elsternfeder | Haar-/Hutschmuck | 80+ | silberne Feder; Voraussetzung für das Meister-Zeichen *nicht* |
| Spurenfunke | Zierde | 40+ | beim Springen einer Abkürzung grüne Funken |
| Siegelring der Wache | Zierde | 60+ | Wachen grüßen („Ring fällt auf“), reine Optik |

## 9. Einführungsquest (Idee): „Flinke Finger“

- **Geberin:** **Spatz** (Tilde Linnert), Wanderin und Gelegenheitsdiebin beim Bettlerschrein (6389\|6751), am Rand von Weidenhain. Stufe der Quest: Gesamtlevel 5–10, Beruf-Stufe 0.
- Name „Spatz“ ist frei (kein Treffer in `KANON.md` oder im Code). Die Wacht kennt sie und lässt sie gewähren.
1. **„Zeig mir deine Hände“** (Spatz): Übungsfigur, ein Strohmann mit Glöckchen; Beklauen ohne Klingeln (Übungsziel Stufe 1, kein Alarm). Lohn: Beruf freigeschaltet, Stufe 1.
2. **„Der erste Griff“:** einen Mooshocker (Moosrain, Stufe 1) beklauen. Er ist harmlos, es gibt nur eine Sprechblase.
3. **„Eine Kiste, ein Schloss“:** die Holzkiste in der **Räuberhütte** knacken (Dietrich Training im Lohn von Schritt 1). Lager 4 muss laut `lager-quests.md` auf der Lichtung stehen und die Kiste tragen.
4. **„Über den Moorsteg“:** die Abkürzung Nr. 1 (Stufe 3) zum Rabenmoor benutzen, Spatz dort treffen (Entdeckerbonus).
- **Lohn:** Dietrich Training, 1 Wurfseil, **Glückskiesel**, 400 Gaunerei-XP (Stufe 5 sofort erreichbar), Wegweiser für die Abkürzungskarte (Entdeckerliste).
- **Folgequests** (Aufgaben, je Region ein kleiner Auftrag, später): Küste (Spur der Strandräuber, Wrack-Truhe), Hochlande (Alte Stollen-Spalte), Glutsande (Strom-Seil). Je 2 Tage Quests.

## 10. Meister-Zeichen bei Stufe 100 (Idee)

**„Silberelster“** nach der Serie der Meister-Zeichen (KANON 02.12.). Die Elster stiehlt Glänzendes: ein Schulterstück mit einer silbernen Elster, die ein grünes Splitterstück im Schnabel hält. Zugehörig:

- **Titel:** „Silberelster“. **Geste:** „Taschenspiel“ (die Elster pickt, man zeigt eine leere Hand).
- **Meisterin:** **Lene Nimmer**, Wirtin in einer Hinterstube in Graufurt (neben „Zur Furt“, Alma Furtner), ehemals Spähfrau der Wacht und die erste, die den Moorsteg und die Furtklamm-Seile spannte. Name frei (kein Treffer).
- **Preis:** 25.000 Splitter (wie die übrigen Zeichen).
- **Teleport** zu Lene (30 min Abklingzeit, wie die Serie).
- **Boni:** nur im Geist des Berufs: −20 % Dauer von Fehlschlag-Folgen, +5 % Chance auf seltene Funde, Abkürzungen ohne Wurfseil-Bedarf. **Keine** Kampfwerte.
- **Das Zeichen der Splitterlande** (Teleport zu jedem Meister) bleibt wie im KANON.
- Das Modell ist ein **16. Zeichen** der Serie (Figuren).

## 11. Passt es zur Welt (Lore)?

- **Wacht und Splitter:** Seit die Wacht zerfallen ist, schützt niemand mehr die Wege; die Freien und die Wanderer schlagen sich durch. Gaunerei ist der Berufsstand derer, die sich zwischen Wacht und Rabenorden durchschlagen. Das Beklauen von Wachen ist **Frechheit, kein Verrat** (die Wacht zahlt keine Strafe, nur Buße).
- **Splitter und Kleingeld:** „Taube Splitter“ sind Kleingeld. Man klaut also Münzen, nie Seelen, und **Splitterbinden erlöst**, Gaunerei nimmt nur.
- **Rabenorden:** Rabenpriester sind **nie** Beklau-Ziele (Quest-Gegner, Seelensammler), Rabenfedern bleiben der Quest vorbehalten. Die Elster als Gegenstück zum Raben ist Absicht.
- **Splitterstadt:** Splittergnome haben die Taschen voll; der Beruf bekommt dort sein „Meisterstück“ (Gnomenglocke).

## 12. Wer baut was (grobe Schätzung, Personentage)

| Rolle | Aufgabe | Tage |
|---|---|---|
| **Systeme** | Beruf-Eintrag in `BERUFE` (Symbol, Texte), XP und Stufen im Inventar, Zustand „Schleichen“ (Tempo, Aggro-Radius), Aktion „Beklauen“ (Wurf, Glücksgriff, Folgen, Lager-Alarm), Weißliste `beklaubar` an Figuren und Gegnern, Taschen-leer-Regel, Truhen als Sammel-Kern (Takt, Fehlgriff, Falle), Dietrich-Items, Abkürzungs-Interaktion, Splitter-Tagesdeckel, Tests (Schutzregeln!) | 14 |
| **Welt** | 28 Abkürzungs-Marker plus Modelle (Baumstamm, Seil, Trittsteine, Klettergriffe), ~80 Truhen platzieren, Prüftest, Beklau-Passanten in Orten (Marker für Figuren) | 12 |
| **Figuren** | Animationen: schleichen, klettern, springen, schwimmen/Seil, in die Tasche greifen, Dietrich knacken; Truhenmodelle ×7, Dietrich ×6, Wurfseil, Beruf-Symbol (groß, klein), Spatz und Lene (Figuren), Meister-Zeichen 16, Funde (6 Zierden) | 14 |
| **Oberfläche** | Ducken-Knopf (Handy), Menü „Beklauen“, Chance-Ring, Takt-Anzeige, Fehler-Texte, Berufe-Fenster, Weltkarte mit Abkürzungs-Symbolen | 5 |
| **Quests** | „Flinke Finger“ (4 Schritte, Texte), Dialoge Lene, 3 Folgeaufgaben, Beute-Zuordnung | 6 |
| **Integration / Test** | Zahlen und Wirtschaft prüfen, Wiki und Neuigkeiten, Tests mit Browser | 4 |
| **Summe** | | **55** |

Abhängigkeiten: Lagerplan umgesetzt (Truhen in Lagern), Splitterstadt gebaut (Gnomenkisten), Lager-Verschiebungen (`lager-quests.md`), Kampfsperre der Reise (vorhanden).

## 13. Etappe

Die Leitstelle schlägt **Etappe 4 am 08.02.** vor. Das passt, wenn der Beruf in zwei Teilen kommt:

- **4a (08.02.):** Beruf-Kern, Beklauen (Zielstufe ≤ 40), Dietrich 0–3, Truhen Waldmark, Küste, Fahle Weiten (Stufe ≤ 38), Abkürzungen 1–13, Einführungsquest. Das ist Region Waldmark bis Fahle Weiten, wo die Lager und Quests am dichtesten sind.
- **4b (22.02.):** Truhen ab Stufe 40 (Gnomenstadt, Wüsten, Hochlande), Abkürzungen 14–28, Dietrich 4–5, Meister-Zeichen und Meisterin Lene, Folgequests.

Gründe: Etappe 3 am 18.01. ist schon voll (Umhänge, Rissgrube, Meister-Zeichen der anderen Berufe); der Lagerplan startet erst nach dem 14.12. (Umsetzung bis Ende Januar); die hohen Stufen brauchen die Splitterstadt und Elite-Ziele.
**Alternative:** alles in Etappe 5 (nach 08.02.): sicherer, aber der Beruf kommt spät. **Empfehlung: 4a und 4b.**

## 14. Entscheidungen für den Nutzer (Liste mit Empfehlung)

1. **Name:** Gaunerei (Roguery)? **Ja.**
2. **Beklauen von Figuren überhaupt?** Ja, mit Weißliste (nur Passanten, Wachen, Adlige, Händlerbörsen). **Ja.**
3. **Strafe bei Wachen:** 3 s festhalten, Buße, 60 s „Gesucht“? **Ja** (mild).
4. **Beute:** Gegner-Taschen ersetzen den gewöhnlichen Beutewurf (keine Goldquelle)? **Ja.**
5. **Stufen 73–100:** Elite-Ziele aus späteren Etappen und Boss-Taschen? **Ja, Elite-Ziele zuerst.**
6. **XP-Kurve:** Gaunerei folgt der Riftmere-Kurve (große Zahlen oben), andere Berufe angleichen? **Ja, Integration prüft.**
7. **Etappe:** 4a am 08.02. und 4b am 22.02.? **Ja.**
8. **Name der Meisterin und der Einführungsfigur** (Lene Nimmer, Spatz)? **Ja, oder eigene Namen.**
9. **Abkürzungen:** Fluss bei Graufurt vor der Fähren-Quest nutzbar? **Ja.**
10. **Truhen in Banditenlagern mit Alarm-Falle:** ja? **Ja, mild (Alarm ohne Schaden).**

## 15. Spätere Nutzung: die grüne Insel (Hinweis der Leitstelle)

Die große grüne Insel östlich der Glutsande bleibt für späteren Inhalt offen (nur eine eingestürzte Steinbrücke als Ausblick). Sie ist in **keinem** Lager, keiner Abkürzung und keiner Quest dieses Konzepts eingeplant; Lager 105 zieht aufs Festland. Was später zu Gaunerei passt:

- **Schatzinsel:** Verstecke und Truhen der höchsten Stufen (Meistertresore 90–100), erreichbar nur über eine Abkürzung (Seil über die Brückenlücke, Stufe 85+). Das würde das Stufenband 73–100 mit Zielen füllen (Abschnitt 6.1).
- **Beklau-Ziele:** Elite-Gegner und Schmuggler der Insel als Stufe-80+-Ziele.
- **Meister-Quest:** Lene Nimmers Abschlussprüfung für das Meister-Zeichen.
