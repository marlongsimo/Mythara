/*
 * Riftmere – Quest G1 „Die Südstraße“ (Phase 10), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-10.md. QUER: Othmar Rehn (Weidenhain) schickte Getreide nach Kielmund, der letzte Wagen kam nie an.
 * Zwei Spuren auf der Südstraße, vier Wegelagerer aus dem Lager an der Südstraße (Knüppel und Schleuder, Süden #120), der umgestürzte Wagen (Frachtbrief), in Kielmund Kaufherr Jasper Kranich vom Küstenhaus.
 * Lohn: Stärke 2.000, Fernkampf 2.000, Defense 1.500 XP, 400 Splitter, 2 Questpunkte; Wegstein-Ziel Kielmund (die Kutsche ist gestrichen, Nutzer 26.11.).
 * Der Weg ist offen (offene Welt) – die Quest belohnt mit der Abkürzung.
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Inhalte Phase 9/10, 9c0d16bd und e7f482af). Stellen aus der Welt (#82). Stellen: shared/quest_g_orte.ts. Liste: doku/quests/g-bausteine.md.
 *
 * Questprüfung (Nutzer 09.12., doku/quests/questpruefung.html): „Briefe nach Süden“ (S9, weidenhain_briefe_nach_sueden) ist hier aufgegangen.
 * Othmar gibt dir zum Getreidewagen sechs Briefe für die Orte an der Südstraße mit (Schritte brief_*, IDs wie in S9), den letzten für Kranich (brief_kranich,
 * früher die Abgabe von S9). Die Schritte von S9 stehen hinten (der Questmotor rechnet alte Stände nach Position um, shared/quest_umbau.ts, #307).
 * Lohn und Questpunkte sind die Summe beider.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed, Option, Rede } from "./questbau";
import { OTHMAR, SUEDSTRASSE, KIELMUND } from "./quest_g_orte";
import { RIKE, IMME, EBBA, BODO, ODILA, KUNO } from "./quest_s_orte";

export const G1 = "kueste_die_suedstrasse";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
/** Briefe (früher S9): Empfänger, Ort, was sie sagt, was sie mitgibt */
const POST = [
  { f: RIKE, gruss: "Post? Ich hab keine Zeit für Post. …Gib her.", ort: "auf dem Heckenhof", sagt: ["Von Othmar? Der schreibt, als hätte er Zeit.", "…Er will Kuhfleisch für das Erntefest. Na gut. Hier, ein Brot für den Weg."], g: "brot", name: "ein Brot" },
  { f: IMME, gruss: "Mmm? Ein Bote? Für mich?", ort: "in Summweide", sagt: ["Mmm. Ein Brief. Er riecht nach Weidenhain.", "Othmar bestellt Honig. Wie jedes Jahr. Nimm einen kleinen Trank – mit Honig."], g: "kleiner_heiltrank", name: "einen kleinen Heiltrank" },
  { f: EBBA, gruss: "Was hast du da? Papier? Hier draußen?", ort: "am Schilfsee", sagt: ["Post? Für mich? Wer schreibt mir denn?", "…Lambert. Er fragt, ob der Hecht noch lebt. Hier, ein Barsch. Gebraten. Iss ihn, bevor er's tut."], g: "fisch_muehlbarsch_gebraten", name: "einen gebratenen Mühlbarsch" },
  { f: BODO, gruss: "WAS IST DAS? EIN BRIEF?", ort: "in Erlengrund", sagt: ["POST! Ich krieg nie Post!", "Othmar will Bretter für die Scheune! Sag ihm: JA! Und nimm einen Stamm mit!"], g: "stamm_eiche", name: "einen Eichenstamm" },
  { f: ODILA, gruss: "Ein Bote. Friede mit dir.", ort: "am Kreuzstein", sagt: ["Ein Brief. Für eine Pilgerin.", "Othmar bittet um ein Gebet für die Ernte. Gern. Nimm ein Licht mit."], g: "seelenlicht", name: "ein Seelenlicht" },
  { f: KUNO, gruss: "Brief?", ort: "in Lehmfurt", sagt: ["Brief.", "…Nägel. Er will Nägel. Gut. Kupfer. Ein Barren. Für dich."], g: "barren_kupfer", name: "einen Kupferbarren" },
];

