/*
 * Riftmere – Quer-Quest „Die Karte des Boten“ (Phase 9), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-9.md (neuer Grundsatz: Quests über Regionsgrenzen). Startet bei Ysolde (Geist auf dem Grünen Turm, D2): „Der Bote ist nie in Grauwacht angekommen.“
 * Fünf Stücke der Karte, in beliebiger Reihenfolge – wer weiter ist, sammelt schneller:
 *   1 Waldmark – Bürgermeister Hagan Voss lässt dich ins Archiv hinter dem Ratssaal, wenn du sein Rätsel löst (Gebiet rathaus_archiv, #74)
 *   2 Rabenmoor – Mutter Hedda (sie gibt es gegen eine schwache Steinhaut, Kräuterkunde 30)
 *   3 Graufurt – Merit Stahl verwahrt es im Bergfried
 *   4 Grauwacht – im Grab des Grauen Hauptmanns (erst nach E4)
 *   5 Glutsande – in der Kammer der Sandmutter (erst nach F3)
 * Jedes Stück nennt das nächste. Abgabe bei Ysolde. Lohn: die Reisekarte (gebunden; zeigt alle Wegstein-Ziele, einmal am Tag ein Wegstein-Sprung ohne Ladung),
 * je 6.000 XP Stärke, Geschick, Defense, Fernkampf, Magie, 4.000 LP, 3.000 Splitter, 4 Questpunkte. Haken: Die Karte zeigt die angrenzenden Regionen – die Smaragdküste mit Kielmund südlich von Weidenhain und die Hochlande hinter der Furt bei Grauwacht.
 * (Entscheidung des Nutzers 26.11.: Die Karte wächst in die Breite, den Quests folgend; die Splitterinsel ist kein Haken.)
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Inhalte Phase 9, Kartenstücke und Reisekarte).
 * Figuren in mehreren Quests: Ysolde, Hagan, Hedda, Merit. Stellen: shared/quest_f_orte.ts. Liste: doku/quests/f-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed, Option } from "./questbau";
import { D2 } from "./quest_d2";
import { E4 } from "./quest_e4";
import { F3 } from "./quest_f3";
import { YSOLDE, HAGAN, ARCHIV, HEDDA, MERIT, SARKOPHAG, TEMPEL } from "./quest_f_orte";

export const KARTE = "festland_karte_des_boten";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };

const { buch } = questInhalt(KARTE);
export const QUEST_KARTE: QuestDef = {
  id: KARTE, ...buch,
  geber: "ysolde",
  figuren: [
    { id: "ysolde", name: "Ysolde", modell: "npc.ysolde", x: YSOLDE[0], y: YSOLDE[1], blick: [-1, 0] },
    { id: "hagan", name: "Hagan Voss", modell: "npc.buergermeister_waldmark", x: HAGAN[0], y: HAGAN[1], blick: [0, 1], wandert: "npc.buergermeister_waldmark", weit: 9 },
    { id: "hedda", name: "Mutter Hedda", modell: "npc.hedda", x: HEDDA[0], y: HEDDA[1], blick: [1, 0] },
    { id: "merit", name: "Merit Stahl", modell: "npc.merit", x: MERIT[0], y: MERIT[1], blick: [0, 1] },
  ],
  ...questAblauf(KARTE),
  objekte: [
    { id: "karte_archiv", name: "Archivregal", x: ARCHIV[0], y: ARCHIV[1], modell: "stelle", tat: "untersuchen", tatText: "Das Regal durchsuchen", weit: 2.5, geben: [{ g: "kartenstueck_1" }],
      text: "Zwischen Steuerlisten und Grenzbriefen steckt ein Pergament, das nicht dazugehört. Am Rand, in zierlicher Schrift: „Weiter nach Rabenmoor. Die Kräuterfrau weiß, wo man trocken schläft.“ ({n:karte})",
      schon: "Das Regal riecht nach Staub und alten Steuern.", sonst: [{ wenn: NEU, text: "Ein Regal voller Akten." }, { wenn: FERTIG, text: "Ein Regal voller Akten." },
        { wenn: { offen: ["archiv"] }, text: "Das Archiv des Bürgermeisters. Ohne seine Erlaubnis rührst du hier nichts an." }] },
    { id: "karte_sarkophag", name: "Sarkophag des Hauptmanns", x: SARKOPHAG[0], y: SARKOPHAG[1], modell: "stelle", tat: "untersuchen", tatText: "Den Sarkophag durchsuchen", weit: 2.5,
      braucht: { wenn: { quest: { id: E4, phase: ["fertig"] } }, text: "Der Sarkophag des Grauen Hauptmanns. Solange er nicht ruht, rührst du hier nichts an. (Erst nach „Das Grab des Grauen Hauptmanns“.)" },
      geben: [{ g: "kartenstueck_4" }],
      text: "Unter der Platte, in der Hand des Hauptmanns, steckt ein gefaltetes Pergament. Ein Stück Karte – Grauwacht ist darauf eingezeichnet, mit einem Pfeil nach Süden, in den Sand ({n:karte}).",
      schon: "Der Sarkophag ist leer bis auf Staub.", sonst: [{ wenn: NEU, text: "Ein schwerer Sarkophag aus grauem Stein." }, { wenn: FERTIG, text: "Der Sarkophag ist leer bis auf Staub." }] },
    { id: "karte_tempel", name: "Sandverwehte Nische", x: TEMPEL.kartenstueck[0], y: TEMPEL.kartenstueck[1], modell: "stelle", tat: "untersuchen", tatText: "Die Nische durchsuchen", weit: 2.5,
      braucht: { wenn: { quest: { id: F3, phase: ["fertig"] } }, text: "Eine Nische, halb voller Sand. Solange die Sandmutter hier lebt, gräbst du nicht. (Erst nach „Der versandete Tempel“.)" },
      geben: [{ g: "kartenstueck_5" }],
      text: "Im Sand ein Lederbeutel, die Naht von Hand geflickt. Darin: ein Stück Karte und ein Abzeichen der Wacht. Der Bote ist bis hierher gekommen. Nicht weiter ({n:karte}).",
      schon: "Die Nische ist leer.", sonst: [{ wenn: NEU, text: "Eine Nische, halb voller Sand." }, { wenn: FERTIG, text: "Die Nische ist leer." }] },
  ],
  punkte: 4,
};
