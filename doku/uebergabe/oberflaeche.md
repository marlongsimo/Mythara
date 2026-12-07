# Übergabe Rolle Oberfläche (Stand 07.12.2026, abends)

Vorgänger-Sitzung: session_01TxcDgB4mevNoCcMXvpgjvs. Lies zuerst `CLAUDE.md`, `doku/STAND.md`, `doku/KANON.md`, `doku/konzepte/hud.md`.

## 0. Wichtigste Regeln des Nutzers
- **„Nichts einfach so ändern, immer Vorschau zeigen und gemeinsam ausarbeiten.“** Jede sichtbare Änderung braucht Screenshots (Handy + PC) und das Okay des Nutzers, bevor committet wird. Ein von der Leitstelle weitergegebenes, ausdrückliches Okay des Nutzers zählt.
- Bis zur Freigabe die Änderung parken: `git stash push -m "… (wartet auf Freigabe)" -- <pfade>`. Sonst meckert der Stop-Hook über offene Änderungen.
- Das Spiel läuft auf dem Handy **nur quer**. Nirgends seitlich scrollen.
- Antworten an den Nutzer kurz halten, auf Deutsch.
- Der Leitstelle nur Ergebnisse oder Probleme melden (Token sparen). Wünsche, die die Leitstelle weitergibt, gehen vor.

## 1. Werkzeuge und Abläufe

### Bauen und Tests
```
cd realtime && pkill -f server/dist/server.js; node build.mjs
npx tsc --noEmit -p .
node test/<name>.test.mjs        # z. B. laden-ui, bank-ui, wache-ui, bestenliste-ui, splitternetz
```
- Nach dem Bauen die erzeugten Dateien zurücksetzen, nicht committen: `git checkout -- echtzeit realtime/shared/weltzonen.ts`.
- Vor dem Push die UI-Tests des berührten Bereichs laufen lassen (`realtime/test/*-ui.test.mjs`).

### Vorschau-Ablauf (Screenshots für den Nutzer)
Die Hilfsskripte liegen in `doku/uebergabe/oberflaeche-werkzeuge/`.
- **Spiel-Vorschau** `ruck-test.mjs`: nach `realtime/test/_x.tmp.mjs` kopieren (`_x.tmp` nicht committen) und anpassen.
  - Umgebung: `DPR`, `VIEW`, `NAME`, dazu Server-Variablen wie `JAGD=an` oder `SPLITTERNETZ=an`.
  - Im Skript anpassen: `STELLE` (Startort) und `HELD[...].inventar` (merker, ladungen, rucksack).
  - Supabase ist darin nachgebildet; `sb_secret_test` ist nur ein Testwert.
  - Für Etappe 1: `realtime/shared/etappe1.ts` vorübergehend auf `ETAPPE1_AN = true` setzen und danach zurücksetzen.
- **Statische Seiten** (Startseite, Wiki, Bestenliste):
  - Server starten: `node srv.mjs /home/user/Mythara /home/user/Mythara/realtime/client/startseite.html`. Er liefert auf :8899.
  - Screenshots machen: `node seo2.cjs <ausgabeordner>`. Es entstehen Handy- und PC-Bilder.
  - Smooth-Scroll vorher ausschalten (`reducedMotion: "reduce"` bzw. `scrollBehavior = "auto"`).
- `vorschau-seite.mjs` macht Screenshots einer Seite in vier Größen (handy, klein, pc, hoch).
- **Icons**: SVG → PNG mit `svg2png.cjs` (160×160) bzw. `svg2.cjs` (143×160 für die Leiste). Danach nach webp.
  - Gemalte Leisten-Icons liegen in `img/echtzeit/leiste/*.webp`, Kartensymbole in `img/karte/symbole/`.
- Screenshots für den Nutzer mit `SendUserFile` schicken. Bilder, die nur du ansiehst, mit deviceScaleFactor 1.

### Lighthouse
- Lighthouse 12 lokal installieren: `npm i lighthouse@12` in einem Hilfsordner.
- Aufruf: `CHROME_PATH=/opt/pw-browsers/chromium npx lighthouse http://localhost:8899/ --chrome-flags="--headless --no-sandbox" --only-categories=performance,accessibility,seo --output=json`.
- Stand Startseite: SEO 100, Barrierefreiheit 100, Performance 87–91 (schwankt).

