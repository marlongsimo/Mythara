/*
 * Riftmere – Quest S1 „Der Heckenhof“ (Süden, Block S), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/sueden.md. Bäuerin Rike Heck auf dem Heckenhof, gleich südlich von Weidenhain: Krähen fressen die Saat.
 * Drei Krähenschwärme vertreiben, ein Hanftuch weben (Werkbank), die Vogelscheuche aus Hanftuch und Hanf aufstellen, für die Knechte einen Hasenbraten braten (Kochen 5,
 * Hasenfleisch vom Feldhasen – Fleisch ist erlaubt, Nutzer 27.11.). Sonst nur Vorhandenes: Hanf, Garn und Hanftuch gibt es schon.
 *
 * Seit dem Questumbau (09.12., doku/quests/questpruefung.html) gehört „Schafe zählen“ (früher heckenhof_schafe_zaehlen, S6) dazu: Schäfer Tamme am Pferch
 * vermisst fünf Schafe. Jedes Schaf ansprechen („Locken“) – es folgt dir (QuestFigur.folgt, shared/folgen.ts) –, am Pferch das Gatter schließen, Tamme Bescheid sagen.
 * Beide Teile laufen nebeneinander; abgegeben wird bei Rike. Früherer Titel „Saat und Krähen“.
 * Lohn: Holzkunst oder Schneiderei 300, Kochen 200, Geschick 300 XP, 2 Brot, 2 Kuhfleisch, 110 Splitter, 2 Questpunkte. Schafe: Modell schaf3d (#121).
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Einbau Süden #126, Anschlüsse #134). Stellen aus der Welt (#120). Liste: doku/quests/s-bausteine.md.
 */
import type { QuestDef, Bed, QuestFigur, Option, Rede } from "./questbau";
import { HECKENHOF, RIKE, TAMME } from "./quest_s_orte";

export const S1 = "heckenhof_saat_und_kraehen";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
const HILFE = ["Erst die Krähen. Drei Schwärme hocken auf dem Feld. Scheuch sie, wie du willst.",
  "Dann ein Hanftuch. An jeder Werkbank, aus Garn. Garn machst du aus Hanf, der wächst hier am Feldrand.", "Tuch und zwei Hand voll Hanf an das Kreuz am Feld. Fertig ist der Kerl.",
  "Und die Knechte haben Hunger. Ein Feldhase, am Feuer gebraten. Die Hasen fressen mir sowieso den Rest.", "Und Tamme am Pferch vermisst fünf Schafe. Hilf ihm, sonst zählt er bis zum Winter."];

/* ── Tammes Schafe (früher S6 „Schafe zählen“) ── */
const SCHAFE = ["schaf_1", "schaf_2", "schaf_3", "schaf_4", "schaf_5"];
const NAMEN = ["Berta", "Wolke", "die Graue", "Klecks", "die Alte"];
/** im Pferch (Zaun 6499–6509 × 6816–6825), wenn das Gatter zu ist */
const IM_PFERCH: [number, number][] = [[6501.5, 6818.5], [6504.5, 6820.5], [6507.5, 6822.5], [6502.5, 6823.2], [6506.5, 6818.2]];
const LOCKEN = [`${NAMEN[0]} hebt den Kopf, kaut – und trottet dir nach.`, `${NAMEN[1]} blökt beleidigt. Dann kommt sie doch.`, `${NAMEN[2]} sieht dich lange an. Dann folgt sie dir, mit Abstand.`,
  `${NAMEN[3]} hüpft. Schafe hüpfen nicht. ${NAMEN[3]} schon.`, `${NAMEN[4]} braucht eine Weile zum Aufstehen. Aber sie kommt.`];
const SCHAF_FIG: QuestFigur[] = SCHAFE.map((id, i) => { const [x, y] = HECKENHOF.schafe[i];
  return { id, name: `Schaf (${NAMEN[i]})`, modell: "schaf3d", x, y, blick: [0, 1], folgt: { wenn: { erledigt: [id], offen: ["gatter"] }, abstand: 1.5 + i * 0.6 },
    beiseite: { wenn: { erledigt: ["gatter"] }, dx: IM_PFERCH[i][0] - x, dy: IM_PFERCH[i][1] - y, blick: [0, 1] } }; });
const HILFE_SCHAFE = ["Fünf sind's. Berta, Wolke, die Graue, Klecks und die Alte. Eins … zwei … fünf.",
  "Geh zu jeder hin und lock sie. Die laufen dir nach, wenn du langsam gehst.", "Dann alle in den Pferch und das Gatter zu. Und dann zählen wir."];

