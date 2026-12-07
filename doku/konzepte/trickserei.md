# Trickserei – ein neuer Skill: beklauen, Truhen plündern, Abkürzungen öffnen

*Konzept-Entwurf vom 07.12.2026 für Julian. Nichts davon ist gebaut, nichts ist live. Es gilt erst, wenn es abgesegnet ist (dann trägt die Leitstelle es in den Kanon ein). Grundlage: `KANON.md`, `STAND.md`, die Riftmere-XP-Kurve (`kampfwerte.ts`), die Berufe (`berufe.ts`), die Gegnerliste (`config.ts`) und die Welt (Orte, Sperren).*

## Die Idee in drei Sätzen

Trickserei ist ein neuer Beruf neben Holzfällerei, Fischen und Co. Er hat dieselbe Level-Leiter (1–100) und dieselbe XP-Kurve wie alle anderen. Mit ihm kann ein Held **bestimmte Gegner und Bewohner beklauen**, **Truhen knacken** und **Abkürzungen in der Welt öffnen**, und für alles drei gilt: je höher das Level, desto mehr geht.

Dazu kommen drei Regeln, die schon feststehen und hier einfach gelten:

- **Höchstens 3 Würfe pro Beute:** ① Hauptbeute, ② zweite Beute, ③ seltene Beute. Nie mehr.
- **XP gibt es sofort**, bei jeder gelungenen Aktion, nicht erst am Ende.
- **Offene Welt statt Sperren** (Kanon 26.11.): Eine Abkürzung spart nur Laufweg. Sie öffnet nie etwas, was man sonst gar nicht erreichen könnte, und sie führt nie an einer Quest- oder Boss-Sperre vorbei.

## Was neu im Spiel ist

| Neu | Was es ist |
|---|---|
| Beruf **Trickserei** | ein weiterer Beruf in der Berufe-Liste, Symbol und Texte wie bei den anderen |
| Aktion **Beklauen** | im Aktionsmenü eines beklaubaren Ziels |
| Aktion **Knacken** | an Truhen mit Schloss |
| Aktion **Durchzwängen** | an einer Spalte, Lücke oder Klettersteilstelle (Abkürzung) |
| Gegenstand **Dietrich** | Werkzeug fürs Knacken, ein einziger, ohne Stufen (wie die Angelrute), beim Händler kaufbar |

Sonst nichts Neues bei den Gegenständen: Die Beute besteht nur aus Dingen, die es schon gibt (Kanon: keine neuen Rohstoffe).

---

## 1. Gegner und Bewohner beklauen

### Wer ist ein Ziel, wer nicht

| Ja | Nein |
|---|---|
| Banditen, Wegelagerer, Räuber, Deserteure (Menschen mit Taschen) | Tiere, Geister, Golems, Untote (nichts zum Klauen) |
| Rabenpriester (Novizen, Akolythen) | **alle Bosse und Mini-Bosse** |
| Wachen in Städten und Dörfern | **Händler und Questfiguren** (sonst bricht eine Quest oder ein Laden) |
| **Laufkundschaft:** friedliche Bewohner, Wanderer, Karawanenleute ohne Quest | andere Spieler |

Hinweis zur Technik: Die Wanderer der Südstraße sind heute nur Dekoration im Browser, ohne Server. Für die Laufkundschaft braucht es echte friedliche Figuren mit Server-Eintrag (wie Kuh oder Ente, nur mit Menschenmodell). Die gibt es mit dem Baukasten (82 Modelle) schon als Aussehen.

### Wie es abläuft

1. Ziel antippen → „Beklauen“. Man muss direkt davor stehen (1 Feld). Das Ziel darf gerade nicht kämpfen.
2. Ein Versuch dauert **3 Ticks** (1,5 s), der Held macht dabei die Greif-Bewegung.
3. **Mindestlevel:** Unter dem Mindestlevel des Ziels geht es gar nicht („Dafür brauchst du Trickserei 20“). Das Level steht im Info-Fenster des Ziels.
4. **Erfolgschance:** 55 % beim Mindestlevel, dazu +2 Prozentpunkte je Level darüber, höchstens 95 %. Bei Mindestlevel +20 klappt es also fast immer.
5. **Erfolg:** XP sofort, dann Beute (siehe unten). Das Ziel hat danach **20 Sekunden „leere Taschen“**, nur für diesen Helden. Währenddessen kann man andere Ziele beklauen.
6. **Fehlschlag:** siehe Abschnitt 4. Es gibt dabei **keine XP**.

