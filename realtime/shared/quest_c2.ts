/*
 * Riftmere – Quest C2 „Der Gesang der Spiralsteine“ (Phase 6, Raben-Trilogie Teil 2), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/quests/3-raben-trilogie.pdf (Seite 5–6), doku/konzepte/phase-6.md (zwei Steinkreise, Abstieg durch die Gruft).
 * Mutter Hedda gibt Moorglöckchen-Wachs, mit der Rabenkapuze greifen die Novizen nicht an. An beiden Steinkreisen lauschen (im Moor und auf Aschenwerth),
 * drei Federsiegel von Akoluthen, mit Hedda die Silben zusammensetzen (Dialog-Rätsel), die vier Spiralsteine auf Aschenwerth in der richtigen Reihenfolge
 * berühren (Mond, Welle, Feder, Auge; falsch = nur ein Misston), unter dem Steinkreis das Nest der Federmutter Ravena, zurück zu Hedda.
 * Boss-Regel (#116): In der Quest kämpfst du allein gegen eine schwächere Fassung (Schalter federmutter_kammer), danach die stärkere öffentlich oder als eigene Instanz (federmutter_danach).
 * Lohn: Rabenbeinschützer, Fernkampf 800, Magie 600, Defense 800 XP, 1 Questpunkt. Schalter gruft_offen (Abstieg in den Rabengrund).
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Phase 6, Federmutter #116, Gegenstände ffb6891f).
 * und auf Figuren in mehreren Quests (Hedda auch in „Miras Rezeptbuch“ und C3). Liste: doku/quests/c-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, QuestObjekt, Bed, Sperre } from "./questbau";
import { C1 } from "./quest_c1";

export const C2 = "aschenwerth_gesang_der_spiralsteine";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
/** Hedda vor ihrer Hütte (rabenmoor 17,4 | 21,4), Steinkreis im Moor (rabenmoor 86 | 19,6), Steinkreis auf Aschenwerth (98 | 142,4), Gruft (44 | 134,6) */
const HEDDA: [number, number] = [6289.4, 6677.4], KREIS_MOOR: [number, number] = [6358, 6675.6], KREIS_INSEL: [number, number] = [6242, 6734.4];
/** Die vier Spiralsteine um den Kreis auf Aschenwerth (Vorschlag, die Welt prüft) */
const STEINE = { mond: [6239.5, 6731.5], welle: [6244.5, 6731.5], feder: [6244.5, 6737.5], auge: [6239.5, 6737.5] } as const;
const NAME = { mond: "Spiralstein mit dem Mond", welle: "Spiralstein mit der Welle", feder: "Spiralstein mit der Feder", auge: "Spiralstein mit dem Auge" } as const;
const MISSTON = "Du legst die Hand auf den Stein. Ein Misston, tief und hässlich, läuft durch den ganzen Kreis. Die Spiralen werden dunkel. So nicht – fang vorn an, wie Hedda gesagt hat.";

const stein = (k: keyof typeof STEINE, text: string, sonst: Sperre[]): QuestObjekt => ({ id: "c2_" + k, name: NAME[k], x: STEINE[k][0], y: STEINE[k][1], modell: "stelle", tat: "benutzen",
  tatText: "Den Stein berühren", weit: 2.5, text, schon: "Die Spirale auf dem Stein leuchtet still.", sonst: [{ wenn: NEU, text: "Ein Stein voller Spiralen, kalt und feucht." }, { wenn: FERTIG, text: "Die Spirale leuchtet still." }, ...sonst] });
const SILBEN_FERTIG: Bed = { erledigt: ["silben"] };

