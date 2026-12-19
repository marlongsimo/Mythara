/*
 * Riftmere – Block I (Phase 12, die Ockerlande), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-12.md, Kurzfassung der Rolle Quests – vom Nutzer freigegeben (27.11.; statt eines Eimers ein Krug, Boss die Ockermutter).
 * Stellen aus Welts Bau (#172, 9187427c: welt/ockerlande_orte.json, welt/festland/plan_ockerlande.json): Rotlehm am Ockerstrom (Karawanenhof 6800 | 7315, Lehmfeste 6890 | 7315),
 * Brunnenkreis (7070 | 7186), Dornhag hinter der Dornenhecke (7291 | 7405), Tafelrast am Roten Tisch (7491 | 7519) mit Steinbruch, Höhle im Roten Tisch (Unterwelt ockerhoehle, ab 11936 | 9600).
 *  I1 „Die Karawanenstraße“ (nach F1): Amir Weit in Sandquell vermisst eine Karawane · QUER Selma Dornfeld in Glutbrunn · Brunnenwächter am Brunnenkreis · zwei Rastfeuer · drei Ockerhyänen am Wagen · Karawanenmeisterin in Rotlehm.
 *  I2 „Wasser für Dornhag“ (nach I1): Hirtin Malika · QUER Ayla Dünenruh, Quellwächterin in Sandquell · drei Lehmklumpen aus dem Brunnen (Bergbau) · Krug füllen, Tränke · vier Ziegen vom Akazienhain zurück.
 *  I3 „Der Tafelberg“ (nach I1): Steinbrecherin Rahel · Lore aufs Gleis (Handwerk) · zwei Sterneisen im Steinbruch · Inschrift in der Höhle · QUER Hasim Tal (F3) liest sie: „die Mutter unter der Kanzel“.
 *  I4 „Die Ockermutter“ (Boss, nach I2 und I3): Entwurf, bis es die Ockermutter (Systeme/Figuren) und ihren Bau als Instanz (Welt) gibt.
 * Namen (Vorschlag Quests): Karawanenmeisterin Nadira Sandweg, Brunnenwächter Tarik, Hirtin Malika Dorn, Steinbrecherin Rahel Keil, Hauptfrau Imara Lehm.
 * Keine neuen Gegenstände (Krug, Wasserkrug, Sterneisenerz gibt es). Das Wegstein-Ziel Rotlehm (Systeme) nennen die Texte erst, wenn es das gibt.
 */
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed, QuestFigur, Voraussetzung, Option, Rede } from "./questbau";

type Feld = [number, number];
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
const tschuess = (zeile: string): Option => ({ id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: [zeile] } }] });

export const I1 = "ockerlande_die_karawanenstrasse", I2 = "ockerlande_wasser_fuer_dornhag", I3 = "ockerlande_der_tafelberg", I4 = "ockerlande_die_ockermutter";
const F1 = "glutsande_ende_des_grases", F3 = "glutsande_versandeter_tempel";
const nach = (id: string, text: string): Voraussetzung => ({ text: `„${text}“ abgeschlossen`, wenn: { quest: { id, phase: ["fertig"] } } });

/* ───── Stellen ───── */
export const OCKER = {
  rastfeuer: [[7067.5, 7094.5], [6963.5, 7259.5]] as Feld[],
  wagen: [6966.5, 7232.5] as Feld, hyaenen: [6972, 7226] as Feld,
  brunnen: [7294.5, 7400.5] as Feld, lehm: [[7293.5, 7399.5], [7295.5, 7399.5], [7294.5, 7401.5]] as Feld[], traenke: [7310.5, 7403.5] as Feld, gatter: [7312.5, 7404.5] as Feld,
  ziegen: [[7344.5, 7456.5], [7356.5, 7462.5], [7349.5, 7468.5], [7360.5, 7452.5]] as Feld[],                     /* Akazienhain südöstlich von Dornhag */
  im_gehege: [[7318.5, 7398.5], [7321.5, 7402.5], [7318.5, 7406.5], [7322.5, 7410.5]] as Feld[],
  lore: [7513.5, 7563.5] as Feld, steinbruch: [7516.5, 7516.5] as Feld, hoehle_eingang: [7552, 7587.7] as Feld, inschrift: [11952.5, 9609.5] as Feld,
};

