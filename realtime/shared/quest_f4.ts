/*
 * Riftmere – Quest F4 „Der Strom trägt“ (Phase 9, klein), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-9.md. Fischerin Nalia am Strom bei Glutbrunn: zwei Glutwelse fangen (Fischen 65), einen mit Salzkruste kochen (Kochen 65, Salz aus F2).
 * Lohn: Fischen 5.000, Kochen 5.000 XP, 300 Splitter, 1 Questpunkt; danach ist das Rezept „Glutwels mit Salzkruste“ am Herd frei.
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Inhalte Phase 9/10, 9c0d16bd und e7f482af). Liste: doku/quests/f-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";
import { F2 } from "./quest_f2";
import { STROM, GLUTBRUNN } from "./quest_f_orte";

export const F4 = "glutsande_der_strom_traegt";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };

const { buch } = questInhalt(F4);
export const QUEST_F4: QuestDef = {
  id: F4, ...buch,
  geber: "nalia",
  figuren: [{ id: "nalia", name: "Nalia", modell: "npcfrau3d", x: STROM.nalia[0], y: STROM.nalia[1], blick: [1, 0] }],
  ...questAblauf(F4),
  /* Das Rezept ist erst mit Nalia frei (danach für immer) */
  sperren: { herstellen: { glutwels_salzkruste: [{ wenn: NEU, text: "Wie man den Glutwels mit Salzkruste kocht, zeigt dir Nalia am Strom." }] } },
  aufgabe: true, aufgabeSeit: "2026-12-09T18:00:00Z", punkte: 1, /* wer sie vorher fertig hatte, behält den Questpunkt */
};
