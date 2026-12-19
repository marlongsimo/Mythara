/*
 * Riftmere – Quest E4 „Das Grab des Grauen Hauptmanns“ (Phase 8), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-8.md. Burgvogt Wigand Fels, der einzige Wachtmann in der Burg von Grauwacht.
 * Seit der Questprüfung (Nutzer 09.12., doku/quests/questpruefung.html) mit „Fahnenflucht“ (früher E3, grauwacht_fahnenflucht) zusammengelegt:
 *   Teil 1 – Fahnenflucht: Das Lager der Deserteure am Grenzposten auskundschaften, Anführer Tjark Sölde stellen (überreden oder besiegen), Wigand berichten.
 *     Die Wahl: „tjark“ ist erledigt, wenn Tjark fällt (erlegen) ODER man ihn überredet (Antwort, er gibt „Tjarks Eid“). Auf „Ergib dich“ wird Tjark
 *     zum Gegner (Folge.angriff). Nach dem Bericht (Schritt „bericht“) ist die Burg besetzt: Schalter grauwacht_burg (Bank, Waffenladen, Werkstatt).
 *     QUER: Tjark ist ein Vetter von Raban, der Wache an der Straßensperre (Quest 1).
 *   Teil 2 – Das Grab: Der letzte Hauptmann liegt im größten Hügelgrab und lässt die Wiedergänger nicht ruhen. Grabkammer, zwei Grabwächter,
 *     Siegel, der Graue Hauptmann (Instanz), seine Klinge zurück in die Burg; Wigand gibt sie geschärft zurück.
 * Lohn (Summe beider Teile): Klinge des Grauen Hauptmanns, Stärke 2.000, Geschick 600, Defense 1.000, LP 500 XP, 1.000 Splitter, 5 Questpunkte.
 * Schalter hauptmann_gruft (Instanz, solange Teil 2 läuft), hauptmann_danach. Haken: die Brücke zur Furt (W5). Umrechnung alter Stände: shared/quest_umbau.ts.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";
import { E2 } from "./quest_e2";
import { BURG, GRAEBER, GRAB, GRENZPOSTEN } from "./quest_e_orte";

export const E4 = "grauwacht_grab_des_hauptmanns";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };

const { buch } = questInhalt(E4);
export const QUEST_E4: QuestDef = {
  id: E4, ...buch,
  geber: "wigand",
  figuren: [
    { id: "wigand", name: "Wigand Fels", modell: "stadtwache3d", x: BURG.wigand[0], y: BURG.wigand[1], blick: [0, 1], ausbau: "abtei" },
    { id: "tjark", name: "Tjark Sölde", modell: "npcmann3d", x: GRENZPOSTEN.tjark[0], y: GRENZPOSTEN.tjark[1], blick: [1, 0] },
  ],
  ...questAblauf(E4),
  objekte: [
    { id: "e3_lager", name: "Lager am Grenzposten", x: GRENZPOSTEN.lager[0], y: GRENZPOSTEN.lager[1], modell: "stelle", tat: "untersuchen", tatText: "Das Lager beobachten", weit: 4,
      text: "Zwölf Zelte, ordentlich in Reihen, wie es die Wacht lehrt. Die Wappenröcke sind umgedreht getragen, das Futter nach außen. Ein Wachtposten am Tor – sie halten Wache, obwohl sie davongelaufen sind.",
      schon: "Zwölf Zelte, umgedrehte Wappenröcke.", sonst: [{ wenn: NEU, text: "Rauch über dem alten Grenzposten." }, { wenn: { erledigt: ["bericht"] }, text: "Das Lager ist leer." }] },
    { id: "e4_klinge", name: "Die Klinge des Hauptmanns", x: GRAB.kampf[0], y: GRAB.kampf[1] + 2, modell: "stelle", tat: "aufheben", tatText: "Die Klinge aufheben", weit: 2.5, geben: [{ g: "klinge_hauptmann" }],
      text: "Wo der Hauptmann fiel, liegt seine Klinge im Staub. Grau wie Nebel – und doch kalt und scharf. Du nimmst sie an dich.",
      schon: "Hier lag die Klinge des Hauptmanns.", sonst: [{ wenn: { offen: ["bericht"] }, text: "Staub und alte Knochen." }, { wenn: FERTIG, text: "Hier lag die Klinge des Hauptmanns." },
        { wenn: { offen: ["hauptmann"] }, text: "Der Graue Hauptmann steht noch. Erst er, dann seine Klinge." }] },
    { id: "e4_siegel", name: "Siegel des Hauptmanns", x: GRAB.siegel[0], y: GRAB.siegel[1], modell: "stelle", tat: "benutzen", tatText: "Das Siegel brechen", weit: 2.5,
      text: "Das Wachs springt mit einem Knall. Kälte steigt aus dem Sarkophag, und eine Stimme, die lange nicht gesprochen hat: „Wer weckt die Wacht?“",
      schon: "Das Siegel ist gebrochen.", sonst: [{ wenn: { offen: ["bericht"] }, text: "Ein Sarkophag aus grauem Stein, versiegelt mit dem Turm über drei Wellen." }, { wenn: FERTIG, text: "Der Sarkophag ist leer und still." },
        { wenn: { offen: ["siegel"] }, text: "Die Grabwächter lassen dich nicht an den Sarkophag." }] },
  ],
  /* Die Klinge liegt nach dem Kampf in der Gruft (Questobjekt e4_klinge) – keine Beute-Tabelle nötig */
  /* Boss-Regel (#116): in der Quest allein und schwächer, danach die stärkere Fassung öffentlich oder als eigene Instanz */
  schalter: { grauwacht_burg: { erledigt: ["bericht"] }, hauptmann_gruft: { ...LAEUFT, erledigt: ["bericht"] }, hauptmann_danach: FERTIG },
  punkte: 5,
  /* Questprüfung 09.12. (#307): „grauwacht_fahnenflucht“ ist hier aufgegangen – alte Stände rechnet der Motor beim Login um; „(abgabe)“ = die alte Abgabe von A, gesetzt, wenn A fertig war */
  nimmtAuf: [{ id: "grauwacht_fahnenflucht", punkte: 2, schritte: [{ alt: "lager", neu: "lager" }, { alt: "tjark", neu: "tjark" }, { alt: "(abgabe)", neu: "bericht" }] }],
  belohnungAlt: { xp: { staerke: 1000, defense: 1000, lp: 500 }, splitter: 600, gegenstaende: [{ g: "klinge_hauptmann" }] },
};