Der Mindestlevel eines Gegners folgt einer festen Regel, damit die Integration neue Gegner selbst einordnen kann: **Mindestlevel ≈ 90 % der Stufe im Gegner-Eintrag** (`stufe` in `config.ts`, nicht die berechnete Anzeige-Stufe). Dadurch passt Trickserei zum Weg durch die Welt, so wie die Berufe es schon tun (Holz: Eiche 1, Tanne 10, Eibe 20, Moorweide 35, Kernbaum 45, Weltenbaum 65).

### Level-Tabelle der Ziele

XP sind die XP je gelungenem Griff, angelehnt an die Bergbau-Werte (Kupfer 20, Eisen 35, Schwarzeisen 60, Sterneisen 100, Splittereisen 160, Ureisen 250), damit Trickserei nicht schneller oder langsamer steigt als die anderen Berufe.

| Mindestlevel | Ziel | Gegend | XP je Griff |
|---|---|---|---|
| 1 | Bandit (Dolch), Plünderer | Waldland, Anfang | 18 |
| 5 | Dorfbewohner, Bauern (Laufkundschaft) | Waldmark, Osthof, Weidenhain | 24 |
| 16 | Banditen-Späher | Westmark | 40 |
| 18 | Wegelagerer (Knüppel, Schleuder) | Waldland, Westmark | 46 |
| 20 | Bandit-Schläger | Westmark | 58 |
| 22 | Armbrustschütze, Wanderer und Karawanenleute | Westmark, Südstraße | 64 |
| 25 | Rabenpriester-Novize | Rabenmoor | 72 |
| 27 | Strandräuber (Säbel, Armbrust) | Smaragdküste | 80 |
| 31 | Akoluth des Rabenordens | Rabenmoor, Aschenwerth | 92 |
| 35 | Hafenarbeiter, Seeleute (Laufkundschaft) | Kielmund, Häfen | 100 |
| 38 | Deserteur (Schwert, Armbrust) | Ostufer, Fahle Weiten | 115 |
| 42 | Stadtwachen | Graufurt, Grauwacht | 130 |
| 45 | Karawanenräuber (Säbel, Bogen) | Glutsande | 150 |
| 52 | Bergtroll | Hochlande | 190 |
| 55 | Zunftleute, Bergmänner (Laufkundschaft) | Steinhag | 200 |
| 65–75 | Frostkrone und Drachenarm (erst wenn dort Gegner mit Taschen stehen) | später | 240–300 |

Ab Level 76 braucht es keine neuen Ziele: Die Chance steigt weiter, und die Meilensteine (siehe Abschnitt 6) sorgen für Spaß bis 99.

### Beute: höchstens 3 Würfe

Jeder Griff würfelt die Tabelle des Ziels: ① Hauptbeute, ② zweite Beute, ③ seltene Beute. Jeder Wurf wählt **höchstens einen** Eintrag (Schreibweise wie `drops` in `config.ts`).

**Grundsatz:** Beklauen ist ein **Zweitweg**, kein besserer Weg als Kämpfen. Die Splitter je Griff liegen bei etwa **der Hälfte** dessen, was derselbe Gegner im Kampf gibt. Die Ziele sind begrenzt (20 Sekunden leere Taschen, nur wenige Ziele je Platz), so wird es nicht zur Splitter-Maschine. Dafür gibt es **Dinge, die man im Kampf nicht bekommt** (Schlüssel, Beutel, Spezielles).

