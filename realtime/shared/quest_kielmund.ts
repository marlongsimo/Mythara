/*
 * Riftmere – kleine Stadt-Quests der Hauptstadt Kielmund (#174), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/kielmund-quests.md (Konzept-Chat, vom Nutzer abgesegnet 27.11.). Stellen aus Welts Bau (welt/kielmund_orte.json, 7a15f662;
 * welt/regionen/fl_186_225: Werft 6379 | 7321, Kai 6385 | 7310, Haus der Küstenhäuser 6414 | 7297, Tempel 6474 | 7276, Mole 6373–6351 | 7337).
 * Questprüfung (Nutzer 09.12., doku/quests/questpruefung.html): „Lichter im Nebel“ ist in G3 „Was das Wrack verschweigt“ (quest_g3.ts) aufgegangen,
 * „Suppe für die Altstadt“ in G4 „Netze für die Möwenbucht“ (quest_g4.ts). Hier bleiben „Kiel auf Stapel“ und „Der Brief des Ratsherrn“; Stellen und Figuren sind exportiert.
 * Alle vier nach G1 „Die Südstraße“ (man ist in Kielmund angekommen). Namen (Vorschlag Quests): Hafenmeisterin Ilka Bergh, Werftmeister Okko Spant, Ratsherr Edzard Wellmann;
 * die Priesterin heißt schon Schwester Maren (laeden.ts).
 *  1. „Lichter im Nebel“ (Schmuggler): Kisten ohne Siegel am Kai · QUER Wiebke Strand am Leuchtfeuer · drei falsche Lichtzeichen an der Küste · zwei Strandräuber am Wrack · Liste der Hehler · Ende bei Jasper Kranich.
 *  2. „Kiel auf Stapel“ (Werft): Segeltuch an der Werkbank (Handwerk), Eisenbarren für die Beschläge an der Esse (Schmieden) · QUER Hofwächter Raimund am Holzfällerhof in Erlengrund schickt Eichenstämme · Stapellauf.
 *  3. „Suppe für die Altstadt“ (Tempel): Mühlbarsche vom Fischmarkt · Heringe am Kai fangen · QUER Bente Möller in der Möwenbucht (Garn für ihre Netze, sie schickt Heringe) ·
 *     Fischsuppe am Kessel, Räucherheringe in der Räucherhütte · Speisung vor dem Tempel.
 *  4. „Der Brief des Ratsherrn“ (Botengang): eine versiegelte Nachricht durch alle vier Viertel, jeder gibt etwas mit.
 * Keine neuen Gegenstände (Segeltuch = stoff_hanf, Eisenbarren, Eichenstamm, Fischsuppe, Räucherhering gibt es; die Rezepte für Planken und Tau sind an C1/B2 gebunden).
 * Das Leuchtfeuer bleibt bei G2 (keine Wiederholung).
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed, QuestFigur, Voraussetzung, Option, Rede } from "./questbau";
import { KIELMUND, LEUCHTTURM, MOEWENBUCHT, WRACK } from "./quest_g_orte";

export type Feld = [number, number];
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };

/* ───── Stellen ───── */
export const KAI_KISTEN: Feld = [6392.5, 7316.5];
export const LICHTER: Feld[] = [[6350.5, 7320.5], [6322.5, 7292.5], [6296.5, 7272.5]];     /* Küste westlich der Mole bis zum Wrack */
export const HEHLERLISTE: Feld = [6286.5, 7266.5];
const WERFT: Feld = [6379, 7321.2];
export const TEMPEL_PLATZ: Feld = [6474.5, 7281.5];
export const KESSEL: Feld = [6472, 7365.4], RAEUCHER: Feld = [6400.5, 7320.6], KAI_FANG: Feld = [6383.5, 7311.5];

