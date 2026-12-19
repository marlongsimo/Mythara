/*
 * Riftmere – Quest „Miras Rezeptbuch“ (Phase 5c, Einführung in Kräuterkunde), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-5.md. Mira Kräuterlieb (Trankladen „Schluck auf!“, Waldmark) hat ihr altes Rezeptheft an Mutter Hedda verliehen.
 * 5 Wegerich sammeln, einen Kleinen Heiltrank am Kessel im Kräuterhaus brauen, nach Rabenmoor zu Hedda (sie prüft dich: welches der drei Kräuter ist das Moorglöckchen?),
 * das Heft zurück zu Mira. Lohn: Kräuterkunde-XP, 3 Heiltränke, 80 Splitter, 1 Questpunkt; danach kauft Mira deine Tränke an (Schalter mira_ankauf).
 * Das Heft ist Erzählung, kein persönliches Rezeptbuch – Rezepte bleiben fest je Level (Kanon 26.11.).
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Kräuterkunde #133). Mira ist Händlerin (shared/laeden.ts) und Questfigur zugleich. Liste: doku/quests/c-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";

export const MIRA = "waldmark_miras_rezeptbuch";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
/** Mira am Trankladen (laeden.ts traenke), Wegerich vor der Waldmark (welt/kraeuter_standorte.json), Kessel im Kräuterhaus, Hedda vor ihrer Hütte (rabenmoor 17,4 | 21,4) */
const MIRA_XY: [number, number] = [6456, 6441], WEGERICH: [number, number] = [6453.5, 6437.5], KESSEL: [number, number] = [6455.9, 6448.6], HEDDA: [number, number] = [6289.4, 6677.4];

const { buch } = questInhalt(MIRA);
export const QUEST_MIRA: QuestDef = {
  id: MIRA, ...buch,
  geber: "mira",
  figuren: [
    { id: "mira", name: "Mira Kräuterlieb", modell: "npc.kraeuterfrau", x: MIRA_XY[0], y: MIRA_XY[1], blick: [0, -1] },
    { id: "hedda", name: "Mutter Hedda", modell: "npc.hedda", x: HEDDA[0], y: HEDDA[1], blick: [1, 0] },
  ],
  ...questAblauf(MIRA),
  schalter: { mira_ankauf: FERTIG },
  punkte: 1,
};
