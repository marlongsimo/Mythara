# Wälle um die großen Orte – Plan (nur Plan, nichts eingebaut)

Stand 09.12. · Rolle Welt · Auftrag des Nutzers (Leitstelle). **In `realtime/welt` ist nichts geändert**; Einbau erst nach dem 14.12. und nach Freigabe mit Vorschau.

![Weltkarte mit Wällen](waelle_weltkarte.png)

## 1. Welche Orte bekommen einen Wall (11 Orte)

Regel: **alle Städte** und **Dörfer ab 10 Häusern im Ortskern**. Weiler, Gehöfte, Moordörfer und kleine Dörfer bleiben offen.

| Ort | Material | Häuser | Umfang | Tore | Abkürzungen | Wall-Ring (x0,y0–x1,y1) |
|---|---|---|---|---|---|---|
| Grauwacht | Steinmauer | 40 | 412 m | 5 | 2 | 6646,5698–6746,5804 |
| Glutbrunn | Sandstein | 9 | 324 m | 6 | 1 | 7110,6920–7212,6980 |
| Kielmund | Steinmauer | 82 | 474 m | 9 | 3 | 6374,7267–6500,7378 |
| Haferstedt | Palisade | 23 | 438 m | 3 | 3 | 6169,6914–6261,7041 |
| Steinhag | Steinmauer | 82 | 508 m | 9 | 3 | 6940,5827–7071,5950 |
| Hügelgrund | Palisade | 12 | 262 m | 3 | 2 | 6140,5753–6202,5822 |
| Rotlehm | Sandstein | 47 | 450 m | 6 | 2 | 6768,7291–6903,7381 |
| Rotbucht | Planken | 15 | 224 m | 2 | 1 | 7818,7364–7876,7418 |
| Waldmark | Palisade | 18 | 242 m | 1 | 2 | 6414,6412–6486,6461 |
| Weidenhain | Palisade | 35 | 398 m | 5 | 2 | 6405,6659–6521,6742 |
| Graufurt | Steinmauer | 6 | 206 m | 4 | 1 | 6664,6516–6712,6571 |

Summe Umfang: **3938 m** (≈ 1969 Mauerstücke zu 2 m).

**Offen bleiben:** Heidrast, Sandquell, Dornhag, Pechtann (alle <10 Häuser im Kern), Lehmfurt (Kern in zwei Teile zerrissen, später von Hand prüfen), Möwenbucht, Erlengrund, Kohlstatt, Tafelrast, Tonbrenn, Schneerast, Rabenmoor (Moor ist schon die Grenze), Osthof (Gehöft), Nordsaum (kein Ort).

### Material je Region
| Material | Orte | Bauteil |
|---|---|---|
| Palisade (Holz) | Waldmark, Weidenhain, Haferstedt, Hügelgrund | vorhanden: Splitterstadt-Palisade, `dorf_palisade_01/02` |
| Steinmauer | Graufurt, Grauwacht, Steinhag, Kielmund | vorhanden: `hofmauer` (dunkelstein/grau), `burg_mauer_*` |
| Sandstein / Lehm | Rotlehm, Glutbrunn | vorhanden: `hofmauer` Variante sandstein/lehm |
| Planken / Treibholz | Rotbucht (Hafenseite) | neu (Figuren) |

Eis-/Steinwall für den Norden: kein Ort dort ist groß genug (Heidrast 8 Häuser) – entfällt vorerst.

## 2. Tore, Wege und Dienste

- Tore sitzen dort, wo ein Weg oder Pfad (Gelände `e`/`k`/`p`/`d` oder Weglinie) den Ring kreuzt. Haupttor 6 m, Nebentor 4 m, **offen** (kein Türflügel, keine Sperre).
- Bäche/Mühlgräben (Weidenhain) bekommen einen **Wasserdurchlass** im Wall; Fels/Wasser am Ring ersetzen den Wall (natürliche Grenze, 0–30 % je Ort).
- Waldmark hat nur **ein** Tor (Süd) – der einzige Weg dorthin; passt zur Zuflucht.
- Alle Bänke/Bankkisten, Laden-Stände, Stationen (Esse, Amboss, Brunnen, Herd …), Wegsteine und Wegweiser im Ort liegen **innen** und bleiben über die Tore ohne Umweg erreichbar. Gemessen: kein Ring schneidet eine Station, einen Laden oder eine Bankkiste. **Zwei Ausnahmen liegen direkt an der Wand und werden beim Feinschliff verschoben:** Wegweiser `glutbrunn_west` (7108|6934, Glutbrunn) und Fährhafen-Händler `troedler_faehrhafen_graufurt` (6708|6516, Graufurt – der Hafen liegt am Fluss, dort bekommt der Wall ein Tor zum Anleger).