### Wache (Admin-Seite, nicht verlinkt)
- Datei `realtime/client/wache-9gv41g35qkwx.html`. `build.mjs` kopiert sie nach `echtzeit/`.
- Reiter: Meldungen, Statistik, Bildzeiten und Ruckler-Anteil je Ort (Migration 060).
- Reiter Filmszenen: Szenen von Figuren unter `/schau/<id>` (noindex), Liste in `schau/szenen.json`.
- Tests: `wache-ui`, `wache-statistik-ui`, `wache-bildzeit-ui`.

### Startseite / SEO
- Datei `realtime/client/startseite.html`, Bilder in `img/landing/`.
- Aufbau: Hero-Video, Gründe, Galerie, Welt, Gemeinschaft (Top 3 aus `rpg_bestenliste`), Countdown, FAQ.
- JSON-LD: `@graph` mit VideoGame und FAQPage. Die FAQPage muss dieselben Fragen haben wie die sichtbare FAQ.
- supabase-js wird erst geladen, wenn die Top-3-Liste ins Bild kommt (IntersectionObserver).
- Die Zahlen auf der Seite müssen zum Spiel passen: 8 Berufe, 6 Kampffertigkeiten, 63 Quests, 82 Gegner, 13 Bosse, 52 Gebiete.
- Wiki: Quellen in `realtime/wiki/`.
  - `vorlagen.mjs`: Vorlagen inkl. `levelguide`, Ausrüstungsvergleich und Ortsseiten.
  - `orte.json` und `levelguides.json` kommen von Systeme.
  - Test: `wiki-bauen`.
- Bestenliste: `realtime/client/bestenliste.html`, Test `bestenliste-ui`.

### Download-UI
- `realtime/client/download.html`: das Ladefenster erscheint nur beim Erst-Download.
- Tests: `download-willkommen-ui`, `download-sw`.

### Splitternetz-UI (Etappe 1)
- `client/src/splitternetz.ts`: `steinIstFrei`, `freieSteine`, `steinSymbole`, `steinAntippen`, `steinMarkeDa`, `steinSchluessel`.
- Anschluss an das Spiel:
  - `welt.ts` mit `steinBinden`.
  - `rahmen.ts` mit `wegsteinMenue`.
  - `spielwelt.ts`: `motor.ausbauDa = (m) => steinMarkeDa(m) ?? markeDa(m, stufenAn)` und `ausbauNeu()`, wenn sich etwas ändert.
- Kartensymbole: `splitterstein.webp` (offiziell von Figuren, **nicht überschreiben**) und `splitterstein_gebunden.webp`.
- Server-Schalter: `SPLITTERNETZ=an`.

