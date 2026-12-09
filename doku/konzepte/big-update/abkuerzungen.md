# Abkürzungen (Big Update, Teil 2)

Stand 09.12.2026 · Rolle „Big Update“ · Konzept zur Freigabe · Spielcode unberührt.
Karte: **`abkuerzungen-karte.png`** (1800 × 3440, Handy-tauglich; Zahl = Nr., Farbe = nötige Stufe im neuen Beruf, Legende darunter).
Der Beruf steht in `trickserei.md` (Arbeitsname „Trickserei“, Vorschlag „Gaunerei“); Abkürzungen sind seine dritte Säule.

## Kurzfassung

- **28 Abkürzungen** in allen Regionen mit begehbarem Gelände, Stufen von **3 bis 90**, gestaffelt nach der Stufe der Region.
- Orte und Wegzeiten sind **nicht geschätzt, sondern aus dem Gehraster der Welt gerechnet** (`geh` aller Chunks, Gehen und Sprinten wie `feld.ts`: 2 bzw. 4 Felder je Sekunde, schräge Schritte zählen wie gerade). Ergebnis je Zeile: kürzester Fußweg ohne Abkürzung.
- **Größter Nutzen:** Glutsande-Strom bei Glutbrunn (Nr. 18: 890 Schritte Umweg, 24 Felder Fluss, spart 216 s Sprint = 3,6 Minuten) und die Frostkrone (Nr. 25: 2.047 Schritte Umweg, 3 Felder Spalte, spart 8,5 Minuten).
- **Früh in der Waldmark:** Nr. 1 und 2 am Rabenmoor (Stufe 3 und 12, je rund 90–100 s Sprint gespart), Nr. 3 bis 6 am Fluss bei Graufurt und am Ostufer (Stufe 15–28, 55–177 s). Das Waldmark-Gelände ist sonst eine offene Ebene ohne Hindernisse (die Karte der Gehfelder zeigt nur den Fluss, den Moorsee und die Ostufer-Mauer), deshalb **kommen die frühen Abkürzungen von Flüssen, dem Moor und der Mauer**. Wer sie früher oder dichter will, muss die Welt Hindernisse bauen lassen (Abschnitt 5).
- **Wichtigster Entscheid:** Soll der Fluss bei Graufurt (Nr. 3–5) ein Weg zum Ostufer sein, bevor die Quests (Fährkette, Turm mit dem grünen Licht) erledigt sind? Empfehlung: ja, Zugang bleibt ein Gewinn an Zeit, kein Schlüssel (Regeln in Abschnitt 4).

## 1. Wie gerechnet wurde

1. Alle Chunks der Oberwelt (186–260 × 155–253) zu einem Raster 2.400 × 3.168 Felder zusammengesetzt: `.` begehbar, `#` gesperrt, `~` Wasser. Es ist **ein einziger zusammenhängender Kontinent** (3,23 Mio. von 3,34 Mio. Gehfeldern), alles ist heute zu Fuß erreichbar.
2. Kürzeste Wege (8 Richtungen, keine Ecken schneiden) von 30 Orten (Städte, Dörfer, Wegsteine, Passwacht, Adlerhorst, Nordklippen u. a.) aus gerechnet.
3. Kandidaten = zwei begehbare Felder, zwischen denen nur gesperrte Felder liegen (3–40 Felder Lücke), deren Fußweg mindestens 45 Schritte länger ist als die Lücke. Von 23.740 Kandidaten blieben nach Gewinn, Lage und Abstand zu Lager, Ort und Quest 28 Stellen.
4. Je gewählte Stelle der echte Fußweg Von → Nach (Spalte „Weg ohne“).

Beispiele für die Größe des Umwegs: Graufurt → Ostufer 553 Schritte bei 126 Feldern Luftlinie; Waldmark → Steinhag 941 Schritte bei 542 Feldern.

Einheit: **1 Schritt = 1 Feld = 0,5 s Gehen = 0,25 s Sprint.** Die Spalte „gespart“ rechnet mit Sprint (Weg ohne − Lücke).

## 2. Die Abkürzungen

