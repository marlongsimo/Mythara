# Lagerplan v2 gegen Quests, Aufgaben und Jagdaufträge (Big Update, Teil 1)

Stand 09.12.2026 · Rolle „Big Update“ · nur Konzept, zur Freigabe durch den Nutzer · Spielcode unberührt.
Grundlage: Lagerplan v2 (`claude/mythara-world-pipeline-z4ynx5`, `doku/welt/lagerplan/`, 162 Lager, 1.344 Gegner), KANON „Gegner-Lager statt Streuung“, `quests.ts` (56 Quest-Dateien: 51 Quests, 4 Aufgaben, 1 Wacht-Quest), `questkampforte.json`, `gegnerplaetze.json`, `config.ts` (MONSTER).

## Kurzfassung (Wichtigstes zuerst)

1. **Keine Quest verliert ihren Gegner.** Alle 17 Kampforte der Oberwelt (Schritte „erlegen“ mit Ort) bleiben laut KANON stehen; weitere 14 Kampforte (13 Plätze) liegen in Räumen und Höhlen (x > 9.500) und sind vom Plan unberührt. Quest-eigene Gegnerarten (Rabenpriester, Rudelführer, Graupelz, Karawanen-/Strand-/Wegelagerer-Räuber mit Waffenzusatz) kommen im Plan gar nicht vor und bleiben unverändert.
2. **Das Problem ist die Lage, nicht das Fehlen.** Das Skript-Ergebnis: **40 der 162 Lager** liegen zu nah an einem Ort, einer Questfigur, einem Questobjekt oder einem Kampfort mit fremder Gegnerart. Dort würde ein Lager Anfänger beim Quest-Geber überfallen oder sich in den Quest-Kampf mischen. Das lässt sich ohne neue Lager lösen: **Lager verschieben** (Vorschlag mit Koordinaten unten, Welt prüft Gelände).
3. **Drei Treffer sind kritisch** (Stufe-1-Gebiet, laufende Quests):
   - **Eberbruch (Nr. 9)** liegt **4 Felder** neben dem Baum des Waldgottes (Quest „Waldsäbel“, Förster Hartwig) und 13–15 Felder neben Hartwig und Ulf: 5 Wildschweine (Stufe 18) und 3 Füchse an einer Stufe-1-Quest.
   - **Teichufer (Nr. 3)** liegt 11 Felder von der Dorfmitte Weidenhain und 15–34 Felder von sechs Questschritten (Wasser auf die Mühle, Wegstein, Hecht).
   - **Moosgarten (Nr. 2)** liegt 9 Felder von den Spuren der Quest „Fallobst“ und 10 Felder von Gisbert Ast.
4. **Zwei Quests brauchen Lager-Gegner statt eines Kampforts** (bedingte Beute) und müssen ihr Lager an der richtigen Stelle bekommen: „Die gesperrte Straße“ (Pergament, 35 % je Bandit; Lichtung 6546|6586, nächstes Lager 77 Felder) und „Das Wappen mit dem Turm“ (Steintafel, 30 % je Waldgolem; Feste 6328|6366, nächstes Golemlager 107 Felder).
5. **Jagdaufträge** brauchen keine eigenen Lager: Die Tafeln ziehen ihre Gegner aus den Lagern. Geprüft: Mit dem Plan gibt es an allen drei Tafeln für jedes Heldenlevel von 1 bis 100 mindestens 4 Arten im Levelfenster. Aber zwei Auffälligkeiten für Systeme (unten).
6. **Wege:** Kein Weg wird unzumutbar weit, weil die Quest-Kampforte bleiben. Neu ist nur der Anfängerweg: vom Spawn (Waldmark) bis zum ersten Lager sind es 107–195 Felder (rund 30–50 Sekunden Gehen). Das ist vertretbar, die Moosrain-Übungsstelle (132 Felder) bleibt.

**Empfehlung:** Lagerplan v2 mit den 40 Verschiebungen und den zwei „Quest-Lagern“ (Räuberlichtung, Golemfeste) freigeben; dazu eine **Prüfregel** in die Welt-Pipeline (unten), damit künftige Lager nicht wieder auf Quests landen.

## 1. Quests mit Kampf, Beute oder Kampfort

Abstände in Weltfeldern (Chebyshev-nah gerechnet als Luftlinie). „heute“ = nächster heutiger Gegnerplatz der Art.

