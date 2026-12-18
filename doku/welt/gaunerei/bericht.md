# Gaunerei – Zuarbeit der Welt zu Issue #344 (Stand 09.12.2026)

Alles Daten und Vorschläge, nichts davon ist im Spiel sichtbar. Dateien in diesem Ordner:
`abkuerzungen_welt.json`, `truhen_vorschlag.json`, `figurenklassen.json`.

## 1. Abkürzungen
**Prüfung der 26 Stellen** (Regeln aus #344: Von/Nach begehbar, Lücke ≤ 40, dazwischen nur gesperrt, Fußweg ≥ 200, ≥ 45 Felder von Quest- und Kampforten, in Orten ≥ 15 von Figuren; Gehraster aus Gelände + Objekten, Quellen `shared/quests.ts` und `welt/questkampforte.json`):
- **16 ok** unverändert.
- **2 verschoben** (neue Von/Nach in der Datei, Original im Hinweis): `ab_furtklamm_sprung`, `ab_strom_bei_glutbrunn_west`.
- **8 offen** (mit Grund in `hinweis`):
  - Lücke > 40, an der Stelle keine schmalere Querung im Umkreis von 70 Feldern: `ab_steinhag_schwimmstrecke` (54), `ab_klamm_bei_klammnest` (52), `ab_steinbockgrat` (51), `ab_drachenzahn_kluft` (54). Entscheidung Big Update: Regel auf ≤ 55 lockern oder die Stelle streichen.
  - Quest-Abstand: `ab_moorsteg_am_rabenmoor` und `ab_schilfseil_ueber_den_moorsee` (Waldmark, Quests liegen dicht) sowie `ab_strom_bei_glutbrunn_mitte` (23 < 45). Bei Quest-Abstand ≥ 15 (Kampforte weiter ≥ 45) geht Moorsteg und Schilfseil mit Verschiebung (Vorschlag im Hinweis), Glutbrunn Mitte besteht dann unverändert.
  - `ab_furtklamm_seil`: Ende liegt in gesperrtem Gelände, 3 Felder von einem Questort, keine Ausweichstelle. Streichen oder neu setzen.

**Wall-Stellen** (`wall_stellen`, 13 Stück, neu auf den neuen Mauerringen gerechnet; die 14 alten lagen am alten Verlauf): Weidenhain 2 (Stufe 5/8), Graufurt 1 (15), Haferstedt 2 (20/23), Kielmund 2 (25/28), Hügelgrund 2 (30/33), Steinhag 2 (40/43), **Glutbrunn 1 (45)**, **Rotbucht 1 (55)**. Regeln: Ring-Mitte ≥ 14 Felder vom Tor (Graufurt 8), Fußweg ≥ 40, Kampforte ≥ 45, Figuren ≥ 15, Von/Nach je 2,5 Felder innen/außen (Lücke 5).
**Grauwacht und Rotlehm haben keine Stelle mehr:** Der Ring besteht dort fast nur aus Toren und Lücken; was an Mauer bleibt, liegt zu nah am Tor oder auf unbegehbarem Gelände. Waldmark bleibt ohne Stelle (nur ein Tor).

Noch offen: Marker und Modelle (Baumstamm, Seil, Trittsteine, Klettergriffe, Spaltenblende) und die Auslöser je Stelle; die kommen, sobald die Liste mit Big Update abgestimmt ist.

## 2. Truhen (30, Stufe ≤ 40)
`truhen_vorschlag.json`: id, art, x, y, stufe (Mindeststufe der Gaunerei je Art: Holzkiste 1, beschlagen 10, Fischerkiste 15, Eisentruhe 20, Kassette 30), lager. 6 Holzkisten, 7 beschlagene Truhen, 5 Fischerkisten, 4 Eisentruhen, 8 Kassetten.
Jede Truhe steht 3–11 Felder vom Mittelpunkt ihres Lagers (Lagerplan v2), auf begehbarem Gelände, außerhalb von Gebäude- und Objektkollision, ≥ 25 Felder von Questorten und Quest-Kampforten, ≥ 6 Felder von der nächsten Truhe. Lurchbucht und Irrlichtmoor liegen zu nah an Quests und fehlen; dafür Riffküste (zweite Kiste) und Dschungelpfad.

## 3. Figurenklassen
`figurenklassen.json`: Figuren-Id → Klasse für Waldmark bis Steinhag. Quellen: Ortsfiguren und Läden aus `shared/laeden.ts`, Figuren aus den Regionen (`spiel.json`). Ausgenommen: alle Figuren, deren Id in `shared/quest*.ts` vorkommt (z. B. `steinhag_taverne`, `steinhag_allerlei`, `steinhag_stollenwache`), Meister und Zunft (Meisterschmied, Meisterfischer, Zunftmeisterin), Kinder (`junge`, `muellerjunge`), Fährmann, Lene, Bankschalter, Bindestein-Figuren sowie alle Orte der Glutsande und Ockerlande (Rotlehm, Sandquell, Glutbrunn …, kommen später).
Zuordnung: Läden und Trödler = `haendler_1` (Waldmark bis Fahle Weiten), `haendler_2` (Fahle-Weiten-Ost), `haendler_3` (Steinhag); Torwachen Kielmund/Steinhag `wache_2`, Wachen in Waldmark/Graufurt `wache_1`; Burgvogt Steinhag `adliger_1`; Matrosen und Fischleute `angler`; Marktrufer und Ausrufer `marktkunde`; Wanderer `fuhrmann`; Bauern `bauer`; Handwerker `handwerker`. Das ist ein Vorschlag, die Zielstufen stehen in `shared/gaunerei.ts`.
