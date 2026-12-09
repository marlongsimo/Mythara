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
import type { QuestDef, Bed, Geben } from "./questbau";
import { SCHILFSEE, EBBA } from "./quest_s_orte";

/* Questumbau 09.12.: die Quest trägt die Kennung von „Der alte Hecht“ (der späteren Quest), damit, wer „Schilf und Schnur“ fertig hatte,
 * den Hecht-Teil weiterspielen kann – die alte Kennung weidenhain_schilf_und_schnur ist hier aufgegangen (nimmtAuf, #307). */
export const SCHILF = "schilfsee_der_alte_hecht";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
/** Lambert am Mühlgraben, oberhalb der Wassermühle (Vorschlag, Welt prüft die Stelle) */
const LAMBERT: [number, number] = [6462.5, 6687.5] /* 6463,5 · 6686,5 war im Gehraster gesperrt (Mühlengebäude) – das freie Ufer-Feld daneben (Integration, 26.11.) */, ACKER: [number, number] = [6512.5, 6440.5], GRABEN: [number, number] = [6464.5, 6688.5], FEUER: [number, number] = [6442, 6687.9];
const RUTE: Geben[] = [{ g: "angelrute", name: "Lamberts alte Angelrute", fehlt: true, gleich: "^angelrute" }];
const HILFE = ["Würmer zuerst. Auf den Äckern am Osthof, wo die Erde schwer ist. Drei Hände voll.",
  "Dann hierher, an den Graben. Rute rein, Wurm dran, warten. Drei Bachlinge.", "Einen davon bratest du am Erntefeuer auf dem Dorfplatz. Und den bringst du mir. Ich hab Hunger."];
const WUERMER: Geben[] = Array.from({ length: 20 }, () => ({ g: "wurm", name: "ein Wurm" }));
const HILFE_HECHT = ["Drei Mühlbarsche. Lebend, als Köder. Der Alte frisst keine Würmer, der ist doch nicht blöd.",
  "Dann an den Steg. Und warten. Lange. Er beißt, wenn er will, nicht wenn du willst.", "Hast du ihn – zeig ihn Lambert in Weidenhain. Sonst glaubt der mir wieder nicht. Dann kommt er an meine Wand."];

