/*
 * Riftmere – Bosse, Instanzen und Türen als Daten (Regeln und Felder: shared/boss.ts). Diese Liste pflegt die Rolle Integration.
 * Server (Simulation) und Browser lesen sie gleich.
 *
 * Beispiel (Hauptmann Rotmantel laut doku/konzepte/phase-4.md, sobald MONSTER.rotmantel existiert):
 *   BOSSE.rotmantel = { typ: "rotmantel", phasen: [
 *     { ab: 1, ansagen: [{ name: "Rundumschlag", alle: 5, felder: "rundum", schaden: [8, 14] }] },
 *     { ab: 0.5, text: "Rotmantel ruft nach seinen Leuten!", ruf: { art: "bandit_schlaeger", n: 2 },
 *       ansagen: [{ name: "Rundumschlag", alle: 3, felder: "rundum", schaden: [8, 14] }],
 *       heilorte: [{ x: 10450.5, y: 9610.5, r: 2, menge: 0.3, unter: 0.5, text: "trinkt einen Heiltrank" }] } ] };
 *   INSTANZEN: { id: "rotmantel_kammer", name: "Die Kammer des Anführers", feld: [10432, 9600, 10463, 9631], schalter: "rotmantel_instanz",
 *     gegner: [{ art: "rotmantel", x: 10448.5, y: 9612.5 }] }
 *   TUEREN: { id: "beutelager", feld: [10270, 9644, 10275, 9644], schalter: "beutelager_offen", zu: "Die Tür ist verschlossen. Jemand in der Wachstube hat den Schlüssel." }
 */
import type { BossDef, InstanzDef, Tuer } from "./boss";
import { etappeIrgendwo } from "./etappen";

/* Phase 4 (#16, #60): Hauptmann Rotmantel laut doku/konzepte/phase-4.md – Rundumschlag alle 5 Angriffe, bei 50 % ruft er zwei Schläger, danach Rundumschlag alle 3 Angriffe.
   #178 (midgame-bosse.md): Schläger, schwach gegen Magie; eine Kernmechanik (Diener) – der Heiltrank am Thron fällt weg. */
export const BOSSE: Record<string, BossDef> = {
  rotmantel: { typ: "rotmantel", art: "schlaeger", phasen: [
    { ab: 1, ansagen: [{ name: "Rundumschlag", alle: 5, felder: "rundum", schaden: [8, 14] }] },
    { ab: 0.5, text: "Rotmantel ruft nach seinen Leuten!", ruf: { art: "bandit_schlaeger", n: 2, text: "Zwei Schläger stürmen aus dem Gang!" },
      ansagen: [{ name: "Rundumschlag", alle: 3, felder: "rundum", schaden: [8, 14] }] } ] },
};
/* Die Versammlungshalle des Unterschlupfs (Raum halle in werkzeug/welt/unterschlupf.mjs) und die Kammer des Anführers (eigenes Gebiet rotmantel_kammer) */
const H: [number, number] = [10302.5, 9632.5];
export const INSTANZEN: InstanzDef[] = [
  { id: "unterschlupf_halle", name: "Die Versammlungshalle", feld: [10290, 9616, 10315, 9647], schalter: "unterschlupf_halle",
    wellen: [[{ art: "bandit_schlaeger", x: H[0] - 3, y: H[1] - 2 }, { art: "bandit_armbrust", x: H[0] + 3, y: H[1] - 3 }, { art: "bandit_spaeher", x: H[0], y: H[1] + 3 }],
      [{ art: "bandit_schlaeger", x: H[0] - 4, y: H[1] + 2 }, { art: "bandit_schlaeger", x: H[0] + 4, y: H[1] + 2 }, { art: "bandit_armbrust", x: H[0], y: H[1] - 4 }]],
    welle: "unterschlupf_welle", pause: 4, text: "Die Banditen der Halle haben dich bemerkt – sie kommen zu mehreren!" },
  { id: "rotmantel_kammer", name: "Die Kammer des Anführers", feld: [10432, 9600, 10463, 9631], schalter: "rotmantel_instanz",
    gegner: [{ art: "rotmantel", x: 10448.5, y: 9614.5 }], text: "Hauptmann Rotmantel erhebt sich von seinem Thron. „Gesas kleiner Hund. Komm her.“" },
];
/* Die Tür im Gang zum Beutelager (TUER_LAGER in werkzeug/welt/unterschlupf.mjs: Gebietsfelder 30–36 | 44–45) */
export const TUEREN: Tuer[] = [
  { id: "beutelager", feld: [10270, 9644, 10276, 9645], schalter: "beutelager_offen", zu: "Die Tür ist verschlossen. Jemand in der Wachstube hat den Schlüsselbund." },
  /* #160 (H3): der eingestürzte Stollen vor der Urkammer (Welt, hochlande_orte.json bergwerk_quest.sperre) – erst offen, wenn H3 ihn freilegt */
  /* Schalter urkammer_offen setzt H3 (quest_h3.ts); die Sperre der Welt heißt seit f1793f1b genauso */
  { id: "bergwerk_stollen", feld: [11661, 9620, 11671, 9623], schalter: "urkammer_offen", zu: "Grubenholz und Geröll versperren den Gang. Die Bergvögtin hat ihn sperren lassen – hier unten ist etwas aufgewacht." },
];