| Ziel (Beispiel) | ① Hauptbeute | ② zweite Beute | ③ seltene Beute |
|---|---|---|---|
| Bandit (Lv 1) | Splitter 1–4 (90 %) | Brot (25 %) | Kleiner Heiltrank (4 %) |
| Dorfbewohner (Lv 5) | Splitter 2–6 (80 %) | Äpfel (30 %) · Garn 3–6 (20 %) | Wegerich-Beutel (3 %) |
| Banditen-Späher (Lv 16) | Splitter 2–5 (90 %) | Leder (20 %) · Garn (15 %) | Kurzbogen Einfach (1/200) |
| Bandit-Schläger (Lv 20) | Splitter 3–7 (90 %) | Eisenerz 1–3 (20 %) | **Schlüsselbund** (siehe Truhen), 5 % |
| Rabenpriester (Lv 25–31) | Splitter 4–9 (90 %) | Rabenfedern 1–3 (50 %) · Seelenlicht (15 %) | Federsiegel (1/40) |
| Strandräuber (Lv 27) | Splitter 5–10 (90 %) | Garn · Tannenstämme (je 15 %) | Fischköder-Beutel (4 %) |
| Hafenarbeiter (Lv 35) | Splitter 5–12 (80 %) | Fisch roh · Seil (je 20 %) | Lagerschein (3 %, nur mit Etappe 1) |
| Deserteur (Lv 38) | Splitter 6–14 (90 %) | Eisenbarren (15 %) · Heiltrank (10 %) | Wachtstein (5 %) |
| Stadtwache (Lv 42) | Splitter 8–16 (80 %) | Heiltrank (15 %) | Schlüsselbund (5 %) |
| Karawanenräuber (Lv 45) | Splitter 10–22 (90 %) | Garn · Leder (je 20 %) | Krebsschere/Federn-Beutel (5 %) |
| Bergtroll (Lv 52) | Splitter 15–35 (90 %) | Eisenerz · Schwarzeisenerz (je 15 %) | Wachtstein (4 %) |
| Zunftleute (Lv 55) | Splitter 15–30 (80 %) | Barren der Gegend (15 %) | Starker Heiltrank (5 %) |

Die genauen Mengen sind Richtwerte, die Integration trägt sie ein und gleicht sie nach dem Probespiel in der Admin-Welt an. **Wichtig:** Seltene Ausrüstung (Selten und höher) fällt hier **nicht** als Würfel ③, damit Trickserei den Kampf nicht überflüssig macht. Ausnahme zur Entscheidung: Schmuck der Etappe 1 (siehe Fragen).

---

## 2. Truhen plündern

### Wie es abläuft

- Truhen stehen an festen Orten der Welt (Lager, Keller, Wachstuben, Schiffswracks). Sie sind **Welt-Gegenstände wie Bäume**, kein Gegner.
- Antippen → „Knacken“. Man braucht einen **Dietrich** im Rucksack und das Mindestlevel der Truhe.
- Ein Versuch: **4 Ticks**. Erfolgschance wie beim Beklauen (55 % beim Mindestlevel, +2 je Level, höchstens 95 %).
- Erfolg: XP sofort, dann Beute (3 Würfe). Die Truhe ist danach **für diesen Helden leer** (Wiederkehr siehe unten).
- Die Truhe sieht für jeden Helden gleich aus, ob geöffnet oder nicht, damit niemand die Welt „verschließt“. Die Anzeige „leer“ sieht nur der Held selbst.

### Level-Tabelle der Truhen

| Mindestlevel | Truhe | Wo | Wiederkehr | XP |
|---|---|---|---|---|
| 1 | Vorratskiste | Scheunen, Keller (Waldmark, Osthof) | 5 min | 20 |
| 8 | Bauerntruhe | Höfe, Weiler | 6 min | 32 |
| 15 | Banditenkiste | Lager der Westmark (Wächter dabei) | 8 min | 50 |
| 22 | Händlerkiste | Südstraße, Weidenhain | 8 min | 66 |
| 30 | Moorkiste | Rabenmoor, Aschenwerth | 10 min | 90 |
| 38 | Schmugglerkiste | Smaragdküste, Wracks | 10 min | 115 |
| 45 | Karawanenkiste | Fahle Weiten, Glutsande | 12 min | 150 |
| 52 | Wachtkiste | Wachstuben Grauwacht, Graufurt | 12 min | 190 |
| 60 | Sandtruhe | Glutsande, Sandmutter-Nähe | 15 min | 220 |
| 68 | Hortkiste | Hochlande, Bergwerk, Trollhalle | 15 min | 260 |
| 75 | Frosttruhe | Frostkrone (erst nach der Sperre) | 20 min | 300 |

### Beute der Truhen

