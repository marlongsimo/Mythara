# Lagerscheine: Stapel tragen, ohne sie zu benutzen (Einschätzung)

*Konzept-Chat, 30.11.2026. Wunsch des Nutzers: eine eigene Riftmere-Fassung von „Banknotes“, um Sachen gestapelt zu transportieren, ohne sie benutzen zu können. **Regeln vom Nutzer entschieden (30.11.), siehe unten.***

## Idee
Ein **Lagerschein** steht für eine Menge eines Gegenstands, z. B. „Lagerschein: 40 × Eisenerz“.
- Er belegt **ein Rucksackfach** und stapelt beliebig.
- Man kann ihn **nicht benutzen**: nicht anlegen, nicht essen, nicht verarbeiten, nicht als Questabgabe.
- Man kann ihn **tragen, handeln, verkaufen** (Vorschlag), auf den Boden legen und in die Bank geben.
- **Zurückverwandeln** in echte Gegenstände geht an der **Bank** (und an der Lichtkiste, siehe unten).
- Name-Vorschlag **„Lagerschein“**. („Frachtbrief“ und „Karrenbrief“ gibt es schon als Questgegenstände.)

Warum es sich lohnt: Der Rucksack hat **24 Fächer**, und **Erze, Stämme und Essen stapeln nicht**. Große Mengen aus der Lichtkiste oder aus dem Handel passen sonst nicht.

## Entschieden (Nutzer, 30.11.)
- **Name: Lagerschein.**
- **Aussehen:** Im Rucksack bleibt das **Bild des Gegenstands** sichtbar, aber das Fach signalisiert deutlich „Schein“: **anderer Hintergrund** (z. B. pergamentfarben) und ein kleines Papier-Zeichen, dazu die Zahl.
- **Stapeln:** Auch Dinge, die sonst nicht stapeln (Erze, Stämme, Essen), stapeln als Lagerschein in **einem Fach**.
- **Verkaufen:** ganz normal an Händler, die die Ware führen (Kanon-Regel), zum gleichen Preis je Stück. Große Mengen lassen sich so sinnvoll verkaufen.
- **Boden:** Scheine dürfen **in einem Rutsch** auf den Boden gelegt werden (allgemeine Boden-Regeln). Das macht auch das Ablegen aus dem Rucksack einfacher.
- **Einlösen:** an **jedem Bankschalter**, an **jeder Bankkiste** und beim **Bankmitarbeiter**.
  - Bedienung wie „benutzen auf“: Lagerschein antippen, dann Bankschalter, Bankkiste oder Bankmitarbeiter antippen.
  - Es öffnet sich ein Fenster **„Wie viele umwandeln?“**.
  - Beispiel: 50 Scheine, „10“ gewählt → **10 echte Gegenstände** in 10 Rucksackfächer, **40 bleiben** als Lagerschein.
  - **Zu wenig Platz:** Wer 10 wählt, aber nur 2 freie Fächer hat, bekommt **2 umgewandelt**, der Rest bleibt Schein (kurze Meldung dazu).
  - Natürlich geht weiter auch: Scheine direkt einzahlen (die Bank löst sie dabei auf) und „als Lagerschein abheben“.

## Wie es sich einbauen lässt (Stand `ausgabe/naechste`)

- Ein Rucksackfach ist heute `{ g, n, d }`. `d` (Daten je Exemplar) gibt es schon, z. B. für geladene Waffen, und gestapelt wird nur bei gleichen Daten.
  **Der Lagerschein ist also nur ein Merker in den Daten:** `{ g: "erz_eisen", n: 40, d: { schein: true } }`. Ein neues Gegenstandssystem braucht es nicht.
- Gespeichert wird das Inventar als freies JSON: **keine Supabase-Migration**.
- Verbrauch, Questabgaben und Zählen laufen schon über **wenige zentrale Funktionen** in `server/src/inventar.ts` (`anzahlVon`, `abgeben`, `besitzt` …). Dort müssen Scheine ausgenommen werden; das ist die wichtigste Stelle.

| Rolle | Aufgabe | Aufwand |
|---|---|---|
| Systeme | Merker `schein` in den Daten; Stapeln ohne Obergrenze; Scheine von Anlegen, Essen, Handwerk, Questabgabe ausnehmen (zentral in inventar.ts); Bank: „als Lagerschein abheben“ und Scheine beim Einzahlen auflösen; Tod-Regel: Schein zählt mit dem Gesamtwert (passt schon zur Regel „Stapel kumulieren“) | **mittel** (der heikle Teil: keine Stelle vergessen, an der Gegenstände verbraucht werden) |
| Oberfläche | Rucksack: Schein-Fach mit anderem Hintergrund, Gegenstandsbild, Papier-Zeichen und Zahl; Bank-Schalter „als Lagerschein abheben“; „benutzen auf“ Bankschalter/Bankkiste/Bankmitarbeiter mit Mengenfenster; Tooltip „Lagerschein – an der Bank einlösen“ | klein bis mittel |
| Figuren | ein Symbol (Papier mit Siegel) über dem Gegenstandsbild | sehr klein |
| Bugs/Tests | Tests: Schein lässt sich nicht verbrauchen, Handel, Boden, Tod, Bank hin und zurück | klein bis mittel |

**Gesamt: mittel.** Kein neues Datenbankfeld, keine neue Figur. Das Risiko liegt nur darin, alle Stellen zu erwischen, an denen Gegenstände verbraucht werden.

## Lichtkiste (Nutzer 30.11.)
- Das Belohnungsfenster der Lichtkiste gibt große Mengen **als Lagerscheine** aus.
- Zusätzlich gibt es die Wahl **„Alles in die Bank“**: Die Beute geht direkt in die Bank, ohne den Rucksack. (Die Bank-Einzahlung gibt es auf dem Server schon als eigene Funktion.)

## Offen
- nichts Grundsätzliches; Hintergrundfarbe und Zeichen legt die Oberfläche mit dem Nutzer fest.
