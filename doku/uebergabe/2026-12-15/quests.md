# Übergabe Quests → Server & Systeme (15.12.2026)

## Aufbau
- **Quests:** `realtime/shared/quest*.ts`, eine Datei je Block: `quest01–03`, `quest_a*` bis `quest_i*`, `quest_s*` (Süden), `quest_kielmund`, `quest_steinhag`, `quest_ockerlande`, `quest_pechtann`, `quest_waffen`, `quest_jagd`, `quest_ankerholm` (Einsteiger) und `quest_lichtergrotte`. Feste Stellen stehen in `quest_*_orte.ts`.
- **Register:** `quests.ts` (`QUESTS`). Neue Quests kommen dort hinein, alte bleiben gelistet, sonst gehen die Stände verloren.
- **Empfohlene Reihenfolge:** `quest_reihenfolge.ts` (`EMPFOHLEN`). `test/reihenfolge.test.mjs` verlangt, dass jede Quest darin steht.
- **Umbau 09.12.:** `quest_umbau.ts` (`UMBAU_ALT`) hält die alten Schrittlisten der acht Zusammenlegungen fest. Nie ändern, `test/questumbau.test.mjs` prüft dagegen.
- **Entwürfe:** `quest_entwuerfe.ts` (`ENTWUERFE`, nicht im Spiel). Entwürfe, für die noch Bausteine fehlen, liegen als `.ts.txt` in `doku/quests/entwuerfe/`.
- **Bausteinlisten** je Block: `doku/quests/*-bausteine.md`. Bericht der Prüfung: `doku/quests/questpruefung.html`.
- **Englisch:** `shared/sprache/en/q*.json`. Der deutsche Satz ist der Schlüssel. Ändert sich der deutsche Satz, auch den Schlüssel nachziehen. Prüfen mit `node test/sprache.test.mjs`.

## Regeln
- **Motor:** `questbau.ts` und `server/src/questmotor.ts`. Eine Quest beschreibt nur Daten: `schritte` (Ereignisse antwort/objekt/erlegen/sammeln/herstellen/…), `figuren`, `dialoge` (reden mit Bedingung `wenn`, optionen mit `folge`), `objekte`, `sperren`, `schalter`, `belohnung`, `punkte`.
- **Höchstens 16 Schritte**, und der Stand passt in 24 Zeichen (etwa 5 Zähler). Figuren-IDs gelten weltweit und müssen eindeutig sein.
- **Gespeicherte Stände hängen an der Position der Schritte (Bits).** In einer Quest, die live ist, nie Schritte umsortieren, löschen oder einen Zähler dazunehmen oder wegnehmen.
  - Umbauen geht nur über `nimmtAuf`: B behält seine alten Schritte vorn, die Schritte von A kommen hinten dran, `{ alt: "(abgabe)", neu }` setzt die alte Abgabe. Dazu `belohnungAlt`.
  - `aufgabe` und `aufgabeSeit` machen eine Quest zur Aufgabe ohne Questpunkte; wer sie vorher fertig hatte, behält den Punkt.
  - `einsteiger` heißt: zählt nirgends als Quest (Ankerholm).
- **Abbauen, fällen, schmieden** an Queststellen: über `sperren`, sonst kann man es ohne Quest. Gibt eine Figur etwas, dann immer mit `nichtsZuGeben`.
- **Ton:** Figuren duzen den Spieler, eigene Stimme je Figur (steht als Kommentar über den Dialogen). Keine Begriffe aus anderen Spielen. Namen und Lore nach `doku/KANON.md`, ab jetzt `lore-riftmere-v2.md`. Es heißt „Riftmere“, nicht mehr „Splitterlande“. Weitere feste Begriffe: Magierkrieg, die Wacht (Wachtmann = Mann der Wacht, Wachmann = Stadtwache), der Wachende, Himmelsriss vor etwa 30 Jahren. Orte mit Artikel („in der Waldmark“, „im Osthof“).
- **Doppelte Namen meiden:** vor einem neuen Namen in `shared/` und `KANON.md` suchen.

## Tests
- Vorher: `cd realtime && node build.mjs`.
- Schnelle Tests: `questbau`, `questumbau`, `quest-umrechnung`, `reihenfolge`, `sprache`.
- Welttests je Block (`test/<block>-welt.test.mjs`) laufen über `test/questwelt.mjs` (`starte`, `starkerHeld`, `standNach`). Gesammelt: `node test/parallel.mjs <namen>`, für alle Quest-Tests etwa 12 Minuten.

## Stolperfallen
- **Neue Voraussetzungen** brechen fremde Welttests. Die Helden dort brauchen die Quest als `fertig`, z. B. „Sehnen“ für die Waffen-Quests oder „Mühle“ für die Taverne.
- **Stände in Tests:** Stände, die mit `standNach` gebaut sind, müssen bei Zusammenlegungen auch den A-Teil setzen (tod-welt bei G3).
- **`laeden.ts`** (Integration) hängt an Quest-Kennungen (Imme, Alma, Steinhag nach H1) und an Händlernamen. Umbenennungen dort mitmelden.
- **Erzeugte Dateien** (`echtzeit/`, `weltzonen.ts`) vor jedem Commit zurücksetzen. Fork-Worktrees starten nicht immer auf dem eigenen Zweig.
- **Welt verschiebt Figuren:** Danach Ortsangaben in Texten prüfen, z. B. „links vom Tor“.

## Offen
- **„Drei Wildschweine“ (Pechtann)** soll ab Etappe 1 (15.12.) ein Jagdauftrag werden. Das ist noch nicht umgesetzt.
- **Aufgaben** sind nicht wiederholbar, das bräuchte eine Migration. Für das Questbuch fehlt noch der Abschnitt „Aufgaben“ (#312, Oberfläche).
- **#305:** Ein voller Rucksack zeigt `nichtsZuGeben` statt einer Meldung. Liegt bei Systeme.
- **„Flinke Finger“** (Gaunerei, `doku/quests/entwuerfe/flinke_finger.ts.txt`) wartet auf die Bausteine von Big Update (claude/gaunerei). Danach kommen die Folgeaufgaben je Region und Meisterin Lene Nimmer in Graufurt.
- **Etappe 2 „Was die Lichter wissen“** (Entwurf) braucht die Ereignisse grotte_betreten und grotte_erfolg. Der Lohn des Ratsherrn ist offen (#243). Der Entwurf der Ockermutter wartet auf Gegner und Bau.
- **Dorf in der Westmark** (Welt, etwa 6292|6525): Name, Bewohner und Aufgaben fehlen, ein Auftrag dafür steht noch aus.
- **„Der stille Rain“** sollte laut Prüfung gekürzt werden. Bewusst nicht gemacht, weil es eine eigene Umrechnung bräuchte.