| Quest (Datei) | Gegner / Ort | Problem nach Lagerplan | Lösung |
|---|---|---|---|
| **Die gesperrte Straße** (`die_gesperrte_strasse`, Einsteiger) | Bandit (Stufe 1), Pergament 35 %; Lichtung im Kreuzwald 6546\|6586 | Kein Kampfort. Nächstes Banditenlager Räuberhütte (Nr. 4) 77 F, Dolchbande 108 F, heute 42 F. Text sagt „Lichtung östlich des Weges“. | **Räuberhütte auf die Lichtung 6546\|6586 setzen** (8 Banditen). Dolchbande bleibt. Pergament ist so ohne Suche zu bekommen. |
| **Der stille Rain** (`osthof_der_stille_rain`) | Mooshocker ×3, Moosrain 6578\|6411 (Kampfort) | Kampfort bleibt. Waldlager Nord (Nr. 10, Späher St 18 und Schläger St 22) liegt 44 F daneben, Straßensperre (Nr. 19) 83 F. Texte: „Die Mooshocker bleiben am Moosrain“. | Waldlager Nord nach 6531\|6318, Straßensperre nach 6597\|6512. **Moosrain bleibt dauerhaft Übungsplatz** (Text der Quest). |
| **Waldsäbel** (`nordwald_waldsaebel`, Förster Hartwig) | Holz Waldgott 6350\|6442, Erz 6370\|6440 | **Eberbruch 4 F** vom Baum, Steinkreis 29 F vom Erz; Wildschweine St 18 bei Stufe-1-Quest. | Eberbruch nach 6295\|6430 (60 F weg), Steinkreis siehe unten. |
| **Das Wappen mit dem Turm** (`nordwald_das_wappen_mit_dem_turm`) | Waldgolem (St 15), Steintafel 30 %; Feste 6328\|6366 | Kein Kampfort. Steinkreis (Nr. 22) 107 F weg, Steinhain 450 F, heute 78 F. Imkerlichtung (Nr. 8, Bienen) 15 F neben der Feste. | **Steinkreis (6 Golems) auf die Feste 6328\|6366 setzen** (löst zugleich die Nähe zu Waldmark, Hartwig und Hilde Krug, 32–37 F). Imkerlichtung nach 6310\|6407 schieben. |
| **Fallobst** (`obstwiesen_fallobst`) | Banditen-Späher ×5, Karrenbrief vom 5. Späher; Kampfort 6285\|6575 | Kampfort bleibt, Brief bleibt an die Quest gebunden (die Zählung „erlegen“ gilt für jeden Späher, auch aus einem Lager). Aber Hasenwiese (Nr. 6, Bienenschwarm) 22 F und Suhle am Schilf (Nr. 12, Eber St 18) 45 F im Kampfgelände, Moosgarten 9 F an den Spuren. | Hasenwiese nach 6384\|6545, Suhle nach 6389\|6581, Moosgarten nach 6583\|6743. |
| **Schwarze Federn** (`rabenmoor_schwarze_federn`) | Rabenpriester-Novizen ×3 (nur Quest), Aschenwerth 6242\|6734 | Quest-Gegner nicht im Plan, bleibt. Irrlichtmoor (Nr. 14, Irrlicht und Moorleiche) 21 F am Kampfort und 15–24 F an acht Questschritten (Spiralsteine, Abstieg); Krötentümpel (Nr. 13) 9 F am Quest-Dorf Rabenmoor; Rabenturm 23 F. | Irrlichtmoor nach 6336\|6788, Krötentümpel nach 6371\|6772, Rabenturm nach 6393\|6581. Moorleichen (St 16) dürfen nicht auf der Insel stehen. |
| **Saat und Krähen** (`heckenhof_saat_und_kraehen`) | Krähenschwarm ×3, 6479\|6820 | Kampfort bleibt. Salzsee West (Nr. 106, Reiher St 50) 78 F, Wilde Küste (Nr. 160, Krabbe St 34) 62 F; Hirtin-Schaf (Berta) 36 F. | Salzsee West nach 6575\|6854, Wilde Küste nach 6381\|6853. |
| **Drei Wildschweine** (`pechtann_drei_wildschweine`) | Wildschwein ×3, 6280\|6175 | Kampfort bleibt. Heiderevier Süd (Nr. 24, Heidewolf St 32) 41 F; Deserteursposten Ost (Nr. 152, St 42–44) 30 F am Jägerlager. | Heiderevier Süd nach 6209\|6246, Deserteursposten nach 6448\|6165 (greift sonst Anfänger an). |
| **Mettes Schafe**, **Der Weg**, **Fahnenflucht** (`heidrast_mettes_schafe`, `grauwacht_der_weg`, `grauwacht_fahnenflucht`) | Heidewolf ×5 (6535\|5850), Rudelführer (6650\|5840), Tjark (6640\|6113) | Kampforte bleiben, Heiderevier West liegt 198 F weg. Heiderevier Nord (Nr. 25) 76 F an Tjarks Platz. Fuchsbau (Nr. 11) 11–14 F an den Dornen-Schritten von „Der Weg“. | Heiderevier Nord nach 6583\|6032, Fuchsbau nach 6747\|6406. |
| **Ende des Grases** (`glutsande_ende_des_grases`) | Karawanenräuber ×3, 7114\|6852 | Kampfort bleibt. Sandsteinhain Nord (Nr. 138) 53 F, Schlickbank (Nr. 144) 99 F und 13 F an Glutbrunn, 26 F an Selma Dornfeld. | Sandsteinhain Nord nach 7093\|6752, Schlickbank nach 7070\|6945. |
| **Salz und Feuer** (`glutsande_salz_und_feuer`) | Glutskorpion ×5, 7330\|6646 | Kampfort bleibt. Staubebene (Nr. 146, Steppenwolf St 46) 77 F, Skorpiongrube Nord (Nr. 127) 98 F. | Staubebene nach 7257\|6714; Skorpiongrube passt (gleiche Art), nur Abstand halten. |
| **Die Südstraße** (`kueste_die_suedstrasse`) | Wegelagerer (Knüppel, Schleuder) ×4, 6432\|6950 | Kampfort bleibt. Dschungelruine (Nr. 40) 83 F, zugleich 21 F am Graupelz-Kampfort. | Dschungelruine nach 6318\|6866. |
| **Der Graupelz** (`erlengrund_der_graupelz`) | Graupelz, 6342\|6970 | Dschungelruine 21 F (Waldgolem und Blattgehörn neben dem Boss). | siehe oben. |
| **Was das Wrack verschweigt**, **Lichter im Nebel** (Kielmund) | Strandräuber (Säbel, Armbrust), 6280\|7262 | Kampfort bleibt. Lurchbucht (Nr. 39, Lurch St 38) 74 F und 19–21 F an zwei Lichtern; Felsschlund (Nr. 44) 72 F; Hirschhain (Nr. 66) 79 F. | Lurchbucht nach 6384\|7228, Felsschlund nach 6288\|7162, Hirschhain nach 6333\|7176 (jeweils ~25–90 F weiter). |
| **Das Leuchtfeuer** (`kueste_das_leuchtfeuer`) | Herstellen und Objekte, Leuchtfeuer 6176\|7034 | Mangrovenschlamm (Nr. 38, Lurch St 38) 14–29 F an Linse, Feuer, Öl und neben Wiebke Strand. | Mangrovenschlamm nach 6241\|7057. |
| **Über den Pass** (`hochlande_ueber_den_pass`) | Bergtroll ×2, Hochpass 6946\|5624 | Kampfort bleibt. Golemhalde (Nr. 61, Splittergolem und Bergtroll) 159 F: sinnvoll, Trolle „stehen bis an die Passwacht“. | nichts zu tun. |
| **Hüter der Hochlande** (`hochlande_hueter_der_hochlande`) | Sturmschwinge 7028\|5549, Frostwitwe 6950\|5633 | Golemhalde 56 F am Horst. | Golemhalde nach 7021\|5449. |
| **Käse für die Passwacht** (`hochlande_kaese_fuer_die_passwacht`) | Gatter und Melken 7193\|6020 | Adlerhorst (Nr. 154, Klippenadler St 56 und Greife) 20 F an Gatter und Sennerin Afra. | Adlerhorst nach 7177\|6080. |
| **Die Karawanenstraße** (`ockerlande_die_karawanenstrasse`) | Ockerhyäne ×3, 6972\|7226 | Kampfort bleibt, Hyänenhöhle (Nr. 108) 108 F. | nichts zu tun. |
| **Das grüne Licht** (`ostufer_das_gruene_licht`) | Turmwächter, Grünlicht (Räume), Tür 6840\|6519 | Eberlichtung (Nr. 150, Eber St 14–18) 26 F an der Tür. | Eberlichtung nach 6867\|6555. |
| Räume und Höhlen: Rotes Banner, Rabengrund, Grab des Hauptmanns, Versandeter Tempel, Wrackkapitän, Grumhold, Ankerholm | x > 9.500 | Kein Bezug zur Oberwelt. | nichts zu tun. |
| Alle Sammel-, Fang-, Kräuter- und Herstellungs-Quests | Standorte von Holz, Erz, Kräutern, Lichtern, Fischen | Unabhängig von Gegnerplätzen. Nur Lagernähe (siehe Verschiebungen). | nichts zu tun. |

