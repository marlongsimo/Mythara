/*
 * Riftmere – Quest B2 „Wasser auf die Mühle“ (Phase 3c), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/quests/2-hinter-der-sperre.pdf (Seite 5), doku/konzepte/phase-3.md Abschnitt 3c. Tebbe (Wassermühle Weidenhain), Hanne Kalk (Kornspeicher).
 * Das Winterhochwasser hat am Wehr zwei Schütztafeln weggerissen und die dritte verbogen. Die drei Überläufe untersuchen (die Texte verraten die Reihenfolge),
 * drei Schütztafeln (Tannen, Werkbank), sechs Eisenbänder (Eisenerz, Barren, Amboss), ein Hanftau (Hanf, Garn, Werkbank),
 * dann einsetzen: Mitte, stromab, oben. Falsche Reihenfolge = nur ein Spritzer und „So nicht!“, kein Verlust. Hanne Bescheid sagen, Abgabe bei Tebbe.
 * Lohn: 300 Splitter, 300 Schmieden-XP, 1 Questpunkt. Schalter: wehr_heil (Mühlrad dreht, Fanggrund Wehrkolk), werkstatt_weidenhain (Esse, Amboss, Werkbank
 * in Tebbes Schuppen), hanne_mehl (Hanne verkauft Mehl).
 *
 * Im Spiel (shared/quests.ts). Als Entwurf wartete die Quest auf Issue #6 (Rolle Spiel): Quest-Rezepte schuetztafel, eisenbaender, hanftau; Gegenstände schuetztafel,
 * eisenband, hanftau; Schalter und Drehteil. Tebbe und Hanne sind heute Dorffiguren der Welt – wie Agnes werden sie Questfiguren.
 * Kennungen und Stellen: doku/quests/b2-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, QuestObjekt, Bed, Sperre } from "./questbau";

export const B2 = "weidenhain_wasser_auf_die_muehle";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
/** Wehr: Weidenhain 60 | 40,2. Oben = stromauf, unten = stromab (Vorschlag, die Welt prüft die Stellen) */
const UEB = { oben: [6457.5, 6697.5], mitte: [6460.5, 6697.5], unten: [6463.5, 6697.5] } as const;
const UE = ["ueberlauf_oben", "ueberlauf_mitte", "ueberlauf_unten"];
const KULISSE = "Das Wehr staut den Mühlgraben. Durch drei Überläufe stürzt das Wasser schäumend hinab.";
const SPRITZER = "Kaum hältst du die Tafel ins Wasser, reißt die Strömung sie dir aus den Händen. Ein Schwall – du bist nass bis auf die Knochen. Von der Mühle ruft Tebbe: „So nicht!“";

/** Eine Schütztafel einsetzen: je eine Tafel und zwei Eisenbänder, oben zusätzlich das Tau */
const setzen = (wo: "oben" | "mitte" | "unten", text: string, extra: { g: string; n?: number }[], sonst: Sperre[]): QuestObjekt => ({
  id: "tafel_" + wo, name: "Wehr – " + (wo === "oben" ? "oberer" : wo === "mitte" ? "mittlerer" : "unterer") + " Überlauf", x: UEB[wo][0], y: UEB[wo][1] + 1, modell: "stelle", tat: "benutzen",
  tatText: "Die Schütztafel einsetzen", weit: 3,
  braucht: { wenn: { hat: "schuetztafel", anzahl: { g: "eisenband", min: 2 } }, text: "Ohne Schütztafel und zwei Eisenbänder kannst du hier nichts ausrichten." },
  nehmen: [{ g: "schuetztafel" }, { g: "eisenband", n: 2 }, ...extra], text, schon: "Die Tafel sitzt fest. Das Wasser staut sich dahinter.", sonst });

