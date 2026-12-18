# netz/ – Godot-Netz (Besitzer: Godot-Netz, Zweig `claude/godot-netz`)

Verbindung, Anmeldung und Spieltakt der Godot-Fassung. Gleiche Nachrichten wie der Web-Client; Server und `realtime/` bleiben unverändert.

| Datei | Inhalt |
|---|---|
| `../autoload/Konto.gd` | Supabase per HTTP (Publishable Key): Anmelden (Benutzername oder E-Mail), Registrieren (wie `anmelden.html`), Sitzung verschlüsselt in `user://sitzung.cfg`, Token auffrischen, Abmelden, Konto löschen (`POST /konto/loeschen` wie `willkommen.html`) |
| `../autoload/Netz.gd` | WebSocket `?welt=1`, Kampfwelt der Region als Kanal (`K`/`K!`), Zustände im Spieltakt → `Spielzustand`, Laufen (`gehe_zu` → `{t:"lauf"}`), Stelle an die Welt (`pos`) |
| `delta_leser.gd` | Änderungen `{t:"zd"}` → voller Zustand (wie `shared/zdelta.ts`, Stufe 1) |
| `gleiten.gd` | Gleiten zwischen zwei Ticks, 1:1 wie `client/src/welt/gleiten.ts` (1,25 Ticks, Lauf-Nachlauf 1,6 Ticks, Sprung ab 6 Feldern) |
| `*.json` (22 erzeugte Dateien, siehe unten) | erzeugt aus `realtime/shared` und `realtime/welt` mit `netz/werkzeug/*.mjs` – **nicht von Hand ändern** |
| `effekte.json`, `einstellungen.json` | von Hand gepflegt (Effekt-Rezepte, nachladbare Einstellwerte) |
| `messung.gd`, `netz_anzeige.gd` | Takt-/Lauf-Messung und Debug-Anzeige (nur bei `Einstellungen.debug_hud`) |

**Für Welt/Figuren:** Jeder Eintrag in `Spielzustand.held/spieler/gegner` hat `pos` (Serverfeld), `von`, `t0`. Gezeigt wird eine Figur bei
`Netz.darstell_pos(eintrag)`, Laufanimation solange `Netz.laeuft(eintrag)`. Der Client sagt nichts voraus; Weg und Stelle rechnet der Server.
Darstellungs-Puffer: `Netz.darstell_puffer` (Start 0,15 s, umschaltbar 0,3/0,5 s, KANON 476; < 0 = wie Web 1,25 Ticks).