Stufe = Stufe im neuen Beruf, die zum Benutzen nötig ist. Von/Nach sind begehbare Felder beidseits (Marker in der Welt: je 1 Feld daneben). Alle sind **in beide Richtungen** nutzbar.

| Nr | Region | Name | Art | Stufe | Von x\|y | Nach x\|y | Lücke | Weg ohne | gespart (Sprint) | Daneben |
|---:|---|---|---|---:|---|---|---:|---:|---|---|
| 1 | Waldmark | Moorsteg am Rabenmoor | Trittsteine (springen) | **3** | 6223\|6746 | 6205\|6764 | 18 F | 374 | 356 = 89 s | Irrlichtmoor 53 F, Kleindorf 27 F |
| 2 | Waldmark | Schilfseil über den Moorsee | Seil / schwimmen | 12 | 6184\|6737 | 6184\|6767 | 30 F | 421 | 391 = 98 s | Irrlichtmoor 75 F |
| 3 | Waldmark | Kiesbank an der Furt | Baumstamm | 15 | 6725\|6592 | 6735\|6602 | 10 F | 492 | 482 = 120 s | Furtwache 35 F |
| 4 | Waldmark | Furtklamm-Seil | Seil | 22 | 6735\|6496 | 6719\|6512 | 16 F | 639 | 623 = 156 s | Furtwache 62 F |
| 5 | Waldmark | Furtklamm-Sprung | springen | 28 | 6724\|6460 | 6739\|6475 | 15 F | 723 | 708 = 177 s | Fuchsbau 94 F |
| 6 | Waldmark | Mauerspalt am Ostufer | Mauerspalt | 20 | 6899\|6584 | 6890\|6593 | 9 F | 229 | 220 = 55 s | Räuberoase 56 F |
| ~~7~~ | Smaragdküste | ~~Mauerspalt Kielmund Süd~~ (entfällt, ersetzt durch Wall-Schlupf, Abschnitt 5a) | Mauerspalt | 25 | 6389\|7378 | 6386\|7381 | 3 F | 401 | 398 = 100 s | Orakelhain 72 F |
| ~~8~~ | Smaragdküste | ~~Mauerspalt Kielmund Ost~~ (entfällt, ersetzt durch Wall-Schlupf, Abschnitt 5a) | Mauerspalt | 30 | 6501\|7352 | 6498\|7355 | 3 F | 235 | 232 = 58 s | Lios Hof 39 F |
| 9 | Smaragdküste | Südfluss-Furt Kieselbank | Baumstamm | 32 | 6751\|7553 | 6761\|7563 | 10 F | 442 | 432 = 108 s | Schwarze Mühle 17 F |
| 10 | Smaragdküste | Südfluss-Seil | Seil | 38 | 6779\|7664 | 6795\|7680 | 16 F | 670 | 654 = 164 s | Krabbenhütte 10 F |
| 11 | Fahle Weiten | Fjord bei Josts Turm | schwimmen | 30 | 6664\|5567 | 6638\|5593 | 26 F | 448 | 422 = 106 s | Trollbrücke 55 F |
| 12 | Fahle Weiten | Kalte Höhle (Felsspalte) | Höhlenspalte | 38 | 6847\|5716 | 6855\|5716 | 8 F | 229 | 221 = 55 s | Elchtal 54 F |
| 13 | Fahle Weiten | Steinhag-Schwimmstrecke | schwimmen | 42 | 6882\|5900 | 6844\|5938 | 38 F | 366 | 328 = 82 s | Heiderevier Ost 72 F |
| 14 | Hochlande | Klamm bei Klammnest | Seil | 48 | 6995\|6112 | 6958\|6149 | 37 F | 792 | 755 = 189 s | Donnerhang 44 F |
| 15 | Hochlande | Alter Stollen (Spalte) | Höhlenspalte | 52 | 7532\|5420 | 7540\|5428 | 8 F | 426 | 418 = 104 s | Greifenhorst 137 F |
| 16 | Hochlande | Steinbockgrat | klettern | 56 | 7572\|5414 | 7608\|5450 | 36 F | 469 | 433 = 108 s | Adlerklippen 127 F |
| 17 | Glutsande | Strom bei Glutbrunn West | schwimmen | 46 | 7069\|6962 | 7069\|6987 | 25 F | 735 | 710 = 178 s | Schlickbank 84 F |
| 18 | Glutsande | Strom bei Glutbrunn Mitte | Seil | 50 | 7135\|6990 | 7159\|7014 | 24 F | 890 | 866 = **216 s** | Schlickbank 57 F |
| 19 | Glutsande | Strom bei Glutbrunn Ost | springen | 54 | 7210\|7010 | 7194\|7026 | 16 F | 830 | 814 = 204 s | Wolfspfad Nord 76 F |
| 20 | Glutsande | Strom bei Sandquell | Baumstamm | 56 | 7300\|7039 | 7280\|7059 | 20 F | 653 | 633 = 158 s | Wolfspfad Nord 32 F |
| 21 | Ockerlande | Felsmassiv Südost | klettern | 62 | 7549\|7710 | 7573\|7734 | 24 F | 966 | 942 = 236 s | Schilfdelta 64 F |
| 22 | Ockerlande | Kletterwand an der Südküste | klettern + Seil | 66 | 7502\|7760 | 7518\|7776 | 16 F | 1.128 | 1.112 = 278 s | Sandsteinruine Mitte 63 F |
| 23 | Ockerlande | Spalte zum Weißen Ende | Felsspalte | 68 | 7486\|7854 | 7498\|7866 | 12 F | 1.188 | 1.176 = 294 s | Sandsteinruine Mitte 31 F |
| 24 | Frostkrone | Eisspalte am Nordgrat | Eisspalte | 70 | 6715\|5210 | 6724\|5219 | 9 F | 842 | 833 = 208 s | Elchhang 55 F |
| 25 | Frostkrone | Eiserne-Kreuz-Kluft | Eisspalte | 78 | 7139\|5218 | 7142\|5221 | 3 F | 2.047 | 2.044 = **511 s** | Wolfsgrat 52 F |
| 26 | Frostkrone | Eiswand am Gletschersaum | klettern | **90** | 7062\|5208 | 7062\|5224 | 16 F | 1.729 | 1.713 = 428 s | Eisklippen 57 F |
| 27 | Drachenarm | Schlucht am Splitterfeld | schwimmen | 58 | 8037\|5963 | 8037\|5997 | 34 F | 316 | 282 = 70 s | Drachenzahn 62 F |
| 28 | Drachenarm | Drachenzahn-Kluft | klettern | 64 | 8082\|6105 | 8120\|6143 | 38 F | 239 | 201 = 50 s | Drachenklippe 113 F |