Aufgaben (Quest-Dateien mit `aufgabe: true`: D3, Mettes Schafe/Gräber, F4, Steinhag): Gegner hat nur „Mettes Schafe“ (Heidewölfe, Kampfort, siehe oben). „Drei Wildschweine“ ist ein Pechtann-Paket-Auftrag mit Kampfort.

## 2. Alle Lager mit Verschiebungsbedarf (40 von 162)

Regel der Prüfung (Skript in `quelle/pruefen_lager.py`): ein Lager ist **zu nah**, wenn es
– weniger als 60 F von einer Ortsmitte (Dorf, Stadt) liegt,
– weniger als 40 F von einer Questfigur oder einem Questschritt-Ort steht,
– weniger als 100 F von einem Quest-Kampfort mit **anderer** Gegnerart liegt.
Der Vorschlag ist der nächste begehbare Punkt, der die Abstände einhält (70 F zu Orten, 55 F zu Figuren, 45 F zu Questorten, 100 F zu Kampforten, 35 F zu anderen Lagern, freier 7×7-Bereich). **Welt prüft das Gelände**, die Zahl hinter dem Pfeil ist die Verschiebung.

| Nr | Lager | jetzt x\|y | Grund | Vorschlag x\|y (Weg) |
|---:|---|---|---|---|
| 2 | Moosgarten | 6559\|6701 | Gisbert Ast; Spuren der Quest Fallobst | 6583\|6743 (48) |
| 3 | Teichufer | 6458\|6713 | Weidenhain; Othmar, Agnes, Lambert, Tebbe; Mühle, Wegstein, Hecht | 6512\|6649 (84) |
| 5 | Dolchbande | 6599\|6680 | Gisbert Ast | 6613\|6668 (18) |
| 6 | Hasenwiese | 6301\|6560 | Gesa Brandt; Späher-Kampfort; Brief | 6384\|6545 (84) |
| 8 | Imkerlichtung | 6320\|6379 | Steintafeln Feste | 6310\|6407 (30) |
| 9 | **Eberbruch** | 6354\|6440 | Hartwig, Ulf; **Waldgott-Baum 4 F** | 6295\|6430 (60) |
| 10 | Waldlager Nord | 6561\|6370 | Moosrain-Kampfort | 6531\|6318 (60) |
| 11 | Fuchsbau | 6700\|6379 | Dornen „Der Weg“ | 6747\|6406 (54) |
| 12 | Suhle am Schilf | 6316\|6608 | Gesa Brandt; Späher-Kampfort | 6389\|6581 (78) |
| 13 | Krötentümpel | 6329\|6699 | Rabenmoor; Bertold, Harm, Joost; Novizen-Kampfort | 6371\|6772 (84) |
| 14 | Irrlichtmoor | 6249\|6715 | Ebbo; Aschenwerth-Schritte; Novizen-Kampfort | 6336\|6788 (114) |
| 15 | Rabenturm | 6351\|6654 | Rabenmoor; Lauschen im Moor | 6393\|6581 (84) |
| 18 | Furtwache | 6715\|6565 | Graufurt; Alma Furtner | 6665\|6625 (78) |
| 19 | Straßensperre | 6624\|6480 | Moosrain-Kampfort | 6597\|6512 (42) |
| 21 | Steinhain | 6700\|6620 | Graufurt (Stadtrand) | 6696\|6644 (24) |
| 22 | **Steinkreis** | 6399\|6446 | Waldmark; Hartwig, Hilde Krug; Erz, Eichen | **6328\|6366 (Feste, Quest A2)** |
| 24 | Heiderevier Süd | 6248\|6200 | Pechtann-Kampfort | 6209\|6246 (60) |
| 25 | Heiderevier Nord | 6598\|6050 | Tjark-Kampfort | 6583\|6032 (24) |
| 38 | Mangrovenschlamm | 6200\|7050 | Wiebke Strand; Leuchtfeuer | 6241\|7057 (42) |
| 39 | Lurchbucht | 6339\|7306 | Wrack-Kampfort; Lichter | 6384\|7228 (90) |
| 40 | Dschungelruine | 6349\|6951 | Graupelz, Südstraße; Spuren | 6318\|6866 (90) |
| 44 | Felsschlund | 6228\|7212 | Möwenbucht; Wrack-Kampfort | 6288\|7162 (78) |
| 45 | Widderweide West | 7000\|5949 | Steinhag (Stadtrand) | 7012\|5963 (18) |
| 61 | Golemhalde | 7037\|5494 | Sturmschwinge-Horst | 7021\|5449 (48) |
| 63 | Runenfeld | 7351\|5701 | Der Einsiedler | 7372\|5713 (24) |
| 66 | Hirschhain | 6329\|7200 | Wrack-Kampfort | 6333\|7176 (24) |
| 106 | Salzsee West | 6551\|6850 | Schaf Berta; Krähen-Kampfort | 6575\|6854 (24) |
| 127 | Skorpiongrube Nord | 7420\|6686 | Skorpion-Kampfort (gleiche Art, nur Abstand) | 7425\|6683 (6) |
| 135 | Geisterquelle | 7520\|7210 | Tonbrenn | 7538\|7195 (24) |
| 138 | Sandsteinhain Nord | 7120\|6799 | Karawanenräuber-Kampfort | 7093\|6752 (54) |
| 140 | Räuberfestung Süd | 7309\|7684 | Schneerast | 7295\|7645 (42) |
| 144 | Schlickbank | 7148\|6945 | Glutbrunn; Selma Dornfeld; Kanal | 7070\|6945 (78) |
| 146 | Staubebene | 7272\|6696 | Skorpion-Kampfort | 7257\|6714 (24) |
| 150 | Eberlichtung | 6839\|6545 | Tür am Turm (Ostufer) | 6867\|6555 (30) |
| 152 | Deserteursposten Ost | 6430\|6165 | Jägerlager Pechtann | 6448\|6165 (18) |
| 154 | Adlerhorst | 7177\|6032 | Afra, Gretl; Käse-Gatter | 7177\|6080 (48) |
| 160 | Wilde Küste | 6420\|6839 | Krähen-Kampfort; Spur | 6381\|6853 (42) |