/* ───── Figuren ───── */
const RUBEN: QuestFigur = { id: "ruben", name: "Amir Weit", modell: "npc.karawane", x: 7370, y: 6759.6, blick: [0, -1] };          /* troedler_sandquell (Karawanenlager) */
const AYLA: QuestFigur = { id: "ayla", name: "Ayla Dünenruh", modell: "npc.glutbrunn_frau", x: 7386, y: 6745, blick: [0, 1] };       /* sandquell_quelle */
const SELMA: QuestFigur = { id: "selma", name: "Selma Dornfeld", modell: "npcfrau3d", x: 7142, y: 6970, blick: [0, 1] };            /* F1 */
const HASIM: QuestFigur = { id: "hasim", name: "Hasim Tal", modell: "npcmann3d", x: 7114.5, y: 6698, blick: [0, -1] };            /* F3 */
const NADIRA: QuestFigur = { id: "nadira", name: "Karawanenmeisterin Nadira Sandweg", modell: "npc.karawane", x: 6796, y: 7309, blick: [0, 1] };
const TARIK: QuestFigur = { id: "tarik", name: "Brunnenwächter Tarik", modell: "npc.glutbrunn_mann", x: 7072, y: 7185.5, blick: [0, 1] };
const MALIKA: QuestFigur = { id: "malika", name: "Hirtin Malika Dorn", modell: "npc.glutbrunn_frau", x: 7288, y: 7408.5, blick: [0, 1] };
const RAHEL: QuestFigur = { id: "rahel", name: "Steinbrecherin Rahel Keil", modell: "npc.bergfrau", x: 7490, y: 7520.5, blick: [0, 1] };
const IMARA: QuestFigur = { id: "imara", name: "Hauptfrau Imara Lehm", modell: "stadtwache3d", x: 6888.5, y: 7306.5, blick: [0, 1] };

