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
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed, QuestFigur, Voraussetzung, Option, Rede } from "./questbau";
import { KIELMUND, LEUCHTTURM, MOEWENBUCHT, WRACK } from "./quest_g_orte";

export type Feld = [number, number];
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
const NACH_G1: Voraussetzung = { text: "„Die Südstraße“ abgeschlossen", wenn: { quest: { id: "kueste_die_suedstrasse", phase: ["fertig"] } } };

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
  voraussetzungen: [NACH_G1, { text: "Schneiderei 15", wenn: { skill: { k: "schneiderei", min: 15 } } }, { text: "Schmieden 15", wenn: { skill: { k: "schmieden", min: 15 } } }],
  schritte: [
    { id: "segel", ...quest_kielmund_kielDaten.schritte["segel"], ereignis: { art: "herstellen", rezept: "stoff_hanf" }, anzahl: 2, wo: "werkbank" },
    { id: "eisen", ...quest_kielmund_kielDaten.schritte["eisen"], ereignis: { art: "herstellen", rezept: "barren_eisen" }, anzahl: 2, wo: "esse" },
    { id: "holz", ...quest_kielmund_kielDaten.schritte["holz"], ereignis: { art: "antwort" }, bei: "hofwaechter_jost" },
    { id: "stapellauf", ...quest_kielmund_kielDaten.schritte["stapellauf"], ereignis: { art: "objekt", id: "kk_stapellauf" }, nach: ["segel", "eisen", "holz"], wo: WERFT },
  ],
  objekte: [
    { id: "kk_stapellauf", name: "Helling der Werft", x: WERFT[0], y: WERFT[1], modell: "stelle", tat: "benutzen", tatText: "Das Boot vom Stapel lassen", weit: 3,
      braucht: { wenn: { anzahl: { g: "stoff_hanf", min: 2 }, hat: "barren_eisen" }, text: "Dafür fehlt noch etwas: zwei Bahnen Segeltuch, zwei Eisenbarren und zwei Eichenstämme." },
      nehmen: [{ g: "stoff_hanf", n: 2 }, { g: "barren_eisen", n: 2 }, { g: "stamm_eiche", n: 2 }],
      text: "Okko schlägt die letzten Nägel ein, das Segel wird angeschlagen. Dann ziehen alle an den Keilen – und das Boot rutscht mit einem Klatschen ins Hafenbecken.", schon: "Das Boot schwimmt.",
      sonst: [{ wenn: NEU, text: "Ein halbes Boot auf der Helling. Ohne Segel, ohne Beschläge." }, { wenn: FERTIG, text: "Die Helling ist leer. Das Boot liegt im Hafen." }] },
  ],
  /* Okko: Werftmeister, alt, wortkarg, redet mit dem Holz. Raimund: Hofwächter der Holzfäller-Zunft, gemütlich, stolz auf seine Eichen. */
  dialoge: {
    okko: {
      reden: [
        { wenn: { ...NEU, voraussetzungen: true }, zeilen: ["Ein Boot für das Fischerquartier, sagt der Rat. Bis zum Herbst, sagt der Rat.", "Kein Segel, kein Eisen, und Eiche gibt's an der ganzen Küste nicht. Sagt der Rat nicht."], antworten: ["annehmen", "spaeter"] },
        { wenn: NEU, zeilen: ["Holz muss atmen. Wie ein Mensch. Nur länger."], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Sie heißt „Möwe“. Die Fischer wollten „Okko“. Hab nein gesagt."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, alle: true }, zeilen: ["Sie schwimmt. Und sie ist dicht."], antworten: ["fertig"] },
        { wenn: { ...LAEUFT, erledigt: ["segel", "eisen", "holz"] }, zeilen: ["Alles da? Dann rüber zur Helling. Wir lassen sie zu Wasser."], antworten: ["tschuess"] },
        { zeilen: ["Segeltuch von der Werkbank, Eisen von der Esse, Eiche aus Erlengrund. Dann reden wir weiter."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "annehmen", text: "Ich besorge, was fehlt. (Quest annehmen)", folge: [{ f: { start: true, zeilen: ["Hm. Gut.", "Zwei Bahnen Segeltuch – Hanftuch, an der Werkbank gewebt. Zwei Eisenbarren für die Beschläge.",
          "Und Eiche. Die gute kommt vom Holzfällerhof in Erlengrund. Hier, mein Brief für Raimund. Er weiß, was ich brauche.", "Aber heiz die Esse mit Tanne, nicht mit meiner Eiche. Hörst du?"] } }] },
        { id: "spaeter", text: "Jetzt nicht.", folge: [{ f: { anbieten: true, zeilen: ["Das Holz wartet. Ich auch."] } }] },
        { id: "fertig", text: "Das Boot ist im Wasser.", folge: [{ f: { abschluss: true, zeilen: ["Okko legt die Hand auf den Bug. Lange.", "Gutes Holz. Gutes Eisen. Gute Arbeit. Mehr sag ich nicht. Hier – für dich."] } }] },
        tschuess("Wind von achtern."),
      ],
    },
    hofwaechter_jost: {
      reden: [
        { wenn: { ...LAEUFT, offen: ["holz"] }, zeilen: ["Der Hain gehört der Zunft. …Ein Brief? Von Okko Spant, aus Kielmund?"], antworten: ["brief_geben", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["holz"], offen: ["stapellauf"] }, zeilen: ["Grüß Okko. Und sag ihm, er soll die Eiche nicht anschreien. Sie hört ihn."], antworten: ["holz_neu", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["holz"] }, zeilen: ["Grüß Okko. Und sag ihm, er soll die Eiche nicht anschreien. Sie hört ihn."], antworten: ["tschuess"] },
        { zeilen: ["Der Hain gehört der Zunft. Holzfällerei ab Stufe 60 – dann zeig ich dir die Kernbäume."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "brief_geben", text: "Okko braucht Eiche für ein neues Fischerboot.", folge: [{ f: { erledige: ["holz"], geben: [{ g: "stamm_eiche", name: "Eichenstamm" }, { g: "stamm_eiche", name: "Eichenstamm" }],
          zeilen: ["Raimund liest den Brief und lacht. „Der alte Okko. Schreibt wie er redet: drei Worte, zwei davon Eiche.“", "Er pfeift. Zwei Zunftleute rollen Stämme heran.",
          "Zwei Stämme, gerade gewachsen, ohne Ast. Die besten, die ich habe. Sag ihm, das nächste Boot will ich sehen."] } }] },
        { id: "holz_neu", text: "Die Eiche ist weg – ich habe sie in der Esse verfeuert.", folge: [
          { wenn: { anzahl: { g: "stamm_eiche", min: 2 } }, f: { weiter: true, zeilen: ["Weg? Du hast doch noch zwei Stämme bei dir. Ab nach Kielmund damit."] } },
          { f: { weiter: true, geben: [{ g: "stamm_eiche", name: "Eichenstamm" }, { g: "stamm_eiche", name: "Eichenstamm" }],
            zeilen: ["Raimund reibt sich die Stirn. „In der Esse. Die beste Eiche der Zunft. In der Esse.“", "Er pfeift noch einmal. „Zwei. Die letzten. Und diesmal heizt du mit Tanne.“"] } }] },
        tschuess("Komm wieder, wenn du so weit bist."),
      ],
    },
  },
  schalter: { kielmund_neues_boot: FERTIG },
  punkte: 1,
};

/* ══════════════ 4. „Der Brief des Ratsherrn“ ══════════════ */
export const KIELMUND_BRIEF = "kielmund_brief_des_ratsherrn";
const EMPF = ["ilka", "samira", "maren", "hanne_kombuese"];
const EMPF_VIERTEL = ["Hafen", "Kaufmannsviertel", "Altstadt", "Fischerquartier"];
const ANTWORT: Record<string, { text: string; zeilen: string[]; geben?: { g: string; name: string }[] }> = {
  ilka: { text: "Ein Brief vom Ratsherrn Wellmann. Versiegelt.", zeilen: ["Ilka bricht das Siegel, liest, schnaubt. „Neue Zollsätze. Zum dritten Mal dieses Jahr.“", "Sie kritzelt etwas auf die Rückseite. „Meine Antwort. Er wird sie nicht mögen.“"] },
  samira: { text: "Post vom Haus der Küstenhäuser.", zeilen: ["Samira liest und lächelt. „Der Rat will Pfeffer für das Fest. Viel Pfeffer.“", "Sie füllt ein kleines Säckchen. „Eine Probe für den Ratsherrn. Und eine für dich – Salz vom Glutsand.“"],
    geben: [{ g: "salz", name: "Salz" }] },
  maren: { text: "Ein Brief vom Ratsherrn Wellmann.", zeilen: ["Schwester Maren liest langsam. „Der Rat zahlt die Kerzen für das Fest. Endlich.“", "Sie segnet den Brief, bevor sie ihn zurückgibt. „Damit er heil ankommt. Ratsherren verlieren gern Briefe.“"] },
  hanne_kombuese: { text: "Post vom Rat, für die Kombüse.", zeilen: ["Gesche wischt sich das Mehl von den Händen und liest. „Brot für hundert Leute? Bis übermorgen?“", "Sie seufzt und drückt dir ein Brot in die Hand. „Eins für dich. Für den Weg. Die anderen neunundneunzig back ich heute Nacht.“"],
    geben: [{ g: "brot", name: "Brot" }] },
};
const EMPF_FIG: Record<string, QuestFigur> = { ilka: ILKA, samira: SAMIRA, maren: MAREN, hanne_kombuese: HANNE };
const quest_kielmund_briefDaten = questInhalt(KIELMUND_BRIEF);
export const QUEST_KIELMUND_BRIEF: QuestDef = {
  id: KIELMUND_BRIEF, ...quest_kielmund_briefDaten.buch,
  geber: "edzard",
  figuren: [EDZARD, ...EMPF.map((id) => EMPF_FIG[id])],
  voraussetzungen: [NACH_G1],
  schritte: EMPF.map((id, i) => ({ id: "brief_" + id, ...quest_kielmund_briefDaten.schritte["brief_" + id], ereignis: { art: "antwort" as const }, bei: id, gruppe: "briefe" })),
  /* Edzard: Ratsherr, umständlich, wohlmeinend, verliert gern den Faden. Die Empfänger: wie in den anderen Quests. */
  dialoge: {
    edzard: {
      reden: [
        { wenn: { ...NEU, voraussetzungen: true }, zeilen: ["Ah! Ein Fremder mit festen Stiefeln. Genau, was ich brauche.", "Vier Briefe, vier Viertel. Der Rat beschließt, und keiner erfährt es. Mein Bote hat sich das Bein gebrochen. Auf der Mole. Beim Angeln."],
          antworten: ["annehmen", "spaeter"] },
        { wenn: NEU, zeilen: ["Der Rat tagt. Der Rat tagt immer."], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Ilkas Antwort habe ich dreimal gelesen. Sie wird nicht freundlicher."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, alle: true }, zeilen: ["Zurück! Und mit Antworten! Zeig her."], antworten: ["fertig"] },
        { zeilen: ["Hafen, Kaufmannsviertel, Altstadt, Fischerquartier. In welcher Reihenfolge, ist mir gleich."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "annehmen", text: "Ich bringe die Briefe. (Quest annehmen)", folge: [{ f: { start: true, zeilen: ["Wunderbar! Einer für Hafenmeisterin Ilka am Kai, einer für Samira Pfeffer am Markt,",
          "einer für Schwester Maren am Tempel und einer für Gesche in der Kombüse unten im Fischerquartier. Und bring mir die Antworten. Wenn es welche gibt."] } }] },
        { id: "spaeter", text: "Jetzt nicht.", folge: [{ f: { anbieten: true, zeilen: ["Dann warten die Beschlüsse eben. Wie immer."] } }] },
        { id: "fertig", text: "Alle vier Viertel haben ihre Briefe. Hier sind die Antworten.", folge: [{ f: { abschluss: true, zeilen: ["Edzard blättert die Antworten durch und seufzt bei der ersten.",
          "Ilka mag die Zollsätze nicht. Samira schickt Pfeffer. Maren dankt für die Kerzen. Und Gesche … backt. Gut. Gut!", "Du hast Kielmund in einem Tag durchquert. Das schafft nicht einmal der Rat. Hier – für deine Stiefel."] } }] },
        tschuess("Der Rat tagt."),
      ],
    },
    ...Object.fromEntries(EMPF.map((id) => [id, {
      reden: [
        { wenn: { ...LAEUFT, offen: ["brief_" + id] }, zeilen: ["Ja? Was gibt's?"], antworten: ["brief_" + id, "tschuess"] } as Rede,
        { wenn: { erledigt: ["brief_" + id] }, zeilen: ["Sag dem Ratsherrn, er hat meine Antwort."], antworten: ["tschuess"] } as Rede,
        { zeilen: ["Ja?"], antworten: ["tschuess"] } as Rede,
      ],
      optionen: [
        { id: "brief_" + id, text: ANTWORT[id].text, folge: [{ f: { erledige: ["brief_" + id], ...(ANTWORT[id].geben ? { geben: ANTWORT[id].geben } : {}), zeilen: [...ANTWORT[id].zeilen, "({n:briefe})"] } }] } as Option,
        tschuess("Auf Wiedersehen."),
      ],
    }])),
  },
  punkte: 1,
};