### Sammelstellen, die der Ring anfasst (müssen draußen bleiben)
| Ort | Sammelstelle | Lösung |
|---|---|---|
| Glutbrunn | Bäume im Flusstal bei Glutbrunn | Wall zieht ein (Ausbuchtung) oder Ring verkleinert – Stelle liegt draußen am Tor erreichbar |
| Glutbrunn | Bäume am Weg (Ockerlande 1) | Wall zieht ein (Ausbuchtung) oder Ring verkleinert – Stelle liegt draußen am Tor erreichbar |
| Glutbrunn | Senke über Glutbrunn | Wall zieht ein (Ausbuchtung) oder Ring verkleinert – Stelle liegt draußen am Tor erreichbar |
| Haferstedt | Klippenadern am Leuchtturm | Wall zieht ein (Ausbuchtung) oder Ring verkleinert – Stelle liegt draußen am Tor erreichbar |
| Haferstedt | Senke bei Haferstedt | Wall zieht ein (Ausbuchtung) oder Ring verkleinert – Stelle liegt draußen am Tor erreichbar |
| Haferstedt | Schwarzeisen an der Bucht | Wall zieht ein (Ausbuchtung) oder Ring verkleinert – Stelle liegt draußen am Tor erreichbar |
| Hügelgrund | Eichen bei Hügelgrund | Wall zieht ein (Ausbuchtung) oder Ring verkleinert – Stelle liegt draußen am Tor erreichbar |
| Hügelgrund | Kupfersenke bei Hügelgrund | Wall zieht ein (Ausbuchtung) oder Ring verkleinert – Stelle liegt draußen am Tor erreichbar |
| Rotbucht | Adern am Weg (Ockerlande 44) | Wall zieht ein (Ausbuchtung) oder Ring verkleinert – Stelle liegt draußen am Tor erreichbar |
| Weidenhain | Linde im Steinring | Wall zieht ein (Ausbuchtung) oder Ring verkleinert – Stelle liegt draußen am Tor erreichbar |
| Waldmark / Weidenhain | Kräutergärten, Linde, Seelenlicht an der Linde | gehören zum Ort (innen, gewollt); über Tore erreichbar |

### Automatischer Test (`welt-waelle.test.mjs`, später)
1. Gehraster aus Gelände + Wall-Teile (blockiert) bauen.
2. Von jedem Tor Flutfüllung: jede Station, Bankkiste, Laden, Wegstein, jeder Quest-NPC des Ortes ist erreichbar.
3. Von der Wildnis aus ist jedes Tor erreichbar und jede Straße aus `wegenetz.json` kommt durch.
4. Keine Erzader, kein Baum, kein Fangplatz, kein Seelenlicht-Fundort der Liste „draußen“ liegt im Ring; Quest- und Lagerplätze (`questkampforte`, `lager.json`) ebenfalls nicht.
5. Jede Abkürzung: erreichbar von innen und außen, mind. 14 m von einem Tor, auf begehbarem Gelände.
6. Wegsicher-Test (`wegsicher.py`) läuft danach unverändert grün (keine Gegner im Ring).

## 3. Abkürzungen („Trickserei“)

Je Ort 1–3 Stellen, Ring-Mitte-Abstand zu allen Toren ≥ 14 m, nummeriert auf der Karte. Stufe-Vorschlag steigt mit der Region; mit Big Update (session_01TxcDgBVtG42E3LYAXBupss) noch abzustimmen.

| Ort | Stellen | Art | Trickserei-Stufe (Vorschlag) |
|---|---|---|---|
| Grauwacht | 2 | Mauerspalt / Leiter | 35 |
| Glutbrunn | 1 | Einsturzstelle / Leiter | 45 |
| Kielmund | 3 | Abwasserkanal / Leiter am Kai | 25 |
| Haferstedt | 3 | Lücke zwischen den Pfählen | 20 |
| Steinhag | 3 | Mauerspalt / niedrige Stelle | 40 |
| Hügelgrund | 2 | Lücke im Pfahlwerk | 30 |
| Rotlehm | 2 | Mauerspalt (Lehm bröckelt) | 50 |
| Rotbucht | 1 | Seil am Kai | 55 |
| Waldmark | 2 | Lücke zwischen den Pfählen | 5 |
| Weidenhain | 2 | Lücke im Zaun / Hühnerloch | 5 |
| Graufurt | 1 | Abwasserkanal am Fluss | 15 |