**Für das HUD:** `kampf_ereignis(e)` liefert die Ereignisse des Servers unverändert (`a` = hieb, schaden, null, block, heil, tot, erlegt, beute, ep …, `id`, `n`)
plus `pos` (Godot-Felder) und `ich` (eigener Held). Eigener Tod/Aufstehen: `{a: "tod"|"wiederbelebt", ich: true}`; `held.wieder` = Sekunden bis zum Aufstehen.
Chat: `Netz.chat_senden(text)` (öffentlich, in der Nähe), Zeilen `{von, text, zeit, kanal, id}`, Kanal `system` für Meldungen des Servers.
Inventar: `plaetze` = `{id, anzahl, platz (Fach 0–23), name, art}`, `ausgeruestet` = Platz → id; `Netz.inventar_nutzen(fach)` trinkt bzw. legt an,
`inventar_ablegen(fach)` lässt fallen, `inventar_ausziehen(platz)` zieht aus; `Netz.gegenstand(id)` liefert Name, Art, Text.
**Skilling** (holz, berg, kraut, fisch, wurm, licht, pflanze – wie `sammeln3d.ts`): Die Welt wählt den Standplatz (Holz/Bergbau: eines der vier
Nachbarfelder N/O/S/W, frei, dem Helden am nächsten; sonst ≤ 1,8 Felder) und ruft `Netz.sammeln(beruf, id, stand)`; Netz läuft hin und beginnt dort.
`Netz.sammeln_moment()` im Fenster (Kernschlag, Riss, Tau, Strömung), `Netz.sammeln_stop()`; Laufen beendet das Sammeln.
`Spielzustand.sammeln` = `{beruf, id, aktiv, moment_bis (ms), werkzeug}`; `sammel_ereignis(e)` mit `tat` = start | hieb (Schlag zeigen) |
stamm/erz/ernte/fang/grab (Ertrag: name, n, xp, splitter, level, aufstieg) | kern/riss/tau/stroemung (Moment, ms) | stop (grund) | nein (text).
`Spielzustand.sammel_leer[beruf]` = `{id: bis (Time.get_ticks_msec), 0 = ruht/zieht weiter}` mit `sammel_leer_geaendert(beruf)`: Stumpf/leer zeigen, solange bis > jetzt oder 0.
Ertrag und Gründe stehen zusätzlich als Systemzeile im Chat. Test: `res://netz/test/sammel_test.tscn -- --sammeln=holz,<id>,<x>,<y>`.
**Handwerk und Kochen** (wie `handwerk3d.ts`): `Netz.handwerk()` liefert Stationen, Werkstätten (Godot-Felder) und 268 Rezepte (aus `netz/handwerk.json`);
`Netz.rezepte_fuer(station)` mit `hat` = wie viele Stück die Zutaten reichen. Die Welt wählt den Standplatz (≤ 2,6 Felder an der Werkstatt, nicht durch
die Wand) und ruft `Netz.herstellen(rezept, menge, stand)`; Netz läuft hin und beginnt. `Netz.herstellen_glut()` im Fenster (Glut, beim Kochen Garpunkt),
`Netz.herstellen_stop()`, `Netz.benutzen_auf(a, b)` (Antwort tat „wahl“ mit rezepte). `Spielzustand.herstellen` = `{rezept, station, menge, rest, aktiv, ms, glut_bis}`;
`herstell_ereignis(e)` mit `tat` = start | schlag | glut (ms) | fertig (g, name, xp, beruf, glut, gespart, verbrannt, rest, level, aufstieg) | warten/abgeholt
(Räucherhütte) | stop (grund: fertig, zutaten, voll, werkzeug) | nein (text) | wahl. Systemzeilen im Chat. Test: `res://netz/test/handwerk_test.tscn`.
**Laden, Bank, Gespräche, Quests:** `Netz.laden_kaufen(laden, g)`, `laden_verkaufen(laden, fach, menge)` (Händler-Nähe prüft der Server),
`Netz.bank_bitten(m)` (Formate wie fenster_bank.gd; Bankstand im Inventar `roh.bank/bankTabs/bankPlatzhalter`), `Netz.npc_ansprechen(npc, stand)` (hingehen, dann
`{t:"rede"}`), `dialog_antwort(npc, id)`, `dialog_zu()`; Server-Antworten als `Spielzustand.dialog_neu(m)` (HUD: fenster_dialog.nachricht(m)), `Spielzustand.dialog`.
`Spielzustand.quests` (id → Stand des Servers, verfolgte aktive Quest „verfolgt“) und `questpunkte` mit `quests_geaendert`; `Netz.quest_verfolgen(id, an)`.
Allgemein: `Netz.hingehen(stand, Callable)` läuft hin und tut dann etwas. Test: `res://netz/test/dialog_test.tscn`.
**Handel, Freunde, Flüstern, Stil, Wegstein, Skills:** `Netz.handel_fragen(name)` (nur nah, ein Feld), `handel_anfrage_annehmen(von)`, `handel_angebot(posten, splitter)`,
`handel_annehmen()`, `handel_ablehnen()`; Stand in `Spielzustand.handel` (Format fenster_handel, `{anfrage_von}` bei einer Anfrage) mit `handel_geaendert`.
Freunde: `Spielzustand.freunde/freunde_anfragen/freunde_gesendet/freunde_geladen` mit `freunde_geaendert` (alle 30 s frisch), `Netz.freund_anfragen/freund_anfrage(name)`,
`freund_antworten/freund_antwort(name, ja)`, `freunde_laden()`. Flüstern: `Netz.fluestern(name, text)`; ohne text merkt es das Ziel fürs nächste `chat_senden`, „@Name Text“ geht auch.
`Netz.stil_setzen(art, i)`, `autoangriff_setzen(an)`, `wegstein_reiben(ziel)` (versetzt den Helden, wie „zurueck“ vom Server). `held.skills` (Kampf-XP je Skill), `held.berufe` (XP je Beruf).
**Boden:** `Spielzustand.boden` = `{id: {g, n, pos (Godot-Felder), haufen}}` mit `boden_geaendert` (bei jeder Server-Nachricht „boden“ ganz ersetzt);
`Netz.aufheben(ids, stand)` läuft aufs Feld und hebt auf (mehrere ids = „Alles aufheben“); Fehlertexte als Systemzeile. Test: `res://netz/test/boden_test.tscn` (frisches Konto, wird gelöscht).
**Questmarker, Questobjekte, Reisen:** `Netz.quest_marker(npc)` → "!" | "?" | "" (1:1 `questbau.ts` in `netz/questlogik.gd`, Daten `netz/quests.json`);
`Netz.quest_objekte()` → [{quest, id, name, pos, modell, tat, tat_text, weit, weg, heil, leuchtet, laeuft}], beides bei `quests_geaendert` neu holen;
`Netz.quest_ding(id, stand)`, `Netz.quest_abholen(id, wahl)`. `Netz.reisen()` (Fähren, Häfen aus `netz/reisen.json`), `Netz.faehre(id, stand)`,
`Netz.schiff_ziele(stand)`, `Netz.schiff_fahren(nach)`; Ablauf als `Spielzustand.reise_ereignis` (ziele | ab | an | nein), `Spielzustand.reise`.
**Stelle beim Anmelden:** Eintritt in die Kampfwelt an `ich.pos` (gemerkte Stelle des Servers), beim Neuverbinden an der aktuellen Stelle (wie `kampf.ts`).
Neue Figuren setzt der Server während der Ankerholm-Quest immer ans Feuer (welt.ts #190). **Fester Ablauftest** vor jeder Fertig-Meldung: `res://netz/test/ablauf_test.tscn`.
**Geschosse, Wirkungen, Todeshaufen, Überfahrt:** `Spielzustand.geschosse` = `{id: {art, pos}}` (jedes Zustandspaket, `geschosse_geaendert`);
`Spielzustand.wirkungen` = `[{id, name, text, symbol, werte, bis (ms)}]` (`wirkungen_geaendert`, Daten `netz/wirkungen.json`); `Spielzustand.todeshaufen` =
`{id: {pos, region, offen_ab, bis, n}}` (`todeshaufen_geaendert`); `Spielzustand.quests_roh` (Stände unverändert). Fähre/Schiff nur über `reise_ereignis` (siehe oben).
Kampfstufe des eigenen Helden: `held.level` (aus ich.stufe der Kampfwelt).
**Mitspieler:** `spieler[id].aussehen` = `{g, frisur, bart, haar, haut}`, `spieler[id].waffe` = Startwaffe (schwert/bogen/stab), `level`, `ausruestung` = `{platz: gegenstand_id}` aus „ang“ der Namensliste ({} = Grundausrüstung zur Waffe).
Startargumente zum Testen: `--server=`, `--bei=x,y` (Eintrittsstelle), `--puffer=`, `--jitter=`.

## Test gegen den Live-Server (welt.riftmere.de)
In der Cloud kommt Godot nicht selbst durch den HTTPS-Proxy; `node netz/test/relais.mjs` leitet `ws://localhost:8788` über den Proxy an
`wss://welt.riftmere.de` weiter (Host-Kopf umgeschrieben, Herkunft der App bleibt). Dann wie unten mit `--server=ws://localhost:8788/r1`.
Neue Konten starten live auf Ankerholm; der Lauftest läuft dann Wege relativ zur Startstelle.

## Test (ohne Hetzner)
Die Cloud lässt keine WebSockets nach außen, darum läuft der echte Server lokal gegen eine Supabase-Attrappe (Token-Prüfung geht ans echte Supabase):
```
cd realtime && npm ci && npx esbuild server/src/index.ts --bundle --platform=node --format=cjs --outfile=/tmp/server.js --external:bufferutil --external:utf-8-validate
node ../godot/netz/test/supabase_attrappe.mjs &
PORT=8787 SUPABASE_URL=http://localhost:8799 SUPABASE_SERVICE_KEY=sb_secret_test SPIELTAKT=an node /tmp/server.js &
cd ../godot && GT_NAME=<Testkonto> GT_PW=<Passwort> godot --headless --path . res://netz/test/netz_test.tscn -- --server=ws://localhost:8787/r1 [--jitter=250] [--puffer=0.3]
# Kampf: … -- --server=ws://localhost:8787/r1 --kampf --bei=136,183
```
Zugangsdaten nur aus der Umgebung, nie in Dateien.

## Verbindung halten (iOS, Funklöcher)
Wie der Web-Client (`welt.ts`, `welt/kampf.ts`): Puls alle 2 s, nach 3 unbeantworteten Pulsen und 5 s Stille neu verbinden; nach dem Hintergrund
(> 3 s) ein Puls – ohne Antwort binnen 1,5 s neu verbinden. Neu verbinden mit 1, 2, 4, 8, 10 s Wartezeit, bis 60 s; dabei `verbindung = "verbindet"`,
Held und Figuren bleiben stehen, danach „Wieder verbunden.“. Endgültig (keine Wiederholung, Meldung, `verbindung = "angemeldet"`): anderes Gerät (4409/4410),
Inaktivität (1000 „ruhe“), zweimal abgelehnte Anmeldung (4401). Das Token frischt `Konto.token()` selbst auf. Test: `res://netz/test/wieder_test.tscn`.

## Für das Godot-HUD (Stand 12.12.)
- `Konto.handle_frei(name)` → `"frei" | "vergeben" | "gesperrt" | "ungueltig" | "fehler"` (rpg_handle_frei; für den Inhaber selbst gilt sein Name als frei).
- `Netz.fehler_melden(text, rueckruf)` / `Netz.spieler_melden(name, grund, text, auch_blockieren, rueckruf)` – `rueckruf(ok: bool, text: String)`; Gründe in `Netz.MELDE_GRUENDE`.
- `Netz.inventar_tauschen(a, b)` (Fächer 0 … 23; ist b leer, wandert der Gegenstand).
- Chat: `Netz.chat_senden(text, kanal := "")` – `""` = `Netz.chat_kanal` (`"oeffentlich"` | `"gruppe"`, setzen mit `chat_kanal_setzen`), Flüstern über `fluestern(name, text)`.
- Spielerkarte: `Netz.spieler_karte(id_oder_name)` → `{name, id, level, aussehen, waffe, ich, gast, freund, blockiert, fluestern, melden}`.
- Blockieren: `Netz.blockierte()`, `ist_blockiert(name)`, `blockieren(name, an := true)` (Liste liegt in `user://netz.cfg`, geht beim Verbinden und bei jeder Änderung an den Server).
- `Spielzustand.quest_details` = `{quest_id: {titel, phase, schritte: [{id, erledigt, moeglich}]}}` (nur begonnene Quests; neu bei `quests_geaendert`).
- Mengenfenster: Signal `Spielzustand.menge_fragen(daten)` mit `daten = {titel, ergebnisse: [{id, name, bild, zeile, hoechstens, zu}], los: Callable(id, n)}` – kommt bei „Benutzen auf“ (Server-Antwort „wahl“) und aus `Netz.herstellen_fragen(rezept, stand)`; das HUD öffnet `hud.fenster_oeffnen("menge", daten)` und ruft beim Wählen `daten.los.call(id, n)`.
- Test gegen den Live-Server: `netz/test/hud_netz_test.tscn` (frisches Konto, am Ende gelöscht; schreibt eine Fehler- und eine Spielermeldung „[TEST – bitte ignorieren]“ in den Posteingang).
- `Netz.verlassen()` (Weltwechsel): trennt die Weltverbindung, bleibt angemeldet, `Spielzustand.verbindung = "angemeldet"`, Heldenliste bleibt, die Welt (Figuren, Rucksack, Chat, Quests …) wird geleert. Danach `Netz.beitreten()`; die Welt steht in `Netz.get_meta("welt_id")` (`"beta"` | `"admin"`). Der Server meldet mit `weltid`, in welcher Welt man wirklich ist – fehlt das Admin-Recht, wird `welt_id` auf `"beta"` zurückgesetzt. Test: `netz/test/verlassen_test.tscn`.

## Aktionsmenü (Paket 1, 15.12.)
- `Netz.folgen(name)` / `Netz.folgen_ende(grund := "selbst")` – Mitspieler folgen (1,5 Felder Abstand, wie shared/folgen.ts). Zustand `Spielzustand.folgt` (Name oder `""`), Signal `Spielzustand.folgen_geaendert(name)`. Endet bei eigener Eingabe (`gehe_zu` von außen), Kampf (eigenes Ziel/Leben fällt), Sprung des Ziels (> 12 Felder), zu weit (> 40), ohne Weg (2,5 s ohne Bewegung) oder wenn er aus der Spielerliste verschwindet; Meldung als Systemzeile.
- `Netz.gegner_info(typ)` → Bestiarium-Text (`""` = keiner, dann im Web auch kein Knopf); `Netz.gegner_untersuchen(typ, kopf := "")` schreibt „Kopf: Text“ in den Chat und meldet `{t:"untersucht", typ, x, y}` (zählt für Quests, z. B. Mooshocker). Daten `netz/gegner_info.json` (Skript `netz/werkzeug/gegner.mjs`).
- `Netz.bank_orte()` = `{schalter: [{id, ort, x, y, bank}], bankiers: [{id, name, titel, ort, modell, x, y, richtung, schalter, bank}]}` (Godot-Felder, `netz/bank_orte.json`, Skript `netz/werkzeug/bank.mjs`); `Netz.bank_bei(pos, radius := 1.5)` → `{art: "bankier"|"schalter", id, name, bank, pos}` oder `{}`.
- Test live: `netz/test/aktionsmenue_test.tscn` (frisches Konto, am Ende gelöscht; Mitspieler simuliert).

## Kampfkanal (Paket 2, 15.12.)
- `Netz.spezial(an: bool)` – Spezialangriff für den nächsten Angriff markieren/zurücknehmen ({t:"spezial", an}). Stand in `Spielzustand.held.spezial = {energie 0–100, markiert, kann}` (aus `ich.spez` des Servers; `kann` = Waffe hat einen Spezialangriff und ist geladen).
- `Netz.halt()` – stehen bleiben ({t:"halt"}, verwirft auch das Hingehen-Ziel); `Netz.richtung(x, y)` – Laufrichtung −1…1 für einen Stick ({t:"richtung"}, wie kampf.ts entprellt; im Web heute ungenutzt).
- `ausruestung` (Rüstung/Waffe melden) wird NICHT gesendet: Der Server ignoriert die Meldung für Konten mit Server-Inventar (alle Spieler hier) und rechnet mit seiner eigenen Ausrüstung; Wechsel laufen über `inventar_nutzen` (inv anlegen). Eine Sperre „kein Wechsel im Kampf“ gibt es auf dem Server nicht (nur die alte 2D-Oberfläche hatte keine Wechsel-Knöpfe).
- Test live: `netz/test/kampfkanal_test.tscn` (frisches Konto, am Ende gelöscht).

## Spielerliste und Arbeit (Paket 3, 15.12.)
- Die Welt-Verbindung meldet jetzt `sd=1`: der Server schickt die Spielerliste als Änderung (`spielerd`, Leser `netz/spielerliste.gd`; `spieler` mit ganzer Liste bleibt als Rückfall). `Spielzustand.welt_spieler = [{id, name, held, level, gast, aussehen, waffe, pet, arbeit, pos}]` (Spieler in Sichtweite der offenen Welt, `pos` in Godot-Feldern, `Vector2.INF` = unbekannt), `Spielzustand.online`, Signal `welt_spieler_geaendert`.
- `Arbeit` und `Pet` anderer Spieler werden zusätzlich in `Spielzustand.spieler[id]` (Kampfwelt, nach Name) als `arbeit` / `pet` eingetragen (`spieler_geaendert(id)`). `Netz.arbeit_von(name)` → `{a: "hieb"|"werken"|"angeln", u: Werkzeugmodell, c: Bewegung, l: Teil links, x, y: Ziel in Godot-Feldern}` oder `{}`.
- Eigene Arbeit: `Netz.arbeit_eigene()` wird mit der Position gesendet (`pos.w`, wie `welt.ts weltPos`; Laufen = keine Arbeit; Hand-Berufe ohne Werkzeug melden nichts, wie im Web). Quelle: `Spielzustand.sammeln` (Holz: Beil, Bergbau: Hacke, Fischen: Angelrute) und `Spielzustand.herstellen` (Werk-Bewegung je Rezept). Daten `netz/arbeit.json` (Skript `netz/werkzeug/arbeit.mjs`). `Netz.sammeln(beruf, id, stand, ziel)` – `ziel` (Stelle in Godot-Feldern) ist neu und optional: damit sehen die anderen den Helden zum Baum/zur Ader gedreht.
- Test live mit zwei frischen Konten (beide danach gelöscht): `netz/test/spielerliste_test.tscn` mit `--rolle=a` (arbeitet) und `--rolle=b` (beobachtet), je mit eigenem `XDG_DATA_HOME` und gemeinsamer `--datei=…`.

## Ausgänge und Boss-Instanzen (Paket 4, 15.12.)
Die offene Welt, Türme, Untergrund und die Boss-Räume sind EINE Kampfwelt „welt“ (shared/karten.ts); ein Ausgang oder eine Instanz ist ein Sprung darin (kein Wechsel der Kampfwelt – nur die abgeschalteten Kampagnen haben eigene Karten).
- `Netz.ausgang(nach: Dictionary) -> bool` – Tür/Treppe/Ausgang `{art: "welt", region, x, y}` (x, y in der Region, wie in den Weltdaten); `Netz.springen_welt(ziel: Vector2)` – Sprung an eine Stelle (Godot-Felder): `abreise tp:false`, Kampfkanal neu auf, wie `kampfVersetzt` im Web. `art: "kampf"|"ort"` (Kampagnen) → `false`.
- Quest-Schalter: `Netz.schalter_an(id)` (`NetzQuestlogik.schalter`, Daten `schalter` in `netz/quests.json`).
- Boss-Räume: `Netz.instanzen()` (`netz/instanzen.json`, Skript `netz/werkzeug/instanzen.mjs`: id, name, feld, schalter, danach, eintritt, ohne, text, `tod_oeffentlich`/`tod_instanz` = sicher|normal|gefaehrlich, vor); `Netz.instanz_bei(pos)` (steht der Held in einem?); `Netz.boss_eingang(ziel)` (liegt das Ziel in einem Boss-Raum, vor dem er wählen muss – `danach`-Schalter an – sonst `{}`).
- Boss-Wahl: `await Netz.boss_wahl(id, "oeffentlich"|"instanz")` → ok (Server `bosswahl`, höchstens 5 s); `await Netz.boss_betreten(id, wahl, ziel)` wählt und springt bei Zustimmung hinein. Antwort auch als `Spielzustand.boss_wahl_ergebnis(id, ok, text)`; `Spielzustand.boss_wahl[id]`/`Netz.boss_wahl_zuletzt(id)` = zuletzt Gewähltes; `Netz.boss_ohne_frage(id)`/`boss_ohne_frage_merken(id)` = „nicht mehr fragen“ (Warnschild bei `gefaehrlich`); `Netz.anzahl_im_rucksack(id)` für „Eintritt: 1 Federsiegel (du hast n)“.
- Ablauf im HUD wie `spielwelt.ts`: Tür antippen → `boss_eingang(ziel)`; leer → `ausgang`/`springen_welt`; sonst Fenster („Öffentlich“ / „Eigene Instanz“, Todesband nach `tod_*`, Eintritt) → `boss_betreten`. Tod und Sieg regelt der Server (Todeshaufen, Kampf-Ereignisse); die Rückkehr ist ein normaler Ausgang.
- Test live: `netz/test/bossinstanz_test.tscn` (frisches Konto, am Ende gelöscht). Nicht live geprüft: der Eintritt in eine echte Instanz (dafür ist eine abgeschlossene Quest nötig).

## Soziales (Paket 5, 15.12.)
- Freundschaftsanfrage live: `freund_anfragen(name)` und `freund_antworten(name, ja)` (Supabase) sagen dem anderen jetzt auch über den Weltserver Bescheid (`Netz.freund_melden(name, angenommen)`, Servertyp `freundanfrage`). Der Empfänger bekommt `Spielzustand.freundanfrage_neu(von, angenommen)` (+ Systemzeile, die Freundesliste wird neu geladen).
- `Netz.zu_freund(name)` – zum Freund teleportieren (Servertyp `zufreund`: nur online, nicht im Kampf, Gebiet frei; auf der Startinsel Ankerholm abgelehnt). Antwort: `Spielzustand.zu_freund_ergebnis(name, ok, text)`; bei Erfolg springt der Held (wie Wegstein), sonst Systemzeile mit dem Grund.
- Test live mit zwei frischen Konten (beide danach gelöscht): `netz/test/soziales_test.tscn` (`--rolle=a|b`, je eigener `XDG_DATA_HOME`, gemeinsame `--datei=…`).
- Der Servertyp `untersucht` (Gegner untersuchen) kam schon mit Paket 1 (`Netz.gegner_untersuchen`).

## Nias Salon (Paket 6)
- `Netz.salon_daten()` (aus `netz/salon.json`, erzeugt von `werkzeug/salon.mjs`), `Netz.am_salon(pos)`, `Netz.salon_bitten(aussehen)` (meldet die Stelle, sendet `salon`).
- Antwort: Signal `Spielzustand.salon_ergebnis(ok, text, preis)`; bei Erfolg sind `Spielzustand.held.aussehen` und die Heldenliste neu. Der Server prüft Aussehen, Nähe und Splitter (500) und bucht erst dann ab.
- Serverschalter „Leder-Look“: `Spielzustand.leder_look` + Signal `leder_look_geaendert`.
- Test: `netz/test/salon_test.tscn` (live, frisches Konto; ein gültig anderes Aussehen ist ohne Splitter und vor Ort nicht prüfbar).

## Pets (Paket 6)
- `Netz.pets()` (aus `netz/pets.json`, erzeugt von `werkzeug/pets.mjs`): `{id: {name, beruf, tat, gruender, nur_beute, text, gegenstand, bild}}`; `pet_aus_gegenstand(g)`, `pets_im_rucksack()`.
- `Netz.pet_rufen(id)` / `pet_weg()`: der Server prüft den Rucksack (sonst Systemtext „Diesen Begleiter hast du noch nicht gefunden.“). `Netz.pet_aktiv()` liest das eigene Pet aus `Spielzustand.welt_spieler`; fremde Pets stehen dort als `pet`.
- Signal `Spielzustand.pet_fund(id, wo)`: Fund beim Sammeln oder Gründer-Pet beim Anmelden (`wo` ≠ „“).
- Test: `netz/test/pet_test.tscn` (live, frisches Konto; ein echter Fund ist nicht prüfbar).

## Admin-Welt (Paket 7; nur Admins in „Riftmere Admin“, der Server prüft jedes Mal)
- `Netz.admin_befehl(m)`: `{tat: lesen | voreinstellung(name) | skill(skill, level) | splitter(anzahl) | gegenstand(id, anzahl) | quest(id, stand) | alleQuests(stand) | merker | bossfassung(name)}`. Antwort: `Spielzustand.admin_stand {ok, text, stand}` + Signal `admin_stand_geaendert`. Bei „neuLaden“ verbindet sich Netz nach 0,7 s neu (`verlassen()` + `beitreten()`), damit Inventar und Quests frisch kommen.
- `Netz.admin_ziele_laden()` → `Spielzustand.admin_ziele [{id, name, kategorie stadt|region|splitterstein|boss, region, stufe?}]` + Signal `admin_ziele_geaendert`; `Netz.admin_ziele()` gibt die Liste.
- `Netz.admin_teleport(id)`: meldet die Stelle, der Server setzt sie, Netz versetzt den Helden (Teleportklang, Kampfkanal neu). Fehler als `Spielzustand.melden`.
- Test: `netz/test/admin_test.tscn` (ohne Admin-Recht: prüft nur die Ablehnung; ein echter Admin-Lauf ist so nicht möglich).

## Status vom Server (Paket 6a, 15.12.)
- Update-Countdown (`t:"update"`): füllt `Spielzustand.update = {stufe: countdown|live|laeuft, um, versatz, text, sperre, minuten}` und sendet `update_geaendert` – das HUD-Band `hud/updateband.gd` liest genau das. `Netz.update_rest_ms()` = Millisekunden bis zum Live-Gang (Serveruhr), `-1` ohne Countdown. (Vorher stand der Text irrtümlich als Fehlermeldung im Chat.) `gast_aus` bleibt eine Fehlermeldung.
- Etappen (`t:"etappen"`, kommt beim Anmelden): `Spielzustand.etappen` (Nummern), `etappen_empfangen`, Signal `etappen_geaendert`, `Netz.etappe_an(n)`.
- Heldenstufe (`t:"stufe"`): setzt `Spielzustand.held.level`.
- Filmmodus (`t:"film"`, nur Admins): `Spielzustand.film = {erlaubt, studio}`, Signal `film_geaendert`; `Netz.film_befehl("spezial"|"unverwundbar"|"angriff"|"statisten"|"statisten_weg", daten)` schickt `film_*` auf dem Kampfkanal (nur wenn erlaubt; der Server prüft Admin).
- Test live: `netz/test/status_test.tscn` (frisches Konto, am Ende gelöscht; Update und Stufe als Servernachricht nachgestellt).

## Ein Konto, ein Gerät und Abmeldung bei Inaktivität (wie im Web: abmeldung.ts, sitz.ts)
- **Gerätekennung:** `Netz.geraete_id()` – zufällig, bleibt je Installation gleich (`user://netz.cfg`), geht als `geraet` an Welt und Kampfkanal. Vorher stand dort „handy“/„rechner“, das hätte alle Geräte zu einem gemacht.
- **Sperre:** Ist das Konto auf einem anderen Gerät im Spiel, weist der Server mit Code 4410 ab. Netz setzt `Spielzustand.abmelde_grund = {grund: "bereits", rest}` (+ Signal `abmelde_grund_geaendert`) und meldet den Web-Text („Es ist aktuell schon ein Gerät in Riftmere …“, mit Restzeit, wenn die Verbindung dort abgebrochen ist). `Spielzustand.verbindung` = „angemeldet“ (HUD: Willkommensseite). Das Web bietet kein „anderes Gerät abmelden“, Godot auch nicht. 4409 (selbe Installation hat sich neu verbunden): Grund „anderes“.
- **Inaktivität:** 5 Minuten ohne Eingabe (Taste, Klick, Tippen, Ziehen, Mausrad, Controller oder eine Spielaktion) → `verlassen()` mit Grund „abmelden“ (das gibt das Konto beim Server sofort frei), `abmelde_grund = {grund: "ruhe"}`, Text „Du warst 5 Minuten untätig …“. Der Spieler bleibt angemeldet, `Spielzustand.verbindung` = „angemeldet“. Der Server meldet nach 5½ Minuten selbst ab.
- **Warnung:** Das Web hat keine. `Netz.untaetig_rest_s()` gibt die Restsekunden (-1 = nicht im Spiel), falls das HUD eine einblenden will. `Netz.untaetig_vorspulen(ms)` ist nur für Tests.
- **Bonus:** `verlassen()` (Weltwechsel) schloss bisher mit „verlassen“ und gab das Konto nicht frei; jetzt „abmelden“.
- Test: `netz/test/sperre_test.tscn` (zwei Prozesse, zwei Geräte, dasselbe frische Konto).

## Gebet / Heilstellen (Paket 8)
- `Netz.heilstellen()` (aus `netz/heilstellen.json`, erzeugt von `werkzeug/heilstellen.mjs`): `[{id, name, x, y, weit, schalter, abkling_min, zu, geheilt, voll}]` in Godot-Feldern; `Netz.heilstelle_bei(pos)`.
- `Netz.beten()` meldet die Stelle und bittet den Server. Die Antwort steht im Chat (zu / Abklingzeit / geheilt / „fehlt nichts“); bei Heilung zusätzlich Signal `Spielzustand.gebet(heilung, lp, max)`.
- Test: `netz/test/gebet_test.tscn` (live; die Ablehnung fern von der Kapelle – eine offene Kapelle braucht den Questschalter).

## Kampf: Blick, Angriffsclip, Stil (Bugfix Build 104)
- **Ursache Angriff/Blick:** `Netz._zustand` gab die Ziel-ID der Kampfereignisse als JSON-Float weiter; in Godot trifft `Dictionary.has(12.0)` den Schlüssel `12` nicht. `figuren/kampf.gd` erkannte so nie ein Gegner-Ziel: kein Angriffs- und kein Treffer-Clip, keine Drehung. Jetzt `int(...)`. Zusätzlich drehen sich Held und Gegner im Kampf zueinander (`blick_ziel`/`blick_bis` an der Figur, angewendet in `figuren.gd`), und der Server-Blick (`atan2(dy, dx)`) wird als `blick_rot = atan2(cos, sin)` umgerechnet (vorher als Rohwinkel in `rotation.y`).
- **Ursache Kampfstil:** Der Server kennt Stil und Autoangriff nur je Verbindung (Standard Stil 1, Auto an) und fragt nicht nach; Godot schickte beide nur beim Klick im HUD. Jetzt `Netz.kampfeinstellungen_senden()` bei „hallo“ und bei Wechsel der Kampfart (Waffe); gelesen aus `user://hud_kampf.cfg` (HUD-Datei). `Netz.stil_gespeichert(art)`, `autoangriff_gespeichert()`, `kampfart_jetzt()`.
- Tests: `netz/test/kampf_blick_test.tscn` (ohne Server; scheitert mit dem alten Code in allen Prüfungen), `netz/test/kampfstil_test.tscn` (live, mit eigenem `XDG_DATA_HOME`).

## Gehen/Laufen, Inaktivität im Hintergrund, Trefferzahlen (nach #484)
- **Gehen/Laufen:** `figuren.gd` spielte für jede Bewegung des Helden-v5-Körpers „laufen“ (Gehen nur langsamer abgespielt). Jetzt entscheidet die geglättete Geschwindigkeit (Gehen 2 Felder/s, Sprint 4; Schwelle 3): langsam → Clip „gehen“, schnell → „laufen“. Gilt für den eigenen Helden und Mitspieler (für Fremde gibt es kein Sprint-Flag, daher die Geschwindigkeit). Figuren ohne „gehen“-Clip und Gegner/NPC bleiben unverändert.
- **Inaktivität im Hintergrund:** `Netz._untaetig_ms()` nimmt die größere von Spieluhr (steht auf Handys, solange die App schläft) und Wanduhr. Beim Zurückkehren (`_vordergrund`) wird geprüft: > 5 Minuten weg → `_untaetig_abmelden()` (Willkommensseite, Konto frei). Im Hintergrund schickt Netz keine Stellen-Lebenszeichen („pos“ alle 2 s zählt beim Server als Aktivität) und kein „da“ mehr, damit der Server nach 5½ Minuten selbst abmelden kann. Ob der Server die Verbindung im Hintergrund hält: nein, weder „puls“ noch (jetzt) „pos“ halten sie offen; ein Handy im Schlaf sendet ohnehin nichts.
- **Trefferzahlen:** dieselbe Ursache wie der Kampf-Bug (#484): `hud/ueberkopf.gd` sucht „Gegner_%s“ mit der Ziel-ID; als Float wurde daraus „Gegner_12.0“ (`str(12.0)` ergibt „12.0“) und nie eine Figur gefunden. Seit `int(ziel_id)` in #484 behoben.
- Test: `netz/test/gehen_inaktiv_test.tscn` (ohne Server).

## Erzeugte Daten (Stand 18.12., Aufräumen)

Alle Dateien sind **nachladbar** (Paket `client_daten`) und werden mit `bash ci/daten_frisch.sh` (aus `godot/`) neu erzeugt. Die CI-Prüfung
„Godot-Daten frisch“ (`.github/workflows/godot-daten-frisch.yml`) schlägt fehl, wenn danach etwas abweicht.

| Erzeuger (`netz/werkzeug/`) | Datei(en) in `netz/` |
|---|---|
| `arbeit.mjs` | `arbeit.json` (Werkzeuge, Rezepte, Utensilien) |
| `bank.mjs` | `bank_orte.json` |
| `gegenstaende.mjs` | `gegenstaende.json`, `sets.json` |
| `gegner.mjs` | `gegner_info.json` |
| `haendler.mjs` | `haendler.json` (dazu `hud/daten/laeden.json`) |
| `handwerk.mjs` | `handwerk.json` |
| `heilorte.mjs` | `heilorte.json` |
| `heilstellen.mjs` | `heilstellen.json` |
| `instanzen.mjs` | `instanzen.json` |
| `jagd.mjs` | `jagd.json` |
| `kontore.mjs` | `kontore.json` |
| `npcs.mjs` | `npcs.json`, `npcs_neu.json` |
| `pets.mjs` | `pets.json` |
| `quests.mjs` | `quests.json`, `reisen.json` |
| `salon.mjs` | `salon.json` |
| `schmuck.mjs` | `schmuck.json` |
| `splitternetz.mjs` | `splitternetz.json` |
| `wirkungen.mjs` | `wirkungen.json` |
| `zonen.mjs` | `zonen.json` |

Außerdem: `hud/werkzeug/questbuch.mjs` → `hud/daten/quests.json`, `hud/werkzeug/quest_texte.mjs` → `hud/daten/quest_texte.json`,
`ci/stationen_neu.sh` (Stationen, Bank, Kartensymbole), Weltbau `bauen_welt.py` (Oberwelt `daten/welt`, Untergrund `daten/untergrund`),
`bauen_gegner.py` (Quelle der Modelle: `figuren/gegner3d.json`).

