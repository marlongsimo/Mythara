# Übergabe Rolle **Systeme** (Stand Mo 07.12.2026, Abend)

> **Hinweis (Leitstelle, 18.12.2026):** `ausgabe/naechste` und der Ausgaben-Ablauf sind abgeschafft. Einziger Zielzweig ist `feature/realtime-engine` (PR, nur die Integration mergt). Gespielt wird in der Godot-App (`godot/`), der Web-Client ist eingefroren. Abschnitte, die `ausgabe/naechste` nennen, sind Verlauf. Aktuell gilt `doku/STAND.md` und `CLAUDE.md`.

Sitzung: `session_01TxcDgD1WWMr3RapebrCS9c`. Die Vorgänger-Übergabe (alte Sitzung `session_01TxcDgE5j3LqSdTzrgFQR7Y`) liegt auf `claude/systeme`. Ihr Teil zu Architektur, Werkzeugen und Stolperfallen (Abschnitte 1 und 4 dort) gilt weiter. Dieses Dokument ersetzt sie.
Regeln stehen in `CLAUDE.md` und `doku/ARBEITSWEISE.md`, Entscheidungen des Nutzers in `doku/KANON.md`.

**Ansprechpartner (Sitzungen):**

| Rolle | Sitzung |
|---|---|
| Leitstelle | `session_01TxcDgDBfCJUBmFcgn7wFuD` |
| Integration | `session_01TxcDgAz29gavCjRTiXCBLB` (die alte `…E19T8YxoXVtM1YLbF` ist veraltet) |
| Oberfläche | `session_01TxcDgCpD7gBFUkXmCEAGru` |
| Welt | `session_01TxcDgCGDXB5iarBWHVLHjr` |
| Quests | `session_01TxcDgAb5mgznXSTmeAUJQt` |

**Ansage des Nutzers (07.12., über die Leitstelle):** Laufende Sachen fertigstellen, danach erst einmal nichts Neues.
Prioritäten danach, sobald es weitergeht:
1. Spieltakt: Abnahme und Feinschliff.
2. Etappe-1-Integration zum 14.12. unterstützen.
3. Performance: Grenze sichtbarer Spieler auf dem Handy, kompaktere Kodierung.
4. Etappe 2. **Nichts an Etappe 2 vor dem 14.12.**

---

## 1. Stand: was fertig ist

### Spieltakt (Simulation 2 Schritte/s, ein Schritt je Spiel-Tick 0,5 s)
- **Live, nur in der Admin-Welt.** Render-Umgebung `SPIELTAKT_WELTEN=admin`. Riftmere 1 läuft weiter mit 20 Hz.
  - Hotfixe: 0a487ad0d2 (Admin-Welt) und ab941879eb (Laufen ohne Ruckeln: `client/src/welt/gleiten.ts`).
- **Hauptstand 27b40500d0:**
  - Takt je Sim-Instanz (`Sim.taktSetzen`, `tickTakt`); Kampagnenkämpfe bleiben bei 20 Hz.
  - Geschossregel `flugTicks`.
  - Server-Schalter `SPIELTAKT=an` (alle Welten) bzw. `SPIELTAKT_WELTEN`.
  - Der Client misst den Zustandsabstand.
- **Abnahme 1 des Nutzers:**
  - Laufen abgehackt: behoben, live.
  - Waldsäbel: gemessen, genau 3 Ticks, nichts zu ändern; der Nutzer sagte selbst „kann auch nur Gefühl sein“.
- Last (2 Hz): 50/100/250 Spieler bei 14/21/32 % CPU.
- **Offen:** nächster Test des Nutzers, dann Abnahmepunkte und danach live für alle (`SPIELTAKT=an`).
- Tests: `spieltakt`, `takt-gleiten`, `film` (2-Hz-Prüfung), Kampftests in beiden Takten:
  `node -e "import('./test/sim.gebaut.mjs').then(m=>{m.taktSetzen(2); return import('./test/<t>.test.mjs')})"`.

