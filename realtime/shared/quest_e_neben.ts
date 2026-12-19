/*
 * Riftmere – Phase 8, zwei kleine Nebenquests in den Fahlen Weiten, Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-8.md („Nebenquests (klein)“).
 * „Mettes Schafe“ (QUER: Ringelblume aus den Obstwiesen): Hirtin Mette Heider in Heidrast – fünf Heidewölfe, aus dem gerissenen Schaf einen Hammeleintopf am Herd der Abteiküche (Heidrast hat keinen Herd).
 * „Ruhelose Gräber“: Äbtissin Gunhild – drei Grablichter einfangen (Splitterbinden 35) und in den drei Grabkammern zur Ruhe legen.
 *
 * Stellen aus der Welt (#50, shared/quest_e_orte.ts). Im Spiel (shared/quests.ts) seit 27.11. (a34079ee). Liste: doku/quests/e-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";
import { E1 } from "./quest_e1";
import { HEIDRAST, HEIDE, ABTEI, GRAEBER } from "./quest_e_orte";

const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };

export const SCHAFE = "heidrast_mettes_schafe";
const quest_schafeDaten = questInhalt(SCHAFE);
export const QUEST_SCHAFE: QuestDef = {
  id: SCHAFE, ...quest_schafeDaten.buch,
  geber: "mette",
  figuren: [{ id: "mette", name: "Mette Heider", modell: "npcfrau3d", x: HEIDRAST.mette[0], y: HEIDRAST.mette[1], blick: [0, 1] }],
  ...questAblauf(SCHAFE),
  aufgabe: true, aufgabeSeit: "2026-12-09T18:00:00Z", punkte: 1, /* wer sie vorher fertig hatte, behält den Questpunkt */
};

export const GRAEBER_ID = "grauwacht_ruhelose_graeber";
const KAMMERN = ["kammer_1", "kammer_2", "kammer_3"];
const quest_graeberDaten = questInhalt(GRAEBER_ID);
export const QUEST_GRAEBER: QuestDef = {
  id: GRAEBER_ID, ...quest_graeberDaten.buch,
  geber: "gunhild",
  figuren: [{ id: "gunhild", name: "Äbtissin Gunhild", modell: "npcfrau3d", x: ABTEI.gunhild[0], y: ABTEI.gunhild[1], blick: [0, 1] }],
  ...questAblauf(GRAEBER_ID),
  objekte: KAMMERN.map((id, i) => ({ id: "eg_" + id, name: "Grabstein", x: GRAEBER.kammern[i][0], y: GRAEBER.kammern[i][1], modell: "stelle", tat: "benutzen" as const, tatText: "Das Licht ablegen", weit: 2.5,
    braucht: { wenn: { hat: "grablicht" }, text: "Ein kalter Grabstein. Gunhild sagt, ein Licht darauf bringt Ruhe." }, nehmen: [{ g: "grablicht" }],
    text: "Du legst das Licht auf den Stein. Es flackert, wird ruhig, erlischt. Die Kälte in der Kammer lässt nach ({n:kammern}).",
    schon: "Hier ist es still.", sonst: [{ wenn: NEU, text: "Ein kalter Grabstein. Ein Licht schwebt darüber und will nicht gehen." }, { wenn: FERTIG, text: "Hier ist es still." },
      { wenn: { offen: ["lichter"] }, text: "Ein kalter Grabstein. Erst brauchst du Grablichter." }] })),
  /* Grablichter geben den Questgegenstand grablicht, solange die Quest läuft (server/src/lichter.ts, höchstens 3 im Rucksack) */
  beute: { graeber_grablicht: { phase: ["laeuft"] } },
  punkte: 1,
};
