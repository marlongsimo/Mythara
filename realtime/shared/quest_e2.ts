/*
 * Riftmere – Quest E2 „Die Glocke“ (Phase 8), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-8.md. Äbtissin Gunhild: Die Glocke ist gesprungen; seit sie schweigt, wandern die Toten.
 * QUER: Gunhild schickt dich erst zu Merit Stahl nach Graufurt – die Wacht hat das Rezept der Glockenbronze im Bergfried: Kupfer aus der Senke vor der Waldmark, Splittereisen aus der Furtklamm.
 * Glockenbronze aus Kupfer und Splittereisen (Esse, Quest-Rezept), die Glockenform am Herd der Abteiküche (Quest-Rezept), der Klöppel aus Kernbaum (Werkbank),
 * mit den Nonnen aufhängen, der erste Schlag – Ysoldes Stimme antwortet von Graufurt aus: „Endlich.“
 * Lohn: Schmieden 1.000 XP, 400 Splitter, 2 Questpunkte. Schalter glocke_heil (die Glocke läutet stündlich, für alle in den Fahlen Weiten – shared/weltereignisse.ts), bindestein_abtei.
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Inhalte Phase 7/8, 806f3060 und a34079ee).
 * Stellen aus der Welt (#50, shared/quest_e_orte.ts; Lesestelle glocke mit questobjekt „glocke“). Liste: doku/quests/e-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";
import { E1 } from "./quest_e1";
import { ABTEI, KERNBAUM, MERIT } from "./quest_e_orte";

export const E2 = "grauwacht_die_glocke";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };

const { buch } = questInhalt(E2);
export const QUEST_E2: QuestDef = {
  id: E2, ...buch,
  geber: "gunhild",
  figuren: [
    { id: "gunhild", name: "Äbtissin Gunhild", modell: "npcfrau3d", x: ABTEI.gunhild[0], y: ABTEI.gunhild[1], blick: [0, 1] },
    { id: "merit", name: "Merit Stahl", modell: "npc.merit", x: MERIT[0], y: MERIT[1], blick: [0, 1] },
  ],
  ...questAblauf(E2),
  objekte: [
    { id: "e2_turm", name: "Glockenstuhl", x: ABTEI.glocke[0], y: ABTEI.glocke[1], modell: "stelle", tat: "benutzen", tatText: "Die Glocke aufhängen", weit: 3,
      braucht: { wenn: { hat: "glocke_neu", anzahl: { g: "kloeppel", min: 1 } }, text: "Der leere Glockenstuhl. Die alte Glocke liegt gesprungen daneben." }, nehmen: [{ g: "glocke_neu" }, { g: "kloeppel" }],
      text: "Fünf Hände am Seil, Gunhild zählt. Die Glocke steigt, schwingt, hängt. Schwester Ida setzt den Klöppel ein und tritt zurück, als könnte er beißen.",
      schon: "Die neue Glocke hängt im Stuhl.", sonst: [{ wenn: NEU, text: "Die Glocke hat einen Sprung von oben bis unten." }, { wenn: FERTIG, text: "Die Glocke hängt und schweigt bis zur nächsten Stunde." },
        { wenn: { offen: ["aufhaengen"] }, text: "Der Glockenstuhl. Erst gießen, dann hängen." }] },
    { id: "e2_seil", name: "Glockenseil", x: ABTEI.seil[0], y: ABTEI.seil[1], modell: "stelle", tat: "benutzen", tatText: "Läuten", weit: 2.5,
      text: "Du ziehst. Ein Ton, tief und rund, rollt über die Abtei, über die Heide, nach Süden. Eine Ewigkeit nichts. Dann, ganz leise, wie aus weiter Ferne, eine Frauenstimme: „Endlich.“",
      schon: "Das Seil hängt still. Die Glocke läutet zur vollen Stunde von selbst.", sonst: [{ wenn: NEU, text: "Ein Seil, an dem keiner mehr zieht." }, { wenn: FERTIG, text: "Die Glocke läutet zur vollen Stunde." },
        { wenn: { offen: ["schlag"] }, text: "Ein Seil, das ins Leere führt." }] },
  ],
  sperren: { herstellen: {
    glockenbronze: [{ wenn: { phase: ["neu", "fertig"] }, text: "Glockenbronze gießt du nur für die Glocke von Grauwacht." }, { wenn: { erledigt: ["bronze"] }, text: "Vier Barren hast du schon." }],
    glocke: [{ wenn: { phase: ["neu", "fertig"] }, text: "Eine Glocke gießt man nicht aus Langeweile." }, { wenn: { erledigt: ["form"] }, text: "Die Glocke ist gegossen." }],
    kloeppel: [{ wenn: { phase: ["neu", "fertig"] }, text: "Einen Klöppel schnitzt du nur für die Glocke von Grauwacht." }, { wenn: { erledigt: ["kloeppel"] }, text: "Den Klöppel hast du schon." }],
  } },
  schalter: { glocke_heil: [FERTIG, { erledigt: ["schlag"] }], bindestein_abtei: FERTIG },
  punkte: 2,
};