Wegweiser nach Zweck:

- **Stadt ↔ Stadt oder Region:** Graufurt ↔ Ostufer (3–6), Kielmund-Mauer (7, 8), Glutbrunn ↔ Ockerlande (17–20), Südfluss Smaragdküste ↔ Ockerlande (9, 10), Fjord Fahle Weiten ↔ Hochlande (11, 13).
- **Zu Lagern und Bossen:** Rabenmoor und Aschenwerth (1, 2, Irrlichtmoor), Klamm zum Donnerhang (14), Alter Stollen (15), Frostkrone-Spalten (24–26, Eis-Lager), Drachenarm (27, 28).
- **Entdeckerstellen** (Zeitgewinn klein, Spaß groß): 6, 8, 12, 27, 28.

## 3. Stufen und Staffelung

| Region (Gebietsstufe) | Abkürzungs-Stufen | Anzahl |
|---|---|---|
| Waldmark & Umland (1–38) | 3, 12, 15, 20, 22, 28 | 6 |
| Smaragdküste (15–38) | 25, 30, 32, 38 | 4 |
| Fahle Weiten (12–44) | 30, 38, 42 | 3 |
| Hochlande (40–60) | 48, 52, 56 | 3 |
| Glutsande (44–56) | 46, 50, 54, 56 | 4 |
| Ockerlande (44–70) | 62, 66, 68 | 3 |
| Frostkrone (56–72) | 70, 78, 90 | 3 |
| Drachenarm (56–66) | 58, 64 | 2 |

Regel: Stufe der Abkürzung = Gebietsstufe der Lage (+0 bis +10), Gewinn an Zeit wächst mit der Stufe; **90** ist die einzige „Meisterstelle“ (Nr. 26, Eiswand).

