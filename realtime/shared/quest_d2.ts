/*
 * Riftmere – Quest D2 „Das grüne Licht“ (Phase 7), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-7.md. Beginnt am Ostanleger bei Kord Weller („Seit die Kette riss, brennt da drüben dieses Licht.“), Abgabe bei Merit Stahl.
 * Wappentür des Turms, Turmwächter auf Ebene 1 und 2, das Wächterbuch auf Ebene 3, das Grünlicht auf dem Dach, der Splitterkern im Signalfeuer,
 * der Geist der Wächterin Ysolde. Lohn: je 1.000 XP Stärke, Geschick, Defense, 500 LP-XP, 600 Splitter, 2 Questpunkte, Wegstein-Ziel Ostufer (Turm).
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Inhalte Phase 7 #114, meilerpech ffb6891f).
 * Stellen aus der Welt (#36): Ostanleger in graufurt, Wappentür in ostufer (Ursprung 6784 | 6400), Turm turm_ebene1–3 und turm_dach (Ursprung 10880 … 10976 | 9600). Liste: doku/quests/d-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";
import { D1 } from "./quest_d1";

export const D2 = "ostufer_das_gruene_licht";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
/** Ostanleger (graufurt 80,4 | 113,4), Wappentür (ostufer 56 | 119), Ebene 1 Mitte, Wächterbuch (turm_ebene3 16 | 16,4), Signalfeuer (turm_dach 16 | 17,2), Merit vor dem Bergfried */
const OSTANLEGER: [number, number] = [6736.4, 6515.4], TUER: [number, number] = [6840, 6519], EBENE: [number, number] = [10896.5, 9614.5];
const BUCH: [number, number] = [10960, 9616.4], DACH: [number, number] = [10992, 9617.2], MERIT: [number, number] = [6677.5, 6484.5];

const { buch } = questInhalt(D2);
export const QUEST_D2: QuestDef = {
  id: D2, ...buch,
  geber: "kord_ost", abgabe: "merit",
  figuren: [
    { id: "kord_ost", name: "Kord Weller", modell: "npc.kord", x: OSTANLEGER[0], y: OSTANLEGER[1], blick: [1, 0] },
    { id: "ysolde", name: "Ysolde", modell: "npc.ysolde", x: DACH[0] + 2, y: DACH[1], blick: [-1, 0] },
    { id: "merit", name: "Merit Stahl", modell: "npc.merit", x: MERIT[0], y: MERIT[1], blick: [0, 1] },
  ],
  ...questAblauf(D2),
  objekte: [
    { id: "d2_tuer", name: "Tür mit dem Wappen", x: TUER[0], y: TUER[1], modell: "stelle", tat: "benutzen", tatText: "Die Tür öffnen", weit: 3,
      text: "Du legst die Hand auf das Wappen – Turm über drei Wellen. Etwas im Stein erkennt es. Die Tür schwingt auf, als hätte sie gewartet.",
      schon: "Die Tür steht offen.", sonst: [{ wenn: NEU, text: "Eine schwere Tür. In das Holz ist ein Wappen geschnitzt: ein Turm über drei Wellen." }, { wenn: FERTIG, text: "Die Tür steht offen. Drinnen ist es still." }] },
    { id: "d2_buch", name: "Wächterbuch", x: BUCH[0], y: BUCH[1], modell: "stelle", tat: "untersuchen", tatText: "Das Buch lesen", weit: 2.5,
      text: "„Dritter Tag ohne Antwort aus Grauwacht. Die Glocke schweigt. Wir halten das Feuer am Brennen, bis jemand kommt.“ – Die letzten Seiten sind leer. Nur ein Name, immer wieder: Ysolde.",
      schon: "„Wir halten das Feuer am Brennen, bis jemand kommt.“", sonst: [{ wenn: NEU, text: "Ein Buch mit dem Wappen der Wacht. Es ist abgeschlossen." }, { wenn: FERTIG, text: "Das Wächterbuch. Ysolde hat ihren Namen hineingeschrieben." },
        { wenn: { offen: ["buch"] }, text: "Ein Buch mit dem Wappen der Wacht. Erst die Wächter." }] },
    { id: "d2_feuer", name: "Grünes Signalfeuer", x: DACH[0], y: DACH[1], modell: "stelle", tat: "benutzen", tatText: "Den Splitterkern nehmen", weit: 3,
      geben: [{ g: "splitterkern_gruen" }],
      text: "Du greifst in die grüne Flamme. Sie brennt nicht – sie ist kalt. Der Kern löst sich, und das Licht erlischt. Über den Fluss hinweg wird es dunkel.",
      schon: "Die Schale ist leer und kalt.", sonst: [{ wenn: NEU, text: "Eine Feuerschale. Grünes Licht, das nicht wärmt." }, { wenn: FERTIG, text: "Die Schale ist leer und kalt." },
        { wenn: { offen: ["kern"] }, text: "Das Grünlicht kreist um die Schale. So kommst du nicht heran." }] },
  ],
  /* Die Wappentür (shared/bosse.ts, TUEREN „turm_wappentuer“) ist offen ab dem Schritt „tuer“ und nach der Quest */
  schalter: { wappentuer_offen: [{ erledigt: ["tuer"] }, FERTIG] },
  punkte: 2,
};
