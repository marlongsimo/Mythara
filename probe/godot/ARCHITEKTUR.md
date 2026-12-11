# Godot-Fassung – Architektur (verbindlich)

Stand: 11.12.2026 · Lead: Godot (Zweig `claude/godot-probe`) · Helfer: **Godot-Netz** (`claude/godot-netz`), **Godot-HUD** (`claude/godot-hud`).
Ziel bis So 13.12.: spielbar mit Server, Anmeldung, Konto löschen, ohne Debug-HUD – zur Prüfung bei Apple.

Grundsatz: **eine Datenquelle, feste Signale, jede Datei hat genau einen Besitzer.** Wer eine fremde Datei braucht, bittet den Besitzer (Nachricht an den Lead) oder ändert sie nur minimal und sagt es im Commit.

## 1. Ordner

```
probe/godot/
  project.godot, export_presets.cfg      Lead
  main.tscn                              Lead   (Szenenbaum siehe 3.)
  autoload/                              Autoloads (siehe 2.)
    Spielzustand.gd   Lead+Netz          einzige Datenquelle (Lesen: alle, Schreiben: nur Netz.gd und Lead)
    Netz.gd           Netz               Verbindung, Anmeldung, Nachrichten, Schreiben in Spielzustand
    Konto.gd          Netz               Supabase-Anmeldung, Registrierung, Abmelden, Konto löschen
    Einstellungen.gd  Lead               user://-Einstellungen (Dächer, Debug-HUD, Lautstärke …)
  netz/                                  Netz   (Protokoll, Paketlesen, Stand-/Delta-Entpacken, Eingabe-Senden)
  welt/                                  Lead   (Chunk-Manager welt.gd, Gelände gelaende.gd, Szene szene.gd, Stil modern.gd,
                                                 Weltfiguren-Verwalter figuren/…)
  figuren/                               Lead   (Spieler-, NPC-, Gegner-Figuren, Animationen, Modelle laden: Figur.gd, FigurenFabrik.gd)
  hud/                                   HUD    (Szenen und Skripte der Oberfläche; liest nur Spielzustand, sendet nur über Signale)
  skripte/                               ALT, wird nach welt/ figuren/ aufgelöst (siehe 6.)
  haus/, export/, bauen_*.py, daten/, modelle/   Lead (Werkzeuge und erzeugte Daten, nicht von Hand ändern)
```

Dateinamen deutsch, wie im Rest des Projekts. Keine Datei in zwei Ordnern.

## 2. Autoloads und Signale (Namen sind fest)

**Spielzustand.gd** hält ausschließlich Daten, keine Logik außer Zugriffen. Felder (alle als Variablen, jede Änderung löst das genannte Signal aus):

| Feld | Inhalt | Signal bei Änderung |
|---|---|---|
| `verbindung` | `"getrennt" \| "verbindet" \| "angemeldet" \| "im_spiel"` | `verbindung_geaendert(neu)` |
| `konto` | `{id, email}` oder `null` | `konto_geaendert()` |
| `held` | eigene Figur: `{id, name, pos: Vector2 (Felder), blick, lp, lp_max, ep, level, aussehen: Dictionary, anim}` | `held_geaendert()` |
| `spieler` | `Dictionary id -> {name, pos, blick, aussehen, anim, lp}` (andere Spieler) | `spieler_geaendert(id)` / `spieler_entfernt(id)` |
| `gegner` | `Dictionary id -> {art, pos, blick, lp, lp_max, ziel_id, anim}` | `gegner_geaendert(id)` / `gegner_entfernt(id)` |
| `npcs` | `Dictionary id -> {art, name, pos, blick, anim}` | `npc_geaendert(id)` / `npc_entfernt(id)` |
| `inventar` | `Array` von `{id, anzahl, platz}` plus `ausgeruestet` | `inventar_geaendert()` |
| `chat` | `Array` der letzten 100 Zeilen `{von, text, zeit, kanal}` | `chat_neu(zeile)` |
| `kampf` | `{ziel_id, aktiv, ereignisse: Array}` | `kampf_ereignis(e)` |
| `meldung` | letzte Systemmeldung `{text, art}` | `meldung_neu(m)` |

Positionen sind **Felder der Weltkoordinaten minus 6400** (lokal, Waldmark-Ursprung = 0). Ein Feld = ein Meter. Höhe (y) wird nie übertragen, sie berechnet die Welt (`gelaende_obj.steh_hoehe`).

