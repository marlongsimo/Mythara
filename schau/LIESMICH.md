# Schau-Szenen (Figuren & 3D)

Acht Szenen zum Filmen, gebaut auf dem echten 3D-Motor des Spiels (`realtime/client/src/welt3d/motor.ts`) mit echten Modellen, Bewegungen, Licht und Einblendungen.
Weltdaten und Modelle kommen aus dem Repo (`echtzeit/welt3d/`, `img/`), es gibt keine Kopien. Ohne Netz zum Spielserver, ohne Konto und ohne Spielerdaten.

## Starten

Im Repo-Wurzelordner:

```
npx serve .
```

Danach im Browser `http://localhost:3000/schau/<name>` öffnen, z. B. `http://localhost:3000/schau/holz?auto=1&format=hoch`. `serve` leitet `…/holz.html` auf `…/holz` um, deshalb die Adresse am besten ohne `.html` und mit den Parametern direkt dahinter angeben.

- **Von Hand:** Start drücken. Die Kamera bleibt frei: ziehen = drehen, Rechtsklick oder Umschalt + ziehen = verschieben, Rad = zoomen, R = Kamera zurück. Esc holt die Bedienung zurück.
- **Aufnahme:** `?auto=1` startet ohne Bedienung, sobald alles geladen ist, und zeigt eine feste Kamerafahrt.
  - `&format=quer` gibt 16:9 (Fenster z. B. 1920×1080), `&format=hoch` gibt 9:16 (z. B. 1080×1920). Die Bühne füllt das Fenster im gewählten Seitenverhältnis.
  - Nach der Dauer steht `window.SZENE_FERTIG = true`, dazu einmal `console.log("SZENE_FERTIG")`. Die Szene läuft danach weiter, die Aufnahme kann also mit etwas Nachlauf enden.
  - Der Ladeschirm steht vor dem Start. Erst aufnehmen, wenn die Startkarte verschwunden ist, also ab `window.__b.laeuft === true`.

## Szenen

| Datei | Dauer (`?auto=1`) | Inhalt |
|---|---|---|
| `fern.html` | 20 s | Fernkämpferin in Sturmfeder-Rüstung schießt mit dem Seelenbogen auf die Zielscheibe der Waldmark (Pfeilflug, Treffer). |
| `holz.html` | 20 s | Held in Waldläufer-Rüstung fällt eine Eibe: Schläge, Kernschlag, XP-Anzeige, Banner „Holzfällerei Stufe 30“, die Eibe wird zum Stumpf. |
| `schmiede.html` | 29 s | Schwarzeisen bei Lehmfurt abbauen, in der Schmiede (ohne Dach) an der Esse schmelzen und am Amboss einen Eiddolch schmieden. |
| `grumhold.html` | 30 s | Held in Löwenwacht mit Eidzweihänder gegen Grumhold in der Trollhalle: Ansagefelder, Ausweichen, Grumhold fällt. |
| `rabe.html` | 30 s | Magierin im Frostschleier mit Sternenszepter gegen den Obersten Rabenpriester: Zauberkugeln, Rundumschlag, Splitterbecken, er fällt. |
| `pet.html` | 25 s | Held geht eine Runde über den Waldmark-Markt, das Pet Steinbert läuft hinterher. |
| `markt.html` | 25 s | Spieler am Markt mit Sprechblasen; zwei handeln Schwarzeisenbarren gegen Splitter im echten Handelsfenster. |
| `montur.html` | 19 s | Held in Löwenwacht mit Eidschwert und Sternenschild: Schritte, drei Hiebe, Schild hoch (vorher Mann/Frau und Helm wählbar). |

## Bauen

`node schau/quelle/bauen.mjs` (im Repo-Wurzelordner, braucht `realtime/node_modules`). Das Skript schreibt `schau/*.html` und `schau/js/`. Die Quellen liegen in `schau/quelle/`:

- `kern.ts`: Bühne, freie Kamera, Aufnahme-Modus
- `kampf.ts`: Treffer, Balken, Geschosse, Ansagen
- je Szene eine `.ts`-Datei

Die Szenen nutzen den Spielcode nur. Geändert wird er nicht.
