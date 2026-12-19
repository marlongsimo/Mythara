/*
 * Riftmere – Nebenquest „Der Einsiedler vom Spiegelsee“ (Phase 11, Hochlande), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-11.md (Block H, #161). Der Einsiedler sammelt Bergkräuter und schreibt die Geschichte der Hochlande.
 * Drei Eisenhut und drei Nebelkraut von den Schattenhängen bringen; am Grauhorn drei Steinmänner aufsuchen und ihre Inschriften lesen (Erkunden).
 * QUER: Mira Kräuterlieb in der Waldmark – der Einsiedler war einmal ihr Lehrer und hat das Tal verlassen, ohne Abschied. Mira schickt einen Gruß zurück.
 * Lohn: Kräuterkunde 2.500 XP, 300 Splitter, 1 Questpunkt; Schalter kessel_spiegelsee (der Kessel an der Einsiedelei, Welt d344565a).
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";
import { EINSIEDLER, MIRA, GRAUHORN } from "./quest_h_orte";
import { H_QUESTS } from "./hochlande";
import { H1 } from "./quest_h1";

export const H_EINSIEDLER = H_QUESTS.einsiedler;
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
const STEINE = ["stein_1", "stein_2", "stein_3"];
const INSCHRIFT = [
  "Auf einem flachen Stein, mit Kohle geschrieben und vom Regen fast verwischt: „Ebert, Hirte. Ging den Ziegen nach. Die Ziegen kamen wieder.“",
  "In den obersten Stein gekratzt: „Hier rasteten Ilse und Marten, Bergleute aus Steinhag. Sie wollten den Gipfel sehen. Sie haben ihn gesehen.“",
  "Ein Steinmann, höher als du, mit einem Wappen der alten Wacht: „Für die Wächterin vom Pass. Sie blieb, als wir gingen.“",
];

const { buch } = questInhalt(H_EINSIEDLER);
export const QUEST_H_EINSIEDLER: QuestDef = {
  id: H_EINSIEDLER, ...buch,
  geber: "einsiedler",
  figuren: [EINSIEDLER, MIRA],
  ...questAblauf(H_EINSIEDLER),
  objekte: STEINE.map((id, i) => ({ id: "he_" + id, name: "Steinmann", x: GRAUHORN.steinmaenner[i][0], y: GRAUHORN.steinmaenner[i][1], modell: "stelle", tat: "untersuchen" as const, tatText: "Die Inschrift lesen", weit: 2.5,
    text: INSCHRIFT[i] + " ({n:steine})", schon: "Diese Inschrift kennst du.",
    sonst: [{ wenn: NEU, text: "Ein Haufen aufgeschichteter Steine. Jemand hat etwas darauf geschrieben." }, { wenn: FERTIG, text: INSCHRIFT[i] }] })),
  schalter: { kessel_spiegelsee: FERTIG },
  punkte: 1,
};
