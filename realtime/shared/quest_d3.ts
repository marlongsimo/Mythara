/*
 * Riftmere – Quest D3 „Wels im Trüben“ (Phase 7, kleine Nebenquest), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-7.md. Wirtin Alma Furtner, Taverne „Zur Furt“ in Graufurt. Voraussetzung Fischen 45, Kochen 45.
 * 3 Graufurter Welse am Fährhafen, 2 Welspasteten am Herd der Taverne (QUER: Teig aus dem Mehl von Hanne Kalk, Weidenhain, nach B2), Abgabe. Lohn: Fischen- und Kochen-XP, 150 Splitter, 1 Questpunkt;
 * danach verkauft Alma Welspastete (Schalter alma_pastete).
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Inhalte Phase 7/8, 806f3060 und a34079ee).
 * Stellen aus der Welt (#36, Region graufurt). Fischen meldet { art: "sammeln", ziel: "<fischart>" } wie in „Schilf und Schnur“. Liste: doku/quests/d-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";

export const D3 = "graufurt_wels_im_trueben";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
/** Alma vor der Taverne „Zur Furt“ (Tür 44 | 140,6), Fischplatz am Fährhafen (61,4 | 126) – Graufurt, Ursprung 6656 | 6400 */
const ALMA: [number, number] = [6700.5, 6542.5], HAFEN: [number, number] = [6717.4, 6526];

const { buch } = questInhalt(D3);
export const QUEST_D3: QuestDef = {
  id: D3, ...buch,
  geber: "alma",
  figuren: [{ id: "alma", name: "Alma Furtner", modell: "npc.alma", x: ALMA[0], y: ALMA[1], blick: [0, 1] }],
  ...questAblauf(D3),
  schalter: { alma_pastete: FERTIG },
  aufgabe: true, aufgabeSeit: "2026-12-09T18:00:00Z", punkte: 1, /* wer sie vorher fertig hatte, behält den Questpunkt */
};
