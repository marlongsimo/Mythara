/*
 * Riftmere – Quest B1 „Der Wegstein“ (Phase 3a, 26.11.2026), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/quests/2-hinter-der-sperre.pdf (claude/relaxed-sagan-erl6lf). Agnes an der Linde im Steinring in Weidenhain.
 * Quellstein und Quellwasser an der Quelle der Obstwiesen, Span vom Totholz der Linde (Holzfällerei 15), 250 Splitter für den geweihten Splitter,
 * an der Werkbank den Wegstein fügen (Holzkunst 10), am Erntefeuer weihen, zurück zu Agnes.
 * Lohn: der Wegstein mit 10 Ladungen, 400 Magie-XP, Splitterbinden-XP, 1 Questpunkt; danach der Bindestein an der Linde (Schalter bindestein_linde)
 * und das Wegstein-Ziel „Weidenhain – die Linde“ (shared/wegstein.ts).
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed, Geben } from "./questbau";
import { B1_ID } from "./wegstein";

export const B1 = B1_ID;
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
const QUELLE: [number, number] = [6567.8, 6696.4], FEUER: [number, number] = [6442, 6687.9], WERKBANK: [number, number] = [6530.5, 6426.5], TOTHOLZ: [number, number] = [6446.5, 6677.5];

const { buch } = questInhalt(B1);
export const QUEST_B1: QuestDef = {
  id: B1, ...buch,
  geber: "agnes",
  figuren: [{ id: "agnes", name: "Agnes", modell: "npc.agnes", x: 6450.5, y: 6681.6, blick: [1, -1] }],
  ...questAblauf(B1),
  objekte: [
    { id: "b1_quelle", name: "Quelle", x: QUELLE[0], y: QUELLE[1], modell: "stelle", tat: "benutzen", tatText: "Stein und Wasser holen", weit: 3,
      geben: [{ g: "quellstein" }, { g: "quellwasser" }],
      text: "Du greifst ins kalte Wasser und findest einen flachen, glatten Stein. Dann füllst du die Flasche bis zum Rand.",
      schon: "Quellstein und Wasser hast du schon.", sonst: [{ wenn: NEU, text: "Eine klare Quelle. Hier entspringt der Bach, der durch die Obstwiesen fließt." }] },
    { id: "b1_feuer", name: "Erntefeuer", x: FEUER[0], y: FEUER[1], modell: "stelle", tat: "benutzen", tatText: "Den Wegstein weihen", weit: 3,
      braucht: { wenn: { hat: "wegstein_ungeweiht" }, text: "Das Erntefeuer auf dem Dorfplatz. Erst brauchst du einen gefügten Wegstein." },
      nehmen: [{ g: "wegstein_ungeweiht" }, { g: "quellwasser" }], geben: [{ g: "wegstein" }],
      text: "Das Wasser zischt auf dem Stein. Du hältst ihn in den Rauch – und für einen Herzschlag riechst du Lindenblüten. Der Splitter in der Mitte leuchtet auf.",
      schon: "Das Erntefeuer prasselt. Dein Wegstein ist längst geweiht.", sonst: [{ wenn: NEU, text: "Das Erntefeuer auf dem Dorfplatz. Hier wird gefeiert, wenn das Korn eingebracht ist." }] },
  ],
  sperren: {
    sammeln: { linde_totholz: [
      { wenn: FERTIG, text: "Das Totholz der Linde hat dir gegeben, was du brauchtest." },
      { wenn: { phase: ["neu"] }, text: "Ein grauer, abgestorbener Ast der alten Linde. Ohne Agnes' Erlaubnis schneidest du hier nichts." },
      { wenn: { erledigt: ["span"] }, text: "Ein Span genügt. Die Linde lebt noch." },
    ] },
    herstellen: { wegstein_ungeweiht: [
      { wenn: { phase: ["neu", "fertig"] }, text: "Einen Wegstein fügst du nur mit Agnes' Segen." },
      { wenn: { erledigt: ["fuegen"] }, text: "Dein Wegstein ist schon gefügt." },
    ] },
  },
  schalter: { bindestein_linde: FERTIG },
  punkte: 1,
};