const { buch } = questInhalt(C2);
export const QUEST_C2: QuestDef = {
  id: C2, ...buch,
  geber: "hedda",
  figuren: [{ id: "hedda", name: "Mutter Hedda", modell: "npc.hedda", x: HEDDA[0], y: HEDDA[1], blick: [1, 0] }],
  ...questAblauf(C2),
  objekte: [
    { id: "c2_kreis_moor", name: "Steinkreis im Moor", x: KREIS_MOOR[0], y: KREIS_MOOR[1], modell: "stelle", tat: "untersuchen", tatText: "Lauschen", weit: 4,
      text: "Die Priester singen, das Wachs dämpft die Stimmen zu einem Summen. Aber die Silben hörst du: „…erst der Mond, der das Wasser zieht, dann die Welle, die ihm folgt …“ ({n:lauschen})",
      schon: "„Erst der Mond, dann die Welle.“", sonst: [{ wenn: NEU, text: "Spiralsteine im Kreis, mitten im Moor. Es ist still hier. Zu still." }, { wenn: FERTIG, text: "Der Kreis schweigt." }] },
    { id: "c2_kreis_insel", name: "Steinkreis auf Aschenwerth", x: KREIS_INSEL[0], y: KREIS_INSEL[1], modell: "stelle", tat: "untersuchen", tatText: "Lauschen", weit: 4,
      text: "Hier singen sie lauter, falsch herum, wie Hedda gesagt hat. Du drehst es im Kopf um: „…dann die Feder, die fällt, zuletzt das Auge, das alles sieht.“ ({n:lauschen})",
      schon: "„Dann die Feder, zuletzt das Auge.“", sonst: [{ wenn: NEU, text: "Vier Steine im Kreis, mit Spiralen bedeckt." }, { wenn: FERTIG, text: "Der Kreis schweigt. Die Gruft steht offen." }] },
    stein("mond", "Der Stein mit dem Mond summt, als du ihn berührst. Die Spirale leuchtet silbern auf ({n:steine}).", [
      { wenn: { offen: ["silben"] }, text: "Ein Stein mit einem Mond. Ohne das Lied weißt du nicht, was er will." }]),
    stein("welle", "Der Stein mit der Welle antwortet, tiefer als der erste. Zwei Spiralen leuchten ({n:steine}).", [
      { wenn: { ...SILBEN_FERTIG, offen: ["mond"] }, text: MISSTON }, { wenn: { offen: ["silben"] }, text: "Ein Stein mit einer Welle. Ohne das Lied weißt du nicht, was er will." }]),
    stein("feder", "Die Feder auf dem Stein glüht auf, und irgendwo unter dir knackt etwas ({n:steine}).", [
      { wenn: { ...SILBEN_FERTIG, offen: ["welle"] }, text: MISSTON }, { wenn: { offen: ["silben"] }, text: "Ein Stein mit einer Feder. Ohne das Lied weißt du nicht, was er will." }]),
    stein("auge", "Das Auge öffnet sich – so sieht es jedenfalls aus. Der ganze Kreis singt jetzt, ohne Priester. In der Mitte bricht der Boden auf, und von unten raschelt es. Federn.", [
      { wenn: { ...SILBEN_FERTIG, offen: ["feder"] }, text: MISSTON }, { wenn: { offen: ["silben"] }, text: "Ein Stein mit einem Auge. Ohne das Lied weißt du nicht, was er will." }]),
  ],
  /* Federsiegel: in C2 von jedem Akoluthen garantiert, solange noch welche fehlen (Rolle Spiel: chance 100) */
  /* fällt, bis Hedda die Silben genommen hat (nicht nur bis der Zähler „siegel“ voll ist: wer ein Siegel verliert, braucht Ersatz; #158) */
  beute: { c2_federsiegel: { phase: ["laeuft"], offen: ["silben"] } },
  /* Nest der Federmutter (shared/bosse.ts): in der Quest allein und schwächer, danach öffentlich oder eigene Instanz. Die Gruft öffnet sich nach dem Kreis (Abstieg in den Rabengrund, C3). */
  schalter: { gruft_offen: [FERTIG, { erledigt: ["auge"] }], federmutter_kammer: { phase: ["laeuft"], erledigt: ["auge"], offen: ["ravena"] }, federmutter_danach: FERTIG },
  punkte: 1,
};