### Filmmodus und Admin-Welt (#212, 07.12.)
- Datei `client/src/filmmodus.ts`, aufgerufen mit `filmmodusStart()` in `welt3d/spielwelt.ts`. Kamera und Rechte kommen von Systeme (`welt3d/film.ts`, `window.RIFT_FILM`); der Server gibt nur Admin-Konten frei (Ereignis `ez-film` mit `erlaubt:true`, `ez-film-erlaubt`).
- Menü (F8 oder Rand-Knopf links): Oberfläche aus (`body.film`), freie Kamera, Start/Ziel, Dauer, Fahrt, Kreis, Zeitlupe, Namensschilder, Gegner (Statisten), Ausrüstung (nur Ansicht), Teleport (nur Welt-ID „admin“, Liste per `RIFT_FILM.ziele()`, Sprung per `teleport(id)`). Menü einklappbar („–“); der Rand-Knopf holt die Oberfläche zurück (nach 3 s unsichtbar, Stelle bleibt antippbar).
- Weltenwahl: `hud.ts` `WELTEN` mit „Riftmere Admin“ (nur sichtbar nach `ez-film-erlaubt`, „aktuell“ aus `ez-welt-id`).
- Live: Filmmodus + Menü bis Gegner/Ausrüstung (703462c0b). Teleport: Zweig `claude/hotfix-admin-teleport-menue` (b105980f8, auf Systemes 979220991) liegt bei Integration. Weltenwahl-Eintrag 5d56144e6 als `claude/hotfix-weltenwahl`.
- Spielstand der Admin-Welt: `client/src/adminmenue.ts` (eigenes Modul, hängt sich ins Filmmenü ein, nur Welt-ID „admin“, gegen `window.RIFT_ADMIN` von Systeme: Voreinstellungen, Skill/Level, Splitter, Gegenstand, Quests). Zweig `claude/admin-spielstand-menue` (fa0c419d46, auf Systemes `claude/admin-spielstand`), geht über `ausgabe/naechste`, braucht Migration 061. Merker nicht eingebaut (keine ID-Liste von Systeme).
- Stolperfalle Vorschau: nach `node build.mjs` NICHT sofort `git checkout -- echtzeit` ausführen, bevor der Test fertig ist (sonst läuft er gegen den alten Stand); `film.test.mjs` braucht vorher den Bau.
- Vorschau-Trick: im Spiel-Preview `ez-film-erlaubt`/`ez-welt-id` selbst auslösen und `RIFT_FILM.ziele/teleport` ersetzen; echte Admin-Prüfung nur live.
- Nicht gesehen (nur live mit Admin-Konto prüfbar): Statisten erscheinen, Ausrüstungswechsel am Helden, echter Teleport.
- Auf `claude/oberflaeche` liegt ein alter Stash „Filmmenü: Teleport #212“ (gleicher Stand wie der Hotfix-Zweig), kann verworfen werden (`git stash drop` blockt der Klassifizierer; liegen lassen ist harmlos).

### Weitere eigene Module
- `client/src/jagd.ts`: Jagd-Tab in der Leiste, Banner, Jagdmeisterin-Dialog über `shared/quest_jagd.ts`.
- `client/src/sammelbuch.ts`: Sammelbuch, hinter dem Schalter `SAMMELBUCH_AN` in `anschluss.ts`.
- `client/src/ladensymbole.ts`: Läden und Banken auf Weltkarte und Minikarte.
- Questbuch: Filter und Sortierung werden in localStorage gemerkt (`ez_quest_filter`, `ez_quest_sort`).

## 2. Offene Aufgaben und Issues
- **Weidenhain-Linde**: Frage an den Nutzer, ob dort ein Splitterstein-Modell stehen soll. Noch keine Antwort; Welt braucht dann die Position.
- **Spezialangriff-Knopf** (`.spezial` in `rahmen.ts`): Systeme (claude/systeme 9bde5eeeb, Etappe 2) bittet um Anschluss: Klick sendet `ez-spezial` `{an}`, Anzeige über `ez-spezialstand` `{energie, markiert, kann}`. Wartet auf die Reihenfolge der Leitstelle ("danach erstmal nichts Neues"); Vorschau für den Nutzer nötig.
- **R2-Videos der Startseite**: Systeme plant, die Landing-Videos auf R2 zu legen. Umstellen erst, wenn Integration den Upload bestätigt und der Nutzer zugestimmt hat. Bisher unverändert.
- **Ortsseiten im Wiki**: Die Zahl der Läden weicht leicht von der Zählung von Systeme ab (andere Zuordnung). Gemeldet, nicht gelöst.
- **`claude/diagnose-link`** darf NICHT live gehen; die Leitstelle braucht den Link nicht mehr.
- Offene Issues `rolle:ui` (Stand 07.12.):

  | Issue | Inhalt |
  |---|---|
  | #237 | Geladene Waffen „(s)“ in Stufenfarbe, Splitter violett |
  | #225 | Wiki unter /wiki |
  | #212 | Filmmodus für Admins (Menü, Teleport, Admin-Welt gebaut; wartet auf Live-Prüfung durch den Nutzer) |
  | #194 | Kartenzeichen der Todeshaufen und „Alles nehmen“ |
  | #125 | Wahlfenster am Boss-Eingang |
  | #117 | Bank: Ziehen und Platzhalter |
  | #110 | Einstellung Grafik |
  | #107, #101, #98, #79 | Anzeigen |
  | #94 | Überarbeitungs-Liste |
  | #71 | Handelsfenster |
  | #70 | HUD überarbeiten |

  Viele davon sind teilweise erledigt; vor Beginn im Issue nachlesen, was noch fehlt.