### Admin-Welt „Riftmere Admin“ (#212) und Filmmodus
- Live: Filmmodus, Admin-Welt (`weltid=admin`, nur `rpg_admins`), Statisten.
- **Teleport-Menü** (`shared/adminziele.ts`, Befehle `admin_ziele` und `admin_teleport`, `RIFT_FILM.ziele()`/`teleport(id)`):
  - Hotfix `claude/hotfix-admin-teleport` (979220991e).
  - Bedienung von Oberfläche: `claude/hotfix-admin-teleport-menue` (b105980f8).
  - Integration stellt beides zusammen live, sobald der Nutzer es sagt.

### Eigener Spielstand der Admin-Welt + Etappen je Welt – Zweig `claude/admin-spielstand` (f04b918f42, ab `ausgabe/naechste`)
Entscheidung des Nutzers: **Weg a**. Der Zweig geht **nur über `ausgabe/naechste`**, nicht als Hotfix.

| Schritt | Commit | Inhalt |
|---|---|---|
| 1 | c89d885600 | **Migration 061** `rpg_admin_stand` (+ Rückbau + `supabase/tests/061_rpg_admin_stand_test.sql`, lokal gegen 001–060 grün). **Noch nicht eingespielt:** erst nach Absprache mit Integration und mit dem Okay des Nutzers (holt die Leitstelle). |
| 2 | eedf2d911a | Server-Weiche `server/src/adminstand.ts`: In der Admin-Welt gilt die Kennung `admin:<uuid>`. Alle Zugriffe dieser Kennung landen im Admin-Dokument. Unbekanntes wird blockiert und protokolliert („Admin-Weiche: blockiert“). |
| 3 | 26aa66e2ad | Browser: `client/src/adminspeicher.ts` (eigener Namensraum `adm:ez_…`), `konto.ts` gleicht in der Admin-Welt nicht mit dem Konto ab. |
| 4 | 4ff4643cd6 | Voreinstellungen frisch/mittel/max und Einzelwerte (`server/src/adminvoreinstellung.ts`, Befehl `admin_stand`, `window.RIFT_ADMIN` in `client/src/adminspielstand.ts`). `sbRoh` verträgt leere Antworten. |
| 5 | 728fa1c7d4 | Freigaben in der Admin-Welt: Laden, Bank, Quests, Handel unter Admins, Reisen, Handwerk, Etappe-1-Aktionen. Beute kommt direkt in den Rucksack. Kein Tod (`Sim.keinTod`). Handel nie über die Weltgrenze. |
| 6 | f04b918f42 | **Etappen je Welt:** `shared/etappen.ts` (`etappeAn(n, welt)`, `teilAn`, `etappeFuer`, `etappeIrgendwo`), Server-Umgebung `ETAPPE<n>_WELTEN = alle\|admin\|aus`, Nachricht `{t:"etappen", an}`, `client/src/etappenbrowser.ts`. |

- **Weltzustand je Welt** (Entscheidung des Nutzers 07.12., KANON): Bäume, Adern, Pflanzen, Seelenlichter, Fanggründe, Kräuter, Wurmäcker und Bodenbeute gelten nur in der Welt, in der es passiert ist.
  - `server/src/sammeln.ts`: ein Zustand je Welt, Meldungen nur an dieselbe Welt, eigenes Nachwachsen. `inventar.ts`: Bodendinge tragen `welt`.
  - Sammeln und Bodenbeute sind in der Admin-Welt damit freigegeben. Beute aus Admin-Zonen liegt am Boden der Admin-Welt.
  - Riftmere 1 verhält sich wie vorher. Test: `weltzustand` (beide Richtungen, Nachwachsen je Welt, Boden).