## 4. Regeln

1. **Nie ein Schlüssel:** Eine Abkürzung führt nur zu Orten, die der Spieler ohnehin zu Fuß erreicht (der Kontinent ist ein Stück). Sie führt nie in Quest-Sperrgebiete, Instanzen oder Räume. Ostufer-Zugang: bleibt wie heute; Nr. 3–6 verbinden Graufurt und Ostufer, die schon über Land verbunden sind.
2. **Kein Kampf:** Nicht benutzbar, solange der Held im Kampf ist (3 s nach dem letzten Schaden, wie `REISE_SPERRE_MS`). Keine Flucht-Abkürzung.
3. **Dauer:** feste Zeit je Art (Trittsteine 1,5 s, Seil 2,5 s, schwimmen 0,25 s je Feld, klettern 0,25 s je Feld, Spalte 1,5 s), währenddessen unverwundbar und nicht zielbar; Ende immer auf einem begehbaren Feld.
4. **Nicht kampfhemmend:** keine Gruppen-Mitnahme in Version 1 (jeder für sich).
5. **Sichtbar für alle:** Der Marker erscheint als graues Symbol auch ohne Beruf („Hier geht etwas“). Er leuchtet ab der nötigen Stufe, der Text sagt, was fehlt („Braucht Gaunerei 22“). So entdecken Spieler den Beruf von selbst.
6. **XP:** erste Benutzung (je Spieler) = 5-facher Entdeckerbonus; danach höchstens alle 30 Minuten XP je Abkürzung (kein Hin-und-her-Farmen).
7. **Weltprüfung:** je Abkürzung Test „Von und Nach begehbar, Lücke ≤ 40 F, nur gesperrte Felder dazwischen, Weg ohne ≥ 200 Schritte“. Dieselbe Prüfung gilt bei jeder Geländeänderung.

## 5. Waldmark: wenn sie früher und dichter sein soll (Ideen für Welt)

Das Gelände der Waldmark ist offen (kein Fels, keine Klippe). Das Skript findet dort nur Fluss, Moor und die Ostufer-Mauer. Wer **vier bis sechs zusätzliche frühe Abkürzungen** (Stufe 1 bis 10) möchte, braucht kleine Hindernisse, die erst einen Umweg erzeugen, und dann ein Mittel, ihn abzukürzen. Ideen (keine Pflicht, Welt entscheidet):

1. **Dornenhecke** um die Obstwiesen mit einem Schlupfloch (Stufe 1, „Schlupf“).
2. **Mühlgraben-Steg** in Weidenhain: ein breiterer Graben mit Baumstamm (Stufe 5).
3. **Steinbruchrand** im Nordwald nahe Ulfs Meiler: Felsstufe mit Kletterhaken (Stufe 8).
4. **Wallgraben** der Alten Wachruine (6320\|6232): Mauerlücke (Stufe 10).

Aufwand bei Welt: je Stelle ½ bis 1 Tag. Erst nach Freigabe des Beruf-Kerns bauen.

## 5a. Wall-Schlupfe (Plan der Welt vom 09.12., `doku/welt/waelle/abkuerzungen.json`)

Welt umgibt 11 Orte mit Wällen (Tore offen). Die Wälle erzeugen genau die Hindernisse, die der Waldmark fehlten. 15 Stellen mit mindestens 40 Schritten Ersparnis, Radius 1,5 F, Stufe je Ort gestaffelt (Weidenhain 5, Graufurt 15, Haferstedt 20, Kielmund 25, Hügelgrund 30, Grauwacht 35, Steinhag 40, Rotlehm 50). Sie ersetzen Nr. 7 und 8 und kommen zu den 26 übrigen hinzu (**41 Stellen**). Waldmark hat keine (ein Tor), Glutbrunn und Rotbucht noch keine.