## 3. Zeitpläne und Erinnerungen
Keine laufenden Zeitpläne oder Erinnerungen in dieser Sitzung.

## 4. Eigenheiten und Stolperfallen
- `sleep` im Vordergrund ist gesperrt. Auf Hintergrund-Aufgaben warten oder die Ausgabedatei lesen.
- `git stash drop` blockt der Klassifizierer. Ein alter, harmloser Stash „Bestenliste-Schalter Kontoeinstellungen“ bleibt liegen. Den Bestenliste-Schalter wollte der Nutzer nicht.
- Offizielle Bilder anderer Rollen nie überschreiben. Abwandlungen als eigene Datei anlegen; einmal ist `splitterstein.webp` versehentlich überschrieben worden.
- Ladensymbole je Region nach den Grenzen der Region filtern, nicht nach der Region-ID von WELTKAMPF: die passt nicht zum Index.
- In Vorschauen verdecken Bäume oft die 3D-Modelle. Dann mit einem Unit-Test prüfen und dem Nutzer die Modellbilder zeigen.
- Commits auf Deutsch, mit den Co-Authored-By- und Claude-Session-Zeilen aus dem System-Hinweis.
- Für Etappe 1 die Zweige von den Integrationszweigen abzweigen (`claude/etappe1-inhalt`), sonst von `feature/realtime-engine`.

## 5. Zweige und wichtige Commits (alle gepusht)

| Zweig | Commit | Inhalt |
|---|---|---|
| claude/startseite-seo2 | cd4c424a5f | SEO 2: FAQ mit 10 Fragen, interne Links, Logo als h1-Text. Freigegeben, geht mit dem Wiki-Umbau live |
| claude/startseite-faq | 637ca3089 | FAQ, JSON-LD, Ladezeit. Live |
| claude/landingpage | ccf6275d8 | neue Startseite mit Video |
| claude/bestenliste | 58adc7e85 | Bestenliste-Seite |
| claude/riftmere-name | 7ab4a5825 | „Mythara“ → Riftmere |
| claude/wiki-levelguide-vorlage | 182d39437 | Levelguide-Vorlage |
| claude/wiki-werte | e1d30dc94, c0f260014 | Kampfwerte, Aggro, Ausrüstungsvergleich, Ortsseiten |
| claude/wache-bildzeit | 77bd5b3e8, e35fb30fb | Bildzeiten, Ruckler je Ort |
| claude/download-ui | 76ed66a7d | Ladefenster nur beim Erst-Download |
| claude/karte-laeden | 2457ca98b | Läden/Banken auf den Karten |
| claude/questbuch-sortierung | 5d64bd6c3 | Filter und Sortierung im Questbuch |
| claude/etappe1-jagd | 94214eb68, 52f14494f | Jagd-UI, Jagdmeisterin |
| claude/sammelbuch-knopf | 383975fd2, 911e249be, 32888d493 | Knöpfe unter der Minikarte, Sammelbuch |
| claude/etappe1-splitternetz | 1e42170cf9, 6d102fdbfc | Splitternetz-UI, Modellwechsel je Spieler |
| claude/oberflaeche | 8090a4fb4, de2705e0d, 5d56144e6, 703462c0b | Filmmodus, Menü einklappbar, Weltenwahl Admin, Gegner/Ausrüstung |
| claude/hotfix-admin-teleport-menue | b105980f8 | Teleport-Bereich im Filmmenü |
| claude/admin-spielstand-menue | fa0c419d46 | Spielstand-Bereich der Admin-Welt (Menü) |
| claude/diagnose-link | c7575bbe8 | **nicht live stellen** |

Sitzungs-IDs:

| Rolle | Sitzung |
|---|---|
| Leitstelle | session_01TxcDgDBfCJUBmFcgn7wFuD |
| Integration | session_01TxcDgE19T8YxoXVtM1YLbF |
| Systeme | session_01TxcDgD1WWMr3RapebrCS9c (neu) |
| Welt | session_01TxcDgCGDXB5iarBWHVLHjr |
| Konzept | session_01TxcDgE1pPWKZD7XQMv1y1A |
