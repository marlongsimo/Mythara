/*
 * Riftmere – Quest S8 „Der Graupelz“ (Süden, Block S), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/sueden.md. Bodo Span in Erlengrund: Ein Alpha-Wolf reißt die Zugpferde. QUER: Förster Hartwig im Nordwald kennt die Spur.
 * Hartwig fragen, drei Spuren im Erlengrund-Wald lesen, den Graupelz in der Waldsenke stellen (Mini-Gegner, kein Boss, erscheint selten mit zwei Wölfen).
 * Danach hängt sein Fell an der Wand der Sägemühle (Schalter s8_trophaee). Lohn aus vorhandenen Gegenständen: Stärke 800, Geschick 400 XP, 2 Heiltränke, 150 Splitter, 1 Questpunkt.
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Einbau Süden #126, Anschlüsse #134). Stellen aus der Welt (#120). Liste: doku/quests/s-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";
import { ERLENGRUND, BODO, HARTWIG } from "./quest_s_orte";
import { S4 } from "./quest_s4";

export const S8 = "erlengrund_der_graupelz";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
const SPUREN = ["spur_1", "spur_2", "spur_3"];

const { buch } = questInhalt(S8);
export const QUEST_S8: QuestDef = {
  id: S8, ...buch,
  geber: "bodo",
  figuren: [BODO, HARTWIG],
  ...questAblauf(S8),
  objekte: [
    ...SPUREN.map((id, i) => ({ id: "s8_" + id, name: ["Pfotenabdruck", "Gerissener Zaunpfahl", "Graue Haare an der Rinde"][i], x: ERLENGRUND.spuren[i][0], y: ERLENGRUND.spuren[i][1],
      modell: "stelle", tat: "untersuchen" as const, tatText: "Die Spur lesen", weit: 2.5,
      text: ["Ein Abdruck, groß wie deine Hand. Daneben zwei kleinere. Hartwig hatte recht ({n:spuren}).", "Der Pfahl ist zerbissen, nicht zerbrochen. Er war hungrig ({n:spuren}).",
        "Graues Haar, hoch an der Rinde. Hier reibt er sich. Die Senke ist nah ({n:spuren})."][i],
      schon: "Die Spur des Graupelzes.", sonst: [{ wenn: NEU, text: "Waldboden." }, { wenn: FERTIG, text: "Waldboden." }, { wenn: { offen: ["hartwig"] }, text: "Waldboden. Was du hier suchst, weiß Hartwig." }] })),
  ],
  schalter: { s8_trophaee: FERTIG },
  /* Das Fell des Graupelzes an der Wand der Sägemühle (6389 | 7002), sichtbar nach der Quest (#134, QuestDef.deko) */
  deko: [{ id: "trophaee_graupelz", glb: "img/objekte3d/sueden/trophaee_graupelz.glb", x: 6389, y: 7002, h: 1.8, dreh: 90, sichtbar: FERTIG }],
  punkte: 1,
};