/** Sprünge (Interaktionen mit ziel: Leiter, Loch, Kammertür) nur mit Schalter (Phase 4): sonst steht der Text da, statt dass man hinabsteigt.
 *  B3: das Loch in der Hütte erst, wenn die Kisten gefunden sind; B4: die Kammer des Anführers erst nach der Halle (vorher hält Rotmantels Wache den Gang). */
export const SPRUENGE: Record<string, { schalter: string; zu: string }> = {
  loch_abstieg: { schalter: "leiter_unterschlupf", zu: "Unter den Fässern ist ein Loch im Boden. Was dort unten ist, geht dich noch nichts an – Gisbert wartet auf seine Kisten." },
  kammer_tuer: { schalter: "rotmantel_kammer_offen", zu: "Hinter dem roten Banner liegt die Kammer des Anführers. Erst die Versammlungshalle – sonst hast du die ganze Bande im Rücken." },
};

/* Süden (#126, S5 „Die Furt“): die Trittsteine durch die Kiel bei Lehmfurt – gehbar mit dem Schalter lehmfurt_trittsteine (Sperre der Welt, plan_sueden.json) */
TUEREN.push({ id: "lehmfurt_furt", feld: [6425, 7244.5, 6428, 7248.5], schalter: "lehmfurt_trittsteine", /* genau die Sperre der Welt (plan_sueden.json) – die Ufer bleiben frei */ zu: "Die Kiel ist hier zu tief. Mit ein paar Trittsteinen käme man trocken hinüber." });

/* Phase 7 (#40, D2): die Wappentür des Turms am Ostufer – offen mit dem Schalter wappentuer_offen (D2 setzt ihn ab dem Schritt „tuer“) */
TUEREN.push({ id: "turm_wappentuer", feld: [6840, 6519, 6840, 6519], schalter: "wappentuer_offen", eingang: "turm_wappentuer",
  zu: "Die Tür trägt ein Wappen – ein Turm über drei Wellen. Sie ist verschlossen. Vielleicht weiß jemand in Graufurt, wer hier hineindarf." });

/* ───────── Federmutter (#116/#132): ihr Nest unter dem Steinkreis von Aschenwerth (Region federmutter_kammer, Weltfelder 11520…11551 × 9600…9631) ─────────
   Einstieg federmutter_abstieg im Steinkreis (6242|6728.4). Vor der Quest leer, in der Quest allein und schwächer (Schalter federmutter_kammer), danach öffentlich oder eigene Instanz (federmutter_danach) */
/* #178 (midgame-bosse.md): Taktikerin, schwach gegen Fernkampf – Federsturm (angezeigte Fläche am Ziel, ausweichen), ab halbem Leben drei Moorraben aus dem Nest, die sie heilen */
BOSSE.federmutter = { typ: "federmutter", art: "taktiker", phasen: [
  { ab: 1, ansagen: [{ name: "Federsturm", bewegung: "zauber", sek: 7, felder: "ziel", weite: 1, vorlauf: 3, schaden: [8, 14], art: "fern" }] },
  { ab: 0.5, text: "Ravena kreischt – das Nest antwortet: „Jede Feder eine Seele. Und deine fehlt mir noch!“", ruf: { art: "moorrabe", n: 3, weite: 3, text: "Drei Moorraben stürzen aus dem Nest!" },
    ansagen: [{ name: "Federsturm", bewegung: "zauber", sek: 6, felder: "ziel", weite: 1, vorlauf: 3, schaden: [8, 14], art: "fern" }] } ] };
INSTANZEN.push({ id: "federmutter_kammer", name: "Das Nest der Federmutter", feld: [11520, 9600, 11551, 9631], schalter: "federmutter_kammer", danach: "federmutter_danach",
  gegner: [{ art: "federmutter", x: 11536.5, y: 9611.5 }], text: "Federn liegen knöcheltief, kalt wie Asche. Über dem Nest hebt Ravena den Kopf." });

/* ───────── Phase 10 (#92, G3): der Wrackkapitän in seiner Kajüte (Region wrack_kajuete, Weltfelder 11488…11519 × 9600…9631) ─────────
   Geist eines Kapitäns: Säbelwirbel rundum, ruft unter 60 % zwei Strandräuber, unter 30 % schwappt Geisterwasser durch die Kajüte (Deckung hinter Kisten). Instanz je Spieler (Schalter aus G3). */
/* #178: Schläger, schwach gegen Magie – Kernmechaniken Deckung (Geisterflut) und Diener (zwei Strandräuber), Säbelwirbel als Rundumschlag */
BOSSE.wrackkapitaen = { typ: "wrackkapitaen", art: "schlaeger", phasen: [
  { ab: 1, ansagen: [{ name: "Säbelwirbel", alle: 4, felder: "rundum", schaden: [6, 11] }] },
  { ab: 0.6, text: "Der Wrackkapitän ruft seine Mannschaft!", ruf: { art: "strandraeuber_saebel", n: 2, text: "Alle Mann an Deck!" }, ansagen: [{ name: "Säbelwirbel", alle: 3, felder: "rundum", schaden: [6, 11] }] },
  { ab: 0.3, text: "Geisterwasser flutet die Kajüte!", ansagen: [{ name: "Geisterflut", sek: 4, felder: "raum", deckung: true, vorlauf: 2, schaden: [9, 15] }] } ] };
