/*
 * Riftmere – Quest G4 „Netze für die Möwenbucht“ (Phase 10), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-10.md. Fischerin Bente Möller in der Möwenbucht: Der Sturm hat die Netze zerrissen.
 * Ein Fischernetz aus Garn knüpfen (Werkbank, Schneiderei 20, Quest-Rezept), fünf Heringe fangen, drei in der Räucherhütte räuchern.
 * Die Räucherhütte ist frei (Schalter raeucherhuette_frei – während der Quest und danach).
 *
 * Questprüfung (Nutzer 09.12., doku/quests/questpruefung.html): „Suppe für die Altstadt“ (kielmund_suppe_fuer_die_altstadt, #174) ist hier aufgegangen und ist der zweite Teil:
 * Bente nimmt die Räucherheringe (heringe_geben, früher die Abgabe von G4) und schickt dich zu Schwester Maren am Tempel in Kielmund, die am Festtag die Armen speist.
 * Das löst die versteckte Abhängigkeit: Die Suppe brauchte die Räucherhütte, die erst diese Quest freigibt.
 * Reihenfolge der Schritte: die alten G4-Schritte vorn, dann heringe_geben, dann die aus „Suppe“ (IDs dort heringe/raeuchern → kai_heringe/suppe_raeuchern, weil G4 sie schon hat).
 * Der Questmotor rechnet alte Stände nach Position um (shared/quest_umbau.ts, #307). Lohn und Questpunkte sind die Summe beider.
 * Wer „Suppe“ schon fertig hatte, schließt die Quest direkt bei Bente ab (Folge mit wenn: speisung erledigt).
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Inhalte Phase 9/10, 9c0d16bd und e7f482af). Liste: doku/quests/g-bausteine.md.
 */
import type { QuestDef, Bed } from "./questbau";
import { G1 } from "./quest_g1";
import { MOEWENBUCHT } from "./quest_g_orte";
import { MAREN, WIEBKE_HERING, TEMPEL_PLATZ, KESSEL, RAEUCHER, KAI_FANG, tschuess } from "./quest_kielmund";

export const G4 = "kueste_netze_fuer_die_moewenbucht";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
/** der Suppen-Teil beginnt, sobald Bente die Räucherheringe hat */
const SUPPE: Bed = { ...LAEUFT, erledigt: ["heringe_geben"] };
const NACH_BENTE = ["heringe_geben"];
const SUPPE_HILFE = ["Mühlbarsche von Anke Hering am Fischmarkt, drei Heringe vom Kai, ein Korb von Bente in der Möwenbucht.",
  "Zwei Fischsuppen am Kessel, fünf Räucherheringe in der Räucherhütte am Hafen. Dann auf die Tische vor dem Tempel."];

