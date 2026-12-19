/*
 * Riftmere – Quest C1 „Schwarze Federn“ (Phase 6, Raben-Trilogie Teil 1), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/quests/3-raben-trilogie.pdf (Seite 4), doku/konzepte/phase-6.md (Brücke statt Kahn, Insel Aschenwerth).
 * Bertold Krähe liest den Brief mit dem Rabensiegel aus B4, Joost will nicht hinüber („da drüben singen sie“), die alte Brücke nach Aschenwerth ist morsch:
 * 4 Moorweiden, 4 Brückenplanken an Harms Werkbank (oder Harm verkauft sie), Meilerpech von Köhler Ulf gegen 5 Tannenstämme, Brücke flicken,
 * 3 Novizen am Steinkreis, Ebbo gefesselt am Menhir, die Novizenkapuze am Ufer, zurück zu Bertold.
 * QUER: Welche Moorweiden taugen, weiß Gisbert Ast aus den Obstwiesen (B3) – er hat das Holz für die alte Brücke geliefert. Wer das rote Banner aus B4 trägt, dem zeigt Bertold das Rabenzeichen darunter.
 * Lohn: Rabenkapuze, Magie 600, Defense 600, LP 300 XP, 1 Questpunkt. Schalter bruecke_aschenwerth (die Brücke trägt), Wegstein-Ziel „Rabenmoor“.
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Phase 6, Federmutter #116, Gegenstände ffb6891f).
 * Figuren in mehreren Quests: Ulf (D1), Bertold (C3), Gisbert (B3). Stellen aus der Welt (#23): rabenmoor (Ursprung 6272 | 6656), aschenwerth (6144 | 6592).
 * Liste: doku/quests/c-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";
import { B4 } from "./quest_b4";

export const C1 = "rabenmoor_schwarze_federn";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
/** Rabenmoor: Bertold 48 | 41, Joost 56 | 70,4, Harm 40,5 | 45,6, Brücke 24,6 | 44,3 · Aschenwerth: Steinkreis 98 | 142,4, Westende der Brücke 112,5 | 109,8 */
const BERTOLD: [number, number] = [6320, 6697], JOOST: [number, number] = [6328, 6726.4], HARM: [number, number] = [6312.5, 6701.6], BRUECKE: [number, number] = [6296.6, 6700.3];
const GISBERT: [number, number] = [6562.5, 6691.5], WEIDEN: [number, number] = [6305.5, 6712.5], KREIS: [number, number] = [6242, 6734.4], EBBO: [number, number] = [6245.5, 6736.5] /* 6245,5 · 6738,5 war im Gehraster gesperrt (Steinkreis) */, UFER: [number, number] = [6254.5, 6703.5];

const { buch } = questInhalt(C1);
export const QUEST_C1: QuestDef = {
  id: C1, ...buch,
  geber: "bertold",
  figuren: [
    { id: "bertold", name: "Bertold Krähe", modell: "npc.bertold", x: BERTOLD[0], y: BERTOLD[1], blick: [0, 1] },
    { id: "joost", name: "Joost", modell: "npc.joost", x: JOOST[0], y: JOOST[1], blick: [0, -1] },
    { id: "gisbert", name: "Gisbert Ast", modell: "npc.gisbert", x: GISBERT[0], y: GISBERT[1], blick: [1, 0] },
    { id: "harm", name: "Harm", modell: "npc.harm", x: HARM[0], y: HARM[1], blick: [1, 0] },
    { id: "ulf", name: "Köhler Ulf", modell: "npc.schmied", x: 6360.5, y: 6428.5, blick: [1, 0] },
    { id: "ebbo", name: "Ebbo", modell: "npc.ebbo", x: EBBO[0], y: EBBO[1], blick: [-1, 0] },
  ],
  ...questAblauf(C1),
  objekte: [
    { id: "c1_bruecke", name: "Morsche Brücke", x: BRUECKE[0], y: BRUECKE[1], modell: "stelle", tat: "benutzen", tatText: "Die Brücke flicken", weit: 3,
      braucht: { wenn: { hat: "meilerpech" }, text: "Harms Planken liegen bereit. Ohne Pech für die Fugen hält hier nichts." }, nehmen: [{ g: "meilerpech" }],
      text: "Du reißt die faulen Bohlen heraus, Harm reicht dir die neuen an. Pech in die Fugen, Nägel, noch mehr Pech. Als du aufstehst, trägt die Brücke – bis hinüber nach Aschenwerth.",
      schon: "Die Brücke trägt. Das Pech riecht noch.",
      sonst: [{ wenn: NEU, text: "Die alte Brücke nach Aschenwerth. Manche Bohlen fehlen, andere sind schwarz und weich." }, { wenn: FERTIG, text: "Die Brücke trägt. Drüben singt es." },
        { wenn: { offen: ["bruecke"] }, text: "Die alte Brücke nach Aschenwerth. Erst Planken und Pech." }] },
    { id: "c1_kapuze", name: "Kapuze am Ufer", x: UFER[0], y: UFER[1], modell: "stelle", tat: "aufheben", tatText: "Die Kapuze aufheben", weit: 2.5, geben: [{ g: "novizenkapuze" }],
      text: "Eine Kapuze aus schwarzen Federn, sorgfältig vernäht. Innen ist ein Zeichen eingestickt: ein Rabe über einem Kreis aus Steinen.",
      schon: "Die Kapuze hast du.", sonst: [{ wenn: NEU, text: "Schilf und schwarzer Schlamm." }, { wenn: FERTIG, text: "Schilf und schwarzer Schlamm." }, { wenn: { offen: ["kapuze"] }, text: "Schilf und schwarzer Schlamm." }] },
  ],
  sperren: {
    herstellen: { brueckenplanke: [{ wenn: { phase: ["neu", "fertig"] }, text: "Brückenplanken schneidest du nur für die alte Brücke." }, { wenn: { erledigt: ["planken"] }, text: "Harm hat die Planken schon." }] },
  },
  schalter: { bruecke_aschenwerth: [FERTIG, { erledigt: ["bruecke"] }] },
  punkte: 1,
};