(Die Lager 2, 3, 5, 8, 9 usw. sind teils mit mehreren Gründen aufgeführt. Wo die Verschiebung nur 6–30 Felder beträgt, ist sie eine Feinjustierung.)

Weitere **knappe** Fälle (Abstand 60–100 F zu Kampfort, kein Anlass): Krötentümpel/Lurchbucht/Felsschlund (Wrack), Skorpiongrube Nord. Sie stehen oben nur der Vollständigkeit halber.

## 3. Lager, die der Plan wegen der Quests noch braucht

**A. Quest-Lager** (bleiben als Kampforte, stehen **nicht** in den 162 und sollten in `tabelle.md` als eigene Gruppe „Questlager“ geführt werden; Gegnerzahl je Platz 3–7, zusammen etwa 70–90 Gegner. Bei der Obergrenze von 1.200–1.400 Gegnern bitte mitrechnen: 1.344 + ~80 = ~1.420.)

| Questlager | Ort x\|y | Gegner | Quelle |
|---|---|---|---|
| Moosrain (Übungsplatz) | 6578\|6411 | Mooshocker | Stiller Rain |
| Späherplatz Fallobst | 6285\|6575 | Banditen-Späher | Fallobst |
| Krähenfeld Heckenhof | 6479\|6820 | Krähenschwarm | Saat und Krähen |
| Westwald Pechtann | 6280\|6175 | Wildschwein | Drei Wildschweine |
| Rabenpriester-Insel | 6242\|6734 | Novizen | Schwarze Federn |
| Heide um Heidrast | 6535\|5850 | Heidewolf | Mettes Schafe |
| Rudelplatz | 6650\|5840 | Rudelführer | Der Weg |
| Tjarks Platz | 6640\|6113 | Tjark | Fahnenflucht |
| Waldsenke Erlengrund | 6342\|6970 | Graupelz | Der Graupelz |
| Südstraße | 6432\|6950 | Wegelagerer | Südstraße |
| Wrack am Strand | 6280\|7262 | Strandräuber | Wrack, Lichter im Nebel |
| Karawanenkanal | 7114\|6852 | Karawanenräuber | Ende des Grases |
| Salzpfannen | 7330\|6646 | Glutskorpion | Salz und Feuer |
| Hyänenwagen | 6972\|7226 | Ockerhyäne | Karawanenstraße |
| Hochpass | 6946\|5624 | Bergtroll | Über den Pass |
| Horst und Höhlenmund | 7028\|5549 · 6950\|5633 | Sturmschwinge · Frostwitwe | Hüter der Hochlande |

