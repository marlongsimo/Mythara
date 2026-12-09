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
import type { QuestDef, Bed } from "./questbau";
import { E2 } from "./quest_e2";
import { BURG, GRAEBER, GRAB, GRENZPOSTEN } from "./quest_e_orte";

export const E4 = "grauwacht_grab_des_hauptmanns";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
const HILFE_TJARK = ["Der Grenzposten liegt westlich, am Rand der Heide. Sieh dir das Lager an, bevor du hineingehst. Zähl sie.",
  "Tjark Sölde führt sie. Er war mein Feldwebel. Ein guter, bis er es nicht mehr war.", "Rede mit ihm. Oder nicht. Aber bring mir eine Antwort."];
const HILFE = ["Das größte Hügelgrab, mitten im Menhirkreis. Die Wiedergänger kommen von dort. Steig hinab.",
  "Unten wachen Steinfiguren der Wacht. Sie schlagen rundum – geh aus dem Kreis, wenn er leuchtet.",
  "Hinter ihnen liegt sein Siegel. Brich es, und er steht auf. Dann gib ihm, was er will: Ruhe."];

export const QUEST_E4: QuestDef = {
  id: E4, titel: "Das Grab des Grauen Hauptmanns", ort: "Grauwacht · Grenzposten · Hügelgräber", start: "Sprich mit Burgvogt Wigand Fels in der Burg von Grauwacht.",
  logNeu: "In der Burg von Grauwacht hält ein einzelner Wachtmann die Stellung: Burgvogt Wigand Fels. Er sieht nach Westen, zum alten Grenzposten.",
  logAngeboten: "Burgvogt Wigand Fels in Grauwacht wartet, ob du zum Grenzposten gehst.",
  logAbgabe: "Der Graue Hauptmann ruht. Bring seine Klinge zu Burgvogt Wigand Fels.",
  logFertig: "Der Graue Hauptmann ruht, und seine Klinge wacht weiter – in deiner Hand. Grauwacht ist wieder eine Stadt. Im Osten führt eine gesperrte Brücke zur Furt – und weiter in die Hochlande.",
  geber: "wigand",
  figuren: [
    { id: "wigand", name: "Wigand Fels", modell: "stadtwache3d", x: BURG.wigand[0], y: BURG.wigand[1], blick: [0, 1], ausbau: "abtei" },
    { id: "tjark", name: "Tjark Sölde", modell: "npcmann3d", x: GRENZPOSTEN.tjark[0], y: GRENZPOSTEN.tjark[1], blick: [1, 0] },
  ],
  voraussetzungen: [
    { text: "„Die Glocke“ abgeschlossen", wenn: { quest: { id: E2, phase: ["fertig"] } } },
    { text: "Heldenlevel 42", wenn: { heldenlevel: 42 } },
  ],
  schritte: [
    /* Teil 2: Das Grab (die alten Schritte von E4, Reihenfolge und Kennungen unverändert – die Umrechnung alter Stände geht nach Position) */
    { id: "abstieg", text: "In das größte Hügelgrab hinabsteigen", ereignis: { art: "betreten", region: "hauptmann_grab" }, nach: ["bericht"], wo: GRAEBER.hauptmann_eingang,
      log: "Steig in das größte Hügelgrab im Menhirkreis hinab. (Heldenlevel 48 empfohlen.)" },
    { id: "waechter", text: "Zwei Grabwächter besiegen", ereignis: { art: "erlegen", typ: "grabwaechter" }, anzahl: 2, nach: ["abstieg"], wo: GRAB.waechter,
      log: "In der Grabkammer stehen zwei Grabwächter. Besieg sie ({n:waechter}). Geh aus dem Kreis, wenn er leuchtet." },
    { id: "siegel", text: "Das Siegel des Hauptmanns brechen", ereignis: { art: "objekt", id: "e4_siegel" }, nach: ["waechter"], wo: GRAB.siegel,
      log: "Brich das Siegel auf dem Sarkophag des Hauptmanns." },
    { id: "hauptmann", text: "Den Grauen Hauptmann besiegen", ereignis: { art: "erlegen", typ: "grauer_hauptmann" }, nach: ["siegel"], wo: GRAB.kampf,
      log: "Hinter dem Gruft-Tor steht der Graue Hauptmann auf. Er ruft Wiedergänger, und hinter den sechs Grabsteinen bist du vor seinem Sturm sicher." },
    { id: "klinge", text: "Die Klinge des Hauptmanns an dich nehmen", ereignis: { art: "objekt", id: "e4_klinge" }, nach: ["hauptmann"], wo: GRAB.kampf,
      log: "Nimm die Klinge des Grauen Hauptmanns an dich." },
    /* Teil 1: Fahnenflucht (früher grauwacht_fahnenflucht) – angehängt, kommt in der Geschichte aber zuerst (nach) */
    { id: "lager", text: "Das Lager am Grenzposten auskundschaften", ereignis: { art: "objekt", id: "e3_lager" }, wo: GRENZPOSTEN.lager,
      log: "Kundschafte das Lager der Deserteure am alten Grenzposten aus, westlich der Heide." },
    { id: "tjark", text: "Tjark Sölde stellen", ereignis: { art: "erlegen", typ: "tjark" }, nach: ["lager"], bei: "tjark", wo: GRENZPOSTEN.tjark,
      log: "Stell Tjark Sölde, den Anführer der Deserteure. Überrede ihn, zurückzukehren – oder besieg ihn." },
    { id: "bericht", text: "Burgvogt Wigand Bericht erstatten", ereignis: { art: "antwort" }, nach: ["tjark"], bei: "wigand", wo: "wigand",
      log: "Tjark Sölde hat seine Antwort gegeben. Bring sie Burgvogt Wigand Fels in die Burg." },
  ],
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
  dialoge: {
    /* Wigand: Burgvogt, schwerfällig, pflichtbewusst bis zur Sturheit, kennt jeden Deserteur beim Namen. Tjark: Feldwebel, müde, zynisch, aber nicht ohne Ehre. */
    wigand: {
      reden: [
        { wenn: { ...NEU, voraussetzungen: true }, zeilen: ["Die Glocke läutet. Die Abtei lebt. Und meine Burg ist leer.",
          "Am Grenzposten im Westen hausen Deserteure. Wachtleute. Meine Wachtleute. Sie sind fortgelaufen, als die Glocke sprang und keiner mehr Befehle gab."], antworten: ["annehmen", "spaeter"] },
        { wenn: NEU, zeilen: ["Burgvogt Wigand Fels. Einziger Wachtmann von Grauwacht. Was willst du?"], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Trägst du sie gut? Seine Klinge? Er hätte nichts anderes gewollt."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, alle: true, hat: "klinge_hauptmann" }, zeilen: ["Du bist zurück. Und du trägst … ist das seine Klinge?"], antworten: ["klinge_geben"] },
        { wenn: { ...LAEUFT, alle: true }, zeilen: ["Er ruht, sagst du. Und seine Klinge? Die gehört in die Burg."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["waechter"] }, zeilen: ["Die Wächter sind gefallen? Dann bist du weiter als ich je war."], antworten: ["hilfe_grab", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["bericht"] }, zeilen: ["Das größte Hügelgrab, mitten im Menhirkreis. Geh hinunter."], antworten: ["hilfe_grab", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["tjark"], hat: "tjarks_eid" }, zeilen: ["Du kommst allein zurück. Aber du lächelst. Was hast du da?"], antworten: ["eid_zeigen"] },
        { wenn: { ...LAEUFT, erledigt: ["tjark"] }, zeilen: ["Tjark ist gefallen? …Dann hat er es so gewollt.", "Ich hätte ihn gern noch einmal gesehen."], antworten: ["bericht"] },
        { wenn: { ...LAEUFT, erledigt: ["lager"] }, zeilen: ["Zwölf Zelte, in Reihen? Dann sind sie noch Soldaten. Sie wissen es nur nicht mehr."], antworten: ["hilfe", "tschuess"] },
        { zeilen: ["Der Grenzposten, im Westen. Sieh hin, bevor du handelst."], antworten: ["hilfe", "tschuess"] },
      ],
      optionen: [
        { id: "annehmen", text: "Ich rede mit den Deserteuren. (Quest annehmen)", folge: [{ f: { start: true, zeilen: ["Reden. Oder kämpfen. Ich hab beides versucht, allein. Beides ging schief.",
          "Ihr Anführer heißt Tjark Sölde. Mein Feldwebel. Bring mir eine Antwort – so oder so."] } }] },
        { id: "spaeter", text: "Jetzt nicht.", folge: [{ f: { anbieten: true, zeilen: ["Die Burg wartet. Sie kann das gut."] } }] },
        { id: "hilfe", text: "Wie war das noch?", folge: [{ f: { weiter: true, zeilen: HILFE_TJARK } }] },
        { id: "hilfe_grab", text: "Wie war das noch?", folge: [{ f: { weiter: true, zeilen: HILFE } }] },
        { id: "eid_zeigen", text: "Tjarks Eid übergeben.", wenn: { hat: "tjarks_eid" }, folge: [{ f: { erledige: ["bericht"], nehmen: [{ g: "tjarks_eid" }],
          zeilen: ["Wigand liest. Seine Hand zittert, ganz wenig.", "Er kommt zurück. Sie kommen alle zurück. Zwölf Wachtleute.", "Ich lass die Tore ölen. Und die Bank aufschließen. Grauwacht hat wieder eine Besatzung.",
            "Aber nachts wandern die Wiedergänger noch immer über die Weiten, und ich weiß, warum. Der letzte Hauptmann von Grauwacht liegt im größten Hügelgrab.",
            "Er hat geschworen, die Weiten zu halten, bis die Wacht zurückkehrt. Er hält sie noch. Mit den Toten. Bring ihm Ruhe – und mir seine Klinge."] } }] },
        { id: "bericht", text: "Bericht erstatten.", folge: [{ f: { erledige: ["bericht"], zeilen: ["Wigand nickt lange. Dann nimmt er den Helm ab.",
          "Ohne Tjark laufen die anderen nach Hause, in alle Richtungen. Ein paar kommen vielleicht her. Wir nehmen, wen wir kriegen.", "Die Bank schließt auf. Der Waffenladen auch. Grauwacht lebt – leiser als ich wollte.",
          "Und nachts wandern die Wiedergänger noch immer. Der letzte Hauptmann von Grauwacht liegt im größten Hügelgrab und hält die Weiten – mit den Toten.",
          "Steig hinab. Bring ihm Ruhe – und mir seine Klinge. Ich will sie sehen, ein letztes Mal."] } }] },
        { id: "klinge_geben", text: "Die Klinge übergeben.", wenn: { hat: "klinge_hauptmann" }, folge: [{ f: { abschluss: true, nehmen: [{ g: "klinge_hauptmann" }],
          zeilen: ["Wigand nimmt die Klinge mit beiden Händen und kniet. Mitten im Hof.", "Grauwacht ist wieder eine Stadt. Und jetzt schlafen auch ihre Toten.",
            "Er lässt sie über Nacht in die Schmiede tragen. Am Morgen liegt sie vor dir, geschärft, die Scheide neu bezogen.",
            "Über einem Tor hängt sie nicht. Sie hat lange genug gewartet. Nimm sie – sie soll wieder wachen.", "Im Osten ist eine Brücke, zur Furt. Gesperrt, seit … seit immer. Irgendwann gehen wir da hinüber."] } }] },
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: ["Für die Wacht."] } }] },
      ],
    },
    tjark: {
      reden: [
        { wenn: { ...LAEUFT, erledigt: ["lager"], offen: ["tjark"] }, zeilen: ["Wigand schickt dich? Natürlich. Der alte Bock schickt immer andere.",
          "Sag, was du sagen willst. Und dann geh, oder zieh."], antworten: ["raban", "glocke", "kampf"] },
        { wenn: { erledigt: ["tjark"] }, zeilen: ["Ich hab's versprochen. Ich halt's. Sag Wigand, wir kommen."], antworten: ["tschuess"] },
        { zeilen: ["Halt. Hier ist das Lager der Freien. Wer hier rein will, braucht einen Grund."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "raban", text: "Kennst du Raban? Die Wache an der Straßensperre vor Weidenhain.", folge: [{ f: { weiter: true, zeilen: ["Tjark sieht dich lange an.",
          "Raban. Mein Vetter. Er hat damals gesagt: „Bleib, die Wacht kommt zurück.“ Ich bin gegangen. Er ist geblieben. Steht er immer noch an der Sperre?", "…Natürlich steht er noch da. Der Dummkopf."] } }] },
        { id: "glocke", text: "Die Glocke läutet wieder. Die Wacht ruft.", folge: [{ f: { erledige: ["tjark"], geben: [{ g: "tjarks_eid", name: "Tjarks Eid" }],
          zeilen: ["Tjark schweigt. Hinter ihm sind die Gespräche am Feuer verstummt.", "Wir haben sie gehört. Gestern. Zur vollen Stunde. Bolko hat geheult wie ein Kind.",
            "…Gut. Hier. Mein Eid, aufgeschrieben, mit meinem Namen. Bring ihn Wigand. Wenn er uns noch will."] } }] },
        { id: "kampf", text: "Ihr seid Fahnenflüchtige. Ergib dich.", folge: [{ f: { angriff: "tjark", zeilen: ["Ergeben? Wem? Einer Glocke?", "Zieh."] } }] },
        { id: "tschuess", text: "Gehen.", folge: [{ f: { zeilen: ["Geh mit Gott. Oder ohne."] } }] },
      ],
    },
  },
  /* Die Klinge liegt nach dem Kampf in der Gruft (Questobjekt e4_klinge) – keine Beute-Tabelle nötig */
  /* Boss-Regel (#116): in der Quest allein und schwächer, danach die stärkere Fassung öffentlich oder als eigene Instanz */
  schalter: { grauwacht_burg: { erledigt: ["bericht"] }, hauptmann_gruft: { ...LAEUFT, erledigt: ["bericht"] }, hauptmann_danach: FERTIG },
  glueckwunsch: "Er ruht. Trag seine Klinge gut. Er hätte nichts anderes gewollt.",
  belohnungText: "Belohnung: die Klinge des Grauen Hauptmanns (seltenes Langschwert), Stärke 2.000, Geschick 600, Defense 1.000, LP 500 XP, 1.000 Splitter · unterwegs: die Burg von Grauwacht ist besetzt, Bank und Waffenladen",
  belohnung: { xp: { staerke: 2000, geschick: 600, defense: 1000, lp: 500 }, splitter: 1000, gegenstaende: [{ g: "klinge_hauptmann" }] },
  punkte: 5,
  /* Questprüfung 09.12. (#307): „grauwacht_fahnenflucht“ ist hier aufgegangen – alte Stände rechnet der Motor beim Login um; „(abgabe)“ = die alte Abgabe von A, gesetzt, wenn A fertig war */
  nimmtAuf: [{ id: "grauwacht_fahnenflucht", punkte: 2, schritte: [{ alt: "lager", neu: "lager" }, { alt: "tjark", neu: "tjark" }, { alt: "(abgabe)", neu: "bericht" }] }],
  belohnungAlt: { xp: { staerke: 1000, defense: 1000, lp: 500 }, splitter: 600, gegenstaende: [{ g: "klinge_hauptmann" }] },
};