**Netz.gd** (nur Netz schreibt in Spielzustand) bietet nach außen diese Funktionen – das ist die **einzige** Schnittstelle der Oberfläche und der Welt zum Server:
`anmelden(email, passwort)`, `registrieren(email, passwort)`, `abmelden()`, `konto_loeschen()`, `held_waehlen(id)`, `held_erstellen(daten)`, `beitreten()`,
`gehe_zu(pos)`, `angreifen(ziel_id)`, `chat_senden(text)`, `inventar_nutzen(platz)`, `inventar_ablegen(platz)`.
Intern: WebSocket zur Welt-Verbindung (`realtime/server/src/index.ts`, Rahmen `K`/`K!` siehe `kanal.ts`, Takt und Protokollnummer `PROTOKOLL`/`TICK` in `realtime/shared/config.ts`, Delta-Packung `shared/zdelta.ts`). Anmeldung gegen Supabase mit dem **Publishable Key** aus `realtime/client/src/verbindung` (nie ein Secret im Projekt).

**Konto.gd**: `registrieren`, `anmelden`, `abmelden`, `konto_loeschen` (Pflicht bei Apple), liefert Zugangstoken an Netz; Links zu Datenschutz/Impressum öffnet das HUD (`OS.shell_open`).

**Einstellungen.gd**: `debug_hud` (Schalter, im Prüf-Build aus), `daecher_aus`, `lautstaerke`, `sprache`. Speichert in `user://einstellungen.cfg`.

Regeln:
1. Die Oberfläche (`hud/`) und die Welt (`welt/`, `figuren/`) **schreiben nie** in `Spielzustand`; sie rufen `Netz.*` auf.
2. Signale werden nur von `Spielzustand` ausgelöst. Wer lauscht: HUD und Welt. Neue Signale nur nach Absprache mit dem Lead.
3. Netz-Nachrichten werden im Netz-Thread/Takt zu Zustandsänderungen; die Welt interpoliert (Figuren laufen zwischen zwei Ständen weich).

## 3. Szenenbaum (`start.tscn` → `main.tscn`)

Start (`start.tscn`, `start.gd`, Lead): zeigt `hud/anmeldung.tscn`; bei `verbindung=="angemeldet"` → `hud/figurenwahl.tscn`; bei `"im_spiel"` wechselt es zu `main.tscn` (Welt + `hud/hud.tscn` in einem CanvasLayer); bei `"getrennt"` zurück zur Anmeldung. Startargument `offline` (oder Knopf „Offline-Test (Debug)“, nur mit `Einstellungen.debug_hud`) startet die Welt ohne Server. Weitere Felder in `Spielzustand`: `helden` (Figurenwahl) mit Signal `helden_geaendert`, `held.ep_von/ep_bis`; Kampfereignis `{ziel_id, art: schaden|heilung|verfehlt|kritisch, wert}`; Meldungen mit `art=="fehler"` zeigt die Anmeldung als Text. Figuren-Knoten heißen `Held`, `Gegner_<id>`, `Spieler_<id>`, `Npc_<id>` (Überkopf-Anzeige sucht sie so).

### Szenenbaum von `main.tscn`

```
Main (Node, main.gd – nur Start, Verdrahtung, Kamera-Wahl)
├─ Welt (Node3D, welt/welt.gd)            Chunk-Manager, Gelände, Gebäude, Objekte (wie heute)
│   ├─ chunk_<x>_<z> …                    erzeugt/entfernt der Manager
│   └─ Figuren (Node3D, figuren/figuren.gd)
│        ├─ Held (Figur.gd)               folgt Spielzustand.held
│        ├─ Spieler_<id> …                 je Eintrag in Spielzustand.spieler
│        ├─ Gegner_<id> …                  je Eintrag in Spielzustand.gegner (im Offline-/Probe-Modus: aus gegner.json, wie heute)
│        └─ Npc_<id> …                     je Eintrag in Spielzustand.npcs
├─ Kamera (Kamera.gd)                     Lead
├─ Licht/Umgebung (modern.gd)             Lead
└─ HUD (CanvasLayer, hud/hud.tscn)        HUD  – eigene Szene, Kind-Szenen je Fenster (Menü, Inventar, Chat, Lebensleiste, Anmeldung …)
```

Anmeldebildschirm und Figurenwahl sind **eigene Szenen** (`hud/anmeldung.tscn`, `hud/figurenwahl.tscn`) vor `main.tscn`; erst nach `verbindung == "im_spiel"` wird die Welt gezeigt.

## 4. Wie Figuren entstehen und sich bewegen

