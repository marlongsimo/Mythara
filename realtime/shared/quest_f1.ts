/*
 * Riftmere – Quest F1 „Ende des Grases“ (Phase 9), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-9.md. QUER: Start in Graufurt bei Fährmann Kord Weller (Phase 7), Weg über das Ostufer in die Glutsande, Abgabe in Glutbrunn.
 * Kord gibt einen Brief nach Glutbrunn mit – seit die Kette riss, kam keine Antwort. Die Wegmarke „Ende des Grases“, Karawanenräuber am Kanal,
 * Händlerin Selma Dornfeld in der Karawanenrast liest den Brief und lacht: Er ist zwanzig Jahre alt.
 * Lohn: Fernkampf 3.000, Stärke 3.000, Defense 2.000 XP, 600 Splitter, 2 Questpunkte; Wegstein-Ziel Glutbrunn.
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Inhalte Phase 9/10, 9c0d16bd und e7f482af).
 * Stellen: shared/quest_f_orte.ts. Liste: doku/quests/f-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";
import { D2 } from "./quest_d2";
import { KORD, GRASENDE, KANAL, GLUTBRUNN } from "./quest_f_orte";

export const F1 = "glutsande_ende_des_grases";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };

const { buch } = questInhalt(F1);
export const QUEST_F1: QuestDef = {
  id: F1, ...buch,
  geber: "kord", abgabe: "selma",
  figuren: [
    { id: "kord", name: "Kord Weller", modell: "npc.kord", x: KORD[0], y: KORD[1], blick: [-1, 0] },
    { id: "selma", name: "Selma Dornfeld", modell: "npcfrau3d", x: GLUTBRUNN.selma[0], y: GLUTBRUNN.selma[1], blick: [0, 1] },
  ],
  ...questAblauf(F1),
  objekte: [
    { id: "f1_grasende", name: "Wegmarke „Ende des Grases“", x: GRASENDE[0], y: GRASENDE[1], modell: "stelle", tat: "untersuchen", tatText: "Die Wegmarke lesen", weit: 3,
      text: "Ein Stein, halb im Sand. Eingemeißelt: „Ende des Grases. Wasser: drei Tage.“ Jemand hat die Drei durchgestrichen und eine Eins daneben gekratzt.",
      schon: "„Wasser: drei Tage.“ Oder einer.", sonst: [{ wenn: NEU, text: "Ein Stein, halb im Sand. Hier hört das Gras auf." }, { wenn: FERTIG, text: "Ein Stein, halb im Sand. Hier hört das Gras auf." }] },
  ],
  punkte: 2,
};