INSTANZEN.push({ id: "wrack_kajuete", name: "Die Kajüte des Kapitäns", feld: [11488, 9600, 11519, 9631], schalter: "wrackkapitaen_kajuete", danach: "wrackkapitaen_danach",
  gegner: [{ art: "wrackkapitaen", x: 11504.5, y: 9614.5 }], text: "Die Tür der Kajüte fällt ins Schloss. Am Kartentisch sitzt jemand, durch den man hindurchsieht." });

/* ───────── #178 (midgame-bosse.md): Tjark Sölde am Grenzposten (E3) – Schläger, schwach gegen Nahkampf. Ansturm in angezeigter Linie (ausweichen: zur Seite; er bleibt dabei stehen – am Grenzposten trüge ihn der Sprung sonst mitten ins Lager),
   ab 60 % der Sammelruf: angezeigt geladen (4 s) – wer ihn mit genug Schaden unterbricht, bekommt das Schwächefenster; sonst eilt ein Deserteur herbei (E3 ist offene Welt ohne Quest-Fassung – daher milder als die Instanz-Bosse). ───────── */
BOSSE.tjark = { typ: "tjark", art: "schlaeger", phasen: [
  { ab: 1, ansagen: [{ name: "Ansturm", bewegung: "ansturm", sek: 12, felder: "linie", weite: 6, vorlauf: 3, schaden: [4, 8] }] },
  { ab: 0.6, text: "Tjark reißt das Horn an die Lippen!", ansagen: [{ name: "Ansturm", bewegung: "ansturm", sek: 12, felder: "linie", weite: 6, vorlauf: 3, schaden: [4, 8] },
    { name: "Sammelruf", bewegung: "ruf", sek: 18, felder: "keine", vorlauf: 8, schaden: [0, 0], unterbrechen: 8, ruf: { art: "deserteur_schwert", n: 1, weite: 3, text: "Ein Deserteur eilt herbei!" } }] } ] };

/* ───────── Phase 9 (#86, F3): die Sandmutter in ihrer Kammer unter dem Tempel (Region tempel_kammer, Weltfelder 11360…11391 × 9600…9631) ─────────
   Gräbt sich ein (unangreifbar), ruft Sandkriecher, Treibsand auf angesagten Feldern. Instanz je Spieler, solange „sandmutter_kammer“ an ist (F3). */
/* #178: Schläger, schwach gegen Fernkampf – Kernmechaniken Gelände (Treibsand auf angezeigten Feldern) und Diener (Sandkriecher beim Eingraben); Sandschlag als Rundumschlag */
BOSSE.sandmutter = { typ: "sandmutter", art: "schlaeger", phasen: [
  { ab: 1, ansagen: [{ name: "Sandschlag", alle: 4, felder: "rundum", schaden: [9, 15] }] },
  { ab: 0.6, text: "Die Sandmutter gräbt sich ein!", eingraben: 5, ruf: { art: "sandkriecher", n: 2, text: "Der Sand bebt überall!" },
    ansagen: [{ name: "Treibsand", sek: 3, felder: "ziel", weite: 1, vorlauf: 2, schaden: [10, 16] }] },
  { ab: 0.3, text: "Die Sandmutter brüllt!", eingraben: 4, ansagen: [{ name: "Treibsand", sek: 2.5, felder: "ziel", weite: 2, vorlauf: 2, schaden: [12, 18] }, { name: "Sandschlag", alle: 3, felder: "rundum", schaden: [9, 15] }] } ] };
INSTANZEN.push({ id: "tempel_kammer", name: "Die Kammer der Sandmutter", feld: [11360, 9600, 11391, 9631], schalter: "sandmutter_kammer", danach: "sandmutter_danach",
  gegner: [{ art: "sandmutter", x: 11376.5, y: 9612.5 }], text: "Das Tor mit dem Auge schließt sich. Der Boden der Kammer atmet." });

/* ───────── Phase 8 (#58, E4): der Graue Hauptmann in seiner Gruft (Region hauptmann_gruft, Weltfelder 11200…11231 × 9600…9631) ─────────
   Ruft Wiedergänger, später Ansage über die Gruft mit Deckung hinter den Grabsteinen. Instanz je Spieler, solange „hauptmann_gruft“ an ist (E4). */
/* #178: Schläger, schwach gegen Magie – Kernmechaniken Deckung (Grabessturm hinter Grabsteinen) und Diener (zwei Wiedergänger) */
BOSSE.grauer_hauptmann = { typ: "grauer_hauptmann", art: "schlaeger", phasen: [
  { ab: 1, ansagen: [{ name: "Rundumschlag", alle: 4, felder: "rundum", schaden: [8, 14] }] },
  { ab: 0.6, text: "Der Graue Hauptmann ruft seine Wacht!", ruf: { art: "wiedergaenger", n: 2, text: "Steht auf, Wacht!" }, ansagen: [{ name: "Rundumschlag", alle: 3, felder: "rundum", schaden: [8, 14] }] },
  { ab: 0.3, text: "Ein eisiger Sturm fegt durch die Gruft!", ansagen: [{ name: "Grabessturm", bewegung: "grabessturm", sek: 4, felder: "raum", deckung: true, vorlauf: 2, schaden: [12, 20], ansturm: true }] } ] };