**B. Zwei Lager, die der Plan dort platziert, wo eine Quest sie braucht** (kein neues Lager, nur Standort):

1. Räuberhütte (Nr. 4) → Lichtung im Kreuzwald 6546\|6586.
2. Steinkreis (Nr. 22) → Feste im Nordwald 6328\|6366.

**C. Optional** (nicht nötig): Wer will, dass „Der Weg“ und „Fahnenflucht“ auch ohne Kampfort Lager-Gegner sehen, gibt Heiderevier Nord eine zweite Heidewolf-Gruppe. Empfehlung: nein.

## 4. Jagdaufträge

Die Tafeln würfeln Aufträge aus `WELTKAMPF` (Lagern der Welt), Fenster Stufe des Helden −15 bis +5, bevorzugt nahe der Tafel (Gewicht 1/(1+Abstand/300)²). Mit dem Plan:

| Heldenlevel | Weidenhain | Grauwacht | Glutbrunn |
|---|---|---|---|
| 1 | 4 Arten, nächstes Lager 23 F | 4, 862 F | 4, 435 F |
| 20 | 16 Arten, 23 F | 16, 353 F | 16, 435 F |
| 40 | 14 Arten, 154 F | 14, 214 F | 14, 356 F |
| 60 | 15 Arten, 154 F | 15, 214 F | 15, 139 F |
| 80 | 11 Arten, 184 F | 11, 385 F | 11, 13 F |
| 100 | 5 Arten, 287 F | 5, 348 F | 5, 165 F |

