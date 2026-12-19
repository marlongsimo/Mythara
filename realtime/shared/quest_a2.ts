/*
 * Riftmere – Quest A2 „Das Wappen mit dem Turm“ (Phase 2 „Waldland“, 26.11.2026), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/quests/1-erste-schritte.pdf. Bruder Anselm (Kapelle der Waldmark), Köhler Ulf (Köhlerlichtung im Nordwald).
 * Obelisk untersuchen, Kohle gegen drei Eichen, Wappen an der Gruft abreiben, drei Steintafel-Bruchstücke von Waldgolems (bedingte Beute 30 %),
 * Bruchstücke ordnen (kleines Dialog-Rätsel). Leiser Anfang der Geschichte um die schwarzen Federn – die Raben werden noch nicht genannt.
 * Lohn: 300 Stärke-, 300 Defense-, 200 LP-XP, 60 Splitter, 1 Questpunkt; danach heilt das Beten in der Kapelle (Schalter kapelle_offen).
 */
import { questAblauf } from "./quest_ablauf";
import type { QuestDef, Bed, Geben } from "./questbau";
import waldland from "./quest_waldland.json";

export const A2 = "nordwald_das_wappen_mit_dem_turm";
const { buch } = waldland[A2];
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };

export const QUEST_A2: QuestDef = {
  id: A2, ...buch,
  geber: "anselm",
  figuren: [
    { id: "anselm", name: "Bruder Anselm", modell: "npcmann3d", x: 6456.5, y: 6421.6, blick: [0, 1] } /* vor der Kapelle auf freiem Boden (6424,8 lag im Mauerfeld, #10) */,
    { id: "ulf", name: "Köhler Ulf", modell: "npc.schmied", x: 6360.5, y: 6428.5, blick: [1, 0] },
  ],
  ...questAblauf(A2),
  objekte: [
    { id: "a2_obelisk", name: "Obelisk", x: 6373.5, y: 6374.2, modell: "stelle", tat: "untersuchen", tatText: "Den Obelisken untersuchen", weit: 3.2,
      text: "Ein Obelisk für die Gefallenen der Feste. Hunderte Namen, kaum noch lesbar. Darunter eine Zeile, die jemand mit Gewalt ausgekratzt hat – die Zahl der Gefallenen. Über allem ein verwittertes Wappen – ein Turm.",
      schon: "Die ausgekratzte Zahl lässt dich nicht los.", sonst: [] },
    { id: "a2_gruft", name: "Gruft", x: 6373.5, y: 6361.5, modell: "stelle", tat: "benutzen", tatText: "Das Wappen abreiben", weit: 3.2,
      braucht: { wenn: { hat: "kohle" }, text: "Über der Tür der Gruft ist ein Wappen in den Stein gehauen. Mit Kohle und Pergament könntest du es abreiben." },
      nehmen: [{ g: "kohle" }, { g: "pergament" }], geben: [{ g: "wappenabrieb" }],
      text: "Du legst das Pergament auf den Stein und reibst mit der Kohle darüber. Langsam erscheint das Wappen: ein Turm über drei Wellen.",
      schon: "Den Abrieb hast du schon.", sonst: [] },
  ],
  /* Steintafel-Bruchstücke: 30 % je Waldgolem (config.ts waldgolem, Roll 3 „nur: a2_steintafel“) – nur solange Anselm sie verlangt */
  beute: { a2_steintafel: { erledigt: ["abrieb"], offen: ["tafeln"] } },
  schalter: { kapelle_offen: FERTIG, /* Phase 5 (#80): der Bindestein am Obelisk ist nutzbar, wenn der Friedhof Ruhe hat */ bindestein_obelisk: FERTIG },
  glueckwunsch: "Die Seite ist geschrieben. Das Wappen hat wieder einen Namen.",
  punkte: 1,
};