- **Figuren-Fabrik** (`figuren/FigurenFabrik.gd`, Lead): `erzeuge(art: String, aussehen: Dictionary) -> Figur` (Modell, Größe, Animationsnamen aus `daten/welt/gegner.json` bzw. FIG-Tabelle). Zerstören: `figur.queue_free()`.
- **Figuren-Verwalter** (`figuren/figuren.gd`, Lead) lauscht auf `spieler_geaendert/entfernt`, `gegner_*`, `npc_*`, `held_geaendert`: legt Figuren an, setzt Ziel-Position/Blick, ruft `figur.gehe_zu(pos)` bzw. `figur.anim_setzen(name)`. Bewegung **interpoliert** zwischen Ständen (Tempo aus Spielzustand-Differenz), y aus `Welt.steh_hoehe`.
- **Netz** liefert nur Daten (Position, Blick, Animation, LP …). Netz kennt keine Szenen, Figuren oder Modelle.
- **Streaming**: Figuren außerhalb der geladenen Chunks werden weder erzeugt noch gezeichnet (Verwalter prüft `Welt.chunk_geladen(pos)`).
- **Offline-/Probe-Modus** (ohne Server, nur Test): lokale Wanderer erlaubt (siehe 4a Punkt 4): `Netz` ist nicht verbunden; `figuren.gd` füllt `Spielzustand.gegner/npcs` aus den Weltdaten (Gegnerplätze, Wanderer). So bleibt die Probe testbar.

## 4a. Takt und Bewegung (verbindlich, Wunsch des Nutzers)

Quelle: `realtime/shared/feld.ts`, `shared/config.ts` (`SPIEL_TICK`, `TICK`, `PROTOKOLL`), `shared/zdelta.ts`, Server `realtime/server/src/index.ts`. Netz baut die Logik **nach dem heutigen Client** nach.

1. **Spieltakt 0,5 s** (`FELD_TICK`): Der Server rechnet in Spiel-Ticks. Gehen = **1 Feld je Tick** (2 Felder/s), Sprint = 2 Felder je Tick; Bewegung von Feldmitte zu Feldmitte in 8 Richtungen, ein schräger Schritt zählt wie ein gerader, keine Ecken schneiden; Feld = `floor(x)`, Mitte = Feld + 0,5; Abstand = Chebyshev; Nahkampf nur von N/O/S/W-Nachbarfeld.
2. **Serverautoritativ.** Der Server entscheidet Position, Treffer, Schaden, Beute. Der Client schickt nur Absichten (`Netz.gehe_zu`, `angreifen` …). Keine eigene Vorhersage, die dem Server widerspricht; weicht der Stand ab, gewinnt der Server.
3. **Darstellung gleitet zwischen den Ticks.** Der Server liefert Stände (Tick-genau, Zustände nach `ZUSTAND_JE`/Delta-Packung). Die Figur wird zwischen dem **vorletzten und letzten** Stand interpoliert, mit einem **Darstellungs-Puffer** von etwa 1 Tick (0,5 s): angezeigt wird immer die Lage von „jetzt minus Puffer“. Kommen Stände zu spät, wird kurz extrapoliert, dann gehalten – nie springen. Der Puffer ist ein Wert in `Einstellungen`/`Netz` (Standard 0,5 s), kein Wert in der Welt.
4. **Bewegung kommt NUR aus Netz bzw. Spielzustand.** Welt (`welt/`) und Figuren (`figuren/`) bewegen **nichts selbst**: kein eigenes Wandern von NPCs oder Gegnern, kein eigenes Laufen des Helden. Sobald `Spielzustand.verbindung == "im_spiel"` sind die heutigen lokalen Wanderer (NPC-Wanderer der Waldmark, Gegner-Streifen aus `gegner.json`) **abgeschaltet**; Gegner, NPCs, Spieler kommen ausschließlich vom Server. Der Offline-Modus (ohne Server, nur für Tests) behält sie.
5. **Gehraster = Server-Raster.** Quelle ist dieselbe wie beim Server: das Chunk-Feld `geh` der Weltdaten (`shared/welt/raster.ts`: `.` frei, `~` Wasser, alles andere gesperrt), gebacken von `realtime/werkzeug/welt/drei.mjs`. Godot liest es als `daten/welt/geh.bild`. **Im Spiel mit Server darf das Raster keine eigenen Zusätze haben.** Die Zusätze der Probe (Kollisionskörper der Objekte, Palisaden-Nachsperre in `haus/sperren.py`, freigegebene Felder entfernter Bäume) gelten **nur im Offline-Modus**: ab `Spielzustand.verbindung == "im_spiel"` nimmt die Welt `daten/welt/geh_server.bild` (reine Weltdaten, ohne Zusätze). Der Lead erzeugt beide Bilder (`bauen_welt.py`). Zustände, die der Server dynamisch sperrt (etwa ein geschlossenes Tor, `WeltRaster.sperren`), liefert der Server in seinen Nachrichten; Netz setzt sie im Spielzustand, die Welt sperrt dann das Feld.
6. **Höhe** ist reine Darstellung (Gelände, Steg): Der Server kennt kein y; die Welt rechnet es (`gelaende_obj.steh_hoehe`).

