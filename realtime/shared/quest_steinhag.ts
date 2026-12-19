/*
 * Riftmere – kleine Stadt-Quests der Hauptstadt Steinhag (#167, doku/konzepte/hauptstaedte.md), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Entscheidung des Nutzers (27.11.): 3–5 kleine Stadt-Quests, quer zu bekannten Orten. Stellen aus der gebauten Stadt (Welt 726587099, welt/regionen/fl_216_183):
 * Bergmarkt (6982 | 5897), Fischerhäuser am Seeufer (6954–6969 | 5862–5865), Burgplatz (7053 | 5865), Ringmauer mit Ecktürmen (6936–7074 × 5861–5951),
 * Eingang zum Stollen der Bergmannszunft (7066 | 5945), Taverne mit Herd (7010 | 5879).
 *  – „Die Burgwache“: Hauptfrau der Vogtsburg – nachts die vier Posten der Ringmauer abgehen, einen schlafenden Wächter wecken, dazu der Dieb vom Bergmarkt
 *    (Jakob Kiesel vermisst einen Beutel Sterneisen, drei Spuren, ein Junge am Steg). QUER: Bericht an Wigand Fels in Grauwacht, der Fenn bei Merit Stahl unterbringt.
 *    Seit der Questprüfung (09.12.) mit „Der Dieb vom Bergmarkt“ (steinhag_dieb_vom_bergmarkt) zusammengelegt.
 *  – „Eintopf für die Kumpel“: Wirt Ruprecht Talg schickt heißen Eintopf zur Zunftwache am Stollen und zu Steiger Wendel am Erzberg (Kochen).
 * Alle nach H1 („Über den Pass“, die Stadt ist offen). Entwurf (shared/quest_entwuerfe.ts), bis die Stadt gebaut ist (#167: Welt, Figuren, Systeme).
 * Keine neuen Gegenstände: Sterneisen-Erz, Bauerneintopf (Rezept am Herd) gibt es schon.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed, QuestFigur, Voraussetzung } from "./questbau";
import { H_QUESTS } from "./hochlande";
import { WIGAND, WENDEL } from "./quest_h_orte";

type Feld = [number, number];
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };

/* ───── Stellen (Plan der Welt, a29fc0ee) ───── */
const SPUREN: Feld[] = [[6984, 5898.5], [6975.5, 5880.5], [6962.5, 5867.5]];   /* hinter dem Bergmarkt · Gasse zum See · bei den Fischerhäusern */
const FENN_XY: Feld = [6949.5, 5866.5];                                      /* am Fischerhaus am Seeufer */
const POSTEN: Feld[] = [[6938.5, 5863.5], [7071.5, 5931.5], [7071.5, 5948.5], [6938.5, 5948.5]]; /* Ecktürme der Ringmauer: Nordwest (am See), Ost, Südost, Südwest */
const SCHLAEFER_XY: Feld = [7069.5, 5946.5];
const BURGPLATZ: Feld = [7053, 5868];
const ZUNFT_ABSTIEG: Feld = [7065.5, 5944.5];

/* ───── Figuren (Bewohner aus shared/laeden.ts behalten Namen, Modell und Platz) ───── */
const JAKOB: QuestFigur = { id: "jakob", name: "Jakob Kiesel", modell: "npc.haendler_sued", x: 6982, y: 5897.4, blick: [0, -1] };        /* steinhag_allerlei */
const FENN: QuestFigur = { id: "fenn", name: "Fenn", modell: "npc.junge", x: FENN_XY[0], y: FENN_XY[1], blick: [1, 0] };
const RAGNHILD: QuestFigur = { id: "ragnhild", name: "Hauptfrau Ragnhild", modell: "stadtwache3d", x: BURGPLATZ[0], y: BURGPLATZ[1] - 1.5, blick: [0, 1] };
const SCHLAEFER: QuestFigur = { id: "wachmann_kuno", name: "Wachmann Berno", modell: "stadtwache3d", x: SCHLAEFER_XY[0], y: SCHLAEFER_XY[1], blick: [-1, 0] };
const RUPRECHT: QuestFigur = { id: "ruprecht", name: "Ruprecht Talg", modell: "npc.alter_bauer", x: 7010, y: 5879.8, blick: [0, 1] };     /* steinhag_taverne */
const ZUNFTWACHE: QuestFigur = { id: "zunftwache", name: "Zunftwächter Gero", modell: "stadtwache3d", x: ZUNFT_ABSTIEG[0] - 2, y: ZUNFT_ABSTIEG[1], blick: [1, 0] };

/* ══════════════ „Die Burgwache“ (mit „Der Dieb vom Bergmarkt“) ══════════════
 * Seit der Questprüfung (Nutzer 09.12., doku/quests/questpruefung.html) eine Quest: Hauptfrau Ragnhild schickt dich nachts auf die Ringmauer.
 * Berno, der schlafende Wachmann, hat „mit geschlossenen Augen“ einen kleinen Dieb vom Bergmarkt zum See laufen hören – Jakob Kiesel vermisst
 * einen Beutel Sterneisen. Drei Spuren, Fenn am Steg, Jakob bekommt sein Eisen zurück. Den Wachbericht bringst du Wigand Fels in Grauwacht;
 * Wigand legt bei seiner Hauptfrau Merit Stahl ein Wort für Fenn ein (der frühere Weg nach Graufurt entfällt).
 * Die alten Schritte der Burgwache stehen vorn in unveränderter Reihenfolge (Umrechnung nach Position, shared/quest_umbau.ts),
 * die des Diebs sind angehängt (spur_1–3, fenn, dazu jakob für die frühere Abgabe); der alte Schritt „merit“ entfällt. */
