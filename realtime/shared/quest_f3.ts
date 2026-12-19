/*
 * Riftmere – Quest F3 „Der versandete Tempel“ (Phase 9), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-9.md. Der Gelehrte Hasim Tal aus Glutbrunn wartet vor dem Tempel in den Tafelbergen; er sucht Inschriften aus der alten Zeit (Mythara, Magierkrieg).
 * Abstieg (Gebiet tempel), drei Glutgeister, vier Spiegelplatten im Spiegelsaal in der richtigen Reihenfolge (Licht vom Schacht in den Inschriftensaal lenken),
 * die Inschrift abschreiben, hinter dem Kammertor die Sandmutter (Gebiet tempel_kammer, Instanz). In der Kammer liegt ein Stück der „Karte des Boten“ (quest_karte.ts).
 * Lohn: Magie 5.000, Defense 5.000 XP, 1.500 Splitter, 3 Questpunkte; Zugang zum Ureisen in den Tafelbergen (Schalter ureisen_tafelberge).
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Inhalte Phase 9/10, 9c0d16bd und e7f482af). Stellen aus der Welt (#74, quest_f_orte.ts).
 * Liste: doku/quests/f-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, QuestObjekt, Bed, Sperre } from "./questbau";
import { F1 } from "./quest_f1";
import { TEMPEL } from "./quest_f_orte";

export const F3 = "glutsande_versandeter_tempel";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
const ZERSTREUT = "Du drehst die Platte. Das Licht springt an die Wand, flackert und verliert sich im Sand. Falsche Richtung – das Licht muss vom Schacht her kommen, Platte für Platte.";
const spiegel = (i: number, text: string, sonst: Sperre[]): QuestObjekt => ({ id: "f3_spiegel_" + (i + 1), name: "Spiegelplatte", x: TEMPEL.spiegel[i][0], y: TEMPEL.spiegel[i][1], modell: "stelle", tat: "benutzen",
  tatText: "Die Platte drehen", weit: 2.5, text, schon: "Die Platte wirft ihr Licht weiter.", sonst: [{ wenn: NEU, text: "Eine blinde Spiegelplatte aus Bronze." }, { wenn: FERTIG, text: "Die Platte wirft ihr Licht weiter." }, ...sonst] });

const { buch } = questInhalt(F3);
export const QUEST_F3: QuestDef = {
  id: F3, ...buch,
  geber: "hasim",
  figuren: [{ id: "hasim", name: "Hasim Tal", modell: "npcmann3d", x: TEMPEL.hasim[0], y: TEMPEL.hasim[1], blick: [0, -1] }],
  ...questAblauf(F3),
  objekte: [
    spiegel(0, "Die erste Platte fängt das Licht aus dem Schacht. Ein Strahl schneidet durch den Staub nach rechts ({n:spiegel}).", []),
    spiegel(1, "Die zweite Platte nimmt den Strahl auf und wirft ihn nach hinten ({n:spiegel}).", [{ wenn: { offen: ["spiegel_1"] }, text: ZERSTREUT }]),
    spiegel(2, "Die dritte Platte fängt ihn und schickt ihn quer durch den Saal ({n:spiegel}).", [{ wenn: { offen: ["spiegel_2"] }, text: ZERSTREUT }]),
    spiegel(3, "Die vierte Platte lenkt das Licht durch einen Spalt in der Wand. Drüben, im Inschriftensaal, leuchten Zeichen auf.", [{ wenn: { offen: ["spiegel_3"] }, text: ZERSTREUT }]),
    { id: "f3_inschrift", name: "Inschrift", x: TEMPEL.inschrift[0], y: TEMPEL.inschrift[1], modell: "stelle", tat: "untersuchen", tatText: "Abschreiben", weit: 2.5, geben: [{ g: "tempelabschrift" }],
      text: "Zeichen, die du nicht lesen kannst, aber du zeichnest sie nach, eins nach dem anderen. Darunter, kleiner und von jüngerer Hand: ein Turm über drei Wellen. Die Wacht war später einmal hier. Hinter dir knirscht das Kammertor.",
      schon: "Die Abschrift hast du.", sonst: [{ wenn: NEU, text: "Zeichen an der Wand, im Dunkeln kaum zu sehen." }, { wenn: FERTIG, text: "Die Inschrift. Hasim hat sie übersetzt." }, { wenn: { offen: ["inschrift"] }, text: "Zu dunkel. Ohne Licht siehst du keine Zeichen." }] },
  ],
  /* Boss-Regel (#116): in der Quest allein und schwächer, danach öffentlich oder eigene Instanz (die Karte des Boten holt Stück 5 aus der Kammer) */
  schalter: { sandmutter_kammer: LAEUFT, sandmutter_danach: FERTIG, ureisen_tafelberge: FERTIG },
  punkte: 3,
};