INSTANZEN.push({ id: "hauptmann_gruft", name: "Die Gruft des Grauen Hauptmanns", feld: [11200, 9600, 11231, 9631], schalter: "hauptmann_gruft", danach: "hauptmann_danach",
  gegner: [{ art: "grauer_hauptmann", x: 11216.5, y: 9619.5 }], text: "Hinter dir schließt sich die Gruft. Am Sarkophag regt sich etwas Graues." });

/* ───────── Phase 6 (#18): Der Oberste Rabenpriester im Thronsaal (doku/konzepte/phase-6.md „Bosskampf“) ─────────
   Thronsaal = Region rabengrund_thronsaal (Weltfelder 10752…10783 × 9600…9631): Becken (10768, 9615), vier Säulen (±6 Felder), Altar im Norden.
   Instanz je Versuch mit Federsiegel; offen, solange der Schalter „rabenpriester_thronsaal“ an ist (C3 im Schritt Thronsaal, danach Bossing). */
const BECKEN = { x: 10768, y: 9615, r: 4.2, menge: 0.12, unter: 0.55, mal: 2, hingehen: true, dauer: 2, text: "trinkt aus dem Splitterbecken", ausser: "becken_getruebt" };
/* #178 (midgame-bosse.md): Taktiker, schwach gegen Nahkampf (Robe). Kernmechaniken Stilwechsel (Schweben: in der Luft nur mit Fernkampf oder Magie zu treffen)
   und Gelände (das Splitterbecken heilt ihn, bis man es trübt – C3 „becken_getruebt“). Doppelhieb, Akoluthen, Sturzraben und Flügelschlag fallen weg. */
BOSSE.oberster_rabenpriester = { typ: "oberster_rabenpriester", art: "taktiker", phasen: [
  { ab: 1, ansagen: [{ name: "Rundumschlag", alle: 4, felder: "rundum", schaden: [8, 14] }], heilorte: [BECKEN] },
  { ab: 0.6, text: "Der Oberste erhebt sich über das Becken: „Jede Seele hier trägt einen Stern. Und du – du wirst ein Licht darin.“", schweben: 15, landen: "landet zwischen den Säulen", ansagen: [{ name: "Rundumschlag", alle: 4, felder: "rundum", schaden: [8, 14] }], heilorte: [BECKEN] },
  { ab: 0.3, text: "Schwarze Flügel tragen ihn empor: „Der alte Stern ist zerbrochen. Draußen auf der Insel baue ich einen neuen!“", schweben: 12, landen: "landet vor dem Altar", ansagen: [{ name: "Rundumschlag", alle: 3, felder: "rundum", schaden: [8, 14] }], heilorte: [BECKEN] } ] };
INSTANZEN.push({ id: "thronsaal", name: "Der Thronsaal", feld: [10752, 9600, 10783, 9631], schalter: "rabenpriester_thronsaal", danach: "rabenpriester_danach",
  gegner: [{ art: "oberster_rabenpriester", x: 10768.5, y: 9607.5 }], eintritt: "federsiegel",
  ohne: "Der Altar am Tor bleibt kalt – ohne Federsiegel öffnet sich der Thronsaal nicht.", text: "Das Federsiegel zerfällt zu Asche. Der Thronsaal gehört dir – für diesen Versuch. Im Becken treiben Lichter, matt wie ertrunkene Sterne." });

/* ───────── #160 (Block H): die drei Hüter der Hochlande – eine Quest für alle drei (H4), Boss-Regel #116 (vor der Quest leer, in der Quest allein und schwächer,
   danach öffentlich oder eigene Instanz). Dreieck aus stark und schwach (MonsterDef.widerstand in config.ts). Gefährliche Angriffe werden vorher angezeigt. ─────────
   Grumhold (Trollhalle im Bergwerk, Region hochlande_bergwerk): Stampf-Ring aus Geröll (Ring um ihn, ausweichen nach innen oder außen), Felsbrocken (Schattenkreis am Ziel);
   bei halbem Leben zwei Felsbrocken-Wächter, die ihn heilen, bis man sie zerschlägt. */
BOSSE.grumhold = { typ: "grumhold", art: "schlaeger", phasen: [
  { ab: 1, ansagen: [{ name: "Stampf-Ring", bewegung: "stampfen", alle: 3, felder: "ring", weite: 2, vorlauf: 3, schaden: [30, 40] }, { name: "Felsbrocken", bewegung: "werfen", sek: 8, felder: "ziel", weite: 1, vorlauf: 3, schaden: [32, 44] }] },
  { ab: 0.5, text: "Grumhold brüllt – der Fels der Halle antwortet!", ruf: { art: "felsbrocken_waechter", n: 2, weite: 5, text: "Zwei Felsbrocken lösen sich aus der Wand!" },
    ansagen: [{ name: "Stampf-Ring", bewegung: "stampfen", alle: 3, felder: "ring", weite: 3, vorlauf: 3, schaden: [30, 40] }, { name: "Felsbrocken", bewegung: "werfen", sek: 6, felder: "ziel", weite: 1, vorlauf: 3, schaden: [32, 44] }] } ] };
