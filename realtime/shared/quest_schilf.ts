/*
 * Riftmere – Quest „Schilf und Schnur“ (Phase 3b, Einführung in Fischen und Kochen), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-3.md Abschnitt 3b, doku/quests/2-hinter-der-sperre.pdf. Lambert Schilf, Angler am Mühlgraben in Weidenhain.
 * Würmer graben (Äcker des Osthofs), drei Bachlinge aus dem Mühlgraben, einen am Erntefeuer braten, Lambert kosten lassen.
 * Seit dem Questumbau (09.12., doku/quests/questpruefung.html) gehört „Der alte Hecht“ (Ebba Ried am Schilfsee, früher schilfsee_der_alte_hecht) dazu:
 * nach dem Kosten schickt Lambert dich zum Schilfsee – drei Mühlbarsche als Köder, den alten Hecht fangen, Lambert zeigen, Ebba bringen (Trophäe, Schalter s3_trophaee).
 * Lohn: Fischen 850 und Kochen 120 XP, 80 Splitter, 20 Würmer (dazu 20 von Lambert beim Kosten), 2 Questpunkte. Kanon 26.11.: nur eine Angelrute ohne Stufen, keine „Lamberts Rute“ –
 * Lambert gibt seine alte Angelrute nur, wenn man keine hat.
 *
 * Seit Phase 3b (Issue #4) im Spiel (shared/quests.ts). Bausteine – Kennungen siehe doku/quests/3b-bausteine.md:
 * Sammelziel „wurmacker“ (Ertrag wurm), Fischen meldet „sammeln“ mit der Fischart als Ziel („bachling“), Rezept „fisch_bachling_gebraten“ (Station Feuer),
 * Gegenstände angelrute, wurm, fisch_bachling_roh, fisch_bachling_gebraten.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed, Geben } from "./questbau";
import { SCHILFSEE, EBBA } from "./quest_s_orte";

/* Questumbau 09.12.: die Quest trägt die Kennung von „Der alte Hecht“ (der späteren Quest), damit, wer „Schilf und Schnur“ fertig hatte,
 * den Hecht-Teil weiterspielen kann – die alte Kennung weidenhain_schilf_und_schnur ist hier aufgegangen (nimmtAuf, #307). */
export const SCHILF = "schilfsee_der_alte_hecht";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
/** Lambert am Mühlgraben, oberhalb der Wassermühle (Vorschlag, Welt prüft die Stelle) */
const LAMBERT: [number, number] = [6462.5, 6687.5] /* 6463,5 · 6686,5 war im Gehraster gesperrt (Mühlengebäude) – das freie Ufer-Feld daneben (Integration, 26.11.) */, ACKER: [number, number] = [6512.5, 6440.5], GRABEN: [number, number] = [6464.5, 6688.5], FEUER: [number, number] = [6442, 6687.9];

const { buch } = questInhalt(SCHILF);
export const QUEST_SCHILF: QuestDef = {
  id: SCHILF, ...buch,
  geber: "lambert", abgabe: "ebba",
  figuren: [{ id: "lambert", name: "Lambert Schilf", modell: "npc.lambert", x: LAMBERT[0], y: LAMBERT[1], blick: [1, 0] }, EBBA],
  ...questAblauf(SCHILF),
  /* Der alte Hecht beißt nur, solange die Quest ihn sucht (shared/fischen.ts: 1 % je Mühlbarsch am Fanggrund schilfsee_steg) */
  beute: { s3_alter_hecht: { erledigt: ["koeder"], offen: ["hecht"] } },
  schalter: { s3_trophaee: FERTIG },
  /* Der alte Hecht an der Wand der Reusenkate (6435 | 7184), sichtbar nach der Quest (#134, QuestDef.deko) */
  deko: [{ id: "trophaee_hecht", glb: "img/objekte3d/sueden/trophaee_hecht.glb", x: 6435, y: 7184, h: 1.6, dreh: 90, sichtbar: FERTIG }],
  punkte: 2,
  /* Questprüfung 09.12. (#307): „weidenhain_schilf_und_schnur“ ist hier aufgegangen – alte Stände rechnet der Motor beim Login um; „(abgabe)“ = die alte Abgabe von A, gesetzt, wenn A fertig war */
  nimmtAuf: [{ id: "weidenhain_schilf_und_schnur", punkte: 1, schritte: [{ alt: "wuermer", neu: "wuermer", anzahl: 3 }, { alt: "fang", neu: "fang", anzahl: 3 }, { alt: "braten", neu: "braten" }, { alt: "(abgabe)", neu: "kosten" }] }],
  belohnungAlt: { berufe: { fischen: 600 }, splitter: 80, gegenstaende: [{ g: "wurm", n: 20 }] },
};
