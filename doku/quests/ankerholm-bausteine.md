# Einsteiger-Insel Ankerholm: Quest „Gestrandet auf Ankerholm“ (#190, Ausgabe 2)

Rolle Quests, 28.11.2026. Grundlage: `doku/konzepte/einsteiger-insel.md`, vom Nutzer abgesegnet.

**Entscheidung des Nutzers (28.11.):** Ankerholm ist nur **wie** eine Quest gebaut und zählt nirgends als Quest. Es gibt keine Questpunkte, es steht nicht im Questbuch und in keinem Quest-Zähler. Die Quest-Datei hat deshalb kein `punkte`. Dafür steht `einsteiger: true` an der QuestDef (Systeme 9eb8098aa): keine Questpunkte, keine Meldungen „Neue Quest“ und „Quest abgeschlossen“, Abschlussfenster „Bereit zum Ablegen“.

- **Datei:** `realtime/shared/quest_ankerholm.ts`, Kennung `ankerholm_gestrandet`
- **Stand (28.11.):** **im Spiel** (A3), hinter dem Schalter `ANKERHOLM.an`. Welt-Test `realtime/test/ankerholm-quest-welt.test.mjs` (Ports 8885/8886, etwa 155 s) spielt die ganze Insel durch.
  - Die Quest hängt am Merker „ankerholm“ (Voraussetzung). Nur neue Figuren bekommen ihn, und nur bei eingeschaltetem Schalter (`shared/ankerholm.ts`, aus bis A3). Alte Helden sehen sie nie.
  - Nach dem Abholen bringt `ankunft` einen zum Heim-Startpunkt der Waldmark (`HEIM` aus `shared/wegstein.ts`, 6448 | 6437.5).
  - Figuren-Kennungen: `telse_brack`, `arvid_thorn`, `merle_haff`, `hauke_morn`.
- **Stellen:** Welts gebaute Insel (`welt/ankerholm_orte.json`, Region „ankerholm“, 12160–12319 | 9600–9727, Feuer 12240 | 9700). Figuren auf Welts Plätzen.
- **Hilfetexte:** `ANKERHOLM_HILFE`, je ein Satz Bedienung pro Abschnitt, am Rechner und am Handy. Die Oberfläche zeigt ihn unter dem Zielpfeil.
- **Zielpfeil:** Jeder Schritt hat `wo` (Stelle oder Figur).

## Ablauf: acht Abschnitte, 15 Schritte (Satzwahl im Abschlussfenster bei Telse)

| Abschnitt | Schritte | Figur |
|---|---|---|
| 1. Gestrandet | Telse am Feuer ansprechen, sie gibt das Trainings-Holzbeil | Kapitänin Telse Brack |
| 2. Ein neuer Mast | 3 Kiefern fällen (`sammeln kiefer`), Stämme zu Telse bringen | Telse |
| 3. Beschläge | bei Arvid Spitzhacke, Hammer und Treibholz holen, 2 Kupfererz abbauen, 1 Kupferbarren schmelzen, Schiffsbeschläge schmieden | Arvid Thorn |
| 4. Proviant | bei Merle Angel und Würmer holen, 2 Bachlinge fangen, 2 braten, Merle kosten lassen | Merle Haff |
| 5. Haukes Lehre | bei Hauke Schwert, Schild, Bogen und Stab leihen; rote Puppe mit Nahkampf, grüne mit Fernkampf, blaue mit Magie treffen | Hauke Morn |
| 6. Die Plünderer | 3 Plünderer, dann der Schwarze Ole | – |
| 7. Die Wahl | Hauke die Übungswaffen zurückgeben (er nimmt sie auch aus der Hand); er beschreibt die drei Wege | Hauke |
| 8. Ablegen | Telse die Beschläge geben, ablegen = **Abschluss der Quest auf der Insel**, im Abschlussfenster **ein Satz zur Wahl**: Weg des Schwertes (Schwert, Schild, Lederpanzer), Weg des Bogens (Bogen, Lederpanzer), Weg des Stabes (Stab, Robe). Telse sagt klar: Die Seeschwalbe bringt dich in die Waldmark, um die Welt zu erkunden. | Telse |

**Lohn:** je 100 XP in Stärke, Defense, Fernkampf, Magie, Holzfällerei, Bergbau, Schmieden, Fischen und Kochen, 50 Splitter, **keine Questpunkte**. Werte nach Wunsch von Integration.

**Ankunft (Nutzer, KANON d484b2d46, #191):** Nach dem Abschluss folgt ein Bildwechsel, dann steht man direkt an einem festen Ankunftspunkt in der Waldmark. Es gibt keinen Steg, keine Begrüßung und keine Erklärung dort. Quest 1 spricht einen an wie heute (Jori kommt gelaufen).

## Die Ausrüstungswahl

Wie im KANON („Belohnung zur Auswahl“): ein ganzer Satz im Abschlussfenster bei Telse, mit Bild, Werten und Rückfrage (`belohnung.wahl` mit `id`, `name` und `mit`, Systeme 7f148022b). Die nicht gewählten Teile gibt es in der Waldmark zu kaufen und als Beute.

## Was andere bauen (laut Konzept)

**Welt:**
- Insel Ankerholm (Stellen siehe `ANKERHOLM`)
- Kiefernhain mit mindestens 3 Kiefern
- 2 Kupferadern
- Ofen und Amboss, Steg mit Fischstelle für Bachlinge, Feuer
- Übungsplatz mit drei Puppen, Bucht der Plünderer
- fester Ankunftspunkt in der Waldmark (kein Steg)

**Figuren:**
- Seeschwalbe (Wrack und geflickt)
- Telse, Arvid, Merle, Hauke (bis dahin vorhandene Modelle: `npc.hafen_frau`, `npc.schmied`, `npc.moewen_fischerin`, `npc.passwaechter`)
- Plünderer, Schwarzer Ole, drei Puppen in Rot, Grün und Blau

**Systeme (geliefert, 7f148022b):**
- Neue Figuren bekommen den Merker „ankerholm“ und starten am Feuer der Insel (Schalter `ANKERHOLM.an`, aus bis A3; Telse bietet die Quest an).
- Übungspuppen `puppe_nah`, `puppe_fern`, `puppe_magie` sind nur mit ihrer Kampfart zu treffen und melden „treffen“.
- Nach dem Abschluss der Quest (Antwort „ablegen“ bei Telse) kommt ein Bildwechsel, dann steht man am Ankunftspunkt der Waldmark.
- Wer stirbt, erwacht am Feuer.
- `nehmen` nimmt auch angelegte Gegenstände (Haukes Übungswaffen in der Hand).

**Integration:**
- Baum `kiefer` mit Ertrag `stamm_kiefer`
- Rezept `schiffsbeschlaege` am Amboss (1 Kupferbarren) und Gegenstand `schiffsbeschlaege` (Questgegenstand)
- Gegner `pluenderer` und `schwarzer_ole` (Mini-Boss mit angezeigtem Rundumschlag)
- Werte und Lohn

**Quests, beim Einschalten:**
- echte Stellen eintragen
- bei Jori (Quest 1) `kommt` erst nach Ankerholm (Phase neu oder fertig)
- Welt-Test schreiben
