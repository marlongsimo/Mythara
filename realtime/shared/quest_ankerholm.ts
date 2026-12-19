/*
 * Riftmere – die Einsteiger-Insel „Ankerholm“ (#190, Ausgabe 2, doku/konzepte/einsteiger-insel.md): Quest „Gestrandet auf Ankerholm“, Daten für den Quest-Baukasten (shared/questbau.ts).
 * Die Auswanderer-Seeschwalbe läuft im Splittersturm vor Ankerholm auf Grund. Man flickt sie (Mast, Beschläge, Proviant), lernt bei Hauke Morn kämpfen,
 * vertreibt die Plünderer des „Schwarzen Ole“, wählt seinen Weg und legt mit Telse ab (Abschluss auf der Insel). Nach einem Bildwechsel steht man in der Waldmark,
 * ohne Begrüßung – Quest 1 spricht einen an wie heute (KANON d484b2d46, #191).
 * NUR WIE EINE QUEST GEBAUT (Nutzer, 28.11.): zählt nirgends als Quest – keine Questpunkte, nicht im Questbuch, nicht in Quest-Zählern (QuestDef.einsteiger, Systeme 9eb8098aa).
 * Acht Abschnitte (der achte ist der Abschluss bei Telse; im Questlog je ein Satz, Gruppen), etwa 12 Minuten. Jeder Abschnitt erklärt die Bedienung in einem Satz (HILFE, für die Oberfläche).
 * Im Spiel (A3), aber nur für neue Figuren mit dem Merker „ankerholm“ (Systeme, shared/ankerholm.ts; Schalter AUS bis A3). Alte Helden sehen die Quest nie.
 * Die Wahl der Ausrüstung: als ganzer Satz im Abschlussfenster bei Telse (belohnung.wahl, KANON „Belohnung zur Auswahl“). Nach dem Abholen: QuestDef.ankunft (Bildwechsel in die Waldmark).
 * Die Stellen sind Welts gebaute Insel (welt/ankerholm_orte.json). Integration: Kiefer und Kiefernstamm, Schiffsbeschläge, Plünderer und Schwarzer Ole.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed, QuestFigur, Geben } from "./questbau";
import { ANKERHOLM as INSEL } from "./ankerholm";  /* Merker; die Insel-Lage selbst trägt Integration ein */
import { HEIM } from "./wegstein";

type Feld = [number, number];
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };

/* ───── Stellen: Welts gebaute Insel (welt/ankerholm_orte.json, Region „ankerholm“, Ursprung 12160 | 9600) ───── */
export const ANKERHOLM = {
  wrack: [12224, 9705.5] as Feld, feuer: [12240, 9700] as Feld, kochplatz: [12248, 9700] as Feld, steg: [12264.5, 9716.9] as Feld,   /* Südstrand */
  hain: [12238, 9662] as Feld,                                                  /* Kiefernhain in der Mitte (8 Kiefern) */
  adern: [12284, 9662] as Feld, schmiede: [12276, 9674] as Feld,                /* Felsen im Osten: 2 Kupferadern, Schmiede (Esse, Amboss) */
  leuchtfeuer: [12244, 9624] as Feld, puppen: [12244, 9636.5] as Feld,          /* Nordspitze: Leuchtfeuer der Wacht, Übungsplatz */
  bucht: [12212, 9642] as Feld,                                                 /* Bucht der Plünderer */
};

/* ───── Figuren ───── */
const TELSE: QuestFigur = { id: "telse_brack", name: "Kapitänin Telse Brack", modell: "npc.hafen_frau", x: 12237, y: 9703, blick: [1, 0] };
const ARVID: QuestFigur = { id: "arvid_thorn", name: "Arvid Thorn", modell: "npc.schmied", x: 12273, y: 9676.5, blick: [0, 1] };
const MERLE: QuestFigur = { id: "merle_haff", name: "Merle Haff", modell: "npc.moewen_fischerin", x: 12248, y: 9702.5, blick: [0, -1] };
const HAUKE: QuestFigur = { id: "hauke_morn", name: "Hauke Morn", modell: "npc.passwaechter", x: 12247, y: 9633, blick: [0, 1] };   /* Haukes Leihwaffen, er nimmt sie zurück (auch aus der Hand) */

export const ANKERHOLM_QUEST = "ankerholm_gestrandet";

