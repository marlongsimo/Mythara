/*
 * Riftmere – zwei Waffen-Quests der mittleren Stufe (Ausgabe 1, App-Start), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Wunsch des Nutzers: Fernkampf und Magie bekommen, wie der Nahkampf mit dem Waldsäbel (Q3), je eine Quest-Waffe. Freigegeben 27.11. (Kurzfassung der Rolle Quests):
 * Stufe 30, je 2 Questpunkte, Waffe knapp unter episch (35), +15 % gegen eine Gegnerfamilie, nicht tauschbar.
 *  – „Hartwigs Eibenbogen“ (Fernkampf): Förster Hartwig · ein Eibenstamm vom Waldweg · eine Bogensehne an der Werkbank · QUER Mutter Hedda tauscht Rabenfedern gegen Moorglöckchen ·
 *    Hartwig baut den Bogen · drei Treffer an der Zielscheibe der Waldmark. Lohn-Waffe eibenbogen_hartwig (Fernkampf 30, fernAngriff 27, fernStaerke 29, +15 % gegen Wildtiere).
 *  – „Der Stab der Linde“ (Magie): Agnes an der Linde · den Zweig der Linde nehmen · drei Irrlichter im Rabenmoor (Splitterbinden 20) · QUER Mira Kräuterlieb bindet den Zweig mit einem Heiltrank ·
 *    am Bindestein weihen · drei Treffer mit Magie an der Zielscheibe. Lohn-Waffe lindenstab (Magie 30, genau 14, magieStaerke 158, +15 % gegen Untote und Rabenorden).
 * Die Waffe bekommt man vor den Probeschüssen (Folge.geben) – geschossen wird mit ihr; der Abschluss bucht XP, Splitter und Questpunkte.
 * Neu (Integration): Gegenstände eibenbogen_hartwig, lindenstab (Werte oben, Modelle Mondlangbogen bzw. Hirtenstab, Bild von Figuren); Gegnerfamilien „wild“ und „untot“ in config.ts (familie, wie „wald“).
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed, QuestFigur, Voraussetzung, Option } from "./questbau";
import { A1 } from "./quest_a1";

type Feld = [number, number];
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };

/* ───── Figuren (gleich wie in den anderen Quests) ───── */
const HARTWIG: QuestFigur = { id: "foerster", name: "Förster Hartwig", modell: "npc.foerster", x: 6362.5, y: 6452.5, blick: [0, 1] };   /* quest03.ts, S8 */
const HEDDA: QuestFigur = { id: "hedda", name: "Mutter Hedda", modell: "npc.hedda", x: 6289.4, y: 6677.4, blick: [1, 0] };            /* C2, H3 */
const AGNES: QuestFigur = { id: "agnes", name: "Agnes", modell: "npc.agnes", x: 6450.5, y: 6681.6, blick: [1, -1] };                 /* B1, S7 */
const MIRA: QuestFigur = { id: "mira", name: "Mira Kräuterlieb", modell: "npc.kraeuterfrau", x: 6456, y: 6441, blick: [0, -1] };               /* Zielscheiben der Waldmark (A1) */
const LINDE_ZWEIG: Feld = [6451.5, 6677.5];          /* an der alten Linde in Weidenhain */
const BINDESTEIN: Feld = [6453.2, 6679.4];             /* Irrlichter im Rabenmoor (irr_1–5) */

/* ══════════════ „Hartwigs Eibenbogen“ ══════════════ */
export const WAFFE_BOGEN = "nordwald_hartwigs_eibenbogen";
const quest_eibenbogenDaten = questInhalt(WAFFE_BOGEN);
export const QUEST_EIBENBOGEN: QuestDef = {
  id: WAFFE_BOGEN, ...quest_eibenbogenDaten.buch,
  geber: "foerster",
  figuren: [HARTWIG, HEDDA],
  ...questAblauf(WAFFE_BOGEN),
  punkte: 2,
};

/* ══════════════ „Der Stab der Linde“ ══════════════ */
export const WAFFE_STAB = "weidenhain_der_stab_der_linde";
const quest_lindenstabDaten = questInhalt(WAFFE_STAB);
export const QUEST_LINDENSTAB: QuestDef = {
  id: WAFFE_STAB, ...quest_lindenstabDaten.buch,
  geber: "agnes",
  figuren: [AGNES, MIRA],
  ...questAblauf(WAFFE_STAB),
  objekte: [
    { id: "ws_zweig", name: "Leuchtender Zweig", x: LINDE_ZWEIG[0], y: LINDE_ZWEIG[1], modell: "stelle", tat: "benutzen", tatText: "Den Zweig nehmen", weit: 2.5,
      text: "Der Zweig löst sich ohne einen Laut, als hätte er gewartet. In deiner Hand leuchtet er weiter – schwach, wie eine Kerze im Wind.", schon: "Den Zweig hast du.",
      sonst: [{ wenn: NEU, text: "Ein Zweig, der leise leuchtet. Agnes sieht dich an. Lieber nicht." }, { wenn: FERTIG, text: "Wo der Zweig war, treibt die Linde schon neu aus." }] },
    { id: "ws_bindestein", name: "Bindestein an der Linde", x: BINDESTEIN[0], y: BINDESTEIN[1], modell: "stelle", tat: "benutzen", tatText: "Den Stab weihen", weit: 3,
      braucht: { wenn: { anzahl: { g: "seelenlicht", min: 3 } }, text: "Der Zweig braucht Licht – drei Seelenlichter, eingefangen aus den Irrlichtern." },
      nehmen: [{ g: "seelenlicht", n: 3 }], geben: [{ g: "lindenstab" }],
      text: "Du legst den Zweig auf den Stein und lässt die Lichter frei. Sie kreisen, sinken, verschwinden im Holz. Als du den Stab aufhebst, ist er warm – und schwerer, als er aussieht.",
      schon: "Der Stab ist geweiht.", sonst: [{ wenn: NEU, text: "Der Bindestein an der Linde." }, { wenn: FERTIG, text: "Der Bindestein an der Linde." }, { wenn: { offen: ["mira"] }, text: "Der Zweig ist noch nicht gebunden. Er würde brechen." }] },
  ],
  punkte: 2,
};
