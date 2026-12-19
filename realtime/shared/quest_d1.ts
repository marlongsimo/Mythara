/*
 * Riftmere – Quest D1 „Die Fährkette“ (Phase 7), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-7.md. Fährmann Kord Weller (Fährhaus Graufurt), Hauptfrau Merit Stahl (Bergfried), die Schmiedin der Stadt.
 * Merit gibt die Erlaubnis gegen das Wappen aus A2. 6 Splittereisenerz in der Furtklamm, an der Esse Barren, am Amboss 8 Kettenglieder (Quest-Rezept),
 * das Kettenschloss bei der Schmiedin (QUER: sie braucht Meilerpech gegen den Flussnebel – von Köhler Ulf im Nordwald, wie in C1), die Kette an der Winde des Westanlegers einhängen, erste Überfahrt mit Kord.
 * Lohn: 1.000 Schmieden-XP, 1.000 Bergbau-XP (Grenze aus Migration 048), 400 Splitter, 2 Questpunkte. Schalter faehre_frei (die Fähre fährt: die Abkürzung zum Ostufer – zu Fuß geht es auch, der lange Weg über den Pass in den Glutsanden, #74).
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Inhalte Phase 7 #114, meilerpech ffb6891f).
 * Liste: doku/quests/d-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";
import { A2 } from "./quest_a2";

export const D1 = "graufurt_die_faehrkette";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
/** Graufurt (#36): Fährmann 61,8 | 115,6, Winde 60,1 | 111,8, vor dem Bergfried 21,5 | 82,6, vor der Schmiede 19,5 | 138,6, Furtklamm 34,4 | 44,6 */
const KORD: [number, number] = [6717.8, 6515.6], WINDE: [number, number] = [6716.1, 6511.8], MERIT: [number, number] = [6677.5, 6484.5];
const SCHMIEDIN: [number, number] = [6675.5, 6540.5], KLAMM: [number, number] = [6690.4, 6444.6], ULF: [number, number] = [6360.5, 6428.5];

const { buch } = questInhalt(D1);
export const QUEST_D1: QuestDef = {
  id: D1, ...buch,
  geber: "kord",
  figuren: [
    { id: "kord", name: "Kord Weller", modell: "npc.kord", x: KORD[0], y: KORD[1], blick: [-1, 0] },
    { id: "merit", name: "Merit Stahl", modell: "npc.merit", x: MERIT[0], y: MERIT[1], blick: [0, 1] },
    { id: "schmiedin", name: "Die Schmiedin", modell: "npc.schmiedin", x: SCHMIEDIN[0], y: SCHMIEDIN[1], blick: [0, 1] },
    { id: "ulf", name: "Köhler Ulf", modell: "npc.schmied", x: ULF[0], y: ULF[1], blick: [1, 0] },
  ],
  ...questAblauf(D1),
  objekte: [
    { id: "d1_winde", name: "Winde am Westanleger", x: WINDE[0], y: WINDE[1], modell: "stelle", tat: "benutzen", tatText: "Die Kette einhängen", weit: 3,
      braucht: { wenn: { hat: "kettenschloss", anzahl: { g: "kettenglied", min: 8 } }, text: "Eine rostige Winde, an der ein abgerissenes Kettenende baumelt. Acht Glieder und ein Schloss braucht es, sagt Kord." },
      nehmen: [{ g: "kettenglied", n: 8 }, { g: "kettenschloss" }],
      text: "Glied um Glied läuft durch deine Hände, dann schnappt das Schloss zu. Kord legt sich in die Kurbel – die Kette spannt sich über den grauen Fluss, und die Fähre richtet sich auf.",
      schon: "Die Kette ist straff gespannt. Die Fähre wartet.",
      sonst: [{ wenn: NEU, text: "Eine rostige Winde, an der ein abgerissenes Kettenende baumelt." }, { wenn: FERTIG, text: "Die Kette läuft sauber über die Winde." },
        { wenn: { offen: ["winde"] }, text: "Eine rostige Winde, an der ein abgerissenes Kettenende baumelt. Erst die Glieder und das Schloss." }] },
  ],
  sperren: { herstellen: { kettenglied: [{ wenn: { phase: ["neu", "fertig"] }, text: "Kettenglieder schmiedest du nur für Kords Fähre." }, { wenn: { erledigt: ["glieder"] }, text: "Acht Glieder hast du schon." }] } },
  schalter: { faehre_frei: FERTIG },
  punkte: 2,
};