export const QUEST_G4: QuestDef = {
  id: G4, titel: "Netze für die Möwenbucht", ort: "Möwenbucht · Kielmund · Fischmarkt · Tempel", start: "Sprich mit der Fischerin Bente Möller am Steg der Möwenbucht.",
  logNeu: "Am Steg der Möwenbucht sitzt eine Fischerin zwischen zerrissenen Netzen und flucht leise.",
  logAngeboten: "Bente Möller in der Möwenbucht braucht ein neues Netz.",
  logAbgabe: "Die Speisung ist bereitet. Sag Schwester Maren am Tempel der Altstadt Bescheid.",
  logFertig: "Die Möwenbucht fischt wieder, und in der Räucherhütte kannst du selbst Fisch räuchern. Am Festtag war jede Bank vor dem Tempel besetzt – Schwester Maren hat für dich eine Kerze angezündet.",
  geber: "bente", abgabe: "maren",
  figuren: [{ id: "bente", name: "Bente Möller", modell: "npcfrau3d", x: MOEWENBUCHT.fischerin[0], y: MOEWENBUCHT.fischerin[1], blick: [0, 1] }, MAREN, WIEBKE_HERING],
  voraussetzungen: [
    { text: "„Die Südstraße“ abgeschlossen", wenn: { quest: { id: G1, phase: ["fertig"] } } },
    { text: "Schneiderei 20", wenn: { skill: { k: "schneiderei", min: 20 } } },
    { text: "Fischen 20", wenn: { skill: { k: "fischen", min: 20 } } },
    { text: "Kochen 25", wenn: { skill: { k: "kochen", min: 25 } } },
  ],
  schritte: [
    /* die alten G4-Schritte (vorn) */
    { id: "netz", text: "Ein Fischernetz knüpfen", ereignis: { art: "herstellen", rezept: "fischernetz" }, wo: "werkbank",
      log: "Knüpf an einer Werkbank aus vier Garn ein Fischernetz (Schneiderei 20)." },
    { id: "netz_geben", text: "Bente das Netz bringen", ereignis: { art: "antwort" }, nach: ["netz"], bei: "bente",
      log: "Bring Bente Möller das neue Netz." },
    { id: "heringe", text: "Fünf Heringe fangen", ereignis: { art: "sammeln", ziel: "hering" }, anzahl: 5, nach: ["netz_geben"], wo: MOEWENBUCHT.steg,
      log: "Fang am Steg der Möwenbucht fünf Heringe ({n:heringe})." },
    { id: "raeuchern", text: "Drei Heringe räuchern", ereignis: { art: "herstellen", rezept: "raeucherhering" }, anzahl: 3, nach: ["heringe"], wo: MOEWENBUCHT.raeucherhuette,
      log: "Räucher in der Räucherhütte drei Heringe ({n:raeuchern}). Räuchern braucht Zeit." },
    /* früher die Abgabe von G4 */
    { id: "heringe_geben", text: "Bente die Räucherheringe bringen", ereignis: { art: "antwort" }, nach: ["raeuchern"], bei: "bente", wo: "bente",
      log: "Bring Bente Möller drei Räucherheringe." },
    /* früher „Suppe für die Altstadt“ – hinten angehängt, IDs wie dort (zwei umbenannt) */
    { id: "fischmarkt", text: "Auf dem Fischmarkt um übrige Fische bitten", ereignis: { art: "antwort" }, nach: NACH_BENTE, bei: "wiebke_hering",
      log: "Schwester Maren am Tempel von Kielmund will am Festtag die Armen speisen. Frag Anke Hering am Fischmarkt, ob sie übrige Fische hat." },
    { id: "kai_heringe", text: "Drei Heringe am Kai fangen", ereignis: { art: "sammeln", ziel: "hering" }, anzahl: 3, nach: NACH_BENTE, wo: KAI_FANG,
      log: "Fang drei Heringe am Kai von Kielmund für die Speisung ({n:kai_heringe})." },
    { id: "bente", text: "Bente Möller Garn für einen Korb Heringe bringen", ereignis: { art: "antwort" }, nach: NACH_BENTE, bei: "bente",
      log: "Bente hat für Maren immer einen Korb Heringe – wenn man ihr vier Garn für die Netze bringt." },
    { id: "suppe", text: "Zwei Fischsuppen am Kessel kochen", ereignis: { art: "herstellen", rezept: "fischsuppe" }, anzahl: 2, nach: ["fischmarkt"], wo: KESSEL,
      log: "Koch aus den Mühlbarschen vom Fischmarkt am Kessel im Fischerquartier zwei Fischsuppen ({n:suppe})." },
    { id: "suppe_raeuchern", text: "Fünf Räucherheringe in der Räucherhütte am Hafen räuchern", ereignis: { art: "herstellen", rezept: "raeucherhering" }, anzahl: 5, nach: ["kai_heringe", "bente"], wo: RAEUCHER,
      log: "Räucher die Heringe in der Räucherhütte am Hafen von Kielmund – fünf Stück ({n:suppe_raeuchern})." },
    { id: "speisung", text: "Die Speisung vor dem Tempel bereiten", ereignis: { art: "objekt", id: "ks_speisung" }, nach: ["suppe", "suppe_raeuchern"], wo: TEMPEL_PLATZ,
      log: "Stell die Suppe und die Räucherheringe auf die Tische vor dem Tempel." },
  ],
  objekte: [
    { id: "ks_speisung", name: "Tische vor dem Tempel", x: TEMPEL_PLATZ[0], y: TEMPEL_PLATZ[1], modell: "stelle", tat: "benutzen", tatText: "Die Speisung bereiten", weit: 3,
      braucht: { wenn: { anzahl: { g: "fischsuppe", min: 2 } }, text: "Dafür brauchst du zwei Fischsuppen und fünf Räucherheringe." },
      nehmen: [{ g: "fischsuppe", n: 2 }, { g: "raeucherhering", n: 5 }],
      text: "Du stellst die Töpfe auf die Tische. Es dauert keine Minute, bis die ersten kommen – Kinder zuerst, dann die Alten, dann ein Matrose, der so tut, als wäre er nur zufällig da.",
      schon: "Die Tische sind gedeckt.", sonst: [{ wenn: NEU, text: "Leere Tische vor dem Tempel." }, { wenn: FERTIG, text: "Die Tische sind abgeräumt. Es riecht noch nach Rauch und Suppe." },
        { wenn: { offen: ["heringe_geben"] }, text: "Leere Tische vor dem Tempel." }] },
  ],
  /* Bente: Fischerin, laut, lacht über alles, am meisten über sich. Maren: Priesterin, warm, ruhig, zählt die, die nicht heimkamen. Anke Hering: Fischfrau, laut, großzügig. */
  dialoge: {
    bente: {
      reden: [
        { wenn: { ...NEU, voraussetzungen: true }, zeilen: ["Sturm. Drei Nächte. Und jetzt schau dir das an. Mehr Loch als Netz.", "Kannst du knüpfen? Dann kannst du mir helfen."], antworten: ["annehmen", "spaeter"] },
        { wenn: NEU, zeilen: ["Fisch? Morgen. Vielleicht."], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Die Hütte raucht, die Netze halten. Und du? Willst du räuchern? Die Hütte steht offen."], antworten: ["tschuess"] },
        { wenn: { ...SUPPE, offen: ["bente"], anzahl: { g: "garn", min: 4 } }, zeilen: ["Du kommst von Maren? Mit Garn in der Tasche? Das riech ich."], antworten: ["garn_geben", "tschuess"] },
        { wenn: { ...SUPPE, offen: ["bente"] }, zeilen: ["Für Maren hab ich immer einen Korb. Bring mir vier Garn – meine alten Netze haben auch Löcher."], antworten: ["tschuess"] },
        { wenn: SUPPE, zeilen: ["Grüß Maren. Und sag ihr, die Heringe sind von gestern Nacht."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["raeuchern"], anzahl: { g: "raeucherhering", min: 3 } }, zeilen: ["Riecht man bis Kielmund! Her damit."], antworten: ["abgeben"] },
        { wenn: { ...LAEUFT, erledigt: ["raeuchern"] }, zeilen: ["Geräuchert hast du? Und gegessen auch, wie's riecht. Räucher noch drei."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["heringe"] }, zeilen: ["Fünf! Und jetzt in die Hütte. Nicht zu heiß, sonst wird's Kohle."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["netz_geben"] }, zeilen: ["Das Netz hält. Jetzt fischen – am Steg, da beißen die Heringe."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["netz"], hat: "fischernetz" }, zeilen: ["Ist das …? Ein Netz! Gib her!"], antworten: ["netz_geben", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["netz"] }, zeilen: ["Du hast ein Netz geknüpft, sagst du? Dann bring es her. Ohne Netz kein Fisch."], antworten: ["tschuess"] },
        { zeilen: ["Vier Garn, eine Werkbank, ruhige Finger. Hier an der Küste hat keiner eine – geh nach Weidenhain, in den Osthof oder nach Rabenmoor."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "annehmen", text: "Ich knüpfe dir ein Netz. (Quest annehmen)", folge: [{ f: { start: true, zeilen: ["Vier Garn. Eine Werkbank – die nächsten stehen in Rabenmoor und im Osthof. Und dann zeig ich dir, wie man Heringe räuchert. Das kann hier jeder, aber keiner wie ich."] } }] },
        { id: "spaeter", text: "Jetzt nicht.", folge: [{ f: { anbieten: true, zeilen: ["Dann flick ich weiter. Mit den Zähnen."] } }] },
        { id: "netz_geben", text: "Das Netz übergeben.", wenn: { hat: "fischernetz" }, folge: [{ f: { erledige: ["netz_geben"], nehmen: [{ g: "fischernetz" }], zeilen: ["Bente zieht am Netz, mit aller Kraft. Es hält. Sie lacht laut.", "Jetzt fischen wir. Du auch."] } }] },
        { id: "abgeben", text: "Die Räucherheringe geben.", wenn: { anzahl: { g: "raeucherhering", min: 3 } }, folge: [
          /* wer „Suppe für die Altstadt“ schon vor dem Umbau fertig hatte: hier ist alles erledigt */
          { wenn: { erledigt: ["speisung"] }, f: { abschluss: true, nehmen: [{ g: "raeucherhering", n: 3 }],
            zeilen: ["Bente beißt in einen Hering. Kaut. Nickt.", "Fast so gut wie meine. Fast. Die Hütte gehört jetzt auch dir. Und Maren schwärmt noch heute von deiner Suppe."] } },
          { f: { erledige: ["heringe_geben"], nehmen: [{ g: "raeucherhering", n: 3 }],
            zeilen: ["Bente beißt in einen Hering. Kaut. Nickt.", "Fast so gut wie meine. Fast. Die Hütte gehört jetzt auch dir.",
              "Und weil du jetzt räuchern kannst: Schwester Maren am Tempel in Kielmund speist am Festtag die Armen. Dieses Jahr fehlt ihr der Fisch. Geh hin, hilf ihr."] } }] },
        { id: "garn_geben", text: "Vier Garn für deine Netze – Schwester Maren braucht Fisch für die Speisung.", wenn: { anzahl: { g: "garn", min: 4 } }, folge: [{ f: { erledige: ["bente"], nehmen: [{ g: "garn", n: 4 }],
          geben: [{ g: "fisch_hering_roh", name: "Hering" }, { g: "fisch_hering_roh", name: "Hering" }],
          zeilen: ["Bente nimmt das Garn und prüft es zwischen den Fingern. „Taugt.“", "Sie holt einen Korb aus der Räucherhütte. Zwei Heringe, frisch. „Für Maren. Mehr hat die Bucht heute nicht.“"] } }] },
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: ["Mast- und Schotbruch!"] } }] },
      ],
    },
    maren: {
      reden: [
        { wenn: { ...LAEUFT, alle: true }, zeilen: ["Ich habe es gesehen. Jede Bank besetzt."], antworten: ["fertig"] },
        { wenn: SUPPE, zeilen: ["Bente schickt dich? Dann weißt du es schon: Am Festtag speisen wir die, die vom Meer nichts mehr bekommen. Witwen, Kinder, alte Matrosen.",
          "Dieses Jahr war die See geizig. Ich habe Brot, aber keinen Fisch."], antworten: ["hilfe", "tschuess"] },
        { wenn: FERTIG, zeilen: ["Sie fragen nach dir, weißt du. Die Kinder. Ob du nächstes Jahr wiederkommst."], antworten: ["tschuess"] },
        { zeilen: ["Der Tempel ist für alle offen, die vom Meer heimkehren – und für die, die warten."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "hilfe", text: "Was brauchst du für die Speisung?", folge: [{ f: { weiter: true, zeilen: SUPPE_HILFE } }] },
        { id: "fertig", text: "Die Speisung ist bereitet.", folge: [{ f: { abschluss: true, zeilen: ["Schwester Maren nimmt deine Hände. Sie sind kalt vom Kai und riechen nach Rauch.",
          "Heute hat niemand in der Altstadt gehungert. Das ist mehr, als die See uns oft lässt. Danke."] } }] },
        tschuess("Mögen die Wellen dich tragen."),
      ],
    },
    wiebke_hering: {
      reden: [
        { wenn: { ...SUPPE, offen: ["fischmarkt"] }, zeilen: ["Frisch vom Kai! …Ach, für Schwester Maren? Für die Speisung?"], antworten: ["fische_bitten", "tschuess"] },
        { wenn: { ...SUPPE, erledigt: ["fischmarkt"] }, zeilen: ["Mühlbarsche, vom Schilfsee. Die Händler aus dem Süden bringen sie, und keiner kauft sie. Für Suppe sind sie gut."], antworten: ["tschuess"] },
        { zeilen: ["Am Fischmarkt wird geschrien, nicht geflüstert! Was darf's sein?"], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "fische_bitten", text: "Hast du übrige Fische für die Speisung am Tempel?", folge: [{ f: { erledige: ["fischmarkt"],
          geben: [{ g: "fisch_muehlbarsch_roh", name: "Mühlbarsch" }, { g: "fisch_muehlbarsch_roh", name: "Mühlbarsch" }],
          zeilen: ["Anke wischt sich die Hände an der Schürze ab. „Für Maren? Immer.“", "Zwei Mühlbarsche, vom Schilfsee. Nicht schön, aber für Suppe gibt's nichts Besseres. Und sag ihr, die nächsten gehen auch auf mich."] } }] },
        tschuess("Komm morgen wieder, dann ist's frischer."),
      ],
    },
  },
  sperren: { herstellen: { fischernetz: [{ wenn: { phase: ["neu", "fertig"] }, text: "Ein Fischernetz knüpfst du für Bente in der Möwenbucht." }, { wenn: { erledigt: ["netz_geben"] }, text: "Bente hat ihr Netz schon." }] } },
  schalter: { raeucherhuette_frei: [LAEUFT, FERTIG] },
  glueckwunsch: "Neue Netze, es riecht nach Rauch, und heute hat in der Altstadt niemand gehungert. Mögen die Wellen dich immer heimtragen.",
  belohnungText: "Belohnung: Fischen 2.300, Kochen 2.300, Schneiderei 800 XP, 450 Splitter · danach: die Räucherhütte der Möwenbucht",
  belohnung: { berufe: { fischen: 2300, kochen: 2300, schneiderei: 800 }, splitter: 450 },
  punkte: 2,
  /* Questprüfung 09.12. (#307): „kielmund_suppe_fuer_die_altstadt“ ist hier aufgegangen – alte Stände rechnet der Motor beim Login um; „(abgabe)“ = die alte Abgabe von A, gesetzt, wenn A fertig war */
  nimmtAuf: [{ id: "kielmund_suppe_fuer_die_altstadt", punkte: 1, schritte: [{ alt: "fischmarkt", neu: "fischmarkt" }, { alt: "heringe", neu: "kai_heringe", anzahl: 3 }, { alt: "bente", neu: "bente" }, { alt: "suppe", neu: "suppe", anzahl: 2 }, { alt: "raeuchern", neu: "suppe_raeuchern", anzahl: 5 }, { alt: "speisung", neu: "speisung" }] }],
  belohnungAlt: { berufe: { fischen: 1500, kochen: 1500, schneiderei: 800 }, splitter: 250 },
};