/* Die Sturmschwinge (Horst auf dem Grauhorn): kreist für Nahkampf unerreichbar (flug), stößt herab (Schattenkreis am Ziel) und bleibt danach 4 s am Boden –
   dann trifft sie auch der Nahkampf. Am Boden schlagen ihre Flügel Sturmböen, die alle um sie herum wegschieben. Ab 40 % stößt sie öfter herab. */
BOSSE.sturmschwinge = { typ: "sturmschwinge", art: "schlaeger", phasen: [
  { ab: 1, flug: true, ansagen: [{ name: "Sturzflug", bewegung: "sturzflug", sek: 7, felder: "ziel", weite: 1, vorlauf: 3, schaden: [30, 44], landen: 4 }, { name: "Sturmböe", bewegung: "sturmboe", alle: 4, felder: "rundum", weite: 2, vorlauf: 2, schaden: [30, 36], wirkung: { schieben: 3 } }] },
  { ab: 0.4, text: "Die Sturmschwinge schreit – der Wind dreht!", flug: true,
    ansagen: [{ name: "Sturzflug", bewegung: "sturzflug", sek: 5, felder: "ziel", weite: 1, vorlauf: 3, schaden: [30, 44], landen: 4 }, { name: "Sturmböe", bewegung: "sturmboe", alle: 4, felder: "rundum", weite: 3, vorlauf: 2, schaden: [30, 36], wirkung: { schieben: 3 } }] } ] };
/* Die Frostwitwe (Eishöhle am Hochpass): Eisfelder am Ziel verlangsamen – wer noch langsam ist, wenn das nächste trifft, erstarrt kurz; Frostnova rund um sie (angezeigt);
   ab 60 % zwei Eissplitter-Wächter. */
BOSSE.frostwitwe = { typ: "frostwitwe", art: "taktiker", phasen: [
  { ab: 1, ansagen: [{ name: "Eisfeld", bewegung: "zauber", sek: 8, felder: "ziel", weite: 1, vorlauf: 2, schaden: [30, 36], art: "magie", wirkung: { langsam: [0.5, 4], erstarren: 2 } },
    { name: "Frostnova", bewegung: "nova", alle: 5, felder: "rundum", weite: 3, vorlauf: 3, schaden: [30, 44], art: "magie" }] },
  { ab: 0.6, text: "Die Frostwitwe haucht – das Eis erwacht!", ruf: { art: "eissplitter_waechter", n: 2, weite: 3, text: "Eissplitter wachsen aus dem Boden!" },
    ansagen: [{ name: "Eisfeld", bewegung: "zauber", sek: 6, felder: "ziel", weite: 1, vorlauf: 2, schaden: [30, 36], art: "magie", wirkung: { langsam: [0.5, 4], erstarren: 2 } },
      { name: "Frostnova", bewegung: "nova", alle: 4, felder: "rundum", weite: 3, vorlauf: 3, schaden: [30, 44], art: "magie" }] } ] };
/* #175 Boss-Regeln (doku/konzepte/boss-regeln.md): Stufe 150–200 aus den Werten (config.ts), Großangriffe = die angezeigten Ansagen: nicht ausgewichen 30–60 % des Höchstlebens; Grundangriffe höchstens etwa 8–15 % (#176-Ergänzung).
   Grumhold und die Sturmschwinge sind Schläger (harte Grundangriffe, ausgewichen = kein Schaden), die Frostwitwe ist Taktikerin (schwächere Grundangriffe, Streifschaden auch beim Ausweichen).
   Nach jedem gemeisterten Großangriff ein Schwächefenster (SCHWAECHE in boss.ts, +25 %). Keine Gebete. */
/* Die Räume (Welt 75b65e38/f872be17, #163): je Hüter eine Instanz (vor der Quest leer, in H4 allein und schwächer, danach wählbar) –
   Grumhold in der Halle des Bergwerks (trollhalle), die Sturmschwinge im Horst auf dem Grauhorn (Gebiet horst_grauhorn, Aufstieg horst_aufstieg),
   die Frostwitwe in der Eishöhle am Hochpass (Gebiet eishoehle_hochpass, eishoehle_eingang).
   Öffentlich (nach H4, Wahl „öffentlich“): Grumhold in der Halle, die Sturmschwinge am Nest auf dem Gipfel, die Frostwitwe in ihrer Höhle (werkzeug/weltzonen.py) –
   friedlich gegen alle, die H4 noch nicht abgeschlossen haben (aggressivNach *_danach, config.ts).
   Schalter je Hüter: <hüter>_<raum> solange H4 läuft und er noch steht, <hüter>_danach nach H4. */
export const HUETER: { typ: string; instanz: string; schalter: string; danach: string; ort: string }[] = [
  { typ: "grumhold", instanz: "trollhalle", schalter: "grumhold_halle", danach: "grumhold_danach", ort: "Trollhalle im Bergwerk" },
  { typ: "sturmschwinge", instanz: "horst_grauhorn", schalter: "sturmschwinge_horst", danach: "sturmschwinge_danach", ort: "Horst auf dem Grauhorn" },
  { typ: "frostwitwe", instanz: "eishoehle_hochpass", schalter: "frostwitwe_hoehle", danach: "frostwitwe_danach", ort: "Eishöhle am Hochpass" } ];
