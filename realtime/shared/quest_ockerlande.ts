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
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed, QuestFigur, Voraussetzung, Option, Rede } from "./questbau";

type Feld = [number, number];
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };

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
  ...questAblauf(I1),
  objekte: [
    ...RAST.map((id, i) => ({ id: "i1_" + id, name: "Rastfeuer", x: OCKER.rastfeuer[i][0], y: OCKER.rastfeuer[i][1], modell: "stelle", tat: "untersuchen" as const, tatText: "Das Rastfeuer untersuchen", weit: 2.5,
      text: ["Die Asche ist kalt, aber nicht alt. Kamelspuren, ein verlorener Glockenriemen mit Amirs Zeichen. Sie waren hier.",
        "Hier ist hastig aufgebrochen worden: ein umgestürzter Topf, Dattelkerne im Sand. Und Pfotenabdrücke, so groß wie eine Hand."][i] + " ({n:rast})",
      schon: "Dieses Rastfeuer hast du gesehen.", sonst: [{ wenn: NEU, text: "Ein alter Rastplatz. Asche und Dattelkerne." }, { wenn: FERTIG, text: "Ein alter Rastplatz." }] })),
    { id: "i1_wagen", name: "Zerbrochener Wagen", x: OCKER.wagen[0], y: OCKER.wagen[1], modell: "stelle", tat: "untersuchen", tatText: "Den Wagen untersuchen", weit: 3,
      text: "Ein Rad gebrochen, die Plane zerrissen. Die Ladung ist fort, aber keine Spur von Blut. Im Sand: Kamelspuren nach Süden, nach Rotlehm. Sie sind weitergezogen – ohne den Wagen.",
      schon: "Den Wagen hast du untersucht.", sonst: [{ wenn: NEU, text: "Ein zerbrochener Wagen im Lehm." }, { wenn: FERTIG, text: "Der Wagen ist ausgeschlachtet." }, { wenn: { offen: ["hyaenen"] }, text: "Die Hyänen lassen dich nicht an den Wagen heran." }] },
  ],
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
  ...questAblauf(I2),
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
  punkte: 1,
};

/* ══════════════ I3 „Der Tafelberg“ ══════════════ */
const quest_i3Daten = questInhalt(I3);
export const QUEST_I3: QuestDef = {
  id: I3, ...quest_i3Daten.buch,
  geber: "rahel",
  figuren: [RAHEL, HASIM],
  ...questAblauf(I3),
  objekte: [
    { id: "i3_lore", name: "Umgekippte Lore", x: OCKER.lore[0], y: OCKER.lore[1], modell: "stelle", tat: "benutzen", tatText: "Die Lore aufrichten", weit: 3,
      braucht: { wenn: { skill: { k: ["holzkunst", "schneiderei"], min: 25 } }, text: "Die Achse ist verbogen. Ohne Geschick und das richtige Werkzeug kippt sie gleich wieder (Holzkunst oder Schneiderei 25)." },
      text: "Du klopfst die Achse gerade, keilst das Rad und stemmst die Lore zurück aufs Gleis. Sie rollt. Quietschend, aber sie rollt.", schon: "Die Lore steht auf dem Gleis.",
      sonst: [{ wenn: NEU, text: "Eine Lore, umgekippt neben dem Gleis." }, { wenn: FERTIG, text: "Die Lore steht auf dem Gleis." }] },
    { id: "i3_inschrift", name: "Inschrift an der Höhlenwand", x: OCKER.inschrift[0], y: OCKER.inschrift[1], modell: "stelle", tat: "untersuchen", tatText: "Die Inschrift abschreiben", weit: 2.5,
      text: "Zeichen, tief in den roten Fels geschnitten, zwischen den schwarzen Adern des Ureisens. Dieselben Haken und Wellen wie im Tempel der Glutsande. Du schreibst sie Zeile für Zeile ab.",
      schon: "Die Inschrift hast du abgeschrieben.", sonst: [{ wenn: NEU, text: "Kratzer im Fels." }, { wenn: FERTIG, text: "Die Inschrift. Jetzt weißt du, was sie sagt." }, { wenn: { offen: ["erz"] }, text: "Kratzer im Fels. Rahel sollte erst wissen, ob der Bruch noch taugt." }] },
  ],
  punkte: 1,
};

/* ══════════════ I4 „Die Ockermutter“ (Boss, Entwurf) ══════════════ */
const SPUREN: Feld[] = [[7300.5, 7440.5], [7210.5, 7490.5], [7135.5, 7532.5]];                                                 /* am Aufgang der Ockerkanzel (Welt: Eingang des Baus) */
const SP = ["spur_1", "spur_2", "spur_3"];
const quest_i4Daten = questInhalt(I4);
export const QUEST_I4: QuestDef = {
  id: I4, ...quest_i4Daten.buch,
  geber: "imara",
  figuren: [IMARA, MALIKA],
  ...questAblauf(I4),
  objekte: SP.map((id, i) => ({ id: "i4_" + id, name: "Spuren", x: SPUREN[i][0], y: SPUREN[i][1], modell: "stelle", tat: "untersuchen" as const, tatText: "Die Spuren untersuchen", weit: 2.5,
    text: ["Ziegenhaare im Dornbusch. Und daneben ein Abdruck, groß wie ein Teller.", "Eine Schleifspur im Lehm. Etwas wurde hier gezogen, nach Südwesten.", "Knochen am Fuß der Kanzel. Viele. Und ein Loch im Fels, aus dem es warm herausatmet."][i] + " ({n:spuren})",
    schon: "Diese Spur kennst du.", sonst: [{ wenn: NEU, text: "Lehm und Dornen." }, { wenn: FERTIG, text: "Alte Spuren." }, { wenn: { offen: ["malika"] }, text: "Lehm und Dornen." }] })),
  /* Boss-Regel #116: vor der Quest leer, in der Quest allein und schwächer (Instanz), danach die starke Fassung */
  schalter: { ockermutter_bau: { phase: ["laeuft"], erledigt: SP, offen: ["mutter"] }, ockermutter_danach: FERTIG },
  punkte: 2,
};
