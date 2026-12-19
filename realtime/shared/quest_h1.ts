/*
 * Riftmere – Quest H1 „Über den Pass“ (Phase 11, Hochlande, Einstieg), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-11.md (Block H, freigegeben 27.11., #161). Nach Block E (E4): Wigand Fels auf der Burg Grauwacht: Seit Wochen kommen keine Erzwagen mehr aus Steinhag.
 * QUER: Merit Stahl in Graufurt wartet auf das Erz für ihre Schmiede. Über die Brücke zur Furt (Wache Ewald) nach Steinhag zur Bergvögtin Hilde Erzgrund;
 * am Hochpass die Bergtrolle vertreiben (Wächter Ansgar), auf der Hohen Alm Sennerin Afra Bescheid geben. Abgabe bei Hilde.
 * Lohn: Stärke und Defense je 1.500 XP, 500 Splitter, 1 Questpunkt; Wegstein-Ziel Steinhag (shared/wegstein.ts, STEINHAG_QUEST), die Läden in Steinhag
 * (Integration: laeden.ts „wenn“), Schalter erzwagen_steinhag (die Erzwagen fahren wieder, Reisende auf der Straße, #118).
 * Stellen und Figuren: shared/quest_h_orte.ts. Liste: doku/quests/h-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";
import { H_QUESTS } from "./hochlande";
import { WIGAND, MERIT, ODO, HILDE, ANSGAR, AFRA, PASS_TROLLE, STEINHAG } from "./quest_h_orte";

export const H1 = H_QUESTS.h1;
const E4 = "grauwacht_grab_des_hauptmanns"; /* Wigand bietet vorher E4 an (figurQuest: die erste angebotene Quest spricht) */
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };

const { buch } = questInhalt(H1);
export const QUEST_H1: QuestDef = {
  id: H1, ...buch,
  geber: "wigand", abgabe: "bergvoegtin",
  figuren: [WIGAND, MERIT, ODO, HILDE, ANSGAR, AFRA],
  ...questAblauf(H1),
  schalter: { erzwagen_steinhag: FERTIG },
  punkte: 1,
};
