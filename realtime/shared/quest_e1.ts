/*
 * Riftmere – Quest E1 „Der Weg nach Grauwacht“ (Phase 8), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-8.md. Merit Stahl (Graufurt) schickt dich nach D2 los: „Ysolde sagt, niemand antwortet mehr. Dann gehen wir hin.“
 * Die Fahlen Weiten sind auch vorher zu Fuß erreichbar (durch den Wald, Entscheidung des Nutzers 26.11.) – E1 öffnet nur die Abkürzung: den Dornenwall
 * am alten Weg im Nordsaum (drei Ranken). In Heidrast Hirtin Mette Heider, der Rudelführer der Heidewölfe, die Abtei: Äbtissin Gunhild.
 * QUER: Merit schickt dich erst zu Othmar Rehn nach Weidenhain – er kannte Gunhild und gibt dir einen Brief für sie mit (Abgabe in der Abtei).
 * Lohn: Holzfällerei 800, Stärke 800, Defense 800 XP, 300 Splitter, 2 Questpunkte. Schalter dornenwall_offen (Abkürzung offen, je Spieler), grauwacht_abtei (Stadtstufe „abtei“: die Abtei ist bewohnt, Markt);
 * Wegstein-Ziel Heidrast.
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Inhalte Phase 7/8, 806f3060 und a34079ee).
 * Stellen aus der Welt (#50, shared/quest_e_orte.ts). Liste: doku/quests/e-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";
import { D2 } from "./quest_d2";
import { DORNEN, MERIT, HEIDRAST, RUDEL, ABTEI } from "./quest_e_orte";

const OTHMAR: [number, number] = [6451.5, 6688.5];

export const E1 = "grauwacht_der_weg";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
const RANKEN = ["dornen_1", "dornen_2", "dornen_3"];

const { buch } = questInhalt(E1);
export const QUEST_E1: QuestDef = {
  id: E1, ...buch,
  geber: "merit", abgabe: "gunhild",
  figuren: [
    { id: "merit", name: "Merit Stahl", modell: "npc.merit", x: MERIT[0], y: MERIT[1], blick: [0, 1] },
    { id: "othmar", name: "Othmar Rehn", modell: "npc.alter_bauer", x: OTHMAR[0], y: OTHMAR[1], blick: [0, -1] },
    { id: "mette", name: "Mette Heider", modell: "npcfrau3d", x: HEIDRAST.mette[0], y: HEIDRAST.mette[1], blick: [0, 1] },
    { id: "gunhild", name: "Äbtissin Gunhild", modell: "npcfrau3d", x: ABTEI.gunhild[0], y: ABTEI.gunhild[1], blick: [0, 1] },
  ],
  ...questAblauf(E1),
  objekte: RANKEN.map((id, i) => ({ id: "e1_" + id, name: "Dornenranke", x: DORNEN[i][0], y: DORNEN[i][1], modell: "stelle", tat: "benutzen" as const, tatText: "Die Ranke roden", weit: 2.5,
    braucht: { wenn: { skill: { k: "holzfaellerei", min: 40 } }, text: "Dornen, so dick wie ein Arm. Dafür braucht es ein scharfes Beil und eine geübte Hand (Holzfällerei 40)." },
    text: "Du hackst dich durch die Ranke. Dornen reißen an deinem Ärmel, dann gibt sie nach. Dahinter läuft der alte Weg schnurgerade nach Norden ({n:dornen}).",
    schon: "Hier ist der Weg frei.", sonst: [{ wenn: NEU, text: "Ein Dornenwall, mannshoch, quer über dem alten Weg. Wer nach Norden will, muss außen herum durch den Wald." }, { wenn: FERTIG, text: "Der alte Weg ist frei." }] })),
  schalter: { dornenwall_offen: [FERTIG, { erledigt: RANKEN }], grauwacht_abtei: FERTIG },
  punkte: 2,
};
