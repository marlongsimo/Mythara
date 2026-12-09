/*
 * Riftmere – Quest G1 „Die Südstraße“ (Phase 10), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-10.md. QUER: Othmar Rehn (Weidenhain) schickte Getreide nach Kielmund, der letzte Wagen kam nie an.
 * Zwei Spuren auf der Südstraße, vier Wegelagerer aus dem Lager an der Südstraße (Knüppel und Schleuder, Süden #120), der umgestürzte Wagen (Frachtbrief), in Kielmund Kaufherr Jasper Kranich vom Küstenhaus.
 * Lohn: Stärke 2.000, Fernkampf 2.000, Defense 1.500 XP, 400 Splitter, 2 Questpunkte; Wegstein-Ziel Kielmund (die Kutsche ist gestrichen, Nutzer 26.11.).
 * Der Weg ist offen (offene Welt) – die Quest belohnt mit der Abkürzung.
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Inhalte Phase 9/10, 9c0d16bd und e7f482af). Stellen aus der Welt (#82). Stellen: shared/quest_g_orte.ts. Liste: doku/quests/g-bausteine.md.
 *
 * Questprüfung (Nutzer 09.12., doku/quests/questpruefung.html): „Briefe nach Süden“ (S9, weidenhain_briefe_nach_sueden) ist hier aufgegangen.
 * Othmar gibt dir zum Getreidewagen sechs Briefe für die Orte an der Südstraße mit (Schritte brief_*, IDs wie in S9), den letzten für Kranich (brief_kranich,
 * früher die Abgabe von S9). Die Schritte von S9 stehen hinten (der Questmotor rechnet alte Stände nach Position um, shared/quest_umbau.ts, #307).
 * Lohn und Questpunkte sind die Summe beider.
 */
import type { QuestDef, Bed, Option, Rede } from "./questbau";
import { OTHMAR, SUEDSTRASSE, KIELMUND } from "./quest_g_orte";
import { RIKE, IMME, EBBA, BODO, ODILA, KUNO } from "./quest_s_orte";

export const G1 = "kueste_die_suedstrasse";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
const SPUREN = ["spur_1", "spur_2"];
/** Briefe (früher S9): Empfänger, Ort, was sie sagt, was sie mitgibt */
const POST = [
  { f: RIKE, gruss: "Post? Ich hab keine Zeit für Post. …Gib her.", ort: "auf dem Heckenhof", sagt: ["Von Othmar? Der schreibt, als hätte er Zeit.", "…Er will Kuhfleisch für das Erntefest. Na gut. Hier, ein Brot für den Weg."], g: "brot", name: "ein Brot" },
  { f: IMME, gruss: "Mmm? Ein Bote? Für mich?", ort: "in Summweide", sagt: ["Mmm. Ein Brief. Er riecht nach Weidenhain.", "Othmar bestellt Honig. Wie jedes Jahr. Nimm einen kleinen Trank – mit Honig."], g: "kleiner_heiltrank", name: "einen kleinen Heiltrank" },
  { f: EBBA, gruss: "Was hast du da? Papier? Hier draußen?", ort: "am Schilfsee", sagt: ["Post? Für mich? Wer schreibt mir denn?", "…Lambert. Er fragt, ob der Hecht noch lebt. Hier, ein Barsch. Gebraten. Iss ihn, bevor er's tut."], g: "fisch_muehlbarsch_gebraten", name: "einen gebratenen Mühlbarsch" },
  { f: BODO, gruss: "WAS IST DAS? EIN BRIEF?", ort: "in Erlengrund", sagt: ["POST! Ich krieg nie Post!", "Othmar will Bretter für die Scheune! Sag ihm: JA! Und nimm einen Stamm mit!"], g: "stamm_eiche", name: "einen Eichenstamm" },
  { f: ODILA, gruss: "Ein Bote. Friede mit dir.", ort: "am Kreuzstein", sagt: ["Ein Brief. Für eine Pilgerin.", "Othmar bittet um ein Gebet für die Ernte. Gern. Nimm ein Licht mit."], g: "seelenlicht", name: "ein Seelenlicht" },
  { f: KUNO, gruss: "Brief?", ort: "in Lehmfurt", sagt: ["Brief.", "…Nägel. Er will Nägel. Gut. Kupfer. Ein Barren. Für dich."], g: "barren_kupfer", name: "einen Kupferbarren" },
];
const BRIEFE = POST.map((p) => "brief_" + p.f.id);
const HILFE = ["Die Südstraße, gleich hinter dem Dorf nach Süden. Der Wagen ist vor drei Wochen los. Such Spuren.",
  "Wenn du ihn findest – der Kutscher hatte einen Frachtbrief. Den will das Küstenhaus sehen, sonst zahlen die nicht.", "Kielmund liegt an der Flussmündung. Frag nach Jasper Kranich, dem Kaufherrn.",
  "Und die Briefe: Rike auf dem Heckenhof, Imme in Summweide, Ebba am Schilfsee, Bodo in Erlengrund, Odila am Kreuzstein, Kuno in Lehmfurt. Der mit dem Siegel ist für Kranich."];

