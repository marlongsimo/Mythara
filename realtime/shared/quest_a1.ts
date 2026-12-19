/*
 * Riftmere – Quest A1 „Sehnen für den Wachturm“ (Phase 2 „Waldland“, 26.11.2026), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/quests/1-erste-schritte.pdf. Gesa Brandt, Wachführerin am Südtor der Waldmark (statt einer der zwei namenlosen Wachen).
 * Werkbank, Flachs, Holz, ein Bogen in zwei Schritten (Quest-Rezept „Wachbogen“) und die Zielscheibe (Ereignis „treffen“, nur Fernkampf).
 * Lohn: der Wachbogen (einer der zwei bleibt bei Gesa), 300 Fernkampf-XP, 40 Splitter, 1 Questpunkt; danach bleiben die Zielscheiben (bis Fernkampf 10).
 */
import { questAblauf } from "./quest_ablauf";
import type { QuestDef, Bed, Geben } from "./questbau";
import waldland from "./quest_waldland.json";

export const A1 = "waldmark_sehnen_fuer_den_wachturm";
const { buch } = waldland[A1];
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
const G = "Gesa Brandt", ICH = "Du";

export const QUEST_A1: QuestDef = {
  id: A1, ...buch,
  geber: "gesa",
  figuren: [{ id: "gesa", name: G, modell: "stadtwache3d", x: 6445.2, y: 6458.6, blick: [0, -1] }],
  ...questAblauf(A1),
  sperren: { herstellen: {
    wachbogen_ungespannt: [{ wenn: { phase: ["neu", "fertig"] }, text: "Einen Wachbogen schnitzt du nur im Auftrag von Gesa Brandt." }, { wenn: { erledigt: ["schnitzen"] }, text: "Zwei Wachbögen sind genug." }],
    wachbogen: [{ wenn: { phase: ["neu", "fertig"] }, text: "Den Wachbogen bespannst du nur im Auftrag von Gesa Brandt." }, { wenn: { erledigt: ["bespannen"] }, text: "Beide Wachbögen haben schon eine Sehne." }],
  } },
  schalter: { zielscheibe_frei: FERTIG },
  glueckwunsch: "Der Bogen hält. Natürlich hält er. Du hast ihn ja selbst gebaut.",
  punkte: 1,
};
