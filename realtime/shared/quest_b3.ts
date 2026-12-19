/*
 * Riftmere – Quest B3 „Fallobst“ (Phase 4), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/quests/2-hinter-der-sperre.pdf (Seite 6), doku/konzepte/phase-4.md. Gisbert Ast (Obstwiesen), Othmar Rehn (Weidenhain).
 * Drei Spuren an Gisberts leeren Kisten, fünf Banditen-Späher in der Westmark, der Karrenbrief („an R., Westmark, bei den Fässern“),
 * die gestohlenen Kisten an der verlassenen Hütte – ab hier ist die Leiter in den Unterschlupf offen –, Kisten zu Gisbert, Othmar liest den Brief.
 * Lohn: Fernkampf 500, Geschick 300, LP 200, 10 Äpfel, 120 Splitter, 1 Questpunkt. Danach verkauft Gisbert Äpfel.
 *
 * Im Spiel (shared/quests.ts). Als Entwurf wartete die Quest auf Issue #15 (Gegner bandit_spaeher, bedingte Beute b3_karrenbrief, Gegenstände, Schalter)
 * Othmar spricht in Quest 1, B3 und B4 (Figur in mehreren Quests, questbau.figurQuest, #48). Liste: doku/quests/b3-b4-bausteine.md.
 * Orte: Issue #21 (Welt, 81778e67).
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";

export const B3 = "obstwiesen_fallobst";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
const SPUREN = [[6550.5, 6700.5], [6541.5, 6711.5], [6533.5, 6722.5]] as const;
const LAGER: [number, number] = [6285.5, 6575.5] /* Welt 929a784a: 22 Felder vom Weg (KANON „Wege sind sicher“) */, KISTEN: [number, number] = [6305.6, 6586.6];
const SP = ["spur_stiefel", "spur_karren", "spur_apfel"];

const { buch } = questInhalt(B3);
export const QUEST_B3: QuestDef = {
  id: B3, ...buch,
  geber: "gisbert", abgabe: "othmar",
  figuren: [
    { id: "gisbert", name: "Gisbert Ast", modell: "npc.gisbert", x: 6562.5, y: 6691.5, blick: [1, 0] },
    { id: "othmar", name: "Othmar Rehn", modell: "npc.alter_bauer", x: 6451.5, y: 6688.5, blick: [0, -1] },
  ],
  ...questAblauf(B3),
  objekte: [
    { id: "b3_stiefel", name: "Stiefelabdruck", x: SPUREN[0][0], y: SPUREN[0][1], modell: "stelle", tat: "untersuchen", weit: 2.5,
      text: "Ein Stiefelabdruck, tief im weichen Boden. Genagelte Sohle – kein Bauer trägt so etwas. Die Spitze zeigt nach Westen ({n:spuren}).",
      schon: "Ein genagelter Stiefel, nach Westen.", sonst: [{ wenn: NEU, text: "Zertretenes Gras." }, { wenn: FERTIG, text: "Die Spur ist fast verwischt." }] },
    { id: "b3_karren", name: "Karrenrinne", x: SPUREN[1][0], y: SPUREN[1][1], modell: "stelle", tat: "untersuchen", weit: 2.5,
      text: "Zwei tiefe Rinnen, eine Spur breit. Ein schwerer Karren, voll beladen – und er ist nicht zum Dorf gefahren, sondern querfeldein nach Westen ({n:spuren}).",
      schon: "Karrenrinnen, schwer beladen, nach Westen.", sonst: [{ wenn: NEU, text: "Zwei Rinnen im Gras." }, { wenn: FERTIG, text: "Die Rinnen wachsen langsam zu." }] },
    { id: "b3_apfel", name: "Zerdrückter Apfel", x: SPUREN[2][0], y: SPUREN[2][1], modell: "stelle", tat: "untersuchen", weit: 2.5,
      text: "Ein zerdrückter Apfel am Westrand der Wiese, halb gegessen. Die Bissspuren sind frisch. Wer auch immer das war, hatte Hunger – und es eilig ({n:spuren}).",
      schon: "Ein halber Apfel. Jemand hatte Hunger.", sonst: [{ wenn: NEU, text: "Ein Apfel im Gras." }, { wenn: FERTIG, text: "Die Wespen haben ihn gefunden." }] },
    { id: "b3_kisten", name: "Kisten hinter den Fässern", x: KISTEN[0], y: KISTEN[1], modell: "stelle", tat: "aufheben", tatText: "Die Kisten nehmen", weit: 3,
      geben: [{ g: "apfelkisten" }],
      text: "Hinter den Fässern: drei Kisten, auf jeder ein eingebranntes „A“. Gisberts Kisten. Und unter den Fässern ein Loch im Boden, eine Leiter führt hinab.",
      schon: "Die Kisten hast du schon. Das Loch unter den Fässern bleibt.",
      sonst: [{ wenn: NEU, text: "Fässer, an die Hüttenwand gelehnt. Es riecht nach Äpfeln." }, { wenn: { offen: ["brief"] }, text: "Fässer, an die Hüttenwand gelehnt. Es riecht nach Äpfeln. Wer stellt hier draußen Fässer ab?" }] },
  ],
  /* Karrenbrief: fällt garantiert beim fünften Späher (ab Zähler 4), nur solange er noch fehlt */
  beute: { b3_karrenbrief: { erledigt: SP, offen: ["brief"], zaehler: { schritt: "spaeher", min: 4 } } },
  schalter: { leiter_unterschlupf: [FERTIG, { erledigt: ["kisten"] }], gisbert_aepfel: FERTIG },
  punkte: 1,
};
