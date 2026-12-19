/*
 * Riftmere – Quest G3 „Was das Wrack verschweigt“ (Phase 10), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-10.md. Kaufherr Jasper Kranich (Küstenhaus) vermisst eine Ladung aus dem Wrack am Strand.
 * Strandräuber im Wrack, eine Kiste mit dem Rabensiegel (der Rabenorden kaufte über Kielmund Splitter ein – B4/C-Bezug), die Klippenhöhlen, der Wrackkapitän (Instanz).
 * QUER: Bertold Krähe (Rabenmoor) und Merit Stahl (Graufurt) müssen den Fund sehen, bevor Kranich die Wahrheit hört.
 * Schalter wrackkapitaen_kajuete (Instanz, solange der Wrack-Teil läuft; danach die stärkere Fassung öffentlich oder als eigene Instanz).
 *
 * Questprüfung (Nutzer 09.12., doku/quests/questpruefung.html): „Lichter im Nebel“ (kielmund_lichter_im_nebel, #174) ist hier aufgegangen und ist der erste Teil:
 * Hafenmeisterin Ilka Bergh findet Kisten ohne Siegel, Wiebke Strand am Leuchtfeuer sah falsche Lichter, Strandräuber am Wrack, die Liste der Hehler geht an Kranich
 * (liste_geben, früher die Abgabe von „Lichter“). Danach schickt Kranich dich ins Wrack. Der Nutzer hat erlaubt, dass „Lichter“ damit hinter „Das rote Banner“ rückt.
 * Reihenfolge der Schritte: die alten G3-Schritte vorn, die aus „Lichter“ hinten angehängt (der Questmotor rechnet alte Stände nach Position um,
 * shared/quest_umbau.ts, #307); die Geschichte ordnet „nach“. Lohn und Questpunkte sind die Summe beider.
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Inhalte Phase 9/10, 9c0d16bd und e7f482af). Liste: doku/quests/g-bausteine.md.
 */
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";
import { G1 } from "./quest_g1";
import { B4 } from "./quest_b4";
import { KIELMUND, WRACK, HOEHLE, BERTOLD, MERIT } from "./quest_g_orte";
import { ILKA, WIEBKE, KAI_KISTEN, LICHTER, HEHLERLISTE, tschuess } from "./quest_kielmund";

export const G3 = "kueste_was_das_wrack_verschweigt";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
const ZEUGEN = ["bertold", "merit"];
/** Lichtplätze der Schmuggler (früher „Lichter im Nebel“) */
const LI = ["licht_1", "licht_2", "licht_3"];
const LICHT_TEXT = [
  "Am Ende der Mole: ein Stück Kerze in einer Laterne, mit Ruß geschwärzt. Wer hier ein Licht schwenkt, sieht man vom Meer aus weit.",
  "Zwischen den Klippen: ein zweiter Lichtplatz. Hier hat jemand gewartet – Fußspuren, Pfeifenasche, ein leerer Krug.",
  "Am Strand vor dem Wrack: das dritte Zeichen. Schleifspuren führen zu den Felsen, als hätte man Kisten gezogen.",
];
const HILFE = ["Das Wrack am Strand, südlich vom Hafen. Strandräuber hausen drin. Eine Kiste gehört dem Haus – oder hat es einmal.",
  "Was du darin findest, zeig es denen, die sich damit auskennen. Ich bin Kaufmann, kein Gelehrter.", "Und die Höhlen in den Klippen … man sagt, der Kapitän des Wracks spukt dort. Ich glaube nicht an Geister. Meine Leute schon."];
/** der Wrack-Teil beginnt, sobald Kranich die Liste hat */
const WRACK_TEIL: Bed = { ...LAEUFT, erledigt: ["liste_geben"] };