INSTANZEN.push({ id: "trollhalle", name: "Die Trollhalle", feld: [11595, 9602, 11618, 9624], schalter: "grumhold_halle", danach: "grumhold_danach",
  gegner: [{ art: "grumhold", x: 11607.5, y: 9611.5 }], text: "Hinter dir knirscht Geröll. In der Halle steht ein Fels auf – und hat Augen." });
INSTANZEN.push({ id: "horst_grauhorn", name: "Der Horst der Sturmschwinge", feld: [11712, 9600, 11743, 9631], schalter: "sturmschwinge_horst", danach: "sturmschwinge_danach",
  gegner: [{ art: "sturmschwinge", x: 11728.5, y: 9613.5 }], text: "Der Wind reißt an dir. Über dem Gipfel zieht ein Schatten seine Kreise." });
INSTANZEN.push({ id: "eishoehle_hochpass", name: "Die Eishöhle der Frostwitwe", feld: [11744, 9600, 11775, 9631], schalter: "frostwitwe_hoehle", danach: "frostwitwe_danach",
  gegner: [{ art: "frostwitwe", x: 11760.5, y: 9611.5 }], text: "Der Atem gefriert dir vor dem Mund. Am Altar dreht sich jemand langsam zu dir um." });

/* #156: Stärke der Quest-Fassungen (allein, schwächer – #116), gemessen mit test/boss-quest-machbar.test.mjs: ein Held der empfohlenen Stufe mit passender
   Ausrüstung bleibt stehen und isst bei halbem Leben (höchstens 15 Mahlzeiten) – jeder Boss fällt in rund 1,5–2,5 Minuten mit 5–11 Mahlzeiten, wie die Federmutter
   (Standard QUEST_STAERKE). Der Rabenpriester ist Stufe 55 bei empfohlenem Heldenlevel 40, daher am stärksten gemindert. Die gerufenen Helfer teilen die
   Schadensminderung (shared/sim.ts rufen). Die starke Fassung danach bleibt unverändert. */
const QUEST_MILDE: Record<string, { leben: number; schaden: number; abwehr?: number }> = {
  federmutter_kammer: { leben: 0.5, schaden: 0.45 } /* #178: Federsturm und heilende Moorraben – C2 bleibt gut machbar */, thronsaal: { leben: 0.25, schaden: 0.2 }, trollhalle: { leben: 0.2, schaden: 0.2, abwehr: 0.5 } /* H4, Grumhold: auch mit Nahkampf (gegen den er stark ist) in rund 3,5 Minuten; #175: Großangriffe der starken Fassung härter, daher Schaden 20 % */,
  horst_grauhorn: { leben: 0.25, schaden: 0.3, abwehr: 0.5 }, eishoehle_hochpass: { leben: 0.25, schaden: 0.3, abwehr: 0.5 }, hauptmann_gruft: { leben: 0.4, schaden: 0.5 }, tempel_kammer: { leben: 0.35, schaden: 0.4 }, wrack_kajuete: { leben: 0.4, schaden: 0.4 } };
for (const D of INSTANZEN) if (QUEST_MILDE[D.id] && !D.questStaerke) D.questStaerke = QUEST_MILDE[D.id];

/* ───────── Etappe 1 (Nutzer 07.12.): zwei neue Midgame-Bosse in der offenen Welt (Plätze: shared/etappe1_gegner.ts), nur mit dem Etappe-1-Schalter ─────────
   Sandfürst (Glutsande): Schläger, schwach gegen Magie – Sandsturm auf angezeigter Fläche (ausweichen), unter der Hälfte rufen er Karawanenräuber.
   Turmmeister (Grüner Turm, oberste Ebene): Taktiker, schwach gegen Nahkampf – wechselnder Schutz (MONSTER.stile, Stil wechseln) und ein geladener Zauber, den man unterbrechen kann. */
BOSSE.sandfuerst = { typ: "sandfuerst", art: "schlaeger", phasen: [
  { ab: 1, ansagen: [{ name: "Sandsturm", bewegung: "sandsturm", sek: 6, felder: "ziel", weite: 2, vorlauf: 2.5, schaden: [11, 17] }] },
  { ab: 0.5, text: "Der Sandfürst stößt ins Horn: „Karawane – zu mir!“", ruf: { art: "karawanenraeuber_saebel", n: 2, weite: 3, text: "Zwei Karawanenräuber stürmen herbei!" },
    ansagen: [{ name: "Sandsturm", bewegung: "sandsturm", sek: 5, felder: "ziel", weite: 2, vorlauf: 2.5, schaden: [11, 17] }, { name: "Rundumschlag", alle: 4, felder: "rundum", schaden: [9, 15] }] } ] };
