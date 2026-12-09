/*
 * Riftmere – Umbau der Quests nach der Questprüfung (Nutzer 09.12., doku/quests/questpruefung.html): 64 → 51 Quests.
 * Acht Quests gehen in eine andere auf (UMBAU), ihre alten Stände rechnet der Questmotor einmal beim Login um (Systeme, #307).
 *
 * UMBAU_ALT: die Schrittlisten, Belohnungen und Questpunkte VOR dem Umbau (Stand feature/realtime-engine 09.12.). Damit liest der Motor alte Stände
 * (Schritt-Bits in dieser Reihenfolge, Zähler der Schritte mit anzahl) und schreibt sie über die Schritt-IDs in die neue Quest. Nie ändern.
 * UMBAU: bleibt = die Quest, die bleibt (Kennung unverändert); nimmtAuf = die aufgelöste Quest und die Schritte, die in „bleibt“ zu ihr gehören.
 *   · Schritt-IDs sind in der neuen Quest dieselben wie in der alten (A oder B); umbenannt = alte ID → neue ID, falls nötig.
 *   · Alte Quest A fertig ⇒ alle Schritte in nimmtAuf[].schritte gesetzt; A gilt weiter als „fertig“, wenn diese Schritte in „bleibt“ erledigt sind
 *     (Voraussetzungen, Läden, Questbuch).
 *   · Lohn und Questpunkte von „bleibt“ sind die Summe von A und B; wer A schon fertig hatte, bekommt den Teil aus UMBAU_ALT[A] nicht noch einmal.
 */
import type { Belohnung } from "./questbau";

export interface AltQuest { id: string; punkte: number; belohnung: Belohnung; schritte: { id: string; anzahl?: number }[] }
export interface Umbau { bleibt: string; nimmtAuf: { id: string; schritte: string[]; umbenannt?: Record<string, string> }[]; umbenannt?: Record<string, string> }