/* ══════════════ I1 „Die Karawanenstraße“ ══════════════ */
const RAST = ["rast_1", "rast_2"];
const quest_i1Daten = questInhalt(I1);
export const QUEST_I1: QuestDef = {
  id: I1, ...quest_i1Daten.buch,
  geber: "ruben", abgabe: "nadira",
  figuren: [RUBEN, SELMA, TARIK, NADIRA],
  voraussetzungen: [nach(F1, "Ende des Grases"), { text: "Heldenlevel 45", wenn: { heldenlevel: 45 } }],
  schritte: [
    { id: "selma", ...quest_i1Daten.schritte["selma"], ereignis: { art: "antwort" }, bei: "selma" },
    { id: "tarik", ...quest_i1Daten.schritte["tarik"], ereignis: { art: "antwort" }, nach: ["selma"], bei: "tarik" },
    ...RAST.map((id, i) => ({ id, ...quest_i1Daten.schritte[id], ereignis: { art: "objekt" as const, id: "i1_" + id }, nach: ["tarik"], gruppe: "rast", wo: OCKER.rastfeuer[i] })),
    { id: "hyaenen", ...quest_i1Daten.schritte["hyaenen"], ereignis: { art: "erlegen", typ: "ockerhyaene" }, anzahl: 3, nach: RAST, wo: OCKER.hyaenen },
    { id: "wagen", ...quest_i1Daten.schritte["wagen"], ereignis: { art: "objekt", id: "i1_wagen" }, nach: ["hyaenen"], wo: OCKER.wagen },
  ],
  objekte: [
    ...RAST.map((id, i) => ({ id: "i1_" + id, name: "Rastfeuer", x: OCKER.rastfeuer[i][0], y: OCKER.rastfeuer[i][1], modell: "stelle", tat: "untersuchen" as const, tatText: "Das Rastfeuer untersuchen", weit: 2.5,
      text: ["Die Asche ist kalt, aber nicht alt. Kamelspuren, ein verlorener Glockenriemen mit Amirs Zeichen. Sie waren hier.",
        "Hier ist hastig aufgebrochen worden: ein umgestürzter Topf, Dattelkerne im Sand. Und Pfotenabdrücke, so groß wie eine Hand."][i] + " ({n:rast})",
      schon: "Dieses Rastfeuer hast du gesehen.", sonst: [{ wenn: NEU, text: "Ein alter Rastplatz. Asche und Dattelkerne." }, { wenn: FERTIG, text: "Ein alter Rastplatz." }] })),
    { id: "i1_wagen", name: "Zerbrochener Wagen", x: OCKER.wagen[0], y: OCKER.wagen[1], modell: "stelle", tat: "untersuchen", tatText: "Den Wagen untersuchen", weit: 3,
      text: "Ein Rad gebrochen, die Plane zerrissen. Die Ladung ist fort, aber keine Spur von Blut. Im Sand: Kamelspuren nach Süden, nach Rotlehm. Sie sind weitergezogen – ohne den Wagen.",
      schon: "Den Wagen hast du untersucht.", sonst: [{ wenn: NEU, text: "Ein zerbrochener Wagen im Lehm." }, { wenn: FERTIG, text: "Der Wagen ist ausgeschlachtet." }, { wenn: { offen: ["hyaenen"] }, text: "Die Hyänen lassen dich nicht an den Wagen heran." }] },
  ],
  /* Amir: Karawanenmeister, rechnet in Kamelen, sorgt sich um seine Leute. Selma: wie in F1, nüchtern. Tarik: Brunnenwächter, wortkarg. Nadira: Karawanenmeisterin in Rotlehm, stolz, herzlich. */
  dialoge: {
    ruben: {
      reden: [
        { wenn: { ...NEU, voraussetzungen: true }, zeilen: ["Zwölf Kamele, sechs Treiber, Salz und Glas für Rotlehm. Vor drei Wochen los. Sie sollten längst zurück sein.",
          "Ich kann das Lager nicht verlassen. Aber du kannst die Straße hinunter."], antworten: ["annehmen", "spaeter"] },
        { wenn: NEU, zeilen: ["Alles, was sich auf ein Tier packen lässt, nehme ich. Zum halben Preis – die Reise ist lang."], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Sie sind angekommen! Ohne Wagen, aber angekommen. Nadira hat mir einen Boten geschickt. Danke."], antworten: ["tschuess"] },
        { zeilen: ["Erst Selma in Glutbrunn, dann der Brunnenkreis, dann die Straße nach Süden. Rotlehm liegt am Strom."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "annehmen", text: "Ich suche die Karawane. (Quest annehmen)", folge: [{ f: { start: true, zeilen: ["Gut. Frag zuerst Selma Dornfeld in Glutbrunn – sie hat sie zuletzt gesehen.",
          "Dann geht's über den Brunnenkreis nach Süden, die Karawanenstraße entlang bis nach Rotlehm. Dort wartet Nadira Sandweg auf meine Leute."] } }] },
        { id: "spaeter", text: "Jetzt nicht.", folge: [{ f: { anbieten: true, zeilen: ["Die Dünen warten. Meine Leute hoffentlich auch."] } }] },
        tschuess("Möge der Wind dir den Rücken kühlen."),
      ],
    },
    selma: {
      reden: [
        { wenn: { ...LAEUFT, offen: ["selma"] }, zeilen: ["Amirs Karawane? Die war hier, vor drei Wochen. Hat Wasser gefasst und ist weiter."], antworten: ["route_fragen", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["selma"] }, zeilen: ["Brunnenkreis, dann die Straße hinab. Pass auf die Hyänen auf."], antworten: ["tschuess"] },
        { zeilen: ["Glutbrunn hält. Mehr kann man von einem Brunnen nicht verlangen."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "route_fragen", text: "Welchen Weg wollten sie nehmen?", folge: [{ f: { erledige: ["selma"], zeilen: ["Den alten. Über den Brunnenkreis und dann die Karawanenstraße nach Süden, in die Ockerlande.",
          "Der Treiber hat gesagt, unterwegs seien Hyänen. Viele. Die rote Erde da unten ist kein Ort für einen zerbrochenen Wagen."] } }] },
        tschuess("Geh mit Wasser."),
      ],
    },
    tarik: {
      reden: [
        { wenn: { ...LAEUFT, erledigt: ["selma"], offen: ["tarik"] }, zeilen: ["Wasser kostet nichts. Fragen schon."], antworten: ["karawane_fragen", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["tarik"] }, zeilen: ["Die Straße nach Süden. An den Rastfeuern sieht man, wer vorbeikam."], antworten: ["tschuess"] },
        { zeilen: ["Brunnenkreis. Ein Wasserloch und ein Kreis aus Zelten. Wer hier trinkt, zieht weiter."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "karawane_fragen", text: "Amirs Karawane aus Sandquell – war sie hier?", folge: [{ f: { erledige: ["tarik"], zeilen: ["Tarik nickt. „Zwölf Kamele. Sie haben getrunken und sind nach Süden. Schnell. Zu schnell.“",
          "„Nachts hörten wir die Hyänen. Die Straße hinunter. Geh den Rastfeuern nach.“"] } }] },
        tschuess("Trink, bevor du gehst."),
      ],
    },
    nadira: {
      reden: [
        { wenn: { ...LAEUFT, alle: true }, zeilen: ["Du kommst von der Straße? Mit Staub bis an die Knie. Was hast du gesehen?"], antworten: ["bericht"] },
        { wenn: LAEUFT, zeilen: ["Eine Karawane aus Sandquell? …Wenn du sie findest, sag es mir zuerst."], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Amirs Leute sind hier. Die Kamele trinken am Strom, die Treiber schlafen. Rotlehm schuldet dir einen Becher."], antworten: ["tschuess"] },
        { zeilen: ["Der Karawanenhof von Rotlehm. Wer hier ankommt, hat die Ockerlande überlebt."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "bericht", text: "Der Wagen liegt zerbrochen an der Straße, aber die Kamelspuren führen hierher.", folge: [{ f: { abschluss: true,
          zeilen: ["Nadira lacht laut auf. „Dann sind es Amirs Leute! Sie kamen vor drei Tagen, halb verdurstet, ohne Wagen. Sie dachten, er würde sie für tot halten.“",
          "„Ich schicke einen Boten nach Sandquell. Und dir, Wanderer, gehört das Gastrecht im Karawanenhof.“"] } }] },
        tschuess("Wasser und Schatten."),
      ],
    },
  },
  punkte: 1,
};

/* ══════════════ I2 „Wasser für Dornhag“ ══════════════ */
const LEHM = ["lehm_1", "lehm_2", "lehm_3"];
const ZIEGEN = ["ziege_1", "ziege_2", "ziege_3", "ziege_4"];
const ZNAMEN = ["Rotohr", "die Fleckige", "Bock", "die Kleine"];
const ZIEGE_FIG: QuestFigur[] = ZIEGEN.map((id, i) => { const [x, y] = OCKER.ziegen[i];
  return { id: "dornhag_" + id, name: `Ziege (${ZNAMEN[i]})`, modell: "ziege3d", x, y, blick: [0, 1], folgt: { wenn: { erledigt: [id], offen: ["gatter"] }, abstand: 1.5 + i * 0.6 },
    beiseite: { wenn: { erledigt: ["gatter"] }, dx: OCKER.im_gehege[i][0] - x, dy: OCKER.im_gehege[i][1] - y, blick: [0, 1] } }; });
const quest_i2Daten = questInhalt(I2);
export const QUEST_I2: QuestDef = {
  id: I2, ...quest_i2Daten.buch,
  geber: "malika",
  figuren: [MALIKA, AYLA, ...ZIEGE_FIG],
  voraussetzungen: [nach(I1, "Die Karawanenstraße"), { text: "Bergbau 30", wenn: { skill: { k: "bergbau", min: 30 } } }],
  schritte: [
    { id: "ayla", ...quest_i2Daten.schritte["ayla"], ereignis: { art: "antwort" }, bei: "ayla" },
    ...LEHM.map((id, i) => ({ id, ...quest_i2Daten.schritte[id], ereignis: { art: "objekt" as const, id: "i2_" + id }, nach: ["ayla"], gruppe: "lehm", wo: OCKER.lehm[i] })),
    { id: "traenke", ...quest_i2Daten.schritte["traenke"], ereignis: { art: "objekt", id: "i2_traenke" }, nach: LEHM, wo: OCKER.traenke },
    ...ZIEGEN.map((id, i) => ({ id, ...quest_i2Daten.schritte[id], ereignis: { art: "antwort" as const }, nach: ["traenke"], bei: "dornhag_" + id, gruppe: "ziegen", wo: OCKER.ziegen[i] })),
    { id: "gatter", ...quest_i2Daten.schritte["gatter"], ereignis: { art: "objekt", id: "i2_gatter" }, nach: ZIEGEN, wo: OCKER.gatter },
  ],
  objekte: [
    ...LEHM.map((id, i) => ({ id: "i2_" + id, name: "Lehm im Brunnen", x: OCKER.lehm[i][0], y: OCKER.lehm[i][1], modell: "stelle", tat: "benutzen" as const, tatText: "Den Lehm heraushacken", weit: 2.5,
      braucht: { wenn: { skill: { k: "bergbau", min: 30 } }, text: "Der Lehm ist hart wie Stein. Dafür braucht es eine Hacke und Übung (Bergbau 30)." },
      text: ["Ein Brocken, so schwer wie ein Lamm. Darunter feuchter Sand.", "Der zweite Klumpen bricht in Stücken. Es riecht nach Wasser.", "Der letzte Klumpen löst sich – und dunkles Wasser steigt im Schacht."][i] + " ({n:lehm})",
      schon: "Hier ist der Lehm schon heraus.", sonst: [{ wenn: NEU, text: "Ein Brunnen voller Lehm." }, { wenn: FERTIG, text: "Der Brunnen gibt Wasser." }, { wenn: { offen: ["ayla"] }, text: "Wo anfangen? Von oben bricht nur der Rand ein." }] })),
    { id: "i2_traenke", name: "Tränke am Gehege", x: OCKER.traenke[0], y: OCKER.traenke[1], modell: "stelle", tat: "benutzen", tatText: "Wasser in die Tränke gießen", weit: 2.5,
      braucht: { wenn: { hat: "krug" }, text: "Womit willst du das Wasser tragen? Ein leerer Krug täte es." },
      nehmen: [{ g: "krug" }],
      text: "Du schöpfst am Brunnen, trägst, gießt. Wieder und wieder. Dann steht die Tränke voll, und der Krug ist so zerschunden, dass du ihn neben der Tränke stehen lässt.",
      schon: "Die Tränke ist voll.", sonst: [{ wenn: NEU, text: "Eine leere Tränke." }, { wenn: FERTIG, text: "Die Tränke ist voll." }, { wenn: { offen: LEHM }, text: "Erst muss der Brunnen wieder Wasser geben." }] },
    { id: "i2_gatter", name: "Gatter in der Dornenhecke", x: OCKER.gatter[0], y: OCKER.gatter[1], modell: "stelle", tat: "benutzen", tatText: "Das Gatter schließen", weit: 3,
      braucht: { wenn: { erledigt: ZIEGEN }, text: "Noch nicht alle da." },
      text: "Vier Ziegen drängen durch das Gatter zur Tränke. Du ziehst die Dornenranken davor zu.", schon: "Das Gatter ist zu.",
      sonst: [{ wenn: NEU, text: "Ein Gatter aus Dornen." }, { wenn: FERTIG, text: "Das Gatter ist zu." }, { wenn: { offen: ["gatter"] }, text: "Noch nicht alle da." }] },
  ],
  /* Malika: Hirtin, rau, fürsorglich, flucht auf die Hyänen. Ayla: Quellwächterin, ernst, ehrt das Wasser. */
  dialoge: {
    ...Object.fromEntries(ZIEGEN.map((id, i) => ["dornhag_" + id, {
      reden: [
        { wenn: { ...LAEUFT, erledigt: ["traenke"], offen: [id] }, zeilen: ["Mähäh."], antworten: ["locken"] } as Rede,
        { wenn: { ...LAEUFT, offen: ["gatter"], erledigt: [id] }, zeilen: [`${ZNAMEN[i]} trottet dir nach, die Nase im Wind. Sie riecht das Wasser.`], antworten: ["tschuess"] } as Rede,
        { zeilen: ["Mähäh."], antworten: ["tschuess"] } as Rede,
      ],
      optionen: [
        { id: "locken", text: "Locken. (Mit Wasser spritzen)", folge: [{ f: { erledige: [id], zeilen: [`${ZNAMEN[i]} riecht das Wasser an deinen Händen und kommt mit. ({n:ziegen})`] } }] } as Option,
        { id: "tschuess", text: "Weitergehen.", folge: [{ f: { zeilen: ["Mähäh."] } }] } as Option,
      ],
    }])),
    malika: {
      reden: [
        { wenn: { ...NEU, voraussetzungen: true }, zeilen: ["Der Brunnen ist versandet. Lehm, so hart wie Stein. Seit Wochen holen wir Wasser vom Loch draußen – und draußen sind die Hyänen.",
          "Meine Ziegen sind fortgelaufen, zum Akazienhain. Da gibt's Tau. Und Hyänen."], antworten: ["annehmen", "spaeter"] },
        { wenn: NEU, zeilen: ["Hinter den Dornenhecken sind die Herden sicher. Meistens."], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Wasser! Jeden Morgen frisches Wasser. Die Ziegen werden fett und frech."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, alle: true }, zeilen: ["Rotohr ist zurück? Alle vier? Und Wasser in der Tränke?"], antworten: ["fertig"] },
        { zeilen: ["Erst Ayla in Sandquell fragen. Dann der Lehm. Dann die Tränke. Dann die Ziegen."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "annehmen", text: "Ich helfe dir. (Quest annehmen)", folge: [{ f: { start: true, zeilen: ["Gut. Aber hack nicht einfach drauflos – wer falsch hackt, schüttet den Schacht zu.",
          "Frag Ayla Dünenruh in Sandquell. Die Quellwächterin. Sie weiß, wie man Wasser bittet, zurückzukommen.", "Und nimm einen Krug mit. Die Tränke füllt sich nicht von allein."] } }] },
        { id: "spaeter", text: "Jetzt nicht.", folge: [{ f: { anbieten: true, zeilen: ["Dann holen wir weiter Wasser draußen. Und zählen die Hyänen."] } }] },
        { id: "fertig", text: "Der Brunnen gibt Wasser, und die Ziegen sind zurück.", folge: [{ f: { abschluss: true, zeilen: ["Malika schöpft eine Handvoll aus der Tränke und trinkt. Dann lacht sie.",
          "Süß. Das Wasser ist süß. Dornhag dankt dir – und die Ziegen auch, auf ihre Art."] } }] },
        tschuess("Halt dich von den Hyänen fern."),
      ],
    },
    ayla: {
      reden: [
        { wenn: { ...LAEUFT, offen: ["ayla"] }, zeilen: ["Ein Brunnen in den Ockerlanden? Versandet?", "Erzähl."], antworten: ["rat_fragen", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["ayla"] }, zeilen: ["Von unten nach oben. Nie von der Seite. Und dank dem Wasser, wenn es kommt."], antworten: ["tschuess"] },
        { zeilen: ["Die Quelle gehört niemandem. Darum wache ich über sie."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "rat_fragen", text: "Wie öffnet man einen versandeten Brunnen?", folge: [{ f: { erledige: ["ayla"],
          zeilen: ["Ayla schweigt eine Weile. „Lehm sinkt, Sand fließt. Wer von der Seite gräbt, lässt den Rand nachrutschen.“",
          "„Hack von unten nach oben, einen Klumpen nach dem anderen. Drei, vielleicht vier. Dann kommt das Wasser von selbst.“", "„Und wenn es kommt – trink nicht zuerst. Gib es den Tieren.“"] } }] },
        tschuess("Geh mit Wasser."),
      ],
    },
  },
  punkte: 1,
};

/* ══════════════ I3 „Der Tafelberg“ ══════════════ */
const quest_i3Daten = questInhalt(I3);
export const QUEST_I3: QuestDef = {
  id: I3, ...quest_i3Daten.buch,
  geber: "rahel",
  figuren: [RAHEL, HASIM],
  voraussetzungen: [nach(I1, "Die Karawanenstraße"), { text: "Bergbau 40", wenn: { skill: { k: "bergbau", min: 40 } } }, { text: "Holzkunst oder Schneiderei 25", wenn: { skill: { k: ["holzkunst", "schneiderei"], min: 25 } } },
    nach(F3, "Der versandete Tempel")],
  schritte: [
    { id: "lore", ...quest_i3Daten.schritte["lore"], ereignis: { art: "objekt", id: "i3_lore" }, wo: OCKER.lore },
    { id: "erz", ...quest_i3Daten.schritte["erz"], ereignis: { art: "sammeln", ziel: "sterneisen" }, anzahl: 2, nach: ["lore"], wo: OCKER.steinbruch },
    { id: "inschrift", ...quest_i3Daten.schritte["inschrift"], ereignis: { art: "objekt", id: "i3_inschrift" }, nach: ["erz"], wo: OCKER.inschrift },
    { id: "hasim", ...quest_i3Daten.schritte["hasim"], ereignis: { art: "antwort" }, nach: ["inschrift"], bei: "hasim" },
  ],
  objekte: [
    { id: "i3_lore", name: "Umgekippte Lore", x: OCKER.lore[0], y: OCKER.lore[1], modell: "stelle", tat: "benutzen", tatText: "Die Lore aufrichten", weit: 3,
      braucht: { wenn: { skill: { k: ["holzkunst", "schneiderei"], min: 25 } }, text: "Die Achse ist verbogen. Ohne Geschick und das richtige Werkzeug kippt sie gleich wieder (Holzkunst oder Schneiderei 25)." },
      text: "Du klopfst die Achse gerade, keilst das Rad und stemmst die Lore zurück aufs Gleis. Sie rollt. Quietschend, aber sie rollt.", schon: "Die Lore steht auf dem Gleis.",
      sonst: [{ wenn: NEU, text: "Eine Lore, umgekippt neben dem Gleis." }, { wenn: FERTIG, text: "Die Lore steht auf dem Gleis." }] },
    { id: "i3_inschrift", name: "Inschrift an der Höhlenwand", x: OCKER.inschrift[0], y: OCKER.inschrift[1], modell: "stelle", tat: "untersuchen", tatText: "Die Inschrift abschreiben", weit: 2.5,
      text: "Zeichen, tief in den roten Fels geschnitten, zwischen den schwarzen Adern des Ureisens. Dieselben Haken und Wellen wie im Tempel der Glutsande. Du schreibst sie Zeile für Zeile ab.",
      schon: "Die Inschrift hast du abgeschrieben.", sonst: [{ wenn: NEU, text: "Kratzer im Fels." }, { wenn: FERTIG, text: "Die Inschrift. Jetzt weißt du, was sie sagt." }, { wenn: { offen: ["erz"] }, text: "Kratzer im Fels. Rahel sollte erst wissen, ob der Bruch noch taugt." }] },
  ],
  /* Rahel: Steinbrecherin, kräftig, nüchtern, abergläubisch nur, wenn's ums Gestein geht. Hasim: wie in F3, Gelehrter, spricht leise. */
  dialoge: {
    rahel: {
      reden: [
        { wenn: { ...NEU, voraussetzungen: true }, zeilen: ["Wir haben am Roten Tisch gesprengt. Die Lore ist umgekippt, und die Flanke ist aufgerissen. Dahinter: eine Höhle.",
          "Meine Leute gehen nicht rein. Sie sagen, da glänzt es schwarz. Und an der Wand steht etwas."], antworten: ["annehmen", "spaeter"] },
        { wenn: NEU, zeilen: ["Wer zum Roten Tisch hinauf will, rastet hier – und wer vom Tisch kommt, braucht hier ein Bier."], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Ureisen. Im Roten Tisch. Und eine Warnung, die keiner versteht. Wir graben trotzdem – aber nicht unter der Kanzel."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, alle: true }, zeilen: ["Und? Was sagt der Gelehrte?"], antworten: ["fertig"] },
        { zeilen: ["Erst die Lore. Dann zwei Brocken Sterneisen aus dem Bruch. Dann – wenn du dich traust – die Höhle."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "annehmen", text: "Ich sehe mir die Höhle an. (Quest annehmen)", folge: [{ f: { start: true, zeilen: ["Gut. Aber erst die Lore, sonst kommt kein Stein mehr den Hang hinunter.",
          "Dann bau mir zwei Sterneisen ab – ich will wissen, ob der Bruch noch taugt. Und dann die Höhle, an der Südflanke. Schreib ab, was an der Wand steht."] } }] },
        { id: "spaeter", text: "Jetzt nicht.", folge: [{ f: { anbieten: true, zeilen: ["Die Höhle läuft nicht weg. Hoffe ich."] } }] },
        { id: "fertig", text: "Hasim sagt: „Unter der Kanzel schläft die Mutter. Weckt sie nicht.“", folge: [{ f: { abschluss: true,
          zeilen: ["Rahel wird blass unter dem roten Staub. „Die Kanzel. Die Ockerkanzel. Da verschwinden seit Wochen Ziegen aus Dornhag.“",
          "„Gut. Wir graben am Tisch, nicht an der Kanzel. Und du – du hast uns Ureisen gebracht. Das vergisst Tafelrast nicht.“"] } }] },
        tschuess("Glück im Bruch."),
      ],
    },
    hasim: {
      reden: [
        { wenn: { ...LAEUFT, erledigt: ["inschrift"], offen: ["hasim"] }, zeilen: ["Du bringst mir Zeichen? Aus den Ockerlanden? …Zeig."], antworten: ["lesen_lassen", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["hasim"] }, zeilen: ["Die Mutter unter der Kanzel. Ich wünschte, ich hätte es falsch gelesen."], antworten: ["tschuess"] },
        { zeilen: ["Der Sand hat den Tempel genommen. Er gibt ihn nur zögernd zurück."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "lesen_lassen", text: "Eine Inschrift aus einer Höhle im Roten Tisch.", folge: [{ f: { erledige: ["hasim"],
          zeilen: ["Hasim liest, die Lippen bewegen sich. Dann liest er noch einmal.", "„Hier liegt das schwarze Eisen, das der Berg nicht hergibt. Wer es nimmt, nehme wenig.“",
          "„Und darunter: Unter der Kanzel schläft die Mutter. Weckt sie nicht. Ihre Kinder sind viele.“", "Die Kanzel … das muss die Ockerkanzel sein. Der Tafelberg westlich davon. Sei vorsichtig, Wanderer."] } }] },
        tschuess("Geh mit dem Wind."),
      ],
    },
  },
  punkte: 1,
};

/* ══════════════ I4 „Die Ockermutter“ (Boss, Entwurf) ══════════════ */
const SPUREN: Feld[] = [[7300.5, 7440.5], [7210.5, 7490.5], [7135.5, 7532.5]];     /* von Dornhag zur Ockerkanzel */
const BAU: Feld = [7120.5, 7546.5];                                                 /* am Aufgang der Ockerkanzel (Welt: Eingang des Baus) */
const SP = ["spur_1", "spur_2", "spur_3"];
const quest_i4Daten = questInhalt(I4);
export const QUEST_I4: QuestDef = {
  id: I4, ...quest_i4Daten.buch,
  geber: "imara",
  figuren: [IMARA, MALIKA],
  voraussetzungen: [nach(I2, "Wasser für Dornhag"), nach(I3, "Der Tafelberg"), { text: "Heldenlevel 55", wenn: { heldenlevel: 55 } }],
  schritte: [
    { id: "malika", ...quest_i4Daten.schritte["malika"], ereignis: { art: "antwort" }, bei: "malika" },
    ...SP.map((id, i) => ({ id, ...quest_i4Daten.schritte[id], ereignis: { art: "objekt" as const, id: "i4_" + id }, nach: ["malika"], gruppe: "spuren", wo: SPUREN[i] })),
    { id: "mutter", ...quest_i4Daten.schritte["mutter"], ereignis: { art: "erlegen", typ: "ockermutter" }, nach: SP, wo: BAU },
  ],
  objekte: SP.map((id, i) => ({ id: "i4_" + id, name: "Spuren", x: SPUREN[i][0], y: SPUREN[i][1], modell: "stelle", tat: "untersuchen" as const, tatText: "Die Spuren untersuchen", weit: 2.5,
    text: ["Ziegenhaare im Dornbusch. Und daneben ein Abdruck, groß wie ein Teller.", "Eine Schleifspur im Lehm. Etwas wurde hier gezogen, nach Südwesten.", "Knochen am Fuß der Kanzel. Viele. Und ein Loch im Fels, aus dem es warm herausatmet."][i] + " ({n:spuren})",
    schon: "Diese Spur kennst du.", sonst: [{ wenn: NEU, text: "Lehm und Dornen." }, { wenn: FERTIG, text: "Alte Spuren." }, { wenn: { offen: ["malika"] }, text: "Lehm und Dornen." }] })),
  dialoge: {
    imara: {
      reden: [
        { wenn: { ...NEU, voraussetzungen: true }, zeilen: ["Dornhag hat Wasser, Tafelrast hat Ureisen. Und die Kanzel hat die Ockermutter.", "Hasim hat es dir gesagt: Weckt sie nicht. Sie ist wach. Und hungrig."], antworten: ["annehmen", "spaeter"] },
        { wenn: NEU, zeilen: ["Die Lehmfeste steht seit hundert Jahren. Die Mauern sind dick wie ein Mann lang ist."], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Seit die Mutter fort ist, kommen die Karawanen ohne Wachen. Aber ihre Kinder … die werden größer."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, alle: true }, zeilen: ["Du lebst. Und sie?"], antworten: ["fertig"] },
        { zeilen: ["Erst Malika in Dornhag, dann den Spuren nach zur Kanzel. Und dann allein in den Bau."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "annehmen", text: "Ich stelle mich der Ockermutter. (Quest annehmen)", folge: [{ f: { start: true, zeilen: ["Gut. Frag Malika in Dornhag, wo die Ziegen verschwinden. Dann folg den Spuren zur Ockerkanzel.",
          "In den Bau gehst du allein – wir würden nur im Weg stehen. Wenn sie heult, kommen ihre Kinder. Wenn sie springt, steh nicht da, wo sie landet."] } }] },
        { id: "spaeter", text: "Jetzt nicht.", folge: [{ f: { anbieten: true, zeilen: ["Sie wartet. Und frisst."] } }] },
        { id: "fertig", text: "Die Ockermutter ist besiegt.", folge: [{ f: { abschluss: true, zeilen: ["Imara schlägt mit der Faust auf die Mauer der Feste, einmal, laut.",
          "Rotlehm, Dornhag und Tafelrast schulden dir mehr, als in eine Truhe passt. Aber hör: Solche wie sie sterben nicht. Sie kommt wieder – größer."] } }] },
        tschuess("Wasser und Schatten."),
      ],
    },
    malika: {
      reden: [
        { wenn: { ...LAEUFT, offen: ["malika"] }, zeilen: ["Die Hauptfrau schickt dich? Wegen der Ziegen?"], antworten: ["ziegen_fragen", "tschuess"] },
        { wenn: { erledigt: ["malika"] }, zeilen: ["Nach Südwesten. Zur Kanzel. Pass auf dich auf."], antworten: ["tschuess"] },
        { zeilen: ["Hinter den Dornenhecken sind die Herden sicher. Meistens."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "ziegen_fragen", text: "Wo verschwinden die Ziegen?", folge: [{ f: { erledige: ["malika"], zeilen: ["Draußen, vor der Hecke. Immer nachts. Morgens ist die Spur da – nach Südwesten, zur Ockerkanzel.",
          "Ich bin ihr einmal gefolgt. Bis zu den Knochen. Weiter nicht."] } }] },
        tschuess("Halt dich von den Hyänen fern."),
      ],
    },
  },
  /* Boss-Regel #116: vor der Quest leer, in der Quest allein und schwächer (Instanz), danach die starke Fassung */
  schalter: { ockermutter_bau: { phase: ["laeuft"], erledigt: SP, offen: ["mutter"] }, ockermutter_danach: FERTIG },
  punkte: 2,
};