## 5. Wie das HUD liest

- Jedes HUD-Fenster ist eine eigene Szene mit eigenem Skript; es verbindet sich in `_ready()` mit den Signalen von `Spielzustand` und zeichnet nur daraus. **Keine** Verbindung zu Netz-Interna.
- Aktionen: nur über `Netz.*` (siehe 2.) und `Einstellungen.*`.
- Texte deutsch + englisch (siehe `doku/sprache/LIESMICH.md`); Schrift Cinzel/Inter aus `schrift/`, Theme `hud/theme.tres` (aus dem heutigen Menü-Look).
- **Debug-HUD** (FPS, Draw Calls, Chunks, Speicher) nur bei `Einstellungen.debug_hud`; im Prüf-Build aus. Die Oberfläche muss ohne es vollständig sein.
- Touch-Bedienung zuerst (iPhone): Tippen = hinlaufen, Antippen von Gegner/NPC = Ziel, große Schaltflächen (Mindestmaß 56 px), Safe-Area beachten.

## 6. Wer fasst was an

| Besitzer | Dateien |
|---|---|
| **Lead** | `project.godot`, `export_presets.cfg`, `main.tscn`, `main.gd`, `welt/`, `figuren/`, `autoload/Einstellungen.gd`, alle Werkzeuge (`bauen_*.py`, `haus/`, `export/`), Export und Zusammenführen |
| **Netz** | `autoload/Netz.gd`, `autoload/Konto.gd`, `netz/`, Schreiben in `Spielzustand.gd` (die Feldliste legt der Lead fest, Netz füllt sie) |
| **HUD** | `hud/` (Szenen, Skripte, Theme, Texte), nichts außerhalb |
| **Gemeinsam (Absprache)** | `autoload/Spielzustand.gd` (Lead legt Felder/Signale an, Netz füllt, HUD liest), `ARCHITEKTUR.md` (nur der Lead ändert) |

Migration (Lead, parallel zu den Helfern, bricht nichts): `skripte/main.gd` wird schrittweise in `main.gd` + `welt/` + `figuren/` zerlegt; bis dahin bleibt `skripte/` bestehen und die Helfer arbeiten nur in ihren Ordnern. Pfade in `project.godot` (Autoloads) ändert nur der Lead.

## 7. Zweige und Zusammenführen

- Helfer arbeiten auf ihren Zweigen (`claude/godot-netz`, `claude/godot-hud`), **kleine Commits**, deutsch, was und warum. Kein Push auf `claude/godot-probe`.
- Der Lead führt die Helfer-Zweige **mehrmals täglich** in `claude/godot-probe` zusammen; Helfer ziehen danach `claude/godot-probe` in ihren Zweig (kein Force-Push, kein Löschen fremder Zweige).
- Konflikte in fremden Dateien löst der Besitzer. Erzeugte Dateien (`daten/`, `modelle/`, `haus/*.glb`) nie von Hand ändern.
- TestFlight-Bau nur von `claude/godot-probe` (Leitstelle).

## 8. Apple-Mindestumfang (Sonntag 13.12.)

Anmelden/Registrieren (E-Mail + Passwort, Supabase) · Figur wählen/erstellen · Welt mit Server · Laufen · andere Spieler · NPCs · Gegner · einfacher Kampf · Chat · Inventar · Abmelden · **Konto löschen in der App** · Links zu Datenschutz und Impressum · kein Debug-HUD im Prüf-Build.

Reihenfolge der Meilensteine: (1) Netz: Verbindung + Anmeldung + Held-Position; HUD: Anmeldung, Figurenwahl, Leiste, Chat. (2) Netz: Spieler/NPC/Gegner-Stände; Lead: Figuren-Verwalter. (3) Kampf, Inventar. (4) Konto löschen, Datenschutz/Impressum, Debug-Schalter, Export.