Keine Tafel läuft leer. Für Systeme zwei **Prüfpunkte** (kein Fehler des Lagerplans):

1. **Stufen-Maßstab:** Der Plan führt Stufen als `planStufe` (z. B. Bergtroll 58, Hochlandwidder 52). `jagd.ts` rechnet mit der angezeigten, errechneten Stufe (v2: Bergtroll 114, Drakling 111, Eisgolem 131, Frostwolf 111, Tundraelch 112). Bei einem Heldenlevel von höchstens 100 und dem Fenster bis +5 tauchen diese fünf Arten **nie** als Jagdauftrag auf. Zu klären: gilt das Fenster für `planStufe`?
2. **Neue Arten:** Die 13 neuen Gegner (Splittergnom, Splittergolem, Runenbrecher u. a.) haben noch keinen MONSTER-Eintrag; sie können erst mit ihm Jagdziel werden. Bei der Reihenfolge „zuerst Splitterstadt“ sind sie zunächst ausgenommen.
3. **Nachwachsen:** Mit weniger Lagern verschwinden Aufträge im Fenster früher. Bei schnellem Nachwachsen (Systeme) ist das unkritisch; die Auftragsmenge (`MonsterDef.jagd`) sollte höchstens so groß sein wie die kleinste Lagergröße der Art (6).

## 5. Prüfregel für die Pipeline (Vorschlag an Welt)

`werkzeug/welt/lager_pruefen.mjs`, Pflicht vor jeder Änderung der Lagerliste:

- Abstand zu Ortsmitte ≥ 60 F, zu Questfigur ≥ 40 F, zu Questort ≥ 40 F, zu fremdem Kampfort ≥ 100 F, zu Wegstein ≥ 20 F.
- Jedes Lager mit Quest-Beute (Pergament, Steintafel) liegt ≤ 40 F vom Questort der Beute.
- Kein Lager mit Gegnern, die stärker als das Gebiet der nächsten Quest sind, im Umkreis von 80 F um eine Questfigur mit Stufe < 20.
- Anfänger-Spawn (Waldmark) bis erstes Lager ≤ 200 F.

## 6. Offene Entscheidungen für den Nutzer

1. Verschiebungen (Abschnitt 2) und die zwei Quest-Standorte freigeben: **ja (Empfehlung)**.
2. Zählen Questlager (~80 Gegner) zur Obergrenze 1.400 oder zusätzlich? **Zusätzlich (Empfehlung):** die Obergrenze ist eine Last-Grenze für die Welt, die Quest-Gegner standen schon vorher dort.
3. Anfänger sollen Mooshocker auch außerhalb des Moosrains sehen? Empfehlung: ja, Mooslichtung/Moosgarten genügen.