BOSSE.turmmeister = { typ: "turmmeister", art: "taktiker", phasen: [
  { ab: 1, ansagen: [{ name: "Geladener Zauber", bewegung: "zauber", sek: 9, felder: "ziel", weite: 1, vorlauf: 3, schaden: [10, 16], art: "magie", unterbrechen: 10 }] },
  { ab: 0.5, text: "Der Turmmeister hebt den Stab: „Genug der Lektion. Jetzt die Prüfung.“",
    ansagen: [{ name: "Geladener Zauber", bewegung: "zauber", sek: 6, felder: "ziel", weite: 1, vorlauf: 3, schaden: [10, 16], art: "magie", unterbrechen: 10 }] } ] };

/* ───────── A3 Tod (doku/konzepte/tod.md): sicher oder gefährlich je Boss, Todeshaufen vor dem Eingang – Inhalt der Integration ─────────
   Vom Nutzer bestätigt (28.11., KANON a149c0aea): sicher Rotmantel, Federmutter, Wrackkapitän, Tjark Sölde; gefährlich Grauer Hauptmann, Oberster Rabenpriester, Sandmutter, Grumhold, Sturmschwinge, Frostwitwe.
   Die Quest-Fassung jedes Bosses ist immer sicher (shared/tod.ts). vor: freies Feld am Eingang in der offenen Welt (Interaktionen „eingang“ bis nach oben verfolgt). */
const TOD_BOSS: Record<string, "sicher" | "gefaehrlich"> = {
  federmutter: "sicher", wrackkapitaen: "sicher", tjark: "sicher", sandfuerst: "sicher", turmmeister: "sicher", /* Etappe 1: wie die übrigen Midgame-Bosse (KANON, Nutzer 07.12.) */
  grauer_hauptmann: "gefaehrlich", oberster_rabenpriester: "gefaehrlich", sandmutter: "gefaehrlich",
  grumhold: "gefaehrlich", sturmschwinge: "gefaehrlich", frostwitwe: "gefaehrlich" };
for (const [typ, t] of Object.entries(TOD_BOSS)) if (BOSSE[typ]) BOSSE[typ].tod = t;
const TOD_INSTANZ: Record<string, { tod?: "sicher" | "gefaehrlich"; vor: [number, number] }> = {
  /* vor: am Eingang in der OFFENEN Welt (Region ohne „ebene“) – liegt die Instanz in einem Untergrund, dort, wo man von oben hinabsteigt (Test tod-orte) */
  rotmantel_kammer: { tod: "sicher", vor: [6302.5, 6582.5] } /* Westmark, Abstieg zum Unterschlupf; Rotmantel (Stufe 32) hat keinen Eintrag in BOSSE */,
  federmutter_kammer: { vor: [6242.5, 6728.5] } /* Steinkreis von Aschenwerth */, wrack_kajuete: { vor: [6180.5, 7091.5] } /* Eingang der Klippenhöhlen an der Küste */,
  tempel_kammer: { vor: [7112.5, 6694.5] } /* Tempeltor */, hauptmann_gruft: { vor: [6466.5, 5787.5] } /* Eingang zum Grab des Hauptmanns */,
  thronsaal: { vor: [6188.5, 6726.5] } /* Gruft in Aschenwerth, Abstieg zum Rabengrund */, trollhalle: { vor: [7128.5, 5809.5] } /* Eingang des Bergwerks */,
  horst_grauhorn: { vor: [7028.5, 5548.5] }, eishoehle_hochpass: { vor: [6950.5, 5632.5] } };
for (const D of INSTANZEN) { const T = TOD_INSTANZ[D.id]; if (!T) continue; D.vor = T.vor; if (T.tod) D.tod = T.tod; }

/* #190 Ankerholm: der Schwarze Ole – Mini-Boss für Einsteiger. Rundumschlag alle 4 Angriffe, vorher angesagt (zurücktreten), höchstens 2 Schaden bei 10 LP. */
BOSSE.schwarzer_ole = { typ: "schwarzer_ole", art: "schlaeger", tod: "sicher", phasen: [
  { ab: 1, ansagen: [{ name: "Rundumschlag", alle: 4, felder: "rundum", schaden: [1, 2] }] } ] };

/* ───────── Etappe 2: die Skilling-Bosse (doku/konzepte/skilling-bosse.md; Arenen: Region kernbaum_hain 12384…12415 × 9600…9631, bohrwurm_kaverne 12416…12447 × 9600…9631) ─────────
   Kampfphasen wie jeder Boss, dazu Berufsphasen (BossPhase.aufgaben): unverwundbar, bis die Aufgaben mit dem Werkzeug erledigt sind. Die Lebensgrenzen der Berufsphasen
   liegen knapp über der nächsten Kampfphase (0,7 / 0,35 → 0,69 / 0,34), damit der erste Treffer nach den Aufgaben die Kampfphase beginnt. Tod: sicher (die Bosse sind auch für Skiller).
   Instanz je Spieler (Schalter „etappe2_arena“ = Etappe 2 in seiner Welt, server/src/quests.ts), in normaler Stärke. Platzhalter bis zu den Modellen des Nutzers. */