/** Ein Satz Bedienung je Abschnitt (Gruppe): am Rechner / am Handy. Die Oberfläche zeigt ihn unter dem Zielpfeil (#190). */
export const ANKERHOLM_HILFE: Record<string, { pc: string; handy: string }> = {
  gestrandet: { pc: "Klick auf den Boden, um dorthin zu laufen. Ziehe mit der rechten Maustaste, um die Kamera zu drehen. Zum Sprechen klickst du eine Figur mit der rechten Maustaste an und wählst „Sprechen“.",
    handy: "Tippe auf den Boden, um dorthin zu laufen. Wische mit einem Finger, um die Kamera zu drehen (zwei Finger zoomen). Zum Sprechen drückst du lange auf eine Figur und wählst „Sprechen“." },
  mast: { pc: "Klick einen Baum an, um ihn mit dem Holzbeil zu fällen. Die Stämme landen in deinem Rucksack.", handy: "Tippe einen Baum an, um ihn mit dem Holzbeil zu fällen. Die Stämme landen in deinem Rucksack." },
  beschlaege: { pc: "Klick eine Erzader an, um sie abzubauen. An der Esse schmilzt du Erz zu Barren, am Amboss schmiedest du daraus. Wähle dort im Fenster, was du herstellen willst.",
    handy: "Tippe eine Erzader an, um sie abzubauen. An der Esse schmilzt du Erz zu Barren, am Amboss schmiedest du daraus. Wähle dort im Fenster, was du herstellen willst." },
  proviant: { pc: "Klick die Fischstelle am Steg an, um zu angeln. Am Feuer brätst du den Fang. Essen heilt: Klick dazu den Fisch im Rucksack an.",
    handy: "Tippe die Fischstelle am Steg an, um zu angeln. Am Feuer brätst du den Fang. Essen heilt: Tippe dazu den Fisch im Rucksack an." },
  lehre: { pc: "Leg eine Waffe an: Öffne den Rucksack, klick die Waffe an und wähle „Anlegen“. Dann klick eine Übungspuppe an. Jede Puppe zeigt mit ihrer Farbe, welche Kampfart sie spürt.",
    handy: "Leg eine Waffe an: Öffne den Rucksack, tippe die Waffe an und wähle „Anlegen“. Dann tippe eine Übungspuppe an. Jede Puppe zeigt mit ihrer Farbe, welche Kampfart sie spürt." },
  pluenderer: { pc: "Klick einen Gegner an, um ihn anzugreifen. Leuchtet der Boden rot, geh aus dem Kreis. Klick Beute am Boden an, um sie aufzuheben.",
    handy: "Tippe einen Gegner an, um ihn anzugreifen. Leuchtet der Boden rot, lauf aus dem Kreis. Tippe Beute am Boden an, um sie aufzuheben." },
  zurueck: { pc: "Sprich mit Hauke, um ihm die Übungswaffen zurückzugeben. Was du in der Hand hältst, nimmt er auch.", handy: "Sprich mit Hauke, um ihm die Übungswaffen zurückzugeben. Was du in der Hand hältst, nimmt er auch." },
  ablegen: { pc: "Sprich mit Telse. Im Abschlussfenster wählst du deinen Weg: Schwert, Bogen oder Stab. Danach bringt dich die Seeschwalbe in die Waldmark.",
    handy: "Sprich mit Telse. Im Abschlussfenster wählst du deinen Weg: Schwert, Bogen oder Stab. Danach bringt dich die Seeschwalbe in die Waldmark." },
};

/* Telse: rau, knapp, Seemannsflüche ohne Fluchworte, im Grunde fürsorglich. Arvid: ruhig, spricht über Werkstücke wie über Menschen.
 * Merle: fröhlich, redet beim Arbeiten, Küstenkind. Hauke: alt, langsam, einsam, freut sich über Gesellschaft, mehr als er zeigt. */
const { buch } = questInhalt(ANKERHOLM_QUEST);
export const QUEST_ANKERHOLM: QuestDef = {
  id: ANKERHOLM_QUEST, ...buch,
  geber: "telse_brack",
  einsteiger: true, /* zählt nirgends als Quest (Nutzer, KANON): keine Questpunkte, keine Meldungen „Neue Quest“/„Quest abgeschlossen“, Abschlussfenster „Bereit zum Ablegen“ */
  ...questAblauf(ANKERHOLM_QUEST),
  ankunft: { ...HEIM },
  figuren: [TELSE, ARVID, MERLE, HAUKE],
  /* Kiefer und Schiffsbeschläge gehören zur Insel (Integration: quest „ankerholm_gestrandet“) – erlaubt, solange die Aufgabe sie braucht */
  sperren: {
    sammeln: { kiefer: [{ wenn: NEU, text: "Eine gerade gewachsene Kiefer. Telse wird wissen, wofür man sie braucht." },
      { wenn: FERTIG, text: "Die Kiefern von Ankerholm haben genug gegeben." }, { wenn: { offen: ["telse_brack"] }, text: "Erst einmal zu Telse ans Feuer." }] },
    herstellen: { schiffsbeschlaege: [{ wenn: NEU, text: "Dafür fehlt dir noch der Auftrag." }, { wenn: FERTIG, text: "Die Seeschwalbe hat ihre Beschläge." },
      { wenn: { offen: ["mast"] }, text: "Erst der Mast, dann die Beschläge." }] },
  },
  /* keine Questpunkte: Ankerholm ist nur wie eine Quest gebaut und zählt nirgends als Quest (Nutzer, 28.11.) */
};
