/*
 * Riftmere – Quest S1 „Der Heckenhof“ (Süden, Block S), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/sueden.md. Bäuerin Rike Heck auf dem Heckenhof, gleich südlich von Weidenhain: Krähen fressen die Saat.
 * Drei Krähenschwärme vertreiben, ein Hanftuch weben (Werkbank), die Vogelscheuche aus Hanftuch und Hanf aufstellen, für die Knechte einen Hasenbraten braten (Kochen 5,
 * Hasenfleisch vom Feldhasen – Fleisch ist erlaubt, Nutzer 27.11.). Sonst nur Vorhandenes: Hanf, Garn und Hanftuch gibt es schon.
 *
 * Seit dem Questumbau (09.12., doku/quests/questpruefung.html) gehört „Schafe zählen“ (früher heckenhof_schafe_zaehlen, S6) dazu: Schäfer Tamme am Pferch
 * vermisst fünf Schafe. Jedes Schaf ansprechen („Locken“) – es folgt dir (QuestFigur.folgt, shared/folgen.ts) –, am Pferch das Gatter schließen, Tamme Bescheid sagen.
 * Beide Teile laufen nebeneinander; abgegeben wird bei Rike. Früherer Titel „Saat und Krähen“.
 * Lohn: Holzkunst oder Schneiderei 300, Kochen 200, Geschick 300 XP, 2 Brot, 2 Kuhfleisch, 110 Splitter, 2 Questpunkte. Schafe: Modell schaf3d (#121).
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Einbau Süden #126, Anschlüsse #134). Stellen aus der Welt (#120). Liste: doku/quests/s-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed, QuestFigur, Option, Rede } from "./questbau";
import { HECKENHOF, RIKE, TAMME } from "./quest_s_orte";

export const S1 = "heckenhof_saat_und_kraehen";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };

/* ── Tammes Schafe (früher S6 „Schafe zählen“) ── */
const SCHAFE = ["schaf_1", "schaf_2", "schaf_3", "schaf_4", "schaf_5"];
const NAMEN = ["Berta", "Wolke", "die Graue", "Klecks", "die Alte"];
/** im Pferch (Zaun 6499–6509 × 6816–6825), wenn das Gatter zu ist */
const IM_PFERCH: [number, number][] = [[6501.5, 6818.5], [6504.5, 6820.5], [6507.5, 6822.5], [6502.5, 6823.2], [6506.5, 6818.2]];
const SCHAF_FIG: QuestFigur[] = SCHAFE.map((id, i) => { const [x, y] = HECKENHOF.schafe[i];
  return { id, name: `Schaf (${NAMEN[i]})`, modell: "schaf3d", x, y, blick: [0, 1], folgt: { wenn: { erledigt: [id], offen: ["gatter"] }, abstand: 1.5 + i * 0.6 },
    beiseite: { wenn: { erledigt: ["gatter"] }, dx: IM_PFERCH[i][0] - x, dy: IM_PFERCH[i][1] - y, blick: [0, 1] } }; });

const { buch } = questInhalt(S1);
export const QUEST_S1: QuestDef = {
  id: S1, ...buch,
  geber: "rike",
  figuren: [RIKE, TAMME, ...SCHAF_FIG],
  ...questAblauf(S1),
  objekte: [
    { id: "s1_scheuche", name: "Holzkreuz am Feld", x: HECKENHOF.scheuche[0], y: HECKENHOF.scheuche[1], modell: "stelle", tat: "benutzen", tatText: "Die Vogelscheuche bauen", weit: 3,
      braucht: { wenn: { hat: "stoff_hanf", anzahl: { g: "hanf", min: 2 } }, text: "Ein leeres Holzkreuz. Es fehlen ein Hanftuch und zwei Hand voll Hanf." },
      nehmen: [{ g: "stoff_hanf" }, { g: "hanf", n: 2 }],
      text: "Hanf in die Ärmel, das Tuch darüber, ein Knoten am Hals. Der Wind fährt hinein – und die Scheuche winkt.",
      schon: "Die Vogelscheuche winkt.", sonst: [{ wenn: NEU, text: "Ein leeres Holzkreuz am Feldrand." }, { wenn: FERTIG, text: "Die Vogelscheuche winkt." },
        { wenn: { offen: ["tuch"] }, text: "Ein leeres Holzkreuz. Erst die Krähen, dann das Tuch." }] },
    { id: "s6_gatter", name: "Gatter des Pferchs", x: HECKENHOF.pferch[0], y: HECKENHOF.pferch[1], modell: "stelle", tat: "benutzen", tatText: "Das Gatter schließen", weit: 3,
      braucht: { wenn: { erledigt: SCHAFE }, text: "Noch nicht alle da. Tamme zählt mit." },
      text: "Fünf Schafe drängen sich durch das Gatter. Du schiebst den Riegel vor.", schon: "Das Gatter ist zu.",
      sonst: [{ wenn: NEU, text: "Ein Gatter, das offen steht." }, { wenn: FERTIG, text: "Das Gatter ist zu." }, { wenn: { offen: ["gatter"] }, text: "Noch nicht alle da. Tamme zählt mit." }] },
  ],
  punkte: 2,
  /* Questprüfung 09.12. (#307): „heckenhof_schafe_zaehlen“ ist hier aufgegangen – alte Stände rechnet der Motor beim Login um; „(abgabe)“ = die alte Abgabe von A, gesetzt, wenn A fertig war */
  nimmtAuf: [{ id: "heckenhof_schafe_zaehlen", punkte: 1, schritte: [{ alt: "schaf_1", neu: "schaf_1" }, { alt: "schaf_2", neu: "schaf_2" }, { alt: "schaf_3", neu: "schaf_3" }, { alt: "schaf_4", neu: "schaf_4" }, { alt: "schaf_5", neu: "schaf_5" }, { alt: "gatter", neu: "gatter" }, { alt: "(abgabe)", neu: "gezaehlt" }] }],
  belohnungAlt: { berufe: { holzkunst: 150, schneiderei: 150, kochen: 200 }, splitter: 60, gegenstaende: [{ g: "brot", n: 2 }] },
};