| Id | Ort | Art | Stufe | Von x\|y | Nach x\|y | Lücke | Weg ohne (Schritte) |
|---|---|---|---:|---|---|---|---:|
| wall_grauwacht_1 | Grauwacht | schlupf | 35 | 6670.5\|5701 | 6670.5\|5695 | 6 F | 62 |
| wall_grauwacht_2 | Grauwacht | schlupf | 38 | 6730.5\|5801 | 6730.5\|5807 | 6 F | 56 |
| wall_kielmund_1 | Kielmund | schlupf | 25 | 6398.5\|7270 | 6398.5\|7264 | 6 F | 83 |
| wall_kielmund_2 | Kielmund | schlupf | 28 | 6497\|7350.5 | 6503\|7350.5 | 6 F | 56 |
| wall_haferstedt_1 | Haferstedt | luecke | 20 | 6220.5\|6917 | 6220.5\|6911 | 6 F | 177 |
| wall_haferstedt_2 | Haferstedt | luecke | 23 | 6258\|6926.5 | 6264\|6926.5 | 6 F | 106 |
| wall_haferstedt_3 | Haferstedt | luecke | 27 | 6172\|7022.5 | 6166\|7022.5 | 6 F | 90 |
| wall_steinhag_1 | Steinhag | schlupf | 40 | 6968.5\|5947 | 6968.5\|5953 | 6 F | 100 |
| wall_steinhag_2 | Steinhag | schlupf | 43 | 7014.5\|5947 | 7014.5\|5953 | 6 F | 90 |
| wall_huegelgrund_1 | Hügelgrund | luecke | 30 | 6175.5\|5756 | 6175.5\|5750 | 6 F | 149 |
| wall_huegelgrund_2 | Hügelgrund | luecke | 33 | 6199\|5770.5 | 6205\|5770.5 | 6 F | 86 |
| wall_rotlehm_1 | Rotlehm | schlupf | 50 | 6775.5\|7294 | 6775.5\|7288 | 6 F | 101 |
| wall_weidenhain_1 | Weidenhain | luecke | 5 | 6481.5\|6739 | 6481.5\|6745 | 6 F | 84 |
| wall_weidenhain_2 | Weidenhain | luecke | 8 | 6484.5\|6662 | 6484.5\|6656 | 6 F | 111 |
| wall_graufurt_1 | Graufurt | schlupf | 15 | 6687.5\|6568 | 6687.5\|6574 | 6 F | 73 |

Gegenprüfung gegen Questfiguren und Questorte (Abstand der Enden): Wall-Schlupfe sind passiv und lassen Quests unberührt. Nur **wall_haferstedt_3** liegt 12–14 F von den Leuchtfeuer-Schritten (Linse, Feuer): verlegen oder streichen. Alle anderen sind 25–60 F von Figuren entfernt (in Orten stehen Quest-Figuren an den Toren), das genügt; die Regel „45 F“ gilt nur außerhalb von Orten. Weidenhain 1 liegt 44 F am Wasser-auf-die-Mühle-Schritt: ok.

## 6. Was jede Rolle bauen muss

| Rolle | Aufgabe | Aufwand |
|---|---|---|
| Welt | 28 Marker (Von/Nach, Art), Modelle: Baumstamm, Seil, Trittsteine, Klettergriffe, Spaltenblende; Prüftest; optional Abschnitt 5 | 6–8 Tage (+3–4 Tage mit Abschnitt 5) |
| Systeme | Interaktion „abkürzen“ (Stufe prüfen, Kampfsperre, Dauer, Zielposition), XP und Entdeckerbonus, Verlauf je Spieler, Test | 3–4 Tage |
| Figuren | Animationen: springen, schwimmen (am Seil), klettern, durch eine Spalte schlüpfen | 4–6 Tage |
| Oberfläche | Marker-Symbol (grau/leuchtend), Text „Braucht …“, Entdeckerliste, Weltkarte | 2 Tage |
| Quests | Hinweise in der Einführungsquest (Nr. 1) | 0,5 Tag |

## 7. Offene Fragen

1. Fluss bei Graufurt (Nr. 3–5) vor der Fähren-Quest nutzbar? **Ja (Empfehlung).**
2. Gruppen-Mitnahme später? Empfehlung: erst nach dem ersten Jahr, wenn die Zahlen stimmen.
3. Welt-Ideen aus Abschnitt 5 mitbauen? Empfehlung: **ja, aber erst in einer zweiten Welle** (nicht mit Etappe 4a).
