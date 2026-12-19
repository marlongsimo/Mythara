/*
 * Riftmere – Quest S4 „Klemmende Säge“ (Süden, Block S), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/sueden.md. Sägemüller Bodo Span in Erlengrund: Das Wasserrad der Sägemühle steht.
 * QUER: Tebbe in Weidenhain weiß, wie man Eisenbänder um ein Rad legt (wie das Mühlrad in B2). Vier Eichenstämme, zwei Eisenbänder, das Rad reparieren.
 * Danach ist die Werkbank in der Sägemühle frei (Schalter saegemuehle_frei). Lohn: Holzfällerei 400, Schmieden 300 XP, 2 Eichenstämme, 70 Splitter, 1 Questpunkt.
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Einbau Süden #126, Anschlüsse #134). Stellen aus der Welt (#120). Liste: doku/quests/s-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";
import { ERLENGRUND, BODO, TEBBE } from "./quest_s_orte";
import { B2 } from "./quest_b2";

export const S4 = "erlengrund_klemmende_saege";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };

const { buch } = questInhalt(S4);
export const QUEST_S4: QuestDef = {
  id: S4, ...buch,
  geber: "bodo",
  figuren: [BODO, TEBBE],
  ...questAblauf(S4),
  objekte: [
    { id: "s4_rad", name: "Wasserrad der Sägemühle", x: ERLENGRUND.rad[0], y: ERLENGRUND.rad[1], modell: "stelle", tat: "benutzen", tatText: "Das Rad reparieren", weit: 3,
      braucht: { wenn: { anzahl: { g: "stamm_eiche", min: 4 }, hat: "eisenband" }, text: "Das Rad hängt schief, drei Schaufeln sind gebrochen. Dafür brauchst du vier Eichenstämme und zwei Eisenbänder." },
      nehmen: [{ g: "stamm_eiche", n: 4 }, { g: "eisenband", n: 2 }],
      text: "Schaufel um Schaufel, dann die Bänder, Schlag auf Schlag. Das Wasser drückt – das Rad knarrt – und dreht sich.",
      schon: "Das Rad dreht sich und spritzt.", sonst: [{ wenn: NEU, text: "Ein Wasserrad, das sich nicht dreht." }, { wenn: FERTIG, text: "Das Rad dreht sich und spritzt." },
        { wenn: { offen: ["staemme"] }, text: "Drei Schaufeln sind gebrochen. Erst Eichenstämme." }, { wenn: { offen: ["baender"] }, text: "Ohne Eisenbänder hält das nicht." }] },
  ],
  /* Das Quest-Rezept „eisenbaender“ (B2) ist auch während S4 frei (Rezept.auchQuest, #134): hier steht, wann */
  sperren: { herstellen: { eisenbaender: [{ wenn: { phase: ["neu", "fertig"] }, text: "Eisenbänder schmiedest du nur für ein Mühlrad, das sie braucht." },
    { wenn: { offen: ["tebbe"] }, text: "Wie man Eisenbänder um ein Rad legt, weiß Tebbe in Weidenhain. Frag ihn zuerst." },
    { wenn: { erledigt: ["baender"] }, text: "Zwei Eisenbänder hast du schon." }] } },
  schalter: { saegemuehle_frei: FERTIG },
  punkte: 1,
};