Truhen geben **mehr** als ein Griff, weil sie seltener sind und man dafür eine Strecke geht. Richtwert: Die Splitter einer Truhe entsprechen etwa **2–3 Gegnern** derselben Gegend.

| Truhe | ① Hauptbeute | ② zweite Beute | ③ seltene Beute |
|---|---|---|---|
| Vorratskiste | Splitter 3–8 | Brot 2–4 · Äpfel 2–4 | Kleiner Heiltrank |
| Bauerntruhe | Splitter 5–12 | Garn · Leder | Wegerich-Beutel |
| Banditenkiste | Splitter 10–25 | Eisenerz · Eisenbarren | Selten-Waffe 1/150 |
| Händlerkiste | Splitter 15–30 | Leder · Garn · Tannenstämme | Heiltrank-Bündel |
| Moorkiste | Splitter 25–50 | Rabenfedern 3–6 · Seelenlicht | Federsiegel (1/20) |
| Schmugglerkiste | Splitter 30–60 | Fisch roh · Seil · Garn | Seelenlicht-Bündel |
| Karawanenkiste | Splitter 40–80 | Barren, Leder der Gegend | Wachtstein |
| Wachtkiste | Splitter 50–100 | Heiltrank · starker Heiltrank | Wachtstein · Schlüsselbund |
| Sandtruhe | Splitter 70–130 | Erze der Glutsande | Starker Trank-Bündel |
| Hortkiste | Splitter 90–180 | Erz, Barren der Hochlande | Wachtstein · Splitterkern-Teil |
| Frosttruhe | Splitter 120–240 | Frostkrone-Rohstoffe | Selten-Rüstung 1/200 |

**Schlüsselbund:** Das Item gibt es schon (Quest B4). Als Beute ist es ein **Wegwerf-Schlüssel**, der eine Truhe **ohne Würfeln öffnet** (Chance 100 %, aber nur bis Mindestlevel der Truhe +10; verbraucht). Er soll Trickserei nicht aushebeln, sondern ein schönes Fundstück sein. Wenn Julian das nicht möchte: einfach aus den Tabellen streichen.

### Wiederkehr

**Je Held, nicht für alle gemeinsam.** Sonst stehen die Spieler Schlange vor einer Truhe, und wer zuerst kommt, gewinnt. Das passt zu dem, was schon gilt (Mühle je Spieler, Glocke pro Spieler). Die Wiederkehr ist so lang, dass sich die Truhen nicht zum Dauer-Training eignen. Trainieren soll man an Zielen (Abschnitt 1) und an Abkürzungen.

---

## 3. Abkürzungen freischalten

### Wie es abläuft

- Eine Abkürzung ist eine **Spalte, Lücke oder Steilstelle** zwischen zwei Punkten der Welt, die man zu Fuß nur auf dem langen Weg erreicht. Man erkennt sie an einem Zeichen (kleines Symbol am Boden) und dem Text „Spalte in der Mauer – Trickserei 28“.
- **Das erste Mal** ist eine Probe: „Durchzwängen“, 5 Ticks, dieselbe Chance wie sonst (55 % + 2 je Level, höchstens 95 %). Bei Erfolg gibt es **XP einmalig** (größer als bei Truhen) und die Abkürzung ist **für diesen Helden dauerhaft offen**: danach geht man ohne Probe und ohne Wartezeit durch. Gespeichert wird wie ein Quest-Schalter (je Held).
- Danach gibt es **keine XP mehr** für das Durchlaufen (sonst wäre es Training im Kreis).
- Unter dem Mindestlevel geht es gar nicht, aber man sieht schon die andere Seite („Dahinter liegt der Mühlgraben“).
- Technisch ist das fast das, was die Welt-Sperren schon können (Sperrstücke, die je Held verschwinden, wenn ein Schalter gesetzt ist, `sperren.ts`). Nur dass hier die Lücke ein kleiner Durchgang ist und der Schalter von der Probe gesetzt wird statt von einer Quest.

### Regeln für die Plätze (Welt legt sie fest)

