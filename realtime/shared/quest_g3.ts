/*
 * Riftmere – Quest G3 „Was das Wrack verschweigt“ (Phase 10), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-10.md. Kaufherr Jasper Kranich (Küstenhaus) vermisst eine Ladung aus dem Wrack am Strand.
 * Strandräuber im Wrack, eine Kiste mit dem Rabensiegel (der Rabenorden kaufte über Kielmund Splitter ein – B4/C-Bezug), die Klippenhöhlen, der Wrackkapitän (Instanz).
 * QUER: Bertold Krähe (Rabenmoor) und Merit Stahl (Graufurt) müssen den Fund sehen, bevor Kranich die Wahrheit hört.
 * Schalter wrackkapitaen_kajuete (Instanz, solange der Wrack-Teil läuft; danach die stärkere Fassung öffentlich oder als eigene Instanz).
 *
 * Questprüfung (Nutzer 09.12., doku/quests/questpruefung.html): „Lichter im Nebel“ (kielmund_lichter_im_nebel, #174) ist hier aufgegangen und ist der erste Teil:
 * Hafenmeisterin Ilka Bergh findet Kisten ohne Siegel, Wiebke Strand am Leuchtfeuer sah falsche Lichter, Strandräuber am Wrack, die Liste der Hehler geht an Kranich
 * (liste_geben, früher die Abgabe von „Lichter“). Danach schickt Kranich dich ins Wrack. Der Nutzer hat erlaubt, dass „Lichter“ damit hinter „Das rote Banner“ rückt.
 * Reihenfolge der Schritte: die alten G3-Schritte vorn, die aus „Lichter“ hinten angehängt (der Questmotor rechnet alte Stände nach Position um,
 * shared/quest_umbau.ts, #307); die Geschichte ordnet „nach“. Lohn und Questpunkte sind die Summe beider.
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Inhalte Phase 9/10, 9c0d16bd und e7f482af). Liste: doku/quests/g-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";
import { G1 } from "./quest_g1";
import { B4 } from "./quest_b4";
import { KIELMUND, WRACK, HOEHLE, BERTOLD, MERIT } from "./quest_g_orte";
import { ILKA, WIEBKE, KAI_KISTEN, LICHTER, HEHLERLISTE, tschuess } from "./quest_kielmund";

export const G3 = "kueste_was_das_wrack_verschweigt";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
/** Lichtplätze der Schmuggler (früher „Lichter im Nebel“) */
const LI = ["licht_1", "licht_2", "licht_3"];
const LICHT_TEXT = [
  "Am Ende der Mole: ein Stück Kerze in einer Laterne, mit Ruß geschwärzt. Wer hier ein Licht schwenkt, sieht man vom Meer aus weit.",
  "Zwischen den Klippen: ein zweiter Lichtplatz. Hier hat jemand gewartet – Fußspuren, Pfeifenasche, ein leerer Krug.",
  "Am Strand vor dem Wrack: das dritte Zeichen. Schleifspuren führen zu den Felsen, als hätte man Kisten gezogen.",
];
/** der Wrack-Teil beginnt, sobald Kranich die Liste hat */
const WRACK_TEIL: Bed = { ...LAEUFT, erledigt: ["liste_geben"] };