const { buch } = questInhalt(G1);
export const QUEST_G1: QuestDef = {
  id: G1, ...buch,
  geber: "othmar", abgabe: "kranich",
  figuren: [
    { id: "othmar", name: "Othmar Rehn", modell: "npc.alter_bauer", x: OTHMAR[0], y: OTHMAR[1], blick: [0, -1] },
    { id: "kranich", name: "Jasper Kranich", modell: "npcmann3d", x: KIELMUND.kaufherr[0], y: KIELMUND.kaufherr[1], blick: [0, 1] },
    ...POST.map((p) => p.f),
  ],
  ...questAblauf(G1),
  objekte: [
    { id: "g1_spur_1", name: "Radspur", x: SUEDSTRASSE.spur_1[0], y: SUEDSTRASSE.spur_1[1], modell: "stelle", tat: "untersuchen", weit: 2.5,
      text: "Tiefe Radspuren, schwer beladen. Hier hat jemand gebremst – und dann ging es im Galopp weiter ({n:spuren}).", schon: "Die Spur eines schweren Wagens.",
      sonst: [{ wenn: NEU, text: "Radspuren im Schlamm der Südstraße." }, { wenn: FERTIG, text: "Radspuren im Schlamm der Südstraße." }] },
    { id: "g1_spur_2", name: "Verstreutes Korn", x: SUEDSTRASSE.spur_2[0], y: SUEDSTRASSE.spur_2[1], modell: "stelle", tat: "untersuchen", weit: 2.5,
      text: "Korn, über den Weg verstreut, und ein Hufeisen. Weiter vorn riecht es nach Rauch – ein Lagerfeuer neben der Straße ({n:spuren}).", schon: "Verstreutes Korn. Die Vögel sind schon dran.",
      sonst: [{ wenn: NEU, text: "Ein paar Körner auf dem Weg." }, { wenn: FERTIG, text: "Die Vögel haben das Korn gefressen." }] },
    { id: "g1_wagen", name: "Umgestürzter Wagen", x: SUEDSTRASSE.wagen[0], y: SUEDSTRASSE.wagen[1], modell: "stelle", tat: "untersuchen", tatText: "Den Wagen durchsuchen", weit: 3, geben: [{ g: "frachtbrief" }],
      text: "Die Säcke sind aufgeschlitzt, das Korn ist fort. Unter dem Kutschbock, in einer Lederhülle: der Frachtbrief. „Sechzig Sack, Weidenhain an Küstenhaus Kranich.“",
      schon: "Ein leerer Wagen.", sonst: [{ wenn: NEU, text: "Ein umgestürzter Wagen am Wegrand." }, { wenn: FERTIG, text: "Ein leerer Wagen." }, { wenn: { offen: ["wagen"] }, text: "Die Räuber lassen dich nicht an den Wagen." }] },
  ],
  punkte: 3,
  /* Questprüfung 09.12. (#307): „weidenhain_briefe_nach_sueden“ ist hier aufgegangen – alte Stände rechnet der Motor beim Login um; „(abgabe)“ = die alte Abgabe von A, gesetzt, wenn A fertig war */
  nimmtAuf: [{ id: "weidenhain_briefe_nach_sueden", punkte: 1, schritte: [{ alt: "brief_rike", neu: "brief_rike" }, { alt: "brief_imme", neu: "brief_imme" }, { alt: "brief_ebba", neu: "brief_ebba" }, { alt: "brief_bodo", neu: "brief_bodo" }, { alt: "brief_odila", neu: "brief_odila" }, { alt: "brief_kuno", neu: "brief_kuno" }, { alt: "(abgabe)", neu: "brief_kranich" }] }],
  belohnungAlt: { xp: { staerke: 2000, fernkampf: 2000, defense: 1500 }, splitter: 400 },
};