1. Eine Abkürzung spart mindestens **eine Minute** Laufweg.
2. Sie liegt **nie** an einer Quest- oder Boss-Sperre (Bergsturz am Drachenarm, Schneesturm der Frostkrone) und nie vor einem Boss-Eingang.
3. Das lange Gehen bleibt immer möglich.
4. Ein bis zwei je Stufe, **erste Fassung 12–14 Stück**.
5. Sie liegen nicht mitten im Nichts, sondern **an dem, was die Welt schon erzählt** (Mauerloch am Hof, Lücke in der Hecke).

### Vorschläge für die Level-Tabelle

Die Orte sind Vorschläge aus dem, was im Kanon steht. Die Welt prüft, wo das Wegenetz wirklich Sinn ergibt.

| Mindestlevel | Art | Vorschlag Ort | Was es spart |
|---|---|---|---|
| 5 | Mauerspalte | Waldmark, hinter dem Marktplatz zum Waldweg | kurzer Weg zur Schmiede und zur Bank |
| 12 | Lücke in der Hecke | Osthof, Obstwiesen | Weg zu den Wiesen ohne Umweg |
| 20 | Mauerspalte | Weidenhain, zum Kornspeicher | der Weg ohne die Fähre |
| 28 | Dornenspalt | Nordsaum, neben dem Dornenwall (E1 öffnet den großen Weg, die Spalte nur einen kleinen) | früher in die Fahlen Weiten |
| 35 | Trittsteine im Ried | Riedwiesen, Rabenmoor | Moor durchqueren ohne Umweg |
| 42 | Mauerspalte | Graufurt, Hintergasse zum Hafen | zwischen Markt und Fährkette |
| 50 | Geröllhang | Pass im Südosten (Ostufer-Weg über die Glutsande) | Ostufer ohne die Fähre |
| 58 | Kletterstelle | Glutsande, Felsrücken zwischen Glutbrunn und Karawanenweg | spart das Umgehen |
| 65 | Mauerspalte | Steinhag, Hintergasse zur Bergmannszunft und zur Bank | Hauptstadt durchqueren |
| 72 | Felsspalt | Hochlande, Hochpass | Alm zu Alm statt Serpentine |
| 80 | Eisspalt | Frostkrone (nach der Sperre) | später |

Die Wege-Abkürzungen **ersetzen den Wegstein nicht**. Der Wegstein ist weit und kostet Splitter (250 je Reise); die Spalte ist kurz, kostet nichts und bleibt für immer offen.

---

## 4. Risiko bei Fehlschlag

Grundsatz: **Fehlschlag tut weh, aber tötet nicht von allein.** Ein Held stirbt nur, wenn er danach einen echten Kampf verliert, und der gilt dann wie jeder Kampf (Tod-Regeln unverändert).

| Aktion | Was passiert |
|---|---|
| **Beklauen, Gegner** | „Ertappt!“: kleiner Schaden (1 bis ein Zehntel der LP des Helden, mindestens 1), **3 Ticks starr**, der Gegner greift an. Wer nicht kämpfen will, läuft weg wie sonst auch. Keine XP. |
| **Beklauen, Bewohner/Wache** | Die Figur schubst dich weg: kleiner Schaden, **3 Ticks starr**, **60 Sekunden misstrauisch** (nicht beklaubar). Nach **drei Fehlschlägen in einer Minute** läuft die Wache heran und bringt dich vor den Ortseingang; für **5 Minuten** gibt es dort kein Beklauen mehr. Nie tödlich, in Städten gibt es **keinen Kampf**. |
| **Knacken** | Die Falle löst aus: Schaden bis zu einem Fünftel der LP, aber **nie unter 1 LP**. Mit 25 % bricht der **Dietrich**. In Lagern mit Wächtern wecken Fehlschläge **die Wächter der Umgebung** (Aggro im Umkreis von 6 Feldern, wie bei Kampflärm). |
| **Durchzwängen** | Abrutschen: kleiner Schaden, **5 Ticks starr**, keine Wartezeit, sofort wieder versuchen. Keine Beute und keine Falle. |

**Dietrich als Senke:** 25 % Bruchchance pro Fehlschlag. Preis um 20 Splitter beim Händler. So bleibt Knacken ein Beruf mit Verbrauch (wie Köder beim Fischen), ohne zu teuer zu sein.

