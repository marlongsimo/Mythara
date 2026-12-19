/*
 * Riftmere – Quest A3 „Die Mühle steht still“ (Phase 2 „Waldland“, 26.11.2026), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/quests/1-erste-schritte.pdf. Till Mahler (bisher der namenlose Müllerjunge an der Windmühle im Osthof), Grete Korn (Bäckerin in der Waldmark).
 * Kupfer abbauen, Kupferbarren schmelzen, am Amboss ein Mühlenachslager schmieden (Quest-Rezept), an der Mühle einbauen, Mehl zu Grete.
 * Lohn: 5 Brot, 150 Defense-XP, 50 Splitter, 1 Questpunkt; danach dreht sich die Mühle (nur für diesen Spieler) und die Bäckerei verkauft Brot.
 */
import { questAblauf } from "./quest_ablauf";
import type { QuestDef, Bed } from "./questbau";
import waldland from "./quest_waldland.json";

export const A3 = "osthof_die_muehle_steht_still";
const { buch } = waldland[A3];
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
const MUEHLE: [number, number] = [6566.5, 6423.5];

export const QUEST_A3: QuestDef = {
  id: A3, ...buch,
  geber: "till", abgabe: "grete",
  figuren: [
    { id: "till", name: "Till Mahler", modell: "npc.junge", x: 6564.5, y: 6425.5, blick: [1, -1] },
    { id: "grete", name: "Grete Korn", modell: "npcfrau3d", x: 6439.5, y: 6450.8, blick: [0, 1] },
  ],
  ...questAblauf(A3),
  objekte: [
    { id: "a3_muehle", name: "Windmühle", x: MUEHLE[0], y: MUEHLE[1], modell: "stelle", tat: "benutzen", tatText: "Das Achslager einbauen", weit: 3.2,
      braucht: { wenn: { hat: "muehlenachslager" }, text: "Das alte Achslager ist gebrochen. Ohne ein neues dreht sich hier nichts." },
      nehmen: [{ g: "muehlenachslager" }],
      text: "Du setzt das Lager ein, Till hält die Welle. Ein Ruck – und über euch beginnen die Flügel zu knarren. Die Mühle dreht sich wieder!",
      schon: "Die Mühle dreht sich.", sonst: [] },
  ],
  sperren: { herstellen: {
    muehlenachslager: [{ wenn: { phase: ["neu", "fertig"] }, text: "Ein Mühlenachslager schmiedest du nur im Auftrag von Till Mahler." }, { wenn: { erledigt: ["lager"] }, text: "Das Lager hast du schon geschmiedet." }],
  } },
  schalter: { muehle_dreht: [FERTIG, { erledigt: ["einbau"] }], baeckerei_offen: FERTIG },
  drehen: [{ schalter: "muehle_dreht", x: 6568, y: 6421, r: 6 }],
  glueckwunsch: "Sie mahlt! Riechst du das? Das ist Brot. Das erste seit Wochen.",
  punkte: 1,
};
