/*
 * Riftmere – Quest H2 „Käse für die Passwacht“ (Phase 11, Hochlande, klein), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-11.md (Block H, #161). Sennerin Afra auf der Hohen Alm versorgt die Passwacht mit Käse – aber ihre vier Ziegen sind ausgebüxt.
 * Jede Ziege ansprechen („Locken“) – sie folgt dir (QuestFigur.folgt, wie S6) –, am Pferch das Gatter schließen, melken (drei Krüge Ziegenmilch).
 * QUER: Afras Lab ist alle; Mette Heider in Heidrast (Mettes Schafe, E-Block) hat welches. Am Herd der Alm den Käselaib machen (Kochen 45, Rezept kaeselaib, Quest-Rezept),
 * im Käsekeller unter der Käserei reifen lassen (Questobjekt kaeseregal),
 * zur Passwacht tragen (Wächterin Brun). Abgabe bei Afra.
 * Lohn: Kochen 2.000 XP, 300 Splitter, 1 Questpunkt; danach das Käse-Rezept frei (Herd der Alm) und Afras Laden (Schalter afra_laden, Integration #118).
 * Bausteine (Systeme 8f50070c, shared/hochlande.ts): Ziegenmilch, Lab, Käselaib (kaeselaib), Rezept kaeselaib (Herd der Alm, Kochen 45, 3 Ziegenmilch + 1 Lab); Käsekeller mit Regal (Welt, Region kaesekeller).
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed, QuestFigur, Option, Rede } from "./questbau";
import { AFRA, METTE, BRUN, ALM } from "./quest_h_orte";
import { H_QUESTS } from "./hochlande";
import { H1 } from "./quest_h1";

export const H2 = H_QUESTS.h2;
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
const ZIEGEN = ["ziege_1", "ziege_2", "ziege_3", "ziege_4"];
const NAMEN = ["Resi", "Hansi", "die Schecke", "Gretl"];
const ZIEGE_FIG: QuestFigur[] = ZIEGEN.map((id, i) => { const [x, y] = ALM.ziegen[i];
  return { id, name: `Ziege (${NAMEN[i]})`, modell: "ziege3d", x, y, blick: [0, 1], folgt: { wenn: { erledigt: [id], offen: ["gatter"] }, abstand: 1.5 + i * 0.6 },
    beiseite: { wenn: { erledigt: ["gatter"] }, dx: ALM.pferch_ziegen[i][0] - x, dy: ALM.pferch_ziegen[i][1] - y, blick: [0, 1] } }; });

const { buch } = questInhalt(H2);
export const QUEST_H2: QuestDef = {
  id: H2, ...buch,
  geber: "afra",
  figuren: [AFRA, METTE, BRUN, ...ZIEGE_FIG],
  ...questAblauf(H2),
  objekte: [
    { id: "h2_gatter", name: "Gatter am Pferch", x: ALM.gatter[0], y: ALM.gatter[1], modell: "stelle", tat: "benutzen", tatText: "Das Gatter schließen", weit: 3,
      braucht: { wenn: { erledigt: ZIEGEN }, text: "Noch nicht alle da. Afra zählt mit – laut." },
      text: "Vier Ziegen drängen durch das Gatter, eine meckert dich noch einmal an. Du legst den Riegel vor.", schon: "Das Gatter ist zu.",
      sonst: [{ wenn: NEU, text: "Ein Gatter, das offen steht. Im Pferch stehen nur Schafe." }, { wenn: FERTIG, text: "Das Gatter ist zu. Die Ziegen kauen." }, { wenn: { offen: ["gatter"] }, text: "Noch nicht alle da." }] },
    { id: "h2_melken", name: "Melkschemel", x: ALM.gatter[0], y: ALM.gatter[1], modell: "stelle", tat: "benutzen", tatText: "Die Ziegen melken", weit: 3,
      braucht: { wenn: { erledigt: ["gatter"] }, text: "Erst müssen die Ziegen im Pferch sein." },
      geben: [{ g: "ziegenmilch", n: 3 }],
      text: "Resi hält still, Hansi nicht. Nach einer Weile hast du drei Krüge voll Milch – und Milch im Ärmel.", schon: "Die Ziegen sind gemolken.",
      sonst: [{ wenn: NEU, text: "Ein Melkschemel, umgekippt." }, { wenn: FERTIG, text: "Die Ziegen sind gemolken." }] },
    { id: "kaeseregal", name: "Käseregal", x: ALM.regal[0], y: ALM.regal[1], modell: "stelle", tat: "benutzen", tatText: "Den Käse ins Regal legen", weit: 2.5,
      braucht: { wenn: { hat: "kaeselaib" }, text: "Ohne eigenen Käse nimmst du hier besser nichts weg. Afra zählt die Laibe." },
      text: "Du legst deinen Laib ins Regal, ganz unten, wo es kühl ist. Dafür nimmst du einen von oben – reif, mit harter Rinde. Afra wird es nicht merken. Afra merkt alles.",
      schon: "Dein Rad reift im Regal.", sonst: [{ wenn: NEU, text: "Die Regale mit den Käselaiben. Manche brauchen noch Wochen." }, { wenn: FERTIG, text: "Die Regale mit den Käselaiben. Eins davon ist deins." },
        { wenn: { offen: ["kaese"] }, text: "Die Regale mit den Käselaiben. Erst brauchst du einen eigenen." }] },
  ],
  sperren: { herstellen: {
    kaeselaib: [{ wenn: NEU, text: "Wie man Käse macht, zeigt dir Afra auf der Hohen Alm." }, { wenn: { ...LAEUFT, erledigt: ["kaese"] }, text: "Den Käse für die Passwacht hast du schon." },
      { wenn: { ...LAEUFT, offen: ["melken"] }, text: "Erst brauchst du Milch. Die Ziegen sind noch nicht gemolken." }],
  } },
  schalter: { afra_laden: FERTIG },
  punkte: 1,
};