if (etappeIrgendwo(2)) {
  BOSSE.kernbaum = { typ: "kernbaum", art: "schlaeger", tod: "sicher", phasen: [
    { ab: 1, ansagen: [{ name: "Wurzelpeitsche", bewegung: "wurzelpeitsche", alle: 4, felder: "linie", weite: 6, vorlauf: 3, schaden: [9, 15] }] },
    { ab: 0.7, text: "Die Rinde verhärtet! Schlag die drei Rindenplatten ab.", aufgaben: { beruf: "holzfaellerei", n: 3, schlaege: 10, xp: 30, text: "Die Rinde splittert – der Kernbaum ist verwundbar." }, ansagen: [{ name: "Wurzelpeitsche", bewegung: "wurzelpeitsche", alle: 4, felder: "linie", weite: 6, vorlauf: 3, schaden: [9, 15] }] },
    { ab: 0.69, text: "Faule Äste wachsen!", ansagen: [{ name: "Wurzelpeitsche", bewegung: "wurzelpeitsche", alle: 3, felder: "linie", weite: 6, vorlauf: 3, schaden: [9, 15] }, { name: "Astregen", bewegung: "ruf", sek: 6, felder: "ziel", weite: 1, vorlauf: 2, schaden: [8, 13] }] },
    { ab: 0.35, text: "Er gräbt sich ein! Hack die Splitterwurzel durch.", aufgaben: { beruf: "holzfaellerei", n: 1, schlaege: 28, xp: 60, text: "Die Splitterwurzel ist durch – der Kernbaum taumelt." }, ansagen: [{ name: "Wurzelschlag", bewegung: "wurzelpeitsche", sek: 2.5, felder: "ziel", weite: 1, vorlauf: 2, schaden: [10, 16] }] },
    { ab: 0.34, text: "Letzter Zorn!", hiebe: 1, ansagen: [{ name: "Blätterwirbel", bewegung: "blaetterwirbel", sek: 5, felder: "ring", weite: 3, vorlauf: 3, schaden: [12, 18], deckung: true }, { name: "Wurzelpeitsche", bewegung: "wurzelpeitsche", alle: 3, felder: "linie", weite: 6, vorlauf: 2, schaden: [9, 15] }] } ] };
  INSTANZEN.push({ id: "kernbaum_hain", vor: [6416, 7018] /* A3 Tod: Todeshaufen vor dem Zugang (welt/skillingbosse.json draussen) */, name: "Der Hain des Kranken Kernbaums", feld: [12384, 9600, 12415, 9631], schalter: "etappe2_arena", questStaerke: { leben: 1, schaden: 1, abwehr: 1 },
    gegner: [{ art: "kernbaum", x: 12400.5, y: 9614.5 }], text: "Der Hain schließt sich hinter dir. Die Bäume knarren, ohne dass Wind geht." });
  BOSSE.bohrwurm = { typ: "bohrwurm", art: "schlaeger", tod: "sicher", phasen: [
    { ab: 1, ansagen: [{ name: "Steinspucke", bewegung: "steinhagel", sek: 5, felder: "ziel", weite: 1, vorlauf: 3, schaden: [9, 15] }] },
    { ab: 0.7, text: "Er rollt sich zusammen! Baue die vier Erzplatten ab.", aufgaben: { beruf: "bergbau", n: 4, schlaege: 9, xp: 30, text: "Der Erzpanzer ist offen – der Steinbohrer ist verwundbar." }, ansagen: [{ name: "Steinspucke", bewegung: "steinhagel", sek: 5, felder: "ziel", weite: 1, vorlauf: 3, schaden: [9, 15] }] },
    { ab: 0.69, text: "Die Decke bröckelt! Such Deckung unter den Felsbögen.", ansagen: [{ name: "Einsturz", bewegung: "erdstoss", sek: 6, felder: "raum", vorlauf: 4, schaden: [10, 16], deckung: true }, { name: "Steinspucke", bewegung: "steinhagel", sek: 4, felder: "ziel", weite: 1, vorlauf: 2, schaden: [9, 15] }] },
    { ab: 0.35, text: "Er gräbt sich ein! Folge den Erschütterungen und grabe ihn aus.", eingraben: 4, aufgaben: { beruf: "bergbau", n: 2, schlaege: 14, xp: 50, text: "Der Steinbohrer taucht wieder auf." }, ansagen: [{ name: "Erschütterung", bewegung: "erdstoss", sek: 3, felder: "ziel", weite: 1, vorlauf: 2, schaden: [10, 16] }] },
    { ab: 0.34, text: "In die Enge getrieben!", ansagen: [{ name: "Rundumschlag", alle: 3, felder: "rundum", weite: 2, vorlauf: 2, schaden: [12, 18] }, { name: "Steinspucke", bewegung: "steinhagel", sek: 4, felder: "ziel", weite: 1, vorlauf: 2, schaden: [9, 15] }] } ] };
  INSTANZEN.push({ id: "bohrwurm_kaverne", vor: [7066, 5946] /* A3 Tod: Todeshaufen vor dem Stolleneingang in Steinhag (der Zugang liegt im Zunftstollen, unter Tage) */, name: "Die Kaverne des Steinbohrers", feld: [12416, 9600, 12447, 9631], schalter: "etappe2_arena", questStaerke: { leben: 1, schaden: 1, abwehr: 1 },
    gegner: [{ art: "bohrwurm", x: 12432.5, y: 9614.5 }], text: "Der Durchbruch bricht hinter dir zu. Etwas Großes mahlt durch den Fels." });
}
