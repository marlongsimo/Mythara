/*
 * Riftmere – Quest S5 „Die Furt“ (Süden, Block S), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/sueden.md. Schmied Kuno Lehm in Lehmfurt: Das Hochwasser hat die Trittsteine durch die Furt über den Kiel fortgespült.
 * Im Steinbruch Blöcke brechen (Bergbau 15) und fünf Trittsteine in die Furt setzen → Abkürzung über den Kiel (Schalter lehmfurt_trittsteine).
 * Offene Welt: Der Kiel ist auch vorher über die Straße zu queren, die Furt ist nur kürzer. Keine neuen Gegenstände: Die Blöcke sind Questobjekte.
 * Lohn: Bergbau 500 XP, 3 Eisenbarren, 80 Splitter, 1 Questpunkt.
 *
 * Im Spiel (shared/quests.ts) seit 27.11. Stellen aus der Welt (#120), Figuren vorläufig bis #121. Liste: doku/quests/s-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";
import { LEHMFURT, KUNO } from "./quest_s_orte";

export const S5 = "lehmfurt_die_furt";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
const STEINE = ["stein_1", "stein_2", "stein_3", "stein_4", "stein_5"];

const { buch } = questInhalt(S5);
export const QUEST_S5: QuestDef = {
  id: S5, ...buch,
  geber: "kuno",
  figuren: [KUNO],
  ...questAblauf(S5),
  objekte: [
    { id: "s5_bruch", name: "Steinbruch", x: LEHMFURT.bruch[0], y: LEHMFURT.bruch[1], modell: "stelle", tat: "benutzen", tatText: "Blöcke brechen", weit: 3,
      braucht: { wenn: { skill: { k: "bergbau", min: 15 } }, text: "Fester Fels. Ohne Bergbau 15 brichst du dir hier nur die Hacke." },
      text: "Fünf Blöcke, kantig und schwer. Du rollst sie ans Ufer.", schon: "Die Blöcke liegen am Ufer.",
      sonst: [{ wenn: NEU, text: "Ein Steinbruch am Hang." }, { wenn: FERTIG, text: "Ein Steinbruch am Hang." }] },
    ...STEINE.map((id, i) => ({ id: "s5_" + id, name: "Leere Stelle in der Furt", x: LEHMFURT.steine[i][0], y: LEHMFURT.steine[i][1], modell: "stelle", tat: "benutzen" as const, tatText: "Den Stein setzen", weit: 3,
      text: i < 4 ? "Platsch. Der Stein sitzt. Der nächste ({n:steine})." : "Der letzte Stein. Das Wasser rauscht jetzt um fünf Rücken herum ({n:steine}).",
      schon: "Ein Trittstein, fest im Kiesbett.", sonst: [{ wenn: NEU, text: "Flaches Wasser über Kies." }, { wenn: FERTIG, text: "Ein Trittstein, fest im Kiesbett." },
        { wenn: { offen: ["bruch"] }, text: "Flaches Wasser. Erst Blöcke aus dem Steinbruch." }, { wenn: { offen: i === 0 ? ["bruch"] : [STEINE[i - 1]] }, text: "Zu weit vom Ufer. Erst den Stein davor." }] })),
  ],
  schalter: { lehmfurt_trittsteine: FERTIG },
  punkte: 1,
};