export const QUEST_SCHILF: QuestDef = {
  id: SCHILF, titel: "Schilf und Schnur", ort: "Einführung in Fischen und Kochen · Weidenhain · Schilfsee", start: "Sprich mit Lambert Schilf am Mühlgraben in Weidenhain.",
  logNeu: "Am Mühlgraben in Weidenhain sitzt ein Mann im Schilf und rührt sich nicht. Nur die Angelschnur zittert.",
  logAngeboten: "Lambert Schilf am Mühlgraben in Weidenhain würde dir das Angeln zeigen. Er sitzt noch da. Er sitzt immer da.",
  logAbgabe: "Lambert hat ihn gesehen. Bring den alten Hecht zu Ebba Ried an den Schilfsee.",
  logFertig: "Lambert Schilf hat dir das Angeln gezeigt, und der alte Hecht hängt an der Wand der Reusenkate am Schilfsee. Bachlinge beißen im Mühlgraben, am Bach der Obstwiesen und im Ried am Moorrand. Braten kannst du sie an jedem Feuer.",
  geber: "lambert", abgabe: "ebba",
  figuren: [{ id: "lambert", name: "Lambert Schilf", modell: "npc.lambert", x: LAMBERT[0], y: LAMBERT[1], blick: [1, 0] }, EBBA],
  voraussetzungen: [{ text: "„Die gesperrte Straße“ abgeschlossen", wenn: { quest: { id: "die_gesperrte_strasse", phase: ["fertig"] } } }],
  schritte: [
    /* „Der alte Hecht“ – die alten Schritte dieser Kennung, vorn in alter Reihenfolge */
    { id: "koeder", text: "Drei Mühlbarsche fangen", ereignis: { art: "sammeln", ziel: "muehlbarsch" }, anzahl: 3, nach: ["kosten"], wo: SCHILFSEE.steg,
      log: "Lambert schickt dich zu Ebba Ried an den Schilfsee. Fang dort drei Mühlbarsche als Köder – sie beißen ab Fischen 10 ({n:koeder})." },
    { id: "hecht", text: "Den alten Hecht fangen", ereignis: { art: "sammeln", ziel: "alter_hecht" }, nach: ["koeder"], wo: SCHILFSEE.steg,
      log: "Angle am Steg des Schilfsees nach dem alten Hecht. Er beißt selten. Sehr selten." },
    { id: "lambert", text: "Lambert den Hecht zeigen", ereignis: { art: "antwort" }, nach: ["hecht"], bei: "lambert", wo: "lambert",
      log: "Zeig den alten Hecht Lambert Schilf am Mühlgraben in Weidenhain. Er glaubt es sonst nicht." },
    /* früher „Schilf und Schnur“ (weidenhain_schilf_und_schnur) – in der Geschichte zuerst, hier hinten angehängt (Umrechnung #307) */
    { id: "wuermer", text: "Würmer graben", ereignis: { art: "sammeln", ziel: "wurmacker" }, anzahl: 3, wo: ACKER,
      log: "Grab auf den Äckern des Osthofs nach Würmern ({n:wuermer})." },
    { id: "fang", text: "Drei Bachlinge fangen", ereignis: { art: "sammeln", ziel: "bachling" }, anzahl: 3, nach: ["wuermer"], wo: GRABEN,
      log: "Fang im Mühlgraben von Weidenhain drei Bachlinge – Angelrute und Würmer im Rucksack ({n:fang})." },
    { id: "braten", text: "Einen Bachling am Erntefeuer braten", ereignis: { art: "herstellen", rezept: "fisch_bachling_gebraten" }, nach: ["fang"], wo: FEUER,
      log: "Brat einen Bachling am Erntefeuer auf dem Dorfplatz von Weidenhain. Verbrennt er, versuch es mit dem nächsten." },
    /* neu beim Umbau: früher die Abgabe von „Schilf und Schnur“ („(abgabe)“ in nimmtAuf) */
    { id: "kosten", text: "Lambert den Bachling kosten lassen", ereignis: { art: "antwort" }, nach: ["braten"], bei: "lambert", wo: "lambert",
      log: "Bring den gebratenen Bachling Lambert Schilf am Mühlgraben in Weidenhain." },
  ],
  /* Lambert: leise, langsam, redet über Fische wie über Nachbarn. Kein Satz zu viel – der Graben hört mit. Je Schritt eine eigene Begrüßung. */
  dialoge: {
    lambert: {
      reden: [
        { wenn: { ...NEU, voraussetzungen: true }, zeilen: ["Psst.", "…", "Weg ist er. Der Dicke unter der Wurzel. Seit drei Sommern lacht er mich aus."],
          antworten: ["annehmen", "wer", "spaeter"] },
        { wenn: NEU, zeilen: ["Psst. Du machst die Fische nervös.", "Wie bist du überhaupt hergekommen? Die Straße ist doch gesperrt."], antworten: ["wer", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["hecht"], offen: ["lambert"], hat: "alter_hecht" }, zeilen: ["Psst. …Was trägst du da?"], antworten: ["hecht_zeigen", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["lambert"] }, zeilen: ["Bring ihn Ebba. Bevor ich es mir anders überlege und ihn selber an die Wand häng."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["kosten"] }, zeilen: ["Der Schilfsee, südlich, abseits der Straße. Ebba Ried. Die mit dem Hecht.", "Sie erzählt Lügen über einen Fisch. Vielleicht sind's keine. Sieh nach."],
          antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Na. Beißen sie?", "Im Graben die Bachlinge. Weiter unten, wo's tiefer ist, die Barsche – wenn du so weit bist. Der Dicke unter der Wurzel gehört aber mir."],
          antworten: ["wer", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["braten"], hat: "fisch_bachling_gebraten" }, zeilen: ["Riecht man bis hier. Na komm, her damit."], antworten: ["abgeben", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["braten"] }, zeilen: ["Gebraten hast du ihn, sagst du. Und wo ist er?", "Gegessen? …Na, dann weißt du ja, wie er schmeckt."], antworten: ["abgeben", "tschuess"] },
        { wenn: { erledigt: ["fang"] }, zeilen: ["Drei Stück. Nicht schlecht für den ersten Tag.", "Jetzt einen davon ans Feuer. Nicht zu nah, nicht zu lang – sonst wird er Kohle."],
          antworten: ["hilfe", "rute", "tschuess"] },
        { wenn: { erledigt: ["wuermer"], zaehler: { schritt: "fang", min: 1 } }, zeilen: ["Einer zappelt schon im Korb. Hab's gehört.", "Weiter. Nicht reden. Angeln."],
          antworten: ["hilfe", "rute", "tschuess"] },
        { wenn: { erledigt: ["wuermer"] }, zeilen: ["Gute Würmer. Fett. Die Bachlinge werden sich freuen.", "Rute ins Wasser, gleich hier am Graben. Und still sein."],
          antworten: ["hilfe", "rute", "tschuess"] },
        { zeilen: ["Ohne Würmer beißt hier nichts. Nicht mal ich.", "Die Äcker am Osthof. Da, wo die Erde schwer ist."], antworten: ["hilfe", "rute", "tschuess"] },
      ],
      optionen: [
        { id: "annehmen", text: "Zeig mir, wie man angelt. (Quest annehmen)", folge: [{ f: { start: true, geben: RUTE, zeilen: ["Zeigen. Hm. Angeln zeigt man nicht. Angeln wartet man.",
          "Aber gut. Erst Würmer, drei Hände voll, von den Äckern am Osthof. Dann drei Bachlinge aus dem Graben. Einen bratest du am Erntefeuer.",
          "Und den bringst du mir. Das ist der Preis."] } }] },
        { id: "wer", text: "Wer bist du?", folge: [
          { wenn: FERTIG, f: { weiter: true, zeilen: ["Lambert. Schilf heißen wir, seit einer von uns im Schilf eingeschlafen ist. Mein Großvater, glaub ich.", "Jetzt kennst du den Graben fast so gut wie ich. Fast."] } },
          { f: { weiter: true, zeilen: ["Lambert. Schilf heißen wir, seit einer von uns im Schilf eingeschlafen ist. Mein Großvater, glaub ich.",
            "Früher hab ich Fisch nach Graufurt gebracht. Seit die Straße zu war, essen ihn die Weidenhainer selbst. Die beschweren sich nicht."] } }] },
        { id: "spaeter", text: "Jetzt nicht.", folge: [{ f: { anbieten: true, zeilen: ["Mhm. Ich bin hier.", "Ich bin immer hier."] } }] },
        { id: "hilfe", text: "Wie war das noch?", folge: [{ f: { weiter: true, zeilen: HILFE } }] },
        { id: "rute", text: "Ich habe keine Angelrute.", folge: [{ f: { weiter: true, geben: RUTE, zeilen: ["Hier. Meine alte. Biegt sich, bricht aber nicht. Wie ich."],
          nichtsZuGeben: ["Doch, hast du. Schau in den Rucksack.", "Und eine bessere gibt's nicht. Eine Rute ist eine Rute. Den Fisch fängt der, der sie hält."] } }] },
        { id: "abgeben", text: "Den gebratenen Bachling geben.", folge: [
          { wenn: { hat: "fisch_bachling_gebraten" }, f: { erledige: ["kosten"], nehmen: [{ g: "fisch_bachling_gebraten" }], geben: WUERMER, zeilen: ["Lambert riecht daran, beißt hinein und kaut lange. Sehr lange.",
            "…Gut. Ein bisschen zu lang am Feuer. Aber gut.", "Würmer hast du verbraucht, hier, nimm meine.",
            "Und wenn du was Größeres willst: Am Schilfsee, südlich, sitzt Ebba Ried. Die erzählt von einem Hecht, älter als sie. Geh hin. Ich hab zu tun."] } },
          { f: { erledige: ["kosten"], geben: WUERMER, zeilen: ["Na gut. Ich glaub dir.", "Wer drei Bachlinge aus dem Graben holt, kann auch einen braten. Hier, Würmer für den Weg.",
            "Und wenn du was Größeres willst: Am Schilfsee, südlich, sitzt Ebba Ried. Die erzählt von einem Hecht. Geh hin."] } }] },
        { id: "hecht_zeigen", text: "Den alten Hecht vom Schilfsee zeigen.", wenn: { hat: "alter_hecht" }, folge: [{ f: { erledige: ["lambert"],
          zeilen: ["Lambert steht auf. Zum ersten Mal, seit du ihn kennst.", "…Ebbas Hecht. Den gibt's wirklich.", "Sag ihr nicht, dass ich gestanden hab. Und jetzt geh. Der Dicke unter meiner Wurzel lacht schon."] } }] },
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ wenn: FERTIG, f: { zeilen: ["Mhm. Petri."] } }, { f: { zeilen: ["Psst."] } }] },
      ],
    },
    /* Ebba: trocken, misstrauisch gegen jedes Anglerlatein – außer ihrem eigenen. */
    ebba: {
      reden: [
        { wenn: FERTIG, zeilen: ["Da hängt er. Zwei Ellen. Na gut, anderthalb.", "Wenn einer fragt: Ich hab ihn müde gemacht. Du hast nur gezogen."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["lambert"], hat: "alter_hecht" }, zeilen: ["Lambert hat ihn gesehen? Und? Hat er geweint?"], antworten: ["abgeben", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["hecht"] }, zeilen: ["DAS ist er. Das ist er! Die Narbe am Kiefer – die ist von mir.", "Zeig ihn Lambert. Sofort. Bevor er stinkt."], antworten: ["e_hilfe", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["koeder"] }, zeilen: ["Gute Barsche. An den Steg. Und keinen Mucks."], antworten: ["e_hilfe", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["kosten"] }, zeilen: ["Lambert schickt dich? Der alte Schweiger. Siehst du den Schatten da? Unterm Steg? Nein? Eben.",
          "Der alte Hecht. Älter als ich. Hat meinem Vater die Rute geklaut. Und mir drei Reusen.", "Drei Mühlbarsche als Köder. Dann an den Steg. Und Geduld. Viel Geduld."], antworten: ["e_hilfe", "tschuess"] },
        { zeilen: ["Erst angeln lernen. Lambert in Weidenhain zeigt's dir, wenn er wach ist."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "e_hilfe", text: "Wie war das noch?", folge: [{ f: { weiter: true, zeilen: HILFE_HECHT } }] },
        { id: "abgeben", text: "Den alten Hecht geben.", wenn: { hat: "alter_hecht" }, folge: [{ f: { abschluss: true, nehmen: [{ g: "alter_hecht" }],
          zeilen: ["Ebba hebt ihn hoch, mit beiden Armen. Lange sagt sie gar nichts.", "…An die Wand mit dir, Alter. Da kannst du mich jeden Tag ansehen.", "Hier. Würmer. Und Splitter. Und erzähl's nicht zu groß."] } }] },
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: ["Petri. Oder wie die da oben sagen."] } }] },
      ],
    },
  },
  /* Der alte Hecht beißt nur, solange die Quest ihn sucht (shared/fischen.ts: 1 % je Mühlbarsch am Fanggrund schilfsee_steg) */
  beute: { s3_alter_hecht: { erledigt: ["koeder"], offen: ["hecht"] } },
  schalter: { s3_trophaee: FERTIG },
  /* Der alte Hecht an der Wand der Reusenkate (6435 | 7184), sichtbar nach der Quest (#134, QuestDef.deko) */
  deko: [{ id: "trophaee_hecht", glb: "img/objekte3d/sueden/trophaee_hecht.glb", x: 6435, y: 7184, h: 1.6, dreh: 90, sichtbar: FERTIG }],
  glueckwunsch: "Da hängt er, der Alte. Anderthalb Ellen. Na gut, zwei. Und Lambert sagt: Du angelst jetzt. Allein.",
  belohnungText: "Belohnung: Fischen 850 und Kochen 120 XP, 80 Splitter, 20 Würmer · Lambert gibt dir seine alte Angelrute, wenn du keine hast · danach: der alte Hecht an der Wand der Reusenkate",
  belohnung: { berufe: { fischen: 850, kochen: 120 }, splitter: 80, gegenstaende: [{ g: "wurm", n: 20 }] },
  punkte: 2,
  /* Questprüfung 09.12. (#307): „weidenhain_schilf_und_schnur“ ist hier aufgegangen – alte Stände rechnet der Motor beim Login um; „(abgabe)“ = die alte Abgabe von A, gesetzt, wenn A fertig war */
  nimmtAuf: [{ id: "weidenhain_schilf_und_schnur", punkte: 1, schritte: [{ alt: "wuermer", neu: "wuermer", anzahl: 3 }, { alt: "fang", neu: "fang", anzahl: 3 }, { alt: "braten", neu: "braten" }, { alt: "(abgabe)", neu: "kosten" }] }],
  belohnungAlt: { berufe: { fischen: 600 }, splitter: 80, gegenstaende: [{ g: "wurm", n: 20 }] },
};
