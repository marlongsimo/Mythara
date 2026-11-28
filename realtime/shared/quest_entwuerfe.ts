/*
 * Riftmere – Quests im Entwurf: fertig geschrieben, aber noch nicht im Spiel, weil Bausteine aus anderen Issues fehlen (Rezepte, Gegenstände, Stationen).
 * Der Prüfer (test/questbau.test.mjs) prüft sie wie alle Quests und meldet fehlende Bausteine als „wartet auf …“ statt als Fehler.
 * Server und Browser lesen diese Liste NICHT. Ist alles da: Quest hier austragen und in shared/quests.ts eintragen.
 */
import type { QuestDef } from "./questbau";
import { QUEST_I4 } from "./quest_ockerlande";
import { QUEST_ANKERHOLM } from "./quest_ankerholm";

/** Entwurf → worauf er wartet (Issue) */
export const ENTWUERFE: { q: QuestDef; wartet: string }[] = [
  { q: QUEST_ANKERHOLM, wartet: "#190 (Systeme fertig, 7f148022b): Welt – die Insel Ankerholm (Figuren stehen noch auf Platzhaltern bei ANKERHOLM.insel); Integration – Baum kiefer und stamm_kiefer, Rezept und Gegenstand schiffsbeschlaege, Gegner pluenderer und schwarzer_ole in config" },
  { q: QUEST_I4, wartet: "Block I: Gegner ockermutter (Systeme/Figuren), ihr Bau unter der Ockerkanzel als Instanz (Welt)" },
];
