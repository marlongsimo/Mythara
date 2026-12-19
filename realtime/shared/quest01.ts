/*
 * Riftmere – Quest 01 „Die gesperrte Straße“ (Einführung in der Waldmark), als Daten für den Quest-Baukasten (shared/questbau.ts, Fahrplan Phase 1c, 26.11.2026).
 * Grundlage: Designdossier „Mythara_Quest01_Die_gesperrte_Strasse“ (22.11.2026): Ort Weidenhain, Informationen auf dem Osthof,
 *   Belohnung 150 XP je Kampfskill + 100 LP + 200 Defense, Schriftstück = Hinweispergament (35 % je Bandit, nur solange das Schriftstück
 *   gesichert werden soll), sichtbare Sperren an drei Stellen, für jeden Spieler nach seinem eigenen Stand.
 *
 * Schritte (Bit i = schritte[i]): hagan · fenna · wachen · beweis (Pergament aufheben) · vorzeigen · durch. Abschluss bei Othmar in Weidenhain.
 * Ältere Stände (bis 26.11.2026: angeboten, angenommen, auftrag, osthof, wachen, beweis, bestaetigt, frei) übersetzt alt() beim Laden.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed, Text, Rede, Option } from "./questbau";

export const Q1 = "die_gesperrte_strasse";
export const SCHRIFTSTUECK = "hinweispergament";

/** Stände vor dem Baukasten → Bitmaske (hagan 1, fenna 2, wachen 4, beweis 8, vorzeigen 16, durch 32) */
const ALT: Record<string, string> = { angenommen: "auftrag_0", auftrag: "auftrag_1", osthof: "auftrag_3", wachen: "auftrag_7", beweis: "auftrag_15", bestaetigt: "auftrag_31", frei: "auftrag_63" };
const ENDE = "tschuess";
const tschuess = (text: string): Option => ({ id: ENDE, text: "Auf Wiedersehen.", folge: [{ f: { zeilen: [text] } }] });
/** Die Sperren öffnen sich, sobald die Wachen den Spieler durchlassen (die Kreuzung schon, wenn er zu ihnen geschickt wird) */
const DURCH: Bed[] = [{ erledigt: ["durch"] }];

const { buch } = questInhalt(Q1);
export const QUEST1: QuestDef = {
  id: Q1, ...buch, einfuehrung: true,
  geber: "jori", abgabe: "othmar",
  figuren: [
    { id: "jori", name: "Jori", modell: "npc.maedchen", x: 6452.5, y: 6444.5, blick: [0, -1], weit: 40, kommt: { region: "waldmark", wenn: { phase: ["neu"], angeboten: false, quest: { id: "ankerholm_gestrandet", phase: ["neu", "fertig"] } } } }, /* #190: nicht, solange die Insel-Quest läuft */
    { id: "hagan", name: "Hagan Voss", modell: "npc.buergermeister_waldmark", x: 6437.5, y: 6416.5, blick: [0, 1], wandert: "npc.buergermeister_waldmark", weit: 9 },
    { id: "fenna", name: "Fenna Ried", modell: "npc.marktfrau", x: 6534.5, y: 6438.5, blick: [0, 1] },
    /* vor der Straßensperre (Stämme ab 6648); mit Freigabe treten sie zur Seite */
    { id: "raban", name: "Wachtmann Raban", modell: "stadtwache3d", x: 6442.5, y: 6643.5, blick: [0, -1], beiseite: { wenn: { erledigt: ["durch"] }, dx: -3, dy: 0, blick: [0, 1] } },
    { id: "tilda", name: "Wachtfrau Tilda", modell: "stadtwache3d", x: 6450.5, y: 6643.5, blick: [0, -1], beiseite: { wenn: { erledigt: ["durch"] }, dx: 3, dy: 0, blick: [0, 1] } },
    { id: "othmar", name: "Othmar Rehn", modell: "npc.alter_bauer", x: 6451.5, y: 6688.5, blick: [0, -1] },
  ],
  ...questAblauf(Q1),
  /* Schriftstück: 35 % je Bandit (config.ts bandit_dolch, Roll 3 „nur: einsteigerquest“) – nur, solange die Wachen den Beleg verlangen */
  beute: { einsteigerquest: { erledigt: ["wachen"], offen: ["beweis"] } },
  /* Baumstämme (für jeden Spieler, bis die Wachen ihn durchlassen) */
  schranken: [
    /* Hauptstraße vor Weidenhain (Raban und Tilda stehen davor) – gesperrt über die ganze Breite des Kreuzwalds */
    { id: "strasse", feld: [6336, 6647, 6592, 6650], staemme: [[6443, 6648.3, 6.5, 0.12], [6450.5, 6648.6, 6.5, -0.1], [6446.5, 6649.3, 5, 0.05]] },
    /* Kreuzung im Kreuzwald: der Weg nach Süden unterhalb der Lichtung */
    { id: "kreuzung", feld: [6336, 6614, 6592, 6616], staemme: [[6441, 6614.7, 6, 0.08], [6447.5, 6615.1, 6, -0.12]] },
    /* Pfad von der Westmark nach Rabenmoor */
    { id: "westmark", feld: [6272, 6650, 6336, 6653], staemme: [[6321, 6651.2, 6.5, 0.1], [6328, 6651.5, 6.5, -0.08], [6334, 6651.2, 5, 0.15]] },
    /* Osthang (unsichtbar): kein Umweg durch den Wald im Osten */
    { id: "osthang", feld: [6592, 6650, 6656, 6653], staemme: [] },
  ],
  freigaben: { strasse: DURCH, westmark: DURCH, osthang: DURCH, kreuzung: [{ erledigt: ["fenna"] }], weidenhain: DURCH, rabenmoor: DURCH, obstwiesen: DURCH },
  zurueck: { x: 6446.5, y: 6641.5, text: "Die Wachen lassen dich nicht durch – der Weg nach Weidenhain ist gesperrt." },
  punkte: 1,
  alt: (s) => ALT[s] ?? null,
};