/* ───── Figuren (bekannte aus Block G gleich; Bewohner aus laeden.ts mit Name, Modell, Platz) ───── */
export const KRANICH: QuestFigur = { id: "kranich", name: "Jasper Kranich", modell: "npcmann3d", x: KIELMUND.kaufherr[0], y: KIELMUND.kaufherr[1], blick: [0, 1] };
export const WIEBKE: QuestFigur = { id: "wiebke", name: "Wiebke Strand", modell: "npcfrau3d", x: LEUCHTTURM.waerterin[0], y: LEUCHTTURM.waerterin[1], blick: [0, 1] };
export const BENTE: QuestFigur = { id: "bente", name: "Bente Möller", modell: "npcfrau3d", x: MOEWENBUCHT.fischerin[0], y: MOEWENBUCHT.fischerin[1], blick: [0, 1] };
export const ILKA: QuestFigur = { id: "ilka", name: "Hafenmeisterin Ilka Bergh", modell: "npc.hafen_frau", x: 6388.5, y: 7314.5, blick: [0, 1] };
const OKKO: QuestFigur = { id: "okko", name: "Werftmeister Okko Spant", modell: "npc.hafen_mann", x: 6381.5, y: 7323.5, blick: [-1, 0] };
const EDZARD: QuestFigur = { id: "edzard", name: "Ratsherr Edzard Wellmann", modell: "npc.kaufmann", x: 6417.5, y: 7299.5, blick: [0, 1] };
export const MAREN: QuestFigur = { id: "maren", name: "Schwester Maren", modell: "npc.nonne", x: 6475.5, y: 7278, blick: [0, 1] };                 /* kielmund_priesterin */
export const WIEBKE_HERING: QuestFigur = { id: "wiebke_hering", name: "Anke Hering", modell: "npc.hafen_frau", x: 6404, y: 7309.2, blick: [0, -1], weit: 4 }; /* kielmund_fischmarkt */
const SAMIRA: QuestFigur = { id: "samira", name: "Samira Pfeffer", modell: "npc.kauffrau", x: 6440, y: 7307.2, blick: [0, -1], weit: 4 };         /* kielmund_gewuerze */
const HANNE: QuestFigur = { id: "hanne_kombuese", name: "Gesche Kombüse", modell: "npc.baecker", x: 6454, y: 7372.2, blick: [0, 1] };          /* kielmund_baecker */
const JOST: QuestFigur = { id: "hofwaechter_jost", name: "Hofwächter Raimund", modell: "stadtwache3d", x: 6397.5, y: 7007.4, blick: [0, 1] };    /* zunft_wache_holzfaellerhof */

export const tschuess = (zeile: string): Option => ({ id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: [zeile] } }] });

/* ══════════════ 2. „Kiel auf Stapel“ ══════════════ */
export const KIELMUND_KIEL = "kielmund_kiel_auf_stapel";
const quest_kielmund_kielDaten = questInhalt(KIELMUND_KIEL);
export const QUEST_KIELMUND_KIEL: QuestDef = {
  id: KIELMUND_KIEL, ...quest_kielmund_kielDaten.buch,
  geber: "okko",
  figuren: [OKKO, JOST],
  ...questAblauf(KIELMUND_KIEL),
  objekte: [
    { id: "kk_stapellauf", name: "Helling der Werft", x: WERFT[0], y: WERFT[1], modell: "stelle", tat: "benutzen", tatText: "Das Boot vom Stapel lassen", weit: 3,
      braucht: { wenn: { anzahl: { g: "stoff_hanf", min: 2 }, hat: "barren_eisen" }, text: "Dafür fehlt noch etwas: zwei Bahnen Segeltuch, zwei Eisenbarren und zwei Eichenstämme." },
      nehmen: [{ g: "stoff_hanf", n: 2 }, { g: "barren_eisen", n: 2 }, { g: "stamm_eiche", n: 2 }],
      text: "Okko schlägt die letzten Nägel ein, das Segel wird angeschlagen. Dann ziehen alle an den Keilen – und das Boot rutscht mit einem Klatschen ins Hafenbecken.", schon: "Das Boot schwimmt.",
      sonst: [{ wenn: NEU, text: "Ein halbes Boot auf der Helling. Ohne Segel, ohne Beschläge." }, { wenn: FERTIG, text: "Die Helling ist leer. Das Boot liegt im Hafen." }] },
  ],
  schalter: { kielmund_neues_boot: FERTIG },
  punkte: 1,
};

/* ══════════════ 4. „Der Brief des Ratsherrn“ ══════════════ */
export const KIELMUND_BRIEF = "kielmund_brief_des_ratsherrn";
const EMPF = ["ilka", "samira", "maren", "hanne_kombuese"];
const EMPF_FIG: Record<string, QuestFigur> = { ilka: ILKA, samira: SAMIRA, maren: MAREN, hanne_kombuese: HANNE };
const quest_kielmund_briefDaten = questInhalt(KIELMUND_BRIEF);
export const QUEST_KIELMUND_BRIEF: QuestDef = {
  id: KIELMUND_BRIEF, ...quest_kielmund_briefDaten.buch,
  geber: "edzard",
  figuren: [EDZARD, ...EMPF.map((id) => EMPF_FIG[id])],
  ...questAblauf(KIELMUND_BRIEF),
  punkte: 1,
};