So wirkt es: Wer die Stufe hat, geht an der markierten Stelle in 1–2 s durch; sonst bleibt der Weg durch das Tor. Stellen sind nur Auslöser (kleine Fläche), kein Loch im Wall.

## 4. Bauteile
| Teil | Stand | Ziel Dreiecke | Hinweis |
|---|---|---|---|
| Palisade 2 m, Ecke, Tor | vorhanden (Splitterstadt) | ≤ 60 / 80 / 400 | wiederverwenden |
| Steinmauer 2 m, Ecke | `hofmauer` 26–54 Dreiecke, 7 Farben | ≤ 60 | vorhanden |
| Sandstein/Lehm-Mauer | `hofmauer` Farbe sandstein/lehm | ≤ 60 | vorhanden |
| **Torhaus Stein** | fehlt (Figuren) | ≤ 400 | 6 m Durchgang |
| **Torhaus Holz** | Splitterstadt-Tor anpassen | ≤ 300 | 4 m Durchgang |
| **Eckturm Stein** | `burg_eckturm` vorhanden | ≤ 300 | prüfen |
| **Planken-Wall** | fehlt (Figuren) | ≤ 60 | Rotbucht |
| **Wasserdurchlass/Gitter** | fehlt (Figuren) | ≤ 80 | Weidenhain, Kielmund |
| Abkürzungs-Marker (Spalt, Leiter, Kanal) | fehlt (Figuren) | ≤ 100 | schlicht, nur Optik |

Leistung: ein Ring von 450 m = 225 Stücke × 50 Dreiecke ≈ 11 000 Dreiecke je Ort. Alle Stücke eines Materials als **eine Instanzgruppe** (InstancedMesh) je Ort, nur der Ort in Sichtweite geladen; Kollision als **eine Linienkette** je Ring, nicht je Stück.

## 5. Ausschnitte
![Weidenhain](ausschnitt_weidenhain.png)
![Steinhag](ausschnitt_steinhag.png)
![Haferstedt](ausschnitt_haferstedt.png)
![Waldmark](ausschnitt_waldmark.png)

## Offen
- Tore und Ringe sind **rechnerisch** (Gebäude-Umriss + 6 m, Wege/Pfade); Feinplatzierung je Ort vor dem Einbau von Hand mit Vorschau.
- Steinhag/Kielmund haben viele Pflasterflächen – die Zahl der Tore (9) wird beim Feinschliff auf die echten Straßen reduziert.
- Glutbrunn und Rotbucht: Ring muss um Sammelstellen herumgezogen werden.
- Abkürzungs-Stufen mit Big Update abstimmen.

## Nachtrag 09.12. – Abkürzungen für Big Update (`abkuerzungen.json`)
15 Stellen mit id, art (schlupf | kletter | luecke), von/nach (begehbare Felder je 3 m innen/außen), Radius 1,5, Lücke 6 Felder, Stufe (1. Stelle = Ortsstufe, weitere +3 bis +5) und Fußweg ohne Abkürzung (Schritte, Dijkstra auf dem Gehraster mit Wall und offenen Toren). Nur Stellen mit ≥ 40 Schritten Ersparnis, ≥ 45 Felder von Questkampforten.
- **Waldmark: keine Abkürzung** (Tor bleibt das einzige) – ersetzt die zwei Stellen oben.
- **Glutbrunn, Rotbucht: noch keine Stelle** (Ring wird erst um die Sammelstellen gezogen).
- Verworfen: Kielmund Süd (Ende nicht begehbar), Steinhag SW (spart 20), Rotlehm Süd (spart 32).
- Kielmund-Stellen ersetzen Nr. 7 und 8 in Big Updates Liste.
- Gestrichen auf Rückmeldung Big Update: `wall_haferstedt_3` (12–14 Felder an Linse und Feuer von „Das Leuchtfeuer“). Bleiben 14 Stellen; Glutbrunn (Stufe 45) und Rotbucht (Stufe 55) werden nachgeliefert.