export const STEINHAG_BURGWACHE = "steinhag_die_burgwache";
const PO = ["posten_1", "posten_2", "posten_3", "posten_4"];
const POSTEN_TEXT = [
  "Der Nordwestturm am See. Der Wind kommt vom Pass, kalt und still. Ein Fischer rudert spät heim.",
  "Der Ostturm beim Erzberg-Tor. In der Ferne glimmen die Laternen am Bergwerk.",
  "Die Südostecke. Hier sollte Berno stehen.",
  "Die Südwestecke. Von hier sieht man die Laternen am Furt-Tor. Alles ruhig.",
];
const SP = ["spur_1", "spur_2", "spur_3"];
const SPUR_TEXT = [
  "Hinter dem Stand liegt eine Kiste umgekippt. Im Staub: kleine Schuhabdrücke, barfuß fast. Sie führen zur Gasse hinunter zum See.",
  "In der Gasse hängt ein Fetzen Stoff an einem Nagel. Grob gewebt, voller Fischschuppen.",
  "Am Steg: nasse Fußspuren, die zu den Fischerhäusern führen. Und ein Sterneisen-Brocken, der jemandem aus der Tasche gefallen ist.",
];
const quest_steinhag_burgwacheDaten = questInhalt(STEINHAG_BURGWACHE);
export const QUEST_STEINHAG_BURGWACHE: QuestDef = {
  id: STEINHAG_BURGWACHE, ...quest_steinhag_burgwacheDaten.buch,
  geber: "ragnhild",
  figuren: [RAGNHILD, SCHLAEFER, JAKOB, FENN, WIGAND],
  ...questAblauf(STEINHAG_BURGWACHE),
  objekte: [
    ...PO.map((id, i) => ({ id: "bw_" + id, name: "Wachposten", x: POSTEN[i][0], y: POSTEN[i][1], modell: "stelle", tat: "benutzen" as const, tatText: "Nach dem Rechten sehen", weit: 3,
      text: POSTEN_TEXT[i] + " ({n:posten})", schon: "Dieser Posten ist abgegangen.",
      sonst: [{ wenn: NEU, text: "Ein Wachposten auf der Mauer." }, { wenn: FERTIG, text: "Ein Wachposten auf der Mauer. Berno ist wach. Meistens." }] })),
    ...SP.map((id, i) => ({ id: "sd_" + id, name: ["Umgekippte Kiste", "Stofffetzen", "Nasse Spuren"][i], x: SPUREN[i][0], y: SPUREN[i][1], modell: "stelle", tat: "untersuchen" as const,
      tatText: "Genauer ansehen", weit: 2.5, text: SPUR_TEXT[i] + " ({n:spuren})", schon: "Hier warst du schon.",
      sonst: [{ wenn: NEU, text: "Nichts Besonderes." }, { wenn: FERTIG, text: "Nichts Besonderes mehr." }, { wenn: { offen: [i ? SP[i - 1] : "kuno"] }, text: "Hier ist nichts – noch nicht." }] })),
  ],
  punkte: 2,
  /* Questprüfung 09.12. (#307): „steinhag_dieb_vom_bergmarkt“ ist hier aufgegangen – alte Stände rechnet der Motor beim Login um; „(abgabe)“ = die alte Abgabe von A, gesetzt, wenn A fertig war; „merit“ (Rückweg nach Graufurt) entfällt */
  nimmtAuf: [{ id: "steinhag_dieb_vom_bergmarkt", punkte: 1, schritte: [{ alt: "spur_1", neu: "spur_1" }, { alt: "spur_2", neu: "spur_2" }, { alt: "spur_3", neu: "spur_3" }, { alt: "fenn", neu: "fenn" }, { alt: "merit", neu: "merit" }, { alt: "(abgabe)", neu: "jakob" }] }],
  belohnungAlt: { xp: { defense: 1500 }, splitter: 250 },
};

/* ══════════════ „Eintopf für die Kumpel“ ══════════════ */
export const STEINHAG_EINTOPF = "steinhag_eintopf_fuer_die_kumpel";
const quest_steinhag_eintopfDaten = questInhalt(STEINHAG_EINTOPF);
export const QUEST_STEINHAG_EINTOPF: QuestDef = {
  id: STEINHAG_EINTOPF, ...quest_steinhag_eintopfDaten.buch,
  geber: "ruprecht",
  figuren: [RUPRECHT, ZUNFTWACHE, WENDEL],
  ...questAblauf(STEINHAG_EINTOPF),
  aufgabe: true, aufgabeSeit: "2026-12-09T18:00:00Z", punkte: 1, /* wer sie vorher fertig hatte, behält den Questpunkt */
};
