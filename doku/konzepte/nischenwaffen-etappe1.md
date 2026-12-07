# Nischenwaffen, Spezialangriffe und zwei neue Bosse in Etappe 1

Eintrag für `doku/KANON.md` (Abschnitt „Nischenwaffen Stufe 40–65“, Ergänzung) – bitte von der Leitstelle übernehmen (KANON liegt auf claude/relaxed-sagan-erl6lf).

## Entscheidung des Nutzers (07.12.2026, über die Projekt-Sitzung)
- Vier Nischenwaffen kommen **schon in Etappe 1** (statt Etappe 3): **Mondsichel** (Sichel, Einhand-Nahkampf 40), **Wüstenwind** (Speer, Nahkampf 50), **Arkanum** (Zauberbuch, Magie 55) und **Eisenwacht-Schildbogen** (Fernkampf 55).
- Dazu das **Spezialangriff-System** (Wirbelwind, Arkan-Siegel, Eisenschuss) und die **zwei neuen Bosse** Sandfürst (Glutsande, lässt Wüstenwind fallen) und Turmmeister (Grüner Turm, oberste Ebene, lässt Arkanum fallen). Mondsichel bleibt ohne Spezialangriff (Passiv).
- Alles gilt nur hinter dem Etappe-1-Schalter je Welt (zuerst nur Admin-Welt). In normalen Welten gibt es bis zum Live-Termin keine Spur davon.
- Die Modelle der Waffen baut der Nutzer, Handy-Fassungen rund 500 Dreiecke (fabrik/assets/waffe.*). Die Bosse baut der Nutzer nach der Beschreibung in `doku/konzepte/boss-beschreibung-sandfuerst-turmmeister.md`.
- Mondsichel (Nutzer 07.12.): Einhandwaffe mit dem normalen Säbel-Hieb (hieb1h), keine eigene Animation; Arm nicht durchgestreckt.
- Animationen (Zauberbuch, Schildbogen, drei Spezialangriffe) baut Figuren; fehlende fallen im Spiel auf Vorhandenes zurück (zauber_stab, bogen).

## Umsetzung (vorläufige Werte, Balancing durch den Nutzer)
| Waffe | Kennung | Werte | Quelle |
|---|---|---|---|
| Mondsichel | `mondsichel` | Nah, 4 Ticks, Reichweite 1, Geschick +34, Stärke +40, **einhändig (Schild möglich), Hieb wie der Säbel**; +25 % Max Hit gegen Untote, Gebein (Knochenwächter, Moorleiche, Knochenfürst) und Raben (Novizen, Moorraben, Federmutter) | Rabenpriester-Akolythen 1 : 250 |
| Wüstenwind | `wuestenwind` | Nah, 4 Ticks, Reichweite 2, Geschick +44, Stärke +48, zweihändig; Wirbelwind: zwei Stöße je 60 % Schaden | Sandfürst 1 : 150 |
| Arkanum | `arkanum` | Magie, 5 Ticks, Reichweite 7, Genauigkeit +22, Stärke +212; Arkan-Siegel: Ziel 8 s −10 % Magie-Abwehr | Turmmeister 1 : 150 |
| Eisenwacht-Schildbogen | `eisenwacht_schildbogen` | Fern, 4 Ticks, Reichweite 6, Angriff +50, Stärke +56; Eisenschuss: 75 % Schaden, trifft er, +Abwehr (alle drei Arten) 15 s in Höhe des verursachten Schadens | Tjark Sölde 1 : 200 |

- Spezialangriff wie im Kanon: 50 % Spezialenergie und eine Ladung, ab Splitterbinden 50 ladbar (geändert von 60). Kein Flächenschaden, keine Betäubung, keine Verlangsamung.
- Sandfürst (Stufe 62, 340 LP, Schläger, schwach gegen Magie): Sandsturm auf angezeigter Fläche, ab 50 % ruft er zwei Karawanenräuber. Ort: Lager der Karawanenräuber (Glutsande, Feld 7209 × 6730). Tod: sicher.
- Turmmeister (Stufe 64, 330 LP, Taktiker, schwach gegen Nahkampf): Schutz wechselt alle 20 s (Magie, Fernkampf, Nahkampf), geladener Zauber lässt sich unterbrechen. Ort: oberste Turmebene (Feld 10962 × 9612). Tod: sicher.
- Der Eisenwacht-Brustpanzer behält seine Kennung `eisenwacht`; der Schildbogen heißt intern `eisenwacht_schildbogen`.

## Regel für Drop-Tabellen (Nutzer, 07.12.2026) – für KANON
- Jede Beute-Tabelle hat **höchstens drei Würfe**: primär, sekundär, tertiär. Keinen vierten.
- Waffen und Teile aus Etappe 1 kommen in einen der drei Würfe (zum Beispiel in den Wurf der seltenen und epischen Teile), nicht als eigener Wurf.
