/*
 * Riftmere – Quest F2 „Salz und Feuer“ (Phase 9), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-9.md. Salzsieder Ruwen Kehl in der Salzpfanne: Glutskorpione in den Pfannen, die Siederei steht.
 * Fünf Glutskorpione, ein neues Pfannenblech am Amboss (Schmieden 50, Quest-Rezept), die Pfanne reparieren, das erste Salz sieden.
 * QUER: Das Pfannenblech braucht Schwarzeisen (Burgfels Grauwacht, Phase 8) – Handwerk aus dem Norden für den Süden.
 * Lohn: Schmieden 3.000, Kochen 2.000 XP, 500 Splitter, 2 Questpunkte; Salz als Rohstoff (Kochen 65), die Siederei verkauft Salz (Schalter ruwen_salz).
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Inhalte Phase 9/10, 9c0d16bd und e7f482af). Liste: doku/quests/f-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";
import { F1 } from "./quest_f1";
import { SALZPFANNE } from "./quest_f_orte";

export const F2 = "glutsande_salz_und_feuer";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };

const { buch } = questInhalt(F2);
export const QUEST_F2: QuestDef = {
  id: F2, ...buch,
  geber: "ruwen",
  figuren: [{ id: "ruwen", name: "Ruwen Kehl", modell: "npcmann3d", x: SALZPFANNE.ruwen[0], y: SALZPFANNE.ruwen[1], blick: [1, 0] }],
  ...questAblauf(F2),
  objekte: [
    { id: "f2_pfanne", name: "Siedepfanne", x: SALZPFANNE.pfanne[0], y: SALZPFANNE.pfanne[1], modell: "stelle", tat: "benutzen", tatText: "Das Blech einsetzen", weit: 3,
      braucht: { wenn: { hat: "pfannenblech" }, text: "Die große Pfanne, das Blech durchgebrannt bis auf den Rost. Ohne neues Blech siedet hier nichts." }, nehmen: [{ g: "pfannenblech" }],
      text: "Ruwen hält, du schlägst. Nieten, Lehm in die Fugen, noch mehr Nieten. Das Blech sitzt.",
      schon: "Das Blech sitzt.", sonst: [{ wenn: NEU, text: "Eine große Siedepfanne, kalt und rostig." }, { wenn: FERTIG, text: "Die Pfanne dampft." }, { wenn: { offen: ["pfanne"] }, text: "Erst die Skorpione, dann das Blech." }] },
    { id: "f2_sieden", name: "Feuer unter der Pfanne", x: SALZPFANNE.pfanne[0] + 1, y: SALZPFANNE.pfanne[1], modell: "stelle", tat: "benutzen", tatText: "Sieden", weit: 3, geben: [{ g: "salz", n: 5 }],
      text: "Die Sole zischt, dampft, wird weiß an den Rändern. Ruwen kratzt die erste Kruste ab und hält sie in die Sonne. Sie glitzert.",
      schon: "Die Pfanne siedet von selbst. Ruwen passt auf.", sonst: [{ wenn: NEU, text: "Eine kalte Feuerstelle." }, { wenn: FERTIG, text: "Die Pfanne siedet." }, { wenn: { offen: ["sieden"] }, text: "Erst muss die Pfanne dicht sein." }] },
  ],
  sperren: { herstellen: { pfannenblech: [{ wenn: { phase: ["neu", "fertig"] }, text: "Ein Pfannenblech schmiedest du nur für Ruwens Siederei." }, { wenn: { erledigt: ["blech"] }, text: "Das Blech hast du schon." }] } },
  schalter: { ruwen_salz: FERTIG },
  punkte: 2,
};