const { buch } = questInhalt(G3);
export const QUEST_G3: QuestDef = {
  id: G3, ...buch,
  geber: "ilka", abgabe: "kranich",
  figuren: [
    ILKA, WIEBKE,
    { id: "kranich", name: "Jasper Kranich", modell: "npcmann3d", x: KIELMUND.kaufherr[0], y: KIELMUND.kaufherr[1], blick: [0, 1] },
    { id: "bertold", name: "Bertold Krähe", modell: "npc.bertold", x: BERTOLD[0], y: BERTOLD[1], blick: [0, 1] },
    { id: "merit", name: "Merit Stahl", modell: "npc.merit", x: MERIT[0], y: MERIT[1], blick: [0, 1] },
  ],
  ...questAblauf(G3),
  objekte: [
    { id: "g3_logbuch", name: "Logbuchseite", x: HOEHLE.logbuch[0], y: HOEHLE.logbuch[1], modell: "stelle", tat: "untersuchen", tatText: "Die Seite lesen", weit: 2.5,
      text: "„Morgenstern, letzte Fahrt. Ladung: 40 Säckchen. Abnehmer: die Insel. Bezahlung: Federn.“ Darunter, zittrig: „Sie sagen, die Federn machen stark. Sie machen nur kalt.“",
      schon: "Die Logbuchseite der „Morgenstern“.", sonst: [{ wenn: NEU, text: "Eine Seite Papier, feucht und gewellt." }, { wenn: FERTIG, text: "Die Logbuchseite der „Morgenstern“." },
        { wenn: { offen: ["logbuch"] }, text: "Der Kapitän steht zwischen dir und dem Tisch." }] },
    { id: "g3_kiste", name: "Kiste im Wrack", x: WRACK.kiste[0], y: WRACK.kiste[1], modell: "stelle", tat: "untersuchen", tatText: "Die Kiste öffnen", weit: 2.5, geben: [{ g: "wrackkiste" }],
      text: "Unter nassem Segeltuch: Splitter, sorgfältig in Säckchen genäht. Und eine kleine Kiste, das Siegel schwarz – ein Rabe über einem Kreis aus Steinen. Darin Rechnungen über Splitter, gekauft über Kielmund.",
      schon: "Die Kiste ist leer.", sonst: [{ wenn: NEU, text: "Eine Kiste im Bauch des Wracks, mit Ketten gesichert." }, { wenn: FERTIG, text: "Die Kiste ist leer." }, { wenn: { offen: ["kiste"] }, text: "Die Strandräuber hocken auf der Kiste." }] },
    { id: "kl_kisten", name: "Kisten ohne Siegel", x: KAI_KISTEN[0], y: KAI_KISTEN[1], modell: "stelle", tat: "untersuchen", tatText: "Die Kisten untersuchen", weit: 2.5,
      text: "Salz, Gewürze, zwei Ballen feiner Stoff. Keine Marke, kein Siegel. Am Holz klebt Sand – Strandsand, nicht Kaisand.", schon: "Die Kisten hast du gesehen.",
      sonst: [{ wenn: NEU, text: "Kisten am Kai. Die Hafenmeisterin lässt keinen ran." }, { wenn: FERTIG, text: "Die Kisten sind fort – beschlagnahmt." }] },
    ...LI.map((id, i) => ({ id: "kl_" + id, name: "Lichtplatz", x: LICHTER[i][0], y: LICHTER[i][1], modell: "stelle", tat: "untersuchen" as const, tatText: "Den Platz untersuchen", weit: 2.5,
      text: LICHT_TEXT[i] + " ({n:lichter})", schon: "Hier warst du schon.",
      sonst: [{ wenn: NEU, text: "Steine, Sand, Möwendreck." }, { wenn: FERTIG, text: "Hier brennt kein Licht mehr." }, { wenn: { offen: ["wiebke"] }, text: "Steine, Sand, Möwendreck. Wonach suchst du eigentlich?" }] })),
    { id: "kl_liste", name: "Kiste der Strandräuber", x: HEHLERLISTE[0], y: HEHLERLISTE[1], modell: "stelle", tat: "untersuchen", tatText: "Die Kiste durchsuchen", weit: 2.5,
      text: "Unter Tauen und leeren Flaschen: ein gefaltetes Blatt. Namen, Mengen, Preise – und ganz oben ein Kontor im Kaufmannsviertel von Kielmund.", schon: "Die Liste hast du gelesen.",
      sonst: [{ wenn: NEU, text: "Eine Kiste voller Tauwerk." }, { wenn: FERTIG, text: "Leer." }, { wenn: { offen: ["raeuber"] }, text: "Die Strandräuber lassen dich nicht an ihre Kiste." }] },
  ],
  /* Boss-Regel (#116): im Wrack-Teil der Quest allein und schwächer, danach öffentlich oder eigene Instanz */
  schalter: { wrackkapitaen_kajuete: WRACK_TEIL, wrackkapitaen_danach: FERTIG },
  punkte: 3,
  /* Questprüfung 09.12. (#307): „kielmund_lichter_im_nebel“ ist hier aufgegangen – alte Stände rechnet der Motor beim Login um; „(abgabe)“ = die alte Abgabe von A, gesetzt, wenn A fertig war */
  nimmtAuf: [{ id: "kielmund_lichter_im_nebel", punkte: 1, schritte: [{ alt: "kisten", neu: "kisten" }, { alt: "wiebke", neu: "wiebke" }, { alt: "licht_1", neu: "licht_1" }, { alt: "licht_2", neu: "licht_2" }, { alt: "licht_3", neu: "licht_3" }, { alt: "raeuber", neu: "raeuber", anzahl: 2 }, { alt: "liste", neu: "liste" }, { alt: "(abgabe)", neu: "liste_geben" }] }],
  belohnungAlt: { xp: { staerke: 3000, geschick: 3000, defense: 3000 }, splitter: 800 },
};