const { buch, schritte } = questInhalt(G3);
export const QUEST_G3: QuestDef = {
  id: G3, ...buch,
  geber: "ilka", abgabe: "kranich",
  figuren: [
    ILKA, WIEBKE,
    { id: "kranich", name: "Jasper Kranich", modell: "npcmann3d", x: KIELMUND.kaufherr[0], y: KIELMUND.kaufherr[1], blick: [0, 1] },
    { id: "bertold", name: "Bertold Krähe", modell: "npc.bertold", x: BERTOLD[0], y: BERTOLD[1], blick: [0, 1] },
    { id: "merit", name: "Merit Stahl", modell: "npc.merit", x: MERIT[0], y: MERIT[1], blick: [0, 1] },
  ],
  voraussetzungen: [
    { text: "„Die Südstraße“ abgeschlossen", wenn: { quest: { id: G1, phase: ["fertig"] } } },
    { text: "„Das rote Banner“ abgeschlossen", wenn: { quest: { id: B4, phase: ["fertig"] } } },
    { text: "Heldenlevel 35", wenn: { heldenlevel: 35 } },
  ],
  schritte: [
    /* der Wrack-Teil (alte G3-Schritte, vorn) – erst, wenn Kranich die Liste hat */
    { id: "raeuber_saebel", ...schritte["raeuber_saebel"], ereignis: { art: "erlegen", typ: "strandraeuber_saebel" }, anzahl: 2, nach: ["liste_geben"], wo: WRACK.raeuber, gruppe: "wrackraeuber" },
    { id: "raeuber_armbrust", ...schritte["raeuber_armbrust"], ereignis: { art: "erlegen", typ: "strandraeuber_armbrust" }, anzahl: 2, nach: ["liste_geben"], wo: WRACK.raeuber, gruppe: "wrackraeuber" },
    { id: "kiste", ...schritte["kiste"], ereignis: { art: "objekt", id: "g3_kiste" }, nach: ["raeuber_saebel", "raeuber_armbrust"], wo: WRACK.kiste },
    { id: "bertold", ...schritte["bertold"], ereignis: { art: "antwort" }, nach: ["kiste"], bei: "bertold", gruppe: "zeugen" },
    { id: "merit", ...schritte["merit"], ereignis: { art: "antwort" }, nach: ["kiste"], bei: "merit", gruppe: "zeugen" },
    { id: "kapitaen", ...schritte["kapitaen"], ereignis: { art: "erlegen", typ: "wrackkapitaen" }, nach: ZEUGEN, wo: HOEHLE.kapitaen },
    { id: "logbuch", ...schritte["logbuch"], ereignis: { art: "objekt", id: "g3_logbuch" }, nach: ["kapitaen"], wo: HOEHLE.logbuch },
    /* früher „Lichter im Nebel“ – hinten angehängt, in der Geschichte zuerst; IDs wie dort */
    { id: "kisten", ...schritte["kisten"], ereignis: { art: "objekt", id: "kl_kisten" }, wo: KAI_KISTEN },
    { id: "wiebke", ...schritte["wiebke"], ereignis: { art: "antwort" }, bei: "wiebke" },
    ...LI.map((id, i) => ({ id, ...schritte[id], ereignis: { art: "objekt" as const, id: "kl_" + id }, nach: ["wiebke"], gruppe: "lichter", wo: LICHTER[i] })),
    { id: "raeuber", ...schritte["raeuber"], ereignis: { art: "erlegen", typ: "strandraeuber_saebel" }, anzahl: 2, nach: LI, wo: WRACK.raeuber },
    { id: "liste", ...schritte["liste"], ereignis: { art: "objekt", id: "kl_liste" }, nach: ["raeuber"], wo: HEHLERLISTE },
    { id: "liste_geben", ...schritte["liste_geben"], ereignis: { art: "antwort" }, nach: ["liste", "kisten"], bei: "kranich", wo: "kranich" },
  ],
  objekte: [
    { id: "g3_logbuch", name: "Logbuchseite", x: HOEHLE.logbuch[0], y: HOEHLE.logbuch[1], modell: "stelle", tat: "untersuchen", tatText: "Die Seite lesen", weit: 2.5,
      text: "„Morgenstern, letzte Fahrt. Ladung: 40 Säckchen. Abnehmer: die Insel. Bezahlung: Federn.“ Darunter, zittrig: „Sie sagen, die Federn machen stark. Sie machen nur kalt.“",
      schon: "Die Logbuchseite der „Morgenstern“.", sonst: [{ wenn: NEU, text: "Eine Seite Papier, feucht und gewellt." }, { wenn: FERTIG, text: "Die Logbuchseite der „Morgenstern“." },
        { wenn: { offen: ["logbuch"] }, text: "Der Kapitän steht zwischen dir und dem Tisch." }] },
    { id: "g3_kiste", name: "Kiste im Wrack", x: WRACK.kiste[0], y: WRACK.kiste[1], modell: "stelle", tat: "untersuchen", tatText: "Die Kiste öffnen", weit: 2.5, geben: [{ g: "wrackkiste" }],
      text: "Unter nassem Segeltuch: Splitter, sorgfältig in Säckchen genäht. Und eine kleine Kiste, das Siegel schwarz – ein Rabe über einem Kreis aus Steinen. Darin Rechnungen über Splitter, gekauft über Kielmund.",
      schon: "Die Kiste ist leer.", sonst: [{ wenn: NEU, text: "Eine Kiste im Bauch des Wracks, mit Ketten gesichert." }, { wenn: FERTIG, text: "Die Kiste ist leer." }, { wenn: { offen: ["kiste"] }, text: "Die Strandräuber hocken auf der Kiste." }] },
    { id: "kl_kisten", name: "Kisten ohne Siegel", x: KAI_KISTEN[0], y: KAI_KISTEN[1], modell: "stelle", tat: "untersuchen", tatText: "Die Kisten untersuchen", weit: 2.5,
      text: "Salz, Gewürze, zwei Ballen feiner Stoff. Keine Marke, kein Siegel. Am Holz klebt Sand – Strandsand, nicht Kaisand.", schon: "Die Kisten hast du gesehen.",
      sonst: [{ wenn: NEU, text: "Kisten am Kai. Die Hafenmeisterin lässt keinen ran." }, { wenn: FERTIG, text: "Die Kisten sind fort – beschlagnahmt." }] },
    ...LI.map((id, i) => ({ id: "kl_" + id, name: "Lichtplatz", x: LICHTER[i][0], y: LICHTER[i][1], modell: "stelle", tat: "untersuchen" as const, tatText: "Den Platz untersuchen", weit: 2.5,
      text: LICHT_TEXT[i] + " ({n:lichter})", schon: "Hier warst du schon.",
      sonst: [{ wenn: NEU, text: "Steine, Sand, Möwendreck." }, { wenn: FERTIG, text: "Hier brennt kein Licht mehr." }, { wenn: { offen: ["wiebke"] }, text: "Steine, Sand, Möwendreck. Wonach suchst du eigentlich?" }] })),
    { id: "kl_liste", name: "Kiste der Strandräuber", x: HEHLERLISTE[0], y: HEHLERLISTE[1], modell: "stelle", tat: "untersuchen", tatText: "Die Kiste durchsuchen", weit: 2.5,
      text: "Unter Tauen und leeren Flaschen: ein gefaltetes Blatt. Namen, Mengen, Preise – und ganz oben ein Kontor im Kaufmannsviertel von Kielmund.", schon: "Die Liste hast du gelesen.",
      sonst: [{ wenn: NEU, text: "Eine Kiste voller Tauwerk." }, { wenn: FERTIG, text: "Leer." }, { wenn: { offen: ["raeuber"] }, text: "Die Strandräuber lassen dich nicht an ihre Kiste." }] },
  ],
  /* Ilka: Hafenmeisterin, scharf, genau, hasst Unordnung. Wiebke: wie in G2 – still, beobachtet das Meer.
   * Kranich: höflich, rechnet, kühl, politisch. Bertold: schwer, erkennt das Zeichen sofort. Merit: förmlich, wird hart, wenn es um die Wacht geht. */
  dialoge: {
    ilka: {
      reden: [
        { wenn: { ...NEU, voraussetzungen: true }, zeilen: ["Zwölf Kisten. Zwölf. Und keine einzige mit dem Siegel des Küstenhauses.", "Jemand bringt Ware an Land, ohne Zoll. Am helllichten Tag stehen sie dann auf meinem Kai."],
          antworten: ["annehmen", "spaeter"] },
        { wenn: NEU, zeilen: ["Jedes Schiff ein Eintrag, jede Kiste ein Siegel. So hält man einen Hafen sauber."], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Seit Kranich das Kontor geschlossen hat, sind alle Kisten gesiegelt. Fast schon langweilig. Fast."], antworten: ["tschuess"] },
        { wenn: WRACK_TEIL, zeilen: ["Kranich hat das Kontor geschlossen. Und jetzt schickt er dich ins Wrack, höre ich. Sieh dich vor – die Strandräuber kommen wieder."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["liste"] }, zeilen: ["Eine Liste? Bring sie Kranich ins Haus der Küstenhäuser. Wenn ein Kaufmann dahintersteckt, muss der Rat das entscheiden, nicht ich."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["kisten"] }, zeilen: ["Strandsand, sagst du? Dann kommen sie nicht über den Kai, sondern über den Strand. Frag Wiebke am Leuchtfeuer – sie sieht nachts mehr als wir alle."], antworten: ["tschuess"] },
        { zeilen: ["Die Kisten da drüben. Sieh sie dir an, aber fass nichts an."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "annehmen", text: "Ich finde heraus, wer schmuggelt. (Quest annehmen)", folge: [{ f: { start: true, zeilen: ["Gut. Sieh dir die Kisten an. Und dann such, woher sie kommen.", "Wenn du jemanden findest: Der Rat sitzt im Haus der Küstenhäuser. Jasper Kranich wird es wissen wollen."] } }] },
        { id: "spaeter", text: "Jetzt nicht.", folge: [{ f: { anbieten: true, zeilen: ["Dann zähl ich eben weiter."] } }] },
        tschuess("Halt deine Kisten gesiegelt."),
      ],
    },
    wiebke: {
      reden: [
        { wenn: { ...LAEUFT, offen: ["wiebke"] }, zeilen: ["Du kommst aus Kielmund? Um diese Zeit?", "Setz dich. Das Feuer brennt, das Meer ist ruhig. Fast."], antworten: ["lichter_fragen", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["wiebke"], offen: ["liste_geben"] }, zeilen: ["Drei Lichter. An der Mole, in den Klippen, am Wrack. Immer in dieser Reihenfolge."], antworten: ["tschuess"] },
        { zeilen: ["Das Feuer brennt. Solange es brennt, ist alles gut."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "lichter_fragen", text: "Hast du nachts etwas Ungewöhnliches gesehen? Lichter auf dem Wasser?", folge: [{ f: { erledige: ["wiebke"],
          zeilen: ["Wiebke nickt langsam. „Lichter. Nicht meins. Drei, die sich antworten.“", "Eins am Ende der neuen Mole. Eins zwischen den Klippen. Eins unten am Wrack.",
          "Wer sie sieht, denkt, es sei mein Feuer – und steuert falsch. Oder richtig, wenn er weiß, wohin. Das gefällt mir nicht."] } }] },
        tschuess("Geh vorsichtig über die Klippen."),
      ],
    },
    kranich: {
      reden: [
        { wenn: { ...LAEUFT, alle: true }, zeilen: ["Du bist zurück. Und dein Gesicht sagt mir, dass ich die Wahrheit nicht mögen werde."], antworten: ["bericht"] },
        { wenn: { ...LAEUFT, erledigt: ["liste", "kisten"], offen: ["liste_geben"] }, zeilen: ["Du bringst mir etwas vom Hafen. Ilka hat dich angekündigt.", "Zeig her."], antworten: ["liste_geben"] },
        { wenn: { ...LAEUFT, erledigt: ["kiste"] }, zeilen: ["Eine Kiste mit einem Raben? Ich kenne das Zeichen nicht. Zeig sie denen, die es kennen."], antworten: ["hilfe", "tschuess"] },
        { wenn: WRACK_TEIL, zeilen: ["Das Wrack, südlich vom Hafen. Sei vorsichtig."], antworten: ["hilfe", "tschuess"] },
        { wenn: LAEUFT, zeilen: ["Schmuggler? Ilka sieht überall Schmuggler. …Meistens hat sie recht."], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Splitter für Raben. Unter meiner Flagge. Ich prüfe jetzt jede Kiste selbst."], antworten: ["tschuess"] },
        { zeilen: ["Kielmund handelt mit allem, was schwimmt. Aber es handelt ehrlich."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "liste_geben", text: "Die Liste der Hehler, aus dem Lager der Strandräuber am Wrack.", folge: [{ f: { erledige: ["liste_geben"],
          zeilen: ["Kranich liest. Bei einem Namen bleibt sein Finger stehen.", "Harmsen. Mein Nachbar im Kaufmannsviertel. Wir haben zusammen im Rat gesessen.",
            "…Das Kontor wird geschlossen. Heute noch. Und Ilka bekommt, was ihr zusteht.",
            "Er sieht zum Fenster, zum Strand. „Das Wrack da unten. Unser Schiff, offiziell. Inoffiziell … hatte es eine Ladung, die nicht in meinen Büchern stand.“",
            "„Die Strandräuber hocken darauf. Geh hinein. Diskret, wenn's geht. Ich will wissen, was es war.“"] } }] },
        { id: "hilfe", text: "Wie war das noch?", folge: [{ f: { weiter: true, zeilen: HILFE } }] },
        { id: "bericht", text: "Dein Schiff fuhr Splitter für den Rabenorden.", folge: [{ f: { abschluss: true, zeilen: ["Kranich setzt sich. Er sagt lange nichts.", "Für jeden Splitter eine Feder, schreiben die. Und mein Kapitän hat mitgemacht.",
          "Das Haus Kranich ist dir etwas schuldig. Und es wird sich merken, wer seinen Namen sauber gehalten hat."] } }] },
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: ["Gute Geschäfte."] } }] },
      ],
    },
    bertold: {
      reden: [
        { wenn: { ...LAEUFT, erledigt: ["kiste"], offen: ["bertold"], hat: "wrackkiste" }, zeilen: ["Du kommst von der Küste? Mit Salz im Haar? Was bringst du mir?"], antworten: ["wrackkiste_bertold", "tschuess"] },
        { zeilen: ["Geh mit trockenen Füßen."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "wrackkiste_bertold", text: "Die Kiste mit dem Rabensiegel zeigen.", wenn: { hat: "wrackkiste" }, folge: [{ f: { erledige: ["bertold"], zeilen: ["Bertold muss das Siegel nicht einmal brechen. Er kennt es.",
          "Der Orden hat über das Meer eingekauft. Auch nach dem Obersten. Das heißt: Es gibt noch welche. Irgendwo."] } }] },
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: ["Geh mit trockenen Füßen."] } }] },
      ],
    },
    merit: {
      reden: [
        { wenn: { ...LAEUFT, erledigt: ["kiste"], offen: ["merit"], hat: "wrackkiste" }, zeilen: ["Du hast etwas aus Kielmund mitgebracht? Zeig her."], antworten: ["wrackkiste_merit", "tschuess"] },
        { zeilen: ["Für die Wacht."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "wrackkiste_merit", text: "Die Kiste mit dem Rabensiegel zeigen.", wenn: { hat: "wrackkiste" }, folge: [{ f: { erledige: ["merit"], zeilen: ["Merit blättert die Rechnungen durch. Ihr Kiefer wird hart.",
          "Der Kapitän hat unterschrieben. Mit dem Zeichen der Wacht – ein ehemaliger Seemann der Wacht. Er wusste, was er fuhr.", "Such ihn. Lebendig oder nicht – er muss Rede stehen."] } }] },
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: ["Für die Wacht."] } }] },
      ],
    },
  },
  /* Boss-Regel (#116): im Wrack-Teil der Quest allein und schwächer, danach öffentlich oder eigene Instanz */
  schalter: { wrackkapitaen_kajuete: WRACK_TEIL, wrackkapitaen_danach: FERTIG },
  punkte: 3,
  /* Questprüfung 09.12. (#307): „kielmund_lichter_im_nebel“ ist hier aufgegangen – alte Stände rechnet der Motor beim Login um; „(abgabe)“ = die alte Abgabe von A, gesetzt, wenn A fertig war */
  nimmtAuf: [{ id: "kielmund_lichter_im_nebel", punkte: 1, schritte: [{ alt: "kisten", neu: "kisten" }, { alt: "wiebke", neu: "wiebke" }, { alt: "licht_1", neu: "licht_1" }, { alt: "licht_2", neu: "licht_2" }, { alt: "licht_3", neu: "licht_3" }, { alt: "raeuber", neu: "raeuber", anzahl: 2 }, { alt: "liste", neu: "liste" }, { alt: "(abgabe)", neu: "liste_geben" }] }],
  belohnungAlt: { xp: { staerke: 3000, geschick: 3000, defense: 3000 }, splitter: 800 },
};
