/*
 * Riftmere – Quest G2 „Das Leuchtfeuer“ (Phase 10), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-10.md. Leuchtturmwärterin Wiebke Strand: Das Feuer ist erloschen, Schiffe laufen auf.
 * Lampenöl aus Heringstran (fünf Heringe, Kessel im Wärterhaus), Splitterglut am Bindestein (Splitterbinden 20, Seelenlicht + Splitter),
 * die Linse polieren (Holzkunst oder Schneiderei 25), das Feuer entzünden.
 * QUER: Seelenlicht aus der Waldmark oder von der Linde in Weidenhain; die Splitterglut wird am Bindestein an der Linde (B1) gebunden.
 * Abweichung vom Konzept: Tran aus Hering (Fischen 20) statt Seeaal (Fischen 45), damit die Quest in die Küstenstufe 20–40 passt.
 * Lohn: Splitterbinden 1.500, Holzkunst oder Schneiderei 1.500, Fischen 800 XP, 500 Splitter, 2 Questpunkte; Schalter leuchtfeuer_an.
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Inhalte Phase 9/10, 9c0d16bd und e7f482af). Liste: doku/quests/g-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";
import { G1 } from "./quest_g1";
import { LEUCHTTURM, KIELMUND, LINDE } from "./quest_g_orte";

export const G2 = "kueste_das_leuchtfeuer";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };

const { buch } = questInhalt(G2);
export const QUEST_G2: QuestDef = {
  id: G2, ...buch,
  geber: "wiebke",
  figuren: [{ id: "wiebke", name: "Wiebke Strand", modell: "npcfrau3d", x: LEUCHTTURM.waerterin[0], y: LEUCHTTURM.waerterin[1], blick: [0, 1] }],
  ...questAblauf(G2),
  objekte: [
    { id: "g2_linse", name: "Linse des Leuchtfeuers", x: LEUCHTTURM.linse[0], y: LEUCHTTURM.linse[1], modell: "stelle", tat: "benutzen", tatText: "Die Linse polieren", weit: 2.5,
      braucht: { wenn: { skill: { k: ["holzkunst", "schneiderei"], min: 25 } }, text: "Die Linse ist blind vom Salz. Wer sie zerkratzt, macht sie für immer stumpf. Dafür braucht es Holzkunst oder Schneiderei 25." },
      text: "Stunde um Stunde, Kreis um Kreis. Dann blitzt das Glas auf, und die Sonne wirft einen Fleck aufs Meer, so hell, dass die Möwen ausweichen.",
      schon: "Die Linse glänzt.", sonst: [{ wenn: NEU, text: "Eine große Linse, blind vom Salz." }, { wenn: FERTIG, text: "Die Linse glänzt." }] },
    { id: "g2_feuer", name: "Feuerschale", x: LEUCHTTURM.feuer[0], y: LEUCHTTURM.feuer[1], modell: "stelle", tat: "benutzen", tatText: "Das Feuer entzünden", weit: 2.5,
      braucht: { wenn: { hat: "lampenoel", anzahl: { g: "splitterglut", min: 1 } }, text: "Eine kalte Schale. Öl und Glut gehören hinein." }, nehmen: [{ g: "lampenoel" }, { g: "splitterglut" }],
      text: "Das Öl fängt Feuer, die Splitterglut flammt grün auf, und die Linse wirft das Licht weit hinaus. Unten im Hafen läutet jemand eine Glocke.",
      schon: "Das Feuer brennt.", sonst: [{ wenn: NEU, text: "Eine kalte Feuerschale." }, { wenn: FERTIG, text: "Das Feuer brennt." }, { wenn: { offen: ["feuer"] }, text: "Öl, Glut und eine saubere Linse – dann brennt es." }] },
  ],
  sperren: { herstellen: {
    lampenoel: [{ wenn: { phase: ["neu"] }, text: "Lampenöl kochst du für Wiebkes Leuchtfeuer." }],
    splitterglut: [{ wenn: { phase: ["neu", "fertig"] }, text: "Eine Splitterglut bindest du nur für das Leuchtfeuer." }, { wenn: { erledigt: ["glut"] }, text: "Die Glut hast du schon." }],
  } },
  schalter: { leuchtfeuer_an: [FERTIG, { erledigt: ["feuer"] }] },
  punkte: 2,
};