**Schutz vor Bots (Muster wie beim Angeln):**
- Die Wartezeit nach dem Griff (20 Sekunden) und die Wiederkehr der Truhen (je Held) verhindern, dass man minutenlang dasselbe Ziel bearbeitet.
- Der Versuch dauert nicht immer gleich lang: 3 oder 4 Ticks zufällig.
- Laufkundschaft **geht weiter**, wenn man sie lange beobachtet (wie die wandernden Fischstellen).

---

## 5. Einbindung ins Spiel

| Bereich | Was |
|---|---|
| **Berufe** | Eintrag in `berufe.ts`, Texte „Wofür / So steigst du auf“, Symbol (Figuren) |
| **XP und Level** | dieselbe Kurve, dasselbe Limit (Quest-Lohn bis 50.000 XP je Beruf gilt schon) |
| **Skillbuch (Regel „neue Gegenstände ins Skillbuch“)** | Dietrich und die neuen Beute-Gegenstände müssen dort stehen |
| **Wiki / Levelguide** | eine Seite „Trickserei“ mit den Tabellen (Level → Ziel, Truhe, Abkürzung), nach dem Livegang |
| **Bestenliste** | Trickserei wird als Beruf automatisch mit aufgenommen (Prüfung in `bestenliste`) |
| **Meister-Zeichen** | bei Level 100 ein 16. Zeichen: ein Modell mehr für Figuren |
| **Weltkarte** | Truhen nicht auf der Karte (Entdecken!), Abkürzungen erst nach Freischaltung als kleines Zeichen |
| **Gefahrenfarbe (Zielanzeige)** | im Info-Fenster: grün/gelb/orange/rot für die Erfolgschance (statt „zu stark“) |
| **Admin-Welt** | Etappen-Schalter, in der Admin-Welt zuerst; Admin-Menü „Werte setzen“ kennt den neuen Beruf |
| **Quest** | optional: eine kleine Einführungsquest (Lehrmeister in der Waldmark, Name offen) gibt den ersten Dietrich und 200 Trickserei-XP. **Pflicht ist sie nicht.** |
| **Gilden** | Das Gilden-Konzept läuft getrennt. Trickserei braucht keine Gilde; später ließe sich eine Gilde anknüpfen (z. B. Truhen-Gebiete), das wird dort entschieden. |
| **Rissgrube/Endgame** | nichts, es ist kein Pflichtweg und gibt keine Level-70-Waffen |

**Zeitpunkt:** Wegen der Pause nach dem 14.12. (Kanon 07.12.) frühestens danach, **hinter einem eigenen Etappen-Schalter**, zuerst nur in der Admin-Welt. Die Nummer des Schalters legt die Integration fest.

---

## 6. Optionale Ausbauten (nicht in der ersten Fassung)

- **Meilensteine:** Level 25 „Flinke Finger“ (Versuch dauert 1 Tick weniger), 50 „Doppelgriff“ (5 % Chance auf zweite Hauptbeute), 75 „Leises Schuhwerk“ (Fehlschlag ruft keine Wächter), 99 Titel „Meistertrickser“.
- **Ausrüstung** mit Trickserei-Bonus (Handschuhe, Schuhe), z. B. +3 unsichtbare Level, später je nach Entscheidung über Schmuck.
- **Dietrich mit Stufen**, wenn Julian das möchte (bisher: kein Stufen-System bei Werkzeugen mit einer Stufe, Kanon 26.11.).
- **Taschenspieler-Quests** je Region (z. B. „den Schlüssel der Wache entwenden“).

---

## 7. Grober Aufwand

Richtwerte in Arbeitstagen einer Sitzung (Tests inklusive). Reihenfolge nach Rolle:

| Rolle | Aufgabe | Tage |
|---|---|---|
| Systeme | Beruf, Beklauen (Server-Aktion, Chance, Wartezeit), Knacken (Dietrich, Falle, Bruch), Durchzwängen (Schalter, Durchgang), Aggro-Folgen, Tests | 4–6 |
| Integration | Zieltabellen, Truhenorte und -tabellen, Gegenstände, Händlerliste, Skillbuch, Admin-Menü, Etappen-Schalter | 2–3 |
| Oberfläche | Aktionsmenü, Info-Fenster mit Chancenfarbe, Skill-Fenster (Platz für den Beruf), Fortschrittsbalken beim Versuch | 1–2 |
| Figuren | Berufssymbol (groß und klein), 4–6 Truhen-Modelle, Spalten-Zeichen, Animationen Greifen, Knacken, Durchzwängen, Laufkundschaft-Figuren (neue Beschriftung), Meister-Zeichen | 3–5 |
| Welt | 12–14 Abkürzungen und etwa 30 Truhen mit Platzierung, Wegersparnis prüfen | 2–3 |
| Quests | Einführungsquest, Texte | 0,5–1 |
| Wiki | Levelguide, Tabellen | 0,5 |