export const QUEST_G1: QuestDef = {
  id: G1, titel: "Die Südstraße", ort: "Weidenhain · Südstraße · Kielmund", start: "Sprich mit Bürgermeister Othmar Rehn in Weidenhain.",
  logNeu: "Othmar Rehn in Weidenhain wartet auf Nachricht aus dem Süden. Ein Getreidewagen nach Kielmund ist nie angekommen, und auf seinem Fass liegt ein Stapel Briefe.",
  logAngeboten: "Othmar Rehn in Weidenhain sucht jemanden, der der Südstraße folgt.",
  logAbgabe: "Bring den Frachtbrief zu Kaufherr Jasper Kranich im Haus der Küstenhäuser in Kielmund.",
  logFertig: "Die Südstraße ist wieder sicher, die Post ist angekommen, und der Wegstein kennt Kielmund – ein Reiben, und du stehst an der Mole.",
  geber: "othmar", abgabe: "kranich",
  figuren: [
    { id: "othmar", name: "Othmar Rehn", modell: "npc.alter_bauer", x: OTHMAR[0], y: OTHMAR[1], blick: [0, -1] },
    { id: "kranich", name: "Jasper Kranich", modell: "npcmann3d", x: KIELMUND.kaufherr[0], y: KIELMUND.kaufherr[1], blick: [0, 1] },
    ...POST.map((p) => p.f),
  ],
  voraussetzungen: [
    { text: "„Die gesperrte Straße“ abgeschlossen", wenn: { quest: { id: "die_gesperrte_strasse", phase: ["fertig"] } } },
    { text: "Heldenlevel 20", wenn: { heldenlevel: 20 } },
  ],
  schritte: [
    ...SPUREN.map((id, i) => ({ id, text: "Den Spuren auf der Südstraße folgen", ereignis: { art: "objekt" as const, id: "g1_" + id }, gruppe: "spuren", wo: i === 0 ? SUEDSTRASSE.spur_1 : SUEDSTRASSE.spur_2,
      log: "Folg der Südstraße von Weidenhain nach Süden und such nach Spuren des Getreidewagens ({n:spuren})." })),
    { id: "raeuber_knueppel", text: "Zwei Wegelagerer mit Knüppel besiegen", ereignis: { art: "erlegen", typ: "wegelagerer_knueppel" }, anzahl: 2, nach: SPUREN, wo: SUEDSTRASSE.raeuber, gruppe: "raeuber",
      log: "Neben der Südstraße, ein Stück vor dem Wagen, liegt ein Lager der Wegelagerer – mit Knüppeln und Schleudern. Besieg vier ({n:raeuber})." },
    { id: "raeuber_schleuder", text: "Zwei Wegelagerer mit Schleuder besiegen", ereignis: { art: "erlegen", typ: "wegelagerer_schleuder" }, anzahl: 2, nach: SPUREN, wo: SUEDSTRASSE.raeuber, gruppe: "raeuber",
      log: "Neben der Südstraße, ein Stück vor dem Wagen, liegt ein Lager der Wegelagerer – mit Knüppeln und Schleudern. Besieg vier ({n:raeuber})." },
    { id: "wagen", text: "Den Wagen durchsuchen", ereignis: { art: "objekt", id: "g1_wagen" }, nach: ["raeuber_knueppel", "raeuber_schleuder"], wo: SUEDSTRASSE.wagen,
      log: "Durchsuch den umgestürzten Getreidewagen. Der Kutscher hatte einen Frachtbrief." },
    /* früher „Briefe nach Süden“ (S9) – hinten angehängt, IDs wie in S9 */
    ...POST.map((p, i) => ({ id: BRIEFE[i], text: "Othmars Briefe entlang der Südstraße abgeben", ereignis: { art: "antwort" as const }, bei: p.f.id, gruppe: "briefe", wo: p.f.id,
      log: "Trag Othmars Briefe die Südstraße entlang: Heckenhof, Summweide, Schilfsee, Erlengrund, Kreuzstein, Lehmfurt ({n:briefe})." })),
    { id: "brief_kranich", text: "Den letzten Brief Jasper Kranich in Kielmund geben", ereignis: { art: "antwort" }, nach: BRIEFE, bei: "kranich", wo: "kranich",
      log: "Der letzte Brief, der mit dem Siegel, geht an Jasper Kranich im Küstenhaus in Kielmund." },
  ],
  objekte: [
    { id: "g1_spur_1", name: "Radspur", x: SUEDSTRASSE.spur_1[0], y: SUEDSTRASSE.spur_1[1], modell: "stelle", tat: "untersuchen", weit: 2.5,
      text: "Tiefe Radspuren, schwer beladen. Hier hat jemand gebremst – und dann ging es im Galopp weiter ({n:spuren}).", schon: "Die Spur eines schweren Wagens.",
      sonst: [{ wenn: NEU, text: "Radspuren im Schlamm der Südstraße." }, { wenn: FERTIG, text: "Radspuren im Schlamm der Südstraße." }] },
    { id: "g1_spur_2", name: "Verstreutes Korn", x: SUEDSTRASSE.spur_2[0], y: SUEDSTRASSE.spur_2[1], modell: "stelle", tat: "untersuchen", weit: 2.5,
      text: "Korn, über den Weg verstreut, und ein Hufeisen. Weiter vorn riecht es nach Rauch – ein Lagerfeuer neben der Straße ({n:spuren}).", schon: "Verstreutes Korn. Die Vögel sind schon dran.",
      sonst: [{ wenn: NEU, text: "Ein paar Körner auf dem Weg." }, { wenn: FERTIG, text: "Die Vögel haben das Korn gefressen." }] },
    { id: "g1_wagen", name: "Umgestürzter Wagen", x: SUEDSTRASSE.wagen[0], y: SUEDSTRASSE.wagen[1], modell: "stelle", tat: "untersuchen", tatText: "Den Wagen durchsuchen", weit: 3, geben: [{ g: "frachtbrief" }],
      text: "Die Säcke sind aufgeschlitzt, das Korn ist fort. Unter dem Kutschbock, in einer Lederhülle: der Frachtbrief. „Sechzig Sack, Weidenhain an Küstenhaus Kranich.“",
      schon: "Ein leerer Wagen.", sonst: [{ wenn: NEU, text: "Ein umgestürzter Wagen am Wegrand." }, { wenn: FERTIG, text: "Ein leerer Wagen." }, { wenn: { offen: ["wagen"] }, text: "Die Räuber lassen dich nicht an den Wagen." }] },
  ],
  /* Othmar: Bürgermeister, besonnen, rechnet mit dem Schlimmsten. Jasper Kranich: Kaufherr, höflich, berechnend, freundlicher, wenn Geld im Spiel ist. */
  dialoge: {
    othmar: {
      reden: [
        { wenn: { ...NEU, voraussetzungen: true }, zeilen: ["Sechzig Sack Korn, nach Kielmund. Die Küstenhäuser zahlen gut. Wenn das Korn ankommt.", "Der Wagen ist vor drei Wochen los. Seitdem nichts.",
          "Und seit die Straße wieder offen ist, schreibt ganz Weidenhain. Keiner trägt's."], antworten: ["annehmen", "spaeter"] },
        { wenn: NEU, zeilen: ["Weidenhain hat wieder Gäste, seit die Straße offen ist."], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Kranich hat gezahlt. Rike hat geantwortet, Bodo auch, in Großbuchstaben. Und Weidenhain hat wieder einen Weg zum Meer. Wer hätte das gedacht."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["wagen"] }, zeilen: ["Das Korn ist fort? …Dann bring wenigstens den Brief nach Kielmund. Kranich soll wissen, dass wir geliefert haben."], antworten: ["hilfe", "tschuess"] },
        { zeilen: ["Die Südstraße, nach Süden. Folg den Spuren. Und vergiss die Briefe nicht."], antworten: ["hilfe", "tschuess"] },
      ],
      optionen: [
        { id: "annehmen", text: "Ich suche den Wagen. (Quest annehmen)", folge: [{ f: { start: true, zeilen: ["Danke. Die Südstraße, immer nach Süden, bis du das Meer riechst.",
          "Nimm die Briefe mit, du kommst ja an allen vorbei: Heckenhof, Summweide, Schilfsee, Erlengrund, der Kreuzstein, Lehmfurt.",
          "Und dieser – mit dem Siegel – für Jasper Kranich vom Küstenhaus in Kielmund. Sag ihm, Weidenhain hat geliefert."] } }] },
        { id: "spaeter", text: "Jetzt nicht.", folge: [{ f: { anbieten: true, zeilen: ["Das Korn wird nicht frischer. Aber gut."] } }] },
        { id: "hilfe", text: "Wie war das noch?", folge: [{ f: { weiter: true, zeilen: HILFE } }] },
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: ["Gute Wege."] } }] },
      ],
    },
    kranich: {
      reden: [
        { wenn: { ...LAEUFT, alle: true, hat: "frachtbrief" }, zeilen: ["Othmars Brief habe ich. Und Sie haben noch etwas für mich, schreibt er?"], antworten: ["brief_geben"] },
        { wenn: { ...LAEUFT, alle: true }, zeilen: ["Ein Frachtbrief, sagen Sie? Und wo ist er?"], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, erledigt: BRIEFE, offen: ["brief_kranich"] }, zeilen: ["Post aus Weidenhain? Zu Fuß? Dann hat Othmar Sie geschickt. Willkommen im Haus der Küstenhäuser."], antworten: ["brief_kranich", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["brief_kranich"] }, zeilen: ["Othmars Brief habe ich. Jetzt fehlt mir nur noch sein Getreidewagen. Oder wenigstens der Frachtbrief."], antworten: ["tschuess"] },
        { wenn: LAEUFT, zeilen: ["Sie haben noch Briefe für den Süden in der Tasche. Erst die, dann ich. Ordnung, bitte."], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Das Haus Kranich vergisst nicht, wer seinen Weizen gerettet hat. Nun ja – den Brief zum Weizen."], antworten: ["tschuess"] },
        { zeilen: ["Jasper Kranich, Küstenhaus Kranich. Womit kann ich dienen?"], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "brief_kranich", text: "Othmars Brief für das Küstenhaus geben.", folge: [
          { wenn: { erledigt: ["wagen"] }, f: { erledige: ["brief_kranich"], weiter: true, zeilen: ["Kranich bricht das Siegel. „Othmar schreibt, er hat geliefert. Sechzig Sack.“", "„Und Sie haben den Beweis dabei, schreibt er.“"] } },
          { f: { erledige: ["brief_kranich"], zeilen: ["Kranich bricht das Siegel. „Othmar fragt nach seinem Getreidewagen. Den fragt er jede Woche.“",
            "„Sechzig Sack, nie angekommen. Wenn Sie auf der Südstraße etwas davon sehen – bringen Sie mir den Frachtbrief.“"] } }] },
        { id: "brief_geben", text: "Den Frachtbrief übergeben.", wenn: { hat: "frachtbrief" }, folge: [{ f: { abschluss: true, nehmen: [{ g: "frachtbrief" }],
          zeilen: ["Kranich liest, seine Augenbrauen wandern nach oben. „Sechzig Sack. Geliefert. Und auf der Straße gestohlen.“", "Dann zahlt das Haus. Othmar bekommt sein Geld, und Sie bekommen Ihren Anteil – das Küstenhaus zahlt auch Boten.",
            "Der Wegstein am Markt kennt Sie jetzt. Willkommen in Kielmund."] } }] },
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: ["Gute Geschäfte."] } }] },
      ],
    },
    ...Object.fromEntries(POST.map((p, i) => [p.f.id, {
      reden: [
        { wenn: { ...LAEUFT, offen: [BRIEFE[i]] }, zeilen: [p.gruss], antworten: [BRIEFE[i], "tschuess"] } as Rede,
        { zeilen: ["Schön, dich zu sehen."], antworten: ["tschuess"] } as Rede,
      ],
      optionen: [
        { id: BRIEFE[i], text: `Othmars Brief ${p.ort} abgeben.`, folge: [{ f: { erledige: [BRIEFE[i]], geben: [{ g: p.g, name: p.name }], zeilen: p.sagt } }] } as Option,
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: ["Gute Reise."] } }] } as Option,
      ],
    }])),
  },
  glueckwunsch: "Der Frachtbrief! Und die Post ist angekommen. Das Küstenhaus vergisst keine Schulden. Und keine Gefallen.",
  belohnungText: "Belohnung: Stärke 2.000, Fernkampf 2.000, Defense 1.500, Geschick 300 XP, 500 Splitter · unterwegs: ein Brot, ein kleiner Heiltrank, ein gebratener Barsch, ein Eichenstamm, ein Seelenlicht, ein Kupferbarren · danach: Wegstein-Ziel Kielmund",
  belohnung: { xp: { staerke: 2000, fernkampf: 2000, defense: 1500, geschick: 300 }, splitter: 500 },
  punkte: 3,
  /* Questprüfung 09.12. (#307): „weidenhain_briefe_nach_sueden“ ist hier aufgegangen – alte Stände rechnet der Motor beim Login um; „(abgabe)“ = die alte Abgabe von A, gesetzt, wenn A fertig war */
  nimmtAuf: [{ id: "weidenhain_briefe_nach_sueden", punkte: 1, schritte: [{ alt: "brief_rike", neu: "brief_rike" }, { alt: "brief_imme", neu: "brief_imme" }, { alt: "brief_ebba", neu: "brief_ebba" }, { alt: "brief_bodo", neu: "brief_bodo" }, { alt: "brief_odila", neu: "brief_odila" }, { alt: "brief_kuno", neu: "brief_kuno" }, { alt: "(abgabe)", neu: "brief_kranich" }] }],
  belohnungAlt: { xp: { staerke: 2000, fernkampf: 2000, defense: 1500 }, splitter: 400 },
};