- **Tod in der Admin-Welt** (Entscheidung des Nutzers 07.12.): wie in Riftmere 1 – Sachen fallen aus dem Admin-Stand auf den Boden der Admin-Welt, Todeshaufen und Heimkehr ebenso. `Sim.keinTod` bleibt als Schalter, wird aber nicht mehr gesetzt.
  - Die Admin-Welt zählt in keiner Statistik: Sitzungen, Siege, Bosssiege, Quests, XP und Tode.
  - Test: `tod-admin-welt` mit Gegenprobe Ben in Riftmere 1, echtes Konto unberührt. Riftmere 1: `tod-welt` unverändert grün.
- **Tod je Welt allgemein** (Präzisierung des Nutzers 07.12.):
  - Todeshaufen und Boden tragen die Welt, in der man starb (`server/src/weltzuordnung.ts`: Welt der aktiven Verbindung, sonst Kennung bzw. `WELT_NAME` des Servers). Man sieht und holt sie nur dort.
  - Die fallenden Sachen verlassen das Konto sofort.
  - Beim Betreten einer Welt liest der Server das Inventar frisch aus dem Konto (`inventarFrisch`, wartet auf laufendes Speichern). Ohne das brachte ein Server mit altem Speicherstand die gefallenen Sachen zurück; die Gegenprobe zeigte genau diese Doppelung.
  - Test `tod-welten`: zwei Spielserver (r1/r2) an einer gemeinsamen Ersatz-Datenbank. Tod in A, in B nichts, zurück in A aufheben, am Ende genau der alte Stand.
  - **Grenze, vor mehreren Servern lösen:** Die Gerätesperre (`sitz.ts`) gilt nur je Server. Wer zugleich in zwei Welten auf verschiedenen Servern angemeldet ist, könnte widersprüchlich schreiben. Vor Riftmere 2 auf eigenem Server braucht es eine kontoweite Sperre (z. B. Tabelle mit Lebenszeichen; Migration nur mit Okay).
- „frisch“ startet wie eine neue Figur auf Ankerholm. „mittel“ und „max“ starten nicht dort.
- **Für den Gesamttest des Nutzers (Ziel 11.12.)** braucht es:
  1. die Ausgabe mit diesem Zweig,
  2. Migration 061 eingespielt,
  3. auf Render `ETAPPE1_WELTEN=admin`, die Einzel-Schalter JAGD, SPLITTERNETZ, SCHMUCK, LAGERSCHEIN, REISE_OHNE_PAUSE und GRUENDER leer.
- Bedienung für Spielstand und Teleport baut Oberfläche, die Schnittstellen sind abgestimmt.
- **Tests:**
  - `admin-stand`: Weiche mit mitschreibender Ersatz-Datenbank.
  - `admin-speicher`
  - `admin-spielstand-welt`: Ende zu Ende, mit Gegenproben für Laden, Bank, Gründer-Pet und Riftmere 1.
  - `etappen`: jede Stelle einzeln für beide Welten.
  - `etappen-welt`: Server mit `ETAPPE1_WELTEN=admin`.
  - `film`
  - `reise-pause`: Quelltextmuster angepasst.
  - Alle neuen Tests müssen in die Liste der Integration.

### Etappe 1 (live 14.12., nur über `ausgabe/naechste`)
- `claude/etappe1-systeme` (325a26685c) ist in `ausgabe/naechste`.
- `claude/etappe1-ausbau` (23b4a94966): Scheinstadt `etappe1` und Stufe je Splitterstein `splitterstein_<id>`, Interaktionen erben die Stufe ihres Objekts. Ist in `ausgabe/naechste`.
- `claude/etappe1-aufraeumen` (a0a63dbd0e): Steinmodelle nur über `markeDa`. `steinMarkeDa` übersah die Hälfte `etappe1` – der Splitterstein wäre vor dem 14.12. sichtbar gewesen. Ist in `ausgabe/naechste`. `steinMarkeDa`/`steinSchluessel` räumt Oberfläche nach dem 14.12. auf.
- Am 14.12.: `ETAPPE1_AN = true` bzw. Render `ETAPPE1_WELTEN=alle`.