**Gesamt etwa 13–20 Tage**, aber nicht alles hintereinander. Drei sinnvolle Stufen:

1. **Kern (zuerst, ca. 6–8 Tage):** Beruf + Beklauen + Truhen + Dietrich, bis Level 55. Ohne Abkürzungen. Reicht, um das Gefühl im Admin-Test zu prüfen.
2. **Abkürzungen (ca. 4–5 Tage):** Systeme + Welt + Figuren, die ersten 8 Plätze bis Level 58.
3. **Rest:** Hochland-/Frost-Ziele, Meilensteine, Ausrüstung.

---

## 8. Offene Fragen – mit Empfehlung

| # | Frage | Empfehlung |
|---|---|---|
| 1 | Dürfen **Händler und Questfiguren** beklaut werden? | **Nein.** Sonst Ärger mit Quests und Läden. Nur Laufkundschaft, Wachen und Gegner mit Taschen. |
| 2 | Dürfen **andere Spieler** beklaut werden? | **Nie.** Griffe auf Spieler sind Ärger (und der Handel funktioniert bewusst nur mit Zustimmung). |
| 3 | Truhen **je Held** oder für alle gemeinsam? | **Je Held**, wie Mühle und Glocke. |
| 4 | Fehlschlag **tödlich**? | **Nie durch die Falle selbst** (mindestens 1 LP bleibt). Ein folgender Kampf zählt normal. |
| 5 | **XP bei Fehlschlag**? | **Keine.** Sonst lohnt es sich, absichtlich zu scheitern. |
| 6 | Abkürzung: **einmal Probe, dann dauerhaft** oder jedes Mal? | **Einmal, dann dauerhaft** (das ist die Idee „freischalten“). Danach keine XP mehr. |
| 7 | Muss der Beruf **durch eine Quest freigeschaltet** werden? | **Nein.** Ab Anfang nutzbar, die Mini-Quest ist freiwillig (Dietrich und Starthilfe). |
| 8 | Dürfen Truhen und Beute **seltene Ausrüstung** geben? | **Nur sehr selten** (Banditenkiste, Frosttruhe, siehe Tabelle). Schmuck der Etappe 1 (Hals/Ring) als Würfel ③ in den Truhen ab Level 38: Vorschlag, erst nach Rücksprache mit Systeme, **ja, aber nur die niedrigen Stufen**. |
| 9 | **Schlüsselbund** als Wegwerf-Schlüssel behalten? | **Ja**, ein kleiner, aber schöner Fund. Wenn du ihn nicht willst, streichen wir ihn aus den Tabellen. |
| 10 | Soll **Trickserei mit dem Gilden-Konzept** verknüpft werden? | **Jetzt nein.** Beide Konzepte bleiben getrennt, eine Verbindung bleibt später möglich. |
| 11 | Spitze der Tabellen **Level 75** oder höher? | **75.** Level 76–100 über Meilensteine. Drachenarm und Frostkrone bringen später neue Ziele. |
| 12 | Wiederkehr der Truhen **kürzer oder länger**? | **Wie in der Tabelle (5–20 min)**, im Admin-Test nachstellen. |
| 13 | **Welche Etappe** und welcher Schalter? | **Nach dem 14.12.**, eigener Schalter, zuerst Admin-Welt (Entscheidung Integration). |

---

## Was dieses Konzept nicht regelt

- **Gilden** (anderer Strang).
- **Wertfeinheiten** (Chancen, Mengen): Richtwerte, die nach dem ersten Test in der Admin-Welt festgezogen werden.
- **Orte der Abkürzungen und Truhen:** nur Vorschläge, die Welt legt sie anhand des Wegenetzes fest.