export const UMBAU_ALT: Record<string, AltQuest> = {
  weidenhain_schilf_und_schnur: { id: "weidenhain_schilf_und_schnur", punkte: 1, belohnung: {"berufe":{"fischen":250,"kochen":120},"gegenstaende":[{"g":"wurm","n":20}]},
    schritte: [{ id: "wuermer", anzahl: 3 }, { id: "fang", anzahl: 3 }, { id: "braten" }] },
  schilfsee_der_alte_hecht: { id: "schilfsee_der_alte_hecht", punkte: 1, belohnung: {"berufe":{"fischen":600},"splitter":80,"gegenstaende":[{"g":"wurm","n":20}]},
    schritte: [{ id: "koeder", anzahl: 3 }, { id: "hecht" }, { id: "lambert" }] },
  kueste_der_kraeuterhof: { id: "kueste_der_kraeuterhof", punkte: 1, belohnung: {"berufe":{"kraeuterkunde":2500},"splitter":300},
    schritte: [{ id: "samen" }, { id: "ableger" }, { id: "beet_1" }, { id: "beet_2" }, { id: "traenke", anzahl: 2 }] },
  summweide_der_verschwundene_stock: { id: "summweide_der_verschwundene_stock", punkte: 1, belohnung: {"berufe":{"kraeuterkunde":400},"splitter":50,"gegenstaende":[{"g":"kleiner_heiltrank"}]},
    schritte: [{ id: "summen_1" }, { id: "summen_2" }, { id: "summen_3" }, { id: "stock" }, { id: "blumen", anzahl: 6 }, { id: "mira" }] },
  heckenhof_saat_und_kraehen: { id: "heckenhof_saat_und_kraehen", punkte: 1, belohnung: {"berufe":{"handwerk":300,"kochen":200},"splitter":60,"gegenstaende":[{"g":"brot","n":2}]},
    schritte: [{ id: "kraehen", anzahl: 3 }, { id: "tuch" }, { id: "scheuche" }, { id: "braten" }] },
  heckenhof_schafe_zaehlen: { id: "heckenhof_schafe_zaehlen", punkte: 1, belohnung: {"xp":{"geschick":300},"splitter":50,"gegenstaende":[{"g":"kuhfleisch","n":2}]},
    schritte: [{ id: "schaf_1" }, { id: "schaf_2" }, { id: "schaf_3" }, { id: "schaf_4" }, { id: "schaf_5" }, { id: "gatter" }] },
  kueste_die_suedstrasse: { id: "kueste_die_suedstrasse", punkte: 2, belohnung: {"xp":{"staerke":2000,"fernkampf":2000,"defense":1500},"splitter":400},
    schritte: [{ id: "spur_1" }, { id: "spur_2" }, { id: "raeuber_knueppel", anzahl: 2 }, { id: "raeuber_schleuder", anzahl: 2 }, { id: "wagen" }] },
  weidenhain_briefe_nach_sueden: { id: "weidenhain_briefe_nach_sueden", punkte: 1, belohnung: {"xp":{"geschick":300},"splitter":100},
    schritte: [{ id: "brief_rike" }, { id: "brief_imme" }, { id: "brief_ebba" }, { id: "brief_bodo" }, { id: "brief_odila" }, { id: "brief_kuno" }] },
  kueste_was_das_wrack_verschweigt: { id: "kueste_was_das_wrack_verschweigt", punkte: 2, belohnung: {"xp":{"staerke":3000,"geschick":3000,"defense":3000},"splitter":800},
    schritte: [{ id: "raeuber_saebel", anzahl: 2 }, { id: "raeuber_armbrust", anzahl: 2 }, { id: "kiste" }, { id: "bertold" }, { id: "merit" }, { id: "kapitaen" }, { id: "logbuch" }] },
  kielmund_lichter_im_nebel: { id: "kielmund_lichter_im_nebel", punkte: 1, belohnung: {"xp":{"staerke":1200,"defense":1200},"splitter":300},
    schritte: [{ id: "kisten" }, { id: "wiebke" }, { id: "licht_1" }, { id: "licht_2" }, { id: "licht_3" }, { id: "raeuber", anzahl: 2 }, { id: "liste" }] },
  kueste_netze_fuer_die_moewenbucht: { id: "kueste_netze_fuer_die_moewenbucht", punkte: 1, belohnung: {"berufe":{"fischen":1500,"kochen":1500,"handwerk":800},"splitter":250},
    schritte: [{ id: "netz" }, { id: "netz_geben" }, { id: "heringe", anzahl: 5 }, { id: "raeuchern", anzahl: 3 }] },
  kielmund_suppe_fuer_die_altstadt: { id: "kielmund_suppe_fuer_die_altstadt", punkte: 1, belohnung: {"berufe":{"fischen":800,"kochen":800},"splitter":200},
    schritte: [{ id: "fischmarkt" }, { id: "heringe", anzahl: 3 }, { id: "bente" }, { id: "suppe", anzahl: 2 }, { id: "raeuchern", anzahl: 5 }, { id: "speisung" }] },
  grauwacht_grab_des_hauptmanns: { id: "grauwacht_grab_des_hauptmanns", punkte: 3, belohnung: {"xp":{"staerke":1000,"defense":1000,"lp":500},"splitter":600,"gegenstaende":[{"g":"klinge_hauptmann"}]},
    schritte: [{ id: "abstieg" }, { id: "waechter", anzahl: 2 }, { id: "siegel" }, { id: "hauptmann" }, { id: "klinge" }] },
  grauwacht_fahnenflucht: { id: "grauwacht_fahnenflucht", punkte: 2, belohnung: {"xp":{"staerke":1000,"geschick":600},"splitter":400},
    schritte: [{ id: "lager" }, { id: "tjark" }] },
  steinhag_die_burgwache: { id: "steinhag_die_burgwache", punkte: 1, belohnung: {"xp":{"defense":1500},"splitter":250},
    schritte: [{ id: "posten_1" }, { id: "posten_2" }, { id: "posten_3" }, { id: "posten_4" }, { id: "kuno" }, { id: "wigand" }] },
  steinhag_dieb_vom_bergmarkt: { id: "steinhag_dieb_vom_bergmarkt", punkte: 1, belohnung: {"xp":{"geschick":1500},"splitter":250},
    schritte: [{ id: "spur_1" }, { id: "spur_2" }, { id: "spur_3" }, { id: "fenn" }, { id: "merit" }] },
};

export const UMBAU: Umbau[] = [
];

/** Kennungen der aufgelösten Quests */
export const AUFGELOEST: string[] = UMBAU.flatMap((u) => u.nimmtAuf.map((a) => a.id));