### Ältere Arbeit auf `claude/systeme` (44845ed9b8)
- Davon sind auf feature bzw. live: #244 Raster, Änderungsversand `zd` (Notschalter `ZDELTA=aus`), Filmmodus, Admin-Welt.
- **Etappe-2-Spezialangriff 9bde5eeeba** liegt dort, abgeschaltet (`ETAPPE2_AN=false`, `shared/etappe2.ts`, `shared/spezial.ts`). **Nicht vor dem 14.12. anfassen.**
  - Wenn Etappe 2 kommt: in `shared/etappen.ts` STANDARD um `2: ETAPPE2_AN ? "alle" : "aus"` ergänzen und die Etappe-2-Schalter auf `teilAn(2, …)` umstellen.
- Hetzner vorbereitet (`HETZNER_AN=false`, `WELT=admin` für einen reinen Admin-Server), Render bleibt Notausgang.

---

## 2. Offene Punkte

1. **Spieltakt:** Abnahme 2 des Nutzers in der Admin-Welt abwarten, dann Feinschliff, dann live für alle. Das ist der einzige laufende Punkt. Sonst bereitstehen, falls Integration beim Zusammenführen oder bei Migration 061 etwas braucht.
2. **Admin-Spielstand:**
   - Migration 061 einspielen (Integration + Okay des Nutzers).
   - Bedienung durch Oberfläche.
3. **Etappe 1 zum 14.12.:** Integration bei Bedarf unterstützen.
4. **Performance:** Grenze sichtbarer Spieler auf dem Handy, kompaktere Kodierung. **NICHT anfangen** (Leitstelle 07.12., Ansage des Nutzers: nur Laufendes fertig machen).
5. **Etappe 2:** nach dem 14.12. (siehe oben und KANON „Skilling-Bosse – Beute im Detail“).
6. Ältere Issues `rolle:systeme` (#215, #186, #179, #172, #171, #156, #155, #141): nur nach Rückfrage bei der Leitstelle.

---

## 3. Stolperfallen dieser Sitzung (zusätzlich zur Vorgänger-Übergabe)

- **2-Hz-Tests:** Das Testbündel `test/sim.gebaut.mjs` braucht den ausdrücklichen Export von `TICK`/`DT` aus `shared/config` (Mehrdeutigkeit mit `kampfwerte`). Bei Testläufen immer die **letzte Zeile** lesen, nicht nur nach ✗ suchen: Ein Absturz zeigt kein ✗.
- **Alte Serverprozesse** blockieren Ports: vor Welttests `pkill -f server/dist/server.js`.
- **Postgres für Migrationstests:** `/usr/lib/postgresql/16/bin/initdb` als Benutzer `postgres` in einem Ordner unter `/tmp`, den postgres lesen darf. Dann `supabase_nachbildung.sql` und alle Migrationen 001–060 einspielen, danach den Test der neuen Migration.
- **Admin-Welt:**
  - Die Kennung `admin:<uuid>` darf nie ungeprüft in `istAdmin` o. Ä. landen, die UUIDs erwarten (dort `echt()`).
  - Neue Datenbankzugriffe in der Weiche (`adminstand.ts`) eintragen, sonst werden sie in der Admin-Welt blockiert.
- **Etappen je Welt:**
  - Neue Etappe-1-Stellen nie mit `ETAPPE1_AN` prüfen, sondern mit `teilAn(1, env, welt)` (Server) bzw. `etappeHier(1)`/`teilAn(1, undefined)` (Browser).
  - Daten, die beim Laden feststehen, mit `etappeIrgendwo(n)` laden und bei Gebrauch je Welt prüfen.
- **Konflikte vermeiden:** Admin-Teleport (feature-Hotfix) und Admin-Spielstand (ausgabe) ändern bewusst verschiedene Zeilen in `welt.ts`, `client/welt.ts` und `film.ts`. In `test/film.test.mjs` hängen beide Prüfungen in Abschnitt 3 an; beim Zusammenführen beides behalten.
