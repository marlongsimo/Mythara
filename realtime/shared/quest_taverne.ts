/*
 * Riftmere – Quest „Die Taverne öffnet“ (Phase 3b, Kochen), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-3.md Abschnitt 3b. Hilde Krug, Wirtin der Taverne der Waldmark; Voraussetzung Kochen 10.
 * Sie will wieder aufmachen und braucht drei Proben: ein Brot, einen gebratenen Bachling, eine Fischsuppe (Kochen 15, Mühlbarsch, Kessel).
 * Lohn: Kochen-XP, 80 Splitter, 1 Questpunkt; danach Schalter „taverne_offen“ (Herd, Kessel, Verkauf einfacher Gerichte).
 * Damit die Suppe gekocht werden kann, steht die Küche schon während der Quest offen: Schalter „taverne_kueche“ (Herd und Kessel), ab dem Annehmen.
 *
 * Im Spiel (shared/quests.ts). Als Entwurf wartete die Quest auf Phase 3b (Issue #4). Erwartete Bausteine – Kennungen siehe doku/quests/3b-bausteine.md:
 * Gegenstände brot (vorhanden), fisch_bachling_gebraten, fischsuppe; Stationen Herd und Kessel in der Taverne mit den Schaltern oben.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";
import { A3 } from "./quest_a3";

export const TAVERNE = "waldmark_die_taverne_oeffnet";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
/** Hilde vor der Tür der Taverne (Tür: Waldmark 28 | 30,8) */
const HILDE: [number, number] = [6428.5, 6432.5];

const { buch } = questInhalt(TAVERNE);
export const QUEST_TAVERNE: QuestDef = {
  id: TAVERNE, ...buch,
  geber: "hilde",
  figuren: [{ id: "hilde", name: "Hilde Krug", modell: "npc.hilde", x: HILDE[0], y: HILDE[1], blick: [0, 1] }],
  ...questAblauf(TAVERNE),
  /* Küche (Herd, Kessel) ab dem Annehmen, damit die Suppe gekocht werden kann; Verkauf erst nach dem Abschluss */
  schalter: { taverne_kueche: [LAEUFT, FERTIG], taverne_offen: FERTIG },
  punkte: 1,
};