const { buch } = questInhalt(B2);
export const QUEST_B2: QuestDef = {
  id: B2, ...buch,
  geber: "tebbe",
  figuren: [
    { id: "tebbe", name: "Tebbe", modell: "npc.tebbe", x: 6458.6, y: 6692.6, blick: [0, 1] },
    { id: "hanne", name: "Hanne Kalk", modell: "npcfrau3d", x: 6433.4, y: 6679.4, blick: [0, 1] },
  ],
  ...questAblauf(B2),
  objekte: [
    { id: "ueberlauf_mitte", name: "Wehr – mittlerer Überlauf", x: UEB.mitte[0], y: UEB.mitte[1], modell: "stelle", tat: "untersuchen", weit: 3,
      text: "Hier fehlt die Tafel ganz. Das Wasser schießt mit voller Kraft durch und zieht an allem, was daneben steht. Solange die Mitte offen ist, hält hier nichts ({n:ueberlaeufe}).",
      schon: "Der mittlere Überlauf. Hier zieht es am stärksten.", sonst: [{ wenn: NEU, text: KULISSE }, { wenn: FERTIG, text: "Die mittlere Tafel hält. Das Wasser steht ruhig dahinter." }] },
    { id: "ueberlauf_unten", name: "Wehr – unterer Überlauf", x: UEB.unten[0], y: UEB.unten[1], modell: "stelle", tat: "untersuchen", weit: 3,
      text: "Die Tafel stromab ist verbogen, die Bänder gerissen. Sie hätte gehalten – wäre in der Mitte nicht alles durchgebrochen. Erst wenn die Mitte zu ist, wird es hier ruhig ({n:ueberlaeufe}).",
      schon: "Der untere Überlauf. Er wird ruhig, sobald die Mitte hält.", sonst: [{ wenn: NEU, text: KULISSE }, { wenn: FERTIG, text: "Die untere Tafel hält." }] },
    { id: "ueberlauf_oben", name: "Wehr – oberer Überlauf", x: UEB.oben[0], y: UEB.oben[1], modell: "stelle", tat: "untersuchen", weit: 3,
      text: "Oben ist die Tafel weggerissen, und hier drückt das ganze gestaute Wasser. Wer hier zuerst eine Tafel setzt, verliert sie. Die kommt zuletzt – und mit einem Tau gesichert ({n:ueberlaeufe}).",
      schon: "Der obere Überlauf. Zuletzt, und mit einem Tau.", sonst: [{ wenn: NEU, text: KULISSE }, { wenn: FERTIG, text: "Die obere Tafel hält, das Tau ist straff gespannt." }] },
    setzen("mitte", "Du drückst die Tafel in die Führung, Tebbe kommt angerannt und hilft dir, die Bänder zu schlagen. Das Wasser hinter der Mitte steigt – und hält.", [], [
      { wenn: NEU, text: KULISSE }, { wenn: FERTIG, text: "Die mittlere Tafel hält." },
      { wenn: { offen: ["setzen_mitte"], erledigt: UE }, text: "Erst die Tafeln und die Eisenbänder. Dann kannst du hier etwas einsetzen." },
      { wenn: { offen: ["setzen_mitte"] }, text: "Schau dir erst alle drei Überläufe an, bevor du etwas einsetzt." }]),
    setzen("unten", "Jetzt, wo die Mitte hält, liegt die Tafel stromab ruhig in der Hand. Zwei Bänder, ein paar Schläge – sie sitzt.", [], [
      { wenn: NEU, text: KULISSE }, { wenn: FERTIG, text: "Die untere Tafel hält." },
      { wenn: { offen: ["setzen_mitte", "setzen_unten"], erledigt: UE }, text: SPRITZER },
      { wenn: { offen: ["setzen_unten"] }, text: "Schau dir erst alle drei Überläufe an, bevor du etwas einsetzt." }]),
    setzen("oben", "Die letzte Tafel. Das Wasser drückt mit aller Kraft, aber das Tau hält sie, bis die Bänder sitzen. Dann ein Knarren von der Mühle – das Rad dreht sich!", [{ g: "hanftau" }], [
      { wenn: NEU, text: KULISSE }, { wenn: FERTIG, text: "Die obere Tafel hält, das Tau ist straff gespannt." },
      { wenn: { offen: ["setzen_unten", "setzen_oben"], erledigt: UE }, text: SPRITZER },
      { wenn: { offen: ["tau", "setzen_oben"], erledigt: ["setzen_unten"] }, text: "Ohne Tau reißt dir das Wasser die Tafel weg. Dreh erst ein Hanftau an der Werkbank." },
      { wenn: { offen: ["setzen_oben"] }, text: "Schau dir erst alle drei Überläufe an, bevor du etwas einsetzt." }]),
  ],
  sperren: { herstellen: {
    schuetztafel: [{ wenn: { phase: ["neu", "fertig"] }, text: "Schütztafeln baust du nur für Tebbes Wehr." }, { wenn: { erledigt: ["tafeln"] }, text: "Drei Schütztafeln hast du schon gebaut." }],
    eisenbaender: [{ wenn: { phase: ["neu", "fertig"] }, text: "Eisenbänder schmiedest du nur für Tebbes Wehr." }, { wenn: { erledigt: ["baender"] }, text: "Sechs Eisenbänder hast du schon geschmiedet." }],
    hanftau: [{ wenn: { phase: ["neu", "fertig"] }, text: "Ein Hanftau drehst du nur für Tebbes Wehr." }, { wenn: { erledigt: ["tau"] }, text: "Das Hanftau hast du schon gedreht." }],
  } },
  schalter: { wehr_heil: [FERTIG, { erledigt: ["setzen_oben"] }], werkstatt_weidenhain: FERTIG, hanne_mehl: FERTIG },
  /* Mühlrad an der Wassermühle (Tür Weidenhain 60,4 | 33,2) – Stelle: Vorschlag, die Welt prüft */
  drehen: [{ schalter: "wehr_heil", x: 6463, y: 6689, r: 5 }],
  punkte: 1,
};
