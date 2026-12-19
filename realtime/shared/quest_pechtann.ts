/*
 * Riftmere – zwei kleine Aufgaben im Walddorf Pechtann (Westwald der Fahlen Weiten, #189), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Stellen aus Welts Bau (c3103542, welt/fahleweiten_orte.json): Pechtann (6470 | 6095), Jägerhütte mit der Jägerin (6481.5 | 6089.2), Pechkessel mit dem Pechsieder (6462.5 | 6100.6),
 * Jägerlager (6402 | 6172), Streifgebiet „Wildschweine im Westwald“ (Stufe 18, Mitte 6280 | 6175), Harzlichtung (6230 | 6045), Verfallene Pechhütte (Questplatz 6202 | 6129.5).
 *  – „Drei Wildschweine für die Jägerin“: Sigrun Fähr kommt mit dem verletzten Arm nicht hinaus. Spuren am Jägerlager lesen, drei Wildschweine im Westwald erlegen.
 *  – „Die verlorenen Harzeimer“: Gerlach Ruß wartet auf seine Harzeimer. Die Spur führt von der Harzlichtung zur Verfallenen Pechhütte.
 * Beide nach E1 („Der Weg nach Grauwacht“, die Fahlen Weiten sind offen), je 1 QP. Keine neuen Gegenstände.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed, QuestFigur, Voraussetzung } from "./questbau";
import { E1 } from "./quest_e1";

type Feld = [number, number];
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };

/* ───── Stellen (Welt c3103542) ───── */
const LAGER: Feld = [6401.5, 6173.5];      /* Streifgebiet „Wildschweine im Westwald“ */
const LICHTUNG: Feld = [6231.5, 6046.5];  /* Harzlichtung, umgestoßene Eimer */
const HUETTE: Feld = [6202, 6129.5];      /* Verfallene Pechhütte, Questplatz pechhuette_harzeimer */

/* ───── Figuren (Plätze jaegerin_pechtann, pechsieder_pechtann) ───── */
const SIGRUN: QuestFigur = { id: "sigrun", name: "Jägerin Sigrun Fähr", modell: "npc.wanderin", x: 6481.5, y: 6089.2, blick: [0, 1] };
const GERLACH: QuestFigur = { id: "gerlach", name: "Pechsieder Gerlach Ruß", modell: "npc.saegemueller", x: 6462.5, y: 6100.6, blick: [0, 1] };

/* ══════════════ „Drei Wildschweine für die Jägerin“ ══════════════ */
export const PECHTANN_WILDSCHWEINE = "pechtann_drei_wildschweine";
/* Sigrun: trocken, ungeduldig mit sich selbst, spricht in kurzen Sätzen. */
const quest_pechtann_wildschweineDaten = questInhalt(PECHTANN_WILDSCHWEINE);
export const QUEST_PECHTANN_WILDSCHWEINE: QuestDef = {
  id: PECHTANN_WILDSCHWEINE, ...quest_pechtann_wildschweineDaten.buch,
  geber: "sigrun",
  figuren: [SIGRUN],
  ...questAblauf(PECHTANN_WILDSCHWEINE),
  objekte: [
    { id: "pt_spuren", name: "Wühlspuren", x: LAGER[0], y: LAGER[1], modell: "stelle", tat: "untersuchen", tatText: "Spuren lesen", weit: 2.5,
      text: "Der Boden ist aufgewühlt, als hätte jemand gepflügt. Große Hufe, kleine Hufe, eine ganze Rotte. Die Fährte führt nach Westen, zwischen die alten Eichen.",
      schon: "Die Fährte führt nach Westen.",
      sonst: [{ wenn: NEU, text: "Aufgewühlter Boden. Wildschweine waren hier." }, { wenn: FERTIG, text: "Alte Spuren. Die Rotte meidet das Lager jetzt." }] },
  ],
  punkte: 1,
};

/* ══════════════ „Die verlorenen Harzeimer“ ══════════════ */
export const PECHTANN_HARZEIMER = "pechtann_die_verlorenen_harzeimer";
/* Gerlach: alt, rußig, redet viel und gern über Pech, vergesslich. */
const quest_pechtann_harzeimerDaten = questInhalt(PECHTANN_HARZEIMER);
export const QUEST_PECHTANN_HARZEIMER: QuestDef = {
  id: PECHTANN_HARZEIMER, ...quest_pechtann_harzeimerDaten.buch,
  geber: "gerlach",
  figuren: [GERLACH],
  ...questAblauf(PECHTANN_HARZEIMER),
  objekte: [
    { id: "pt_lichtung", name: "Umgestoßene Eimer", x: LICHTUNG[0], y: LICHTUNG[1], modell: "stelle", tat: "untersuchen", tatText: "Genauer ansehen", weit: 2.5,
      text: "Drei Eimer liegen umgestoßen im Gras, das Harz ist ausgelaufen und klebt an den Halmen. Die anderen fehlen. Eine breite Schleifspur führt nach Süden, und überall Hufabdrücke.",
      schon: "Die Schleifspur führt nach Süden, zur alten Pechhütte.",
      sonst: [{ wenn: NEU, text: "Umgestoßene Eimer, ausgelaufenes Harz." }, { wenn: FERTIG, text: "Die Eimer sind fort. Nur das Harz klebt noch im Gras." }] },
    { id: "pt_harzeimer", name: "Harzeimer", x: HUETTE[0], y: HUETTE[1], modell: "stelle", tat: "untersuchen", tatText: "Durchsuchen", weit: 2.5,
      text: "Hinter der eingefallenen Wand der Pechhütte: acht Harzeimer, sauber aufgereiht, die Deckel fest. Daneben ein Lager aus Farn – und Schweineborsten. Die Rotte hat die Eimer nicht umgestoßen. Sie hat sie hierher geschleppt, weil das Harz süß riecht.",
      schon: "Die Eimer stehen bereit. Gerlachs Leute holen sie.",
      sonst: [{ wenn: NEU, text: "Eine eingefallene Hütte. Es riecht nach altem Pech." }, { wenn: FERTIG, text: "Hier standen Gerlachs Eimer." }, { wenn: { offen: ["lichtung"] }, text: "Eine eingefallene Hütte. Es riecht nach altem Pech." }] },
  ],
  punkte: 1,
};