export const QUEST_S1: QuestDef = {
  id: S1, titel: "Der Heckenhof", ort: "Heckenhof · südlich von Weidenhain", start: "Sprich mit Rike Heck auf dem Heckenhof an der Südstraße.",
  logNeu: "Auf dem Heckenhof, gleich südlich von Weidenhain, schimpft eine Bäuerin über die Krähen auf ihrem Feld. Am Pferch zählt ein Schäfer – und zählt noch einmal.",
  logAngeboten: "Rike Heck auf dem Heckenhof braucht jemanden gegen die Krähen.",
  logAbgabe: "Die Vogelscheuche steht, Tammes Schafe sind im Pferch. Bring Rike Heck den Hasenbraten für die Knechte.",
  logFertig: "Auf dem Feld des Heckenhofs steht eine Vogelscheuche, und die Krähen trauen sich nicht weiter als bis zum Zaun. Tammes Schafe sind wieder im Pferch. Er zählt sie noch immer – jetzt mit einem Lächeln.",
  geber: "rike",
  figuren: [RIKE, TAMME, ...SCHAF_FIG],
  voraussetzungen: [
    { text: "„Die gesperrte Straße“ abgeschlossen", wenn: { quest: { id: "die_gesperrte_strasse", phase: ["fertig"] } } },
    { text: "Kochen 5", wenn: { skill: { k: "kochen", min: 5 } } },
  ],
  schritte: [
    { id: "kraehen", text: "Drei Krähenschwärme vertreiben", ereignis: { art: "erlegen", typ: "kraehenschwarm" }, anzahl: 3, wo: HECKENHOF.feld,
      log: "Vertreib die Krähenschwärme vom Feld des Heckenhofs ({n:kraehen})." },
    { id: "tuch", text: "Ein Hanftuch weben", ereignis: { art: "herstellen", rezept: "stoff_hanf" }, nach: ["kraehen"],
      log: "Web an einer Werkbank ein Hanftuch. Garn spinnst du aus Hanf – er wächst am Feldrand." },
    { id: "scheuche", text: "Die Vogelscheuche aufstellen", ereignis: { art: "objekt", id: "s1_scheuche" }, nach: ["tuch"], wo: HECKENHOF.scheuche,
      log: "Häng das Hanftuch und zwei Hand voll Hanf an das Holzkreuz am Feld." },
    { id: "braten", text: "Einen Hasenbraten braten", ereignis: { art: "herstellen", rezept: "hasenbraten" }, nach: ["kraehen"], wo: HECKENHOF.feld,
      log: "Erleg auf dem Feld einen Feldhasen und brat das Fleisch an einem Feuer – für Rikes Knechte." },
    /* früher „Schafe zählen“ (heckenhof_schafe_zaehlen) – geht neben den Krähen */
    ...SCHAFE.map((id, i) => ({ id, text: "Tammes entlaufene Schafe locken", ereignis: { art: "antwort" as const }, bei: id, gruppe: "schafe", wo: HECKENHOF.schafe[i],
      log: "Schäfer Tamme am Pferch vermisst fünf Schafe. Such sie auf den Weiden um den Heckenhof und lock sie zum Pferch ({n:schafe})." })),
    { id: "gatter", text: "Das Gatter schließen", ereignis: { art: "objekt", id: "s6_gatter" }, nach: SCHAFE, wo: HECKENHOF.pferch,
      log: "Alle fünf laufen hinter dir. Schließ das Gatter des Pferchs hinter ihnen." },
    { id: "gezaehlt", text: "Tamme Bescheid sagen", ereignis: { art: "antwort" }, nach: ["gatter"], bei: "tamme", wo: "tamme",
      log: "Alle fünf sind im Pferch. Sag Tamme Bescheid." },
  ],
  objekte: [
    { id: "s1_scheuche", name: "Holzkreuz am Feld", x: HECKENHOF.scheuche[0], y: HECKENHOF.scheuche[1], modell: "stelle", tat: "benutzen", tatText: "Die Vogelscheuche bauen", weit: 3,
      braucht: { wenn: { hat: "stoff_hanf", anzahl: { g: "hanf", min: 2 } }, text: "Ein leeres Holzkreuz. Es fehlen ein Hanftuch und zwei Hand voll Hanf." },
      nehmen: [{ g: "stoff_hanf" }, { g: "hanf", n: 2 }],
      text: "Hanf in die Ärmel, das Tuch darüber, ein Knoten am Hals. Der Wind fährt hinein – und die Scheuche winkt.",
      schon: "Die Vogelscheuche winkt.", sonst: [{ wenn: NEU, text: "Ein leeres Holzkreuz am Feldrand." }, { wenn: FERTIG, text: "Die Vogelscheuche winkt." },
        { wenn: { offen: ["tuch"] }, text: "Ein leeres Holzkreuz. Erst die Krähen, dann das Tuch." }] },
    { id: "s6_gatter", name: "Gatter des Pferchs", x: HECKENHOF.pferch[0], y: HECKENHOF.pferch[1], modell: "stelle", tat: "benutzen", tatText: "Das Gatter schließen", weit: 3,
      braucht: { wenn: { erledigt: SCHAFE }, text: "Noch nicht alle da. Tamme zählt mit." },
      text: "Fünf Schafe drängen sich durch das Gatter. Du schiebst den Riegel vor.", schon: "Das Gatter ist zu.",
      sonst: [{ wenn: NEU, text: "Ein Gatter, das offen steht." }, { wenn: FERTIG, text: "Das Gatter ist zu." }, { wenn: { offen: ["gatter"] }, text: "Noch nicht alle da. Tamme zählt mit." }] },
  ],
  /* Rike: derb, schnell, hat keine Zeit und sagt das auch. Tamme: langsam, zählt in jedem Satz, kennt jedes Schaf beim Namen. */
  dialoge: {
    rike: {
      reden: [
        { wenn: { ...NEU, voraussetzungen: true }, zeilen: ["Siehst du die? Schwarz und frech. Die fressen mir die Saat aus dem Boden, bevor sie keimt.",
          "Ich hab zwei Hände. Eine für die Hacke, eine für die Kuh. Keine für Krähen. Und Tamme, mein Schäfer, hat vor lauter Zählen keine für gar nichts."], antworten: ["annehmen", "spaeter"] },
        { wenn: NEU, zeilen: ["Weidenhain ist da oben. Ich bin hier unten. Und hab zu tun."], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Der Kerl am Feld. Sieht dir ein bisschen ähnlich.", "Die Saat kommt, die Schafe sind drin. Danke."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, alle: true, hat: "hasenbraten" }, zeilen: ["Sie winkt! Die Krähen sitzen auf dem Zaun und schmollen. Und Tamme zählt siebzehn.", "Und das riecht nach Braten. Her damit, bevor die Knechte es riechen."], antworten: ["fertig"] },
        { wenn: { ...LAEUFT, alle: true }, zeilen: ["Die Scheuche winkt. Schön.", "Und der Braten? Gegessen? Die Knechte schauen schon so."], antworten: ["hilfe", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["scheuche", "braten"] }, zeilen: ["Die Scheuche winkt, der Braten duftet. Und Tamme? Zählt immer noch.", "Hilf ihm mit den Schafen. Dann komm wieder."], antworten: ["hilfe", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["scheuche"] }, zeilen: ["Sie winkt! Jetzt fehlt nur noch was im Topf. Ein Hasenbraten."], antworten: ["hilfe", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["tuch"] }, zeilen: ["Schönes Tuch. Fast zu schön für eine Scheuche.", "Ans Kreuz damit. Und zwei Hand voll Hanf für den Bauch."], antworten: ["hilfe", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["kraehen"] }, zeilen: ["Weg sind sie. Für heute.", "Morgen kommen sie wieder. Darum: eine Scheuche. Erst ein Hanftuch."], antworten: ["hilfe", "tschuess"] },
        { zeilen: ["Da, auf dem Feld. Hörst du sie lachen?"], antworten: ["hilfe", "tschuess"] },
      ],
      optionen: [
        { id: "annehmen", text: "Ich helfe auf dem Hof. (Quest annehmen)", folge: [{ f: { start: true, zeilen: ["Gut. Erst die Krähen verscheuchen. Dann einen bauen, der sie verscheucht, wenn du weg bist.",
          "Hanftuch und Hanf. Mehr braucht so ein Kerl nicht.", "Und geh bei Tamme am Pferch vorbei. Fünf Schafe sind ihm durch den Zaun."] } }] },
        { id: "spaeter", text: "Jetzt nicht.", folge: [{ f: { anbieten: true, zeilen: ["Die Krähen haben Zeit. Ich nicht."] } }] },
        { id: "hilfe", text: "Wie war das noch?", folge: [{ f: { weiter: true, zeilen: HILFE } }] },
        { id: "fertig", text: "Die Vogelscheuche steht. Und hier ist der Hasenbraten.", wenn: { hat: "hasenbraten" }, folge: [{ f: { abschluss: true, nehmen: [{ g: "hasenbraten" }], zeilen: ["Rike stemmt die Hände in die Hüften und sieht lange aufs Feld. Dann riecht sie am Braten.",
          "Gut. Hier, Brot. Vom Korn vom letzten Jahr – das, was die Krähen übrig gelassen haben. Und das Fleisch, das Tamme dir versprochen hat. Er denkt, ich weiß es nicht."] } }] },
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: ["Ja. Ja. Geh nur."] } }] },
      ],
    },
    ...Object.fromEntries(SCHAFE.map((id, i) => [id, {
      reden: [
        { wenn: { ...LAEUFT, offen: [id] }, zeilen: ["Määh."], antworten: ["locken"] } as Rede,
        { wenn: { ...LAEUFT, offen: ["gatter"] }, zeilen: [`${NAMEN[i]} läuft dir nach. Määh.`], antworten: ["tschuess"] } as Rede,
        { zeilen: ["Määh."], antworten: ["tschuess"] } as Rede,
      ],
      optionen: [
        { id: "locken", text: "Locken. (Schnalzen und langsam vorangehen)", folge: [{ f: { erledige: [id], zeilen: [LOCKEN[i] + " ({n:schafe})"] } }] } as Option,
        { id: "tschuess", text: "Weitergehen.", folge: [{ f: { zeilen: ["Määh."] } }] } as Option,
      ],
    }])),
    tamme: {
      reden: [
        { wenn: { erledigt: ["gezaehlt"] }, zeilen: ["Siebzehn. Jeden Morgen siebzehn.", "Klecks hüpft immer noch. Sie mag dich."], antworten: ["tschuess"] },
        { wenn: NEU, zeilen: ["Eins. Zwei. Drei. …Wo war ich?"], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["gatter"] }, zeilen: ["Vierzehn, fünfzehn, sechzehn … siebzehn!"], antworten: ["gezaehlt"] },
        { wenn: { ...LAEUFT, erledigt: SCHAFE }, zeilen: ["Alle fünf hinter dir! Rein mit ihnen. Gatter zu."], antworten: ["hilfe", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["schaf_1"] }, zeilen: ["Berta hast du! Berta ist die Leiterin. Wo Berta geht, gehen die anderen bald."], antworten: ["hilfe", "tschuess"] },
        { wenn: LAEUFT, zeilen: ["Eins. Zwei. …Zwölf. Siebzehn sollten es sein.", "Fünf fehlen. Der Zaun hat ein Loch. Ich hab's geflickt. Die Schafe waren schneller.",
          "Rike schickt dich? Gut. Gut. Langsam gehen, dann folgen sie. Und nicht rennen. Wer rennt, verliert Schafe."], antworten: ["hilfe", "tschuess"] },
        { zeilen: ["Siebzehn. Jeden Morgen siebzehn."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "hilfe", text: "Wie war das noch?", folge: [{ f: { weiter: true, zeilen: HILFE_SCHAFE } }] },
        { id: "gezaehlt", text: "Alle fünf sind im Pferch.", folge: [{ f: { erledige: ["gezaehlt"], zeilen: ["Tamme zählt. Laut, mit dem Finger, einmal, zweimal.",
          "Siebzehn. Danke. Lass dir von Rike was von ihrer Kuh geben. Sag ihr, ich hab's gesagt."] } }] },
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: ["Eins. Zwei. …Ja. Geh nur."] } }] },
      ],
    },
  },
  glueckwunsch: "Der Kerl winkt, die Knechte sind satt, die Schafe sind drin. Danke.",
  belohnungText: "Belohnung: Holzkunst oder Schneiderei 300, Kochen 200, Geschick 300 XP, 2 Brot, 2 Kuhfleisch, 110 Splitter",
  belohnung: { xp: { geschick: 300 }, berufe: { holzkunst: 150, schneiderei: 150, kochen: 200 }, splitter: 110, gegenstaende: [{ g: "brot", n: 2 }, { g: "kuhfleisch", n: 2 }] },
  punkte: 2,
  /* Questprüfung 09.12. (#307): „heckenhof_schafe_zaehlen“ ist hier aufgegangen – alte Stände rechnet der Motor beim Login um; „(abgabe)“ = die alte Abgabe von A, gesetzt, wenn A fertig war */
  nimmtAuf: [{ id: "heckenhof_schafe_zaehlen", punkte: 1, schritte: [{ alt: "schaf_1", neu: "schaf_1" }, { alt: "schaf_2", neu: "schaf_2" }, { alt: "schaf_3", neu: "schaf_3" }, { alt: "schaf_4", neu: "schaf_4" }, { alt: "schaf_5", neu: "schaf_5" }, { alt: "gatter", neu: "gatter" }, { alt: "(abgabe)", neu: "gezaehlt" }] }],
  belohnungAlt: { berufe: { holzkunst: 150, schneiderei: 150, kochen: 200 }, splitter: 60, gegenstaende: [{ g: "brot", n: 2 }] },
};
