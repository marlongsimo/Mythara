/*
 * Riftmere – die Einsteiger-Insel „Ankerholm“ (#190, Ausgabe 2, doku/konzepte/einsteiger-insel.md): Quest „Gestrandet auf Ankerholm“, Daten für den Quest-Baukasten (shared/questbau.ts).
 * Die Auswanderer-Seeschwalbe läuft im Splittersturm vor Ankerholm auf Grund. Man flickt sie (Mast, Beschläge, Proviant), lernt bei Hauke Morn kämpfen,
 * vertreibt die Plünderer des „Schwarzen Ole“, wählt seinen Weg und legt mit Telse ab (Abschluss auf der Insel). Nach einem Bildwechsel steht man in der Waldmark,
 * ohne Begrüßung – Quest 1 spricht einen an wie heute (KANON d484b2d46, #191).
 * NUR WIE EINE QUEST GEBAUT (Nutzer, 28.11.): zählt nirgends als Quest – keine Questpunkte, nicht im Questbuch, nicht in Quest-Zählern (QuestDef.einsteiger, Systeme 9eb8098aa).
 * Acht Abschnitte (der achte ist der Abschluss bei Telse; im Questlog je ein Satz, Gruppen), etwa 12 Minuten. Jeder Abschnitt erklärt die Bedienung in einem Satz (HILFE, für die Oberfläche).
 * Im Spiel (A3), aber nur für neue Figuren mit dem Merker „ankerholm“ (Systeme, shared/ankerholm.ts; Schalter AUS bis A3). Alte Helden sehen die Quest nie.
 * Die Wahl der Ausrüstung: als ganzer Satz im Abschlussfenster bei Telse (belohnung.wahl, KANON „Belohnung zur Auswahl“). Nach dem Abholen: QuestDef.ankunft (Bildwechsel in die Waldmark).
 * Die Stellen sind Welts gebaute Insel (welt/ankerholm_orte.json). Integration: Kiefer und Kiefernstamm, Schiffsbeschläge, Plünderer und Schwarzer Ole.
 */
import type { QuestDef, Bed, QuestFigur, Geben, WahlOption } from "./questbau";
import { ANKERHOLM as INSEL } from "./ankerholm";  /* Merker; die Insel-Lage selbst trägt Integration ein */
import { HEIM } from "./wegstein";

type Feld = [number, number];
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
const L = (offen: string[], erledigt: string[] = []): Bed => ({ ...LAEUFT, offen, erledigt });

/* ───── Stellen: Welts gebaute Insel (welt/ankerholm_orte.json, Region „ankerholm“, Ursprung 12160 | 9600) ───── */
export const ANKERHOLM = {
  wrack: [12224, 9705.5] as Feld, feuer: [12240, 9700] as Feld, kochplatz: [12248, 9700] as Feld, steg: [12264.5, 9716.9] as Feld,   /* Südstrand */
  hain: [12238, 9662] as Feld,                                                  /* Kiefernhain in der Mitte (8 Kiefern) */
  adern: [12284, 9662] as Feld, schmiede: [12276, 9674] as Feld,                /* Felsen im Osten: 2 Kupferadern, Schmiede (Esse, Amboss) */
  leuchtfeuer: [12244, 9624] as Feld, puppen: [12244, 9636.5] as Feld,          /* Nordspitze: Leuchtfeuer der Wacht, Übungsplatz */
  bucht: [12212, 9642] as Feld,                                                 /* Bucht der Plünderer */
};
const O = ANKERHOLM;

/* ───── Figuren ───── */
const TELSE: QuestFigur = { id: "telse_brack", name: "Kapitänin Telse Brack", modell: "npc.hafen_frau", x: 12237, y: 9703, blick: [1, 0] };
const ARVID: QuestFigur = { id: "arvid_thorn", name: "Arvid Thorn", modell: "npc.schmied", x: 12273, y: 9676.5, blick: [0, 1] };
const MERLE: QuestFigur = { id: "merle_haff", name: "Merle Haff", modell: "npc.moewen_fischerin", x: 12248, y: 9702.5, blick: [0, -1] };
const HAUKE: QuestFigur = { id: "hauke_morn", name: "Hauke Morn", modell: "npc.passwaechter", x: 12247, y: 9633, blick: [0, 1] };

/* ───── Gegenstände ───── */
const G = (g: string, name: string): Geben => ({ g, name, fehlt: true });
/** n Würmer als Köder (der Motor gibt je Eintrag einen) */
const WUERMER = (n: number): Geben[] => Array.from({ length: n }, () => ({ g: "wurm", name: "ein Wurm" }));
const UEBUNG = [{ g: "ritterschwert" }, { g: "rundschild" }, { g: "jagdbogen" }, { g: "hirtenstab" }];   /* Haukes Leihwaffen, er nimmt sie zurück (auch aus der Hand) */
/** Die eigene Ausrüstung: ein ganzer Satz zur Wahl im Abschlussfenster bei Telse (#190) */
const SAETZE: WahlOption[] = [
  { id: "nah", name: "Weg des Schwertes", g: "ritterschwert", mit: [{ g: "rundschild" }, { g: "lederpanzer" }] },
  { id: "fern", name: "Weg des Bogens", g: "jagdbogen", mit: [{ g: "lederpanzer" }] },
  { id: "magie", name: "Weg des Stabes", g: "hirtenstab", mit: [{ g: "magiepanzer" }] },
];

export const ANKERHOLM_QUEST = "ankerholm_gestrandet";

/** Ein Satz Bedienung je Abschnitt (Gruppe): am Rechner / am Handy. Die Oberfläche zeigt ihn unter dem Zielpfeil (#190). */
export const ANKERHOLM_HILFE: Record<string, { pc: string; handy: string }> = {
  gestrandet: { pc: "Klick auf den Boden, um dorthin zu laufen. Ziehe mit der rechten Maustaste, um die Kamera zu drehen. Zum Sprechen klickst du eine Figur mit der rechten Maustaste an und wählst „Sprechen“.",
    handy: "Tippe auf den Boden, um dorthin zu laufen. Wische mit einem Finger, um die Kamera zu drehen (zwei Finger zoomen). Zum Sprechen drückst du lange auf eine Figur und wählst „Sprechen“." },
  mast: { pc: "Klick einen Baum an, um ihn mit dem Holzbeil zu fällen. Die Stämme landen in deinem Rucksack.", handy: "Tippe einen Baum an, um ihn mit dem Holzbeil zu fällen. Die Stämme landen in deinem Rucksack." },
  beschlaege: { pc: "Klick eine Erzader an, um sie abzubauen. An der Esse schmilzt du Erz zu Barren, am Amboss schmiedest du daraus. Wähle dort im Fenster, was du herstellen willst.",
    handy: "Tippe eine Erzader an, um sie abzubauen. An der Esse schmilzt du Erz zu Barren, am Amboss schmiedest du daraus. Wähle dort im Fenster, was du herstellen willst." },
  proviant: { pc: "Klick die Fischstelle am Steg an, um zu angeln. Am Feuer brätst du den Fang. Essen heilt: Klick dazu den Fisch im Rucksack an.",
    handy: "Tippe die Fischstelle am Steg an, um zu angeln. Am Feuer brätst du den Fang. Essen heilt: Tippe dazu den Fisch im Rucksack an." },
  lehre: { pc: "Leg eine Waffe an: Öffne den Rucksack, klick die Waffe an und wähle „Anlegen“. Dann klick eine Übungspuppe an. Jede Puppe zeigt mit ihrer Farbe, welche Kampfart sie spürt.",
    handy: "Leg eine Waffe an: Öffne den Rucksack, tippe die Waffe an und wähle „Anlegen“. Dann tippe eine Übungspuppe an. Jede Puppe zeigt mit ihrer Farbe, welche Kampfart sie spürt." },
  pluenderer: { pc: "Klick einen Gegner an, um ihn anzugreifen. Leuchtet der Boden rot, geh aus dem Kreis. Klick Beute am Boden an, um sie aufzuheben.",
    handy: "Tippe einen Gegner an, um ihn anzugreifen. Leuchtet der Boden rot, lauf aus dem Kreis. Tippe Beute am Boden an, um sie aufzuheben." },
  zurueck: { pc: "Sprich mit Hauke, um ihm die Übungswaffen zurückzugeben. Was du in der Hand hältst, nimmt er auch.", handy: "Sprich mit Hauke, um ihm die Übungswaffen zurückzugeben. Was du in der Hand hältst, nimmt er auch." },
  ablegen: { pc: "Sprich mit Telse. Im Abschlussfenster wählst du deinen Weg: Schwert, Bogen oder Stab. Danach bringt dich die Seeschwalbe in die Waldmark.",
    handy: "Sprich mit Telse. Im Abschlussfenster wählst du deinen Weg: Schwert, Bogen oder Stab. Danach bringt dich die Seeschwalbe in die Waldmark." },
};

/* Telse: rau, knapp, Seemannsflüche ohne Fluchworte, im Grunde fürsorglich. Arvid: ruhig, spricht über Werkstücke wie über Menschen.
 * Merle: fröhlich, redet beim Arbeiten, Küstenkind. Hauke: alt, langsam, einsam, freut sich über Gesellschaft, mehr als er zeigt. */
export const QUEST_ANKERHOLM: QuestDef = {
  id: ANKERHOLM_QUEST, titel: "Gestrandet auf Ankerholm", ort: "Ankerholm · Waldmark", start: "Sprich mit Kapitänin Telse Brack am Feuer der Mannschaft.",
  logNeu: "Du kommst am Feuer der Mannschaft zu dir. Hinter dir liegt die Seeschwalbe schief auf dem Riff, der Mast gebrochen.",
  logAngeboten: "Kapitänin Telse Brack sitzt am Feuer der Mannschaft.",
  logAbgabe: "Die Seeschwalbe ist geflickt. Bring Telse die Beschläge und leg mit ihr ab: Sie bringt dich in die Waldmark.",
  logFertig: "Ankerholm liegt hinter dir. Die Seeschwalbe hat dich in die Waldmark gebracht, um die Splitterlande zu erkunden.",
  geber: "telse_brack",
  einsteiger: true, /* zählt nirgends als Quest (Nutzer, KANON): keine Questpunkte, keine Meldungen „Neue Quest“/„Quest abgeschlossen“, Abschlussfenster „Bereit zum Ablegen“ */
  voraussetzungen: [{ text: "Neu in den Splitterlanden (Ankunft mit der Seeschwalbe)", wenn: { merker: INSEL.merker } }],
  ankunft: { ...HEIM },
  figuren: [TELSE, ARVID, MERLE, HAUKE],
  schritte: [
    /* 1. Gestrandet */
    { id: "telse_brack", text: "Telse am Feuer der Mannschaft finden", ereignis: { art: "antwort" }, gruppe: "gestrandet", bei: "telse_brack", wo: "telse_brack",
      log: "Die Seeschwalbe ist auf Grund gelaufen. Lauf zum Feuer der Mannschaft am Strand und sprich mit Kapitänin Telse Brack." },
    /* 2. Ein neuer Mast */
    { id: "kiefern", text: "Drei Kiefernstämme fällen", ereignis: { art: "sammeln", ziel: "kiefer" }, anzahl: 3, nach: ["telse_brack"], gruppe: "mast", wo: O.hain,
      log: "Telse braucht einen neuen Mast. Fäll im Kiefernhain drei Kiefern ({n:kiefern})." },
    { id: "mast", text: "Die Stämme zu Telse bringen", ereignis: { art: "antwort" }, nach: ["kiefern"], gruppe: "mast", bei: "telse_brack", wo: "telse_brack",
      log: "Bring Telse die drei Kiefernstämme." },
    /* 3. Beschläge */
    { id: "erz", text: "Ein Kupfererz abbauen", ereignis: { art: "sammeln", ziel: "kupfer" }, anzahl: 1, nach: ["mast"], gruppe: "beschlaege", bei: "arvid_thorn", wo: O.adern,
      log: "Für den Mast braucht es Beschläge. Hol dir bei Arvid Thorn in der Schmiede im Osten eine Spitzhacke und bau an den Kupferadern ein Kupfererz ab." },
    { id: "barren", text: "Einen Kupferbarren schmelzen", ereignis: { art: "herstellen", rezept: "barren_kupfer" }, nach: ["erz"], gruppe: "beschlaege", wo: O.schmiede,
      log: "Schmilz an der Esse einen Kupferbarren. Als Brennholz nimmst du Arvids Treibholz." },
    { id: "beschlaege", text: "Schiffsbeschläge schmieden", ereignis: { art: "herstellen", rezept: "schiffsbeschlaege" }, nach: ["barren"], gruppe: "beschlaege", wo: O.schmiede,
      log: "Schmiede am Amboss die Schiffsbeschläge." },
    /* 4. Proviant */
    { id: "fische", text: "Zwei Bachlinge fangen", ereignis: { art: "sammeln", ziel: "bachling" }, anzahl: 2, nach: ["beschlaege"], gruppe: "proviant", bei: "merle_haff", wo: O.steg,
      log: "Die Mannschaft hat Hunger. Hol dir bei Merle Haff am Kochplatz eine Angel und fang am Steg zwei Bachlinge ({n:fische})." },
    { id: "braten", text: "Zwei Bachlinge braten", ereignis: { art: "herstellen", rezept: "fisch_bachling_gebraten" }, anzahl: 2, nach: ["fische"], gruppe: "proviant", wo: O.feuer,
      log: "Brat die Bachlinge am Feuer der Mannschaft ({n:braten})." },
    { id: "kosten", text: "Merle kosten lassen", ereignis: { art: "antwort" }, nach: ["braten"], gruppe: "proviant", bei: "merle_haff", wo: "merle_haff",
      log: "Lass Merle einen gebratenen Bachling kosten. Den anderen behältst du – Essen heilt." },
    /* 5. Haukes Lehre */
    { id: "puppe_nah", text: "Die rote Puppe mit dem Schwert treffen", ereignis: { art: "treffen", ziel: "puppe_nah", waffe: "nah" }, nach: ["kosten"], gruppe: "lehre", bei: "hauke_morn", wo: O.puppen,
      log: "Am alten Leuchtfeuer im Norden lebt Hauke Morn. Hol dir bei ihm Übungswaffen, leg das Trainingsschwert an und triff die rote Puppe." },
    { id: "puppe_fern", text: "Die grüne Puppe mit dem Bogen treffen", ereignis: { art: "treffen", ziel: "puppe_fern", waffe: "fern" }, nach: ["puppe_nah"], gruppe: "lehre", wo: O.puppen,
      log: "Leg den Trainingsbogen an und triff die grüne Puppe." },
    { id: "puppe_magie", text: "Die blaue Puppe mit dem Stab treffen", ereignis: { art: "treffen", ziel: "puppe_magie", waffe: "magie" }, nach: ["puppe_fern"], gruppe: "lehre", wo: O.puppen,
      log: "Leg den Trainingsstab an und triff die blaue Puppe." },
    /* 6. Die Plünderer */
    { id: "pluenderer", text: "Drei Plünderer vertreiben", ereignis: { art: "erlegen", typ: "pluenderer" }, anzahl: 3, nach: ["puppe_magie"], gruppe: "pluenderer", wo: O.bucht,
      log: "Die Splitter des Sturms locken Plünderer an. Vertreib in der Bucht im Nordwesten drei von ihnen ({n:pluenderer})." },
    { id: "ole", text: "Den Schwarzen Ole besiegen", ereignis: { art: "erlegen", typ: "schwarzer_ole" }, nach: ["pluenderer"], gruppe: "pluenderer", wo: O.bucht,
      log: "Ihr Anführer, der Schwarze Ole, stellt sich dir. Wenn der Boden um ihn rot leuchtet, geh aus dem Kreis!" },
    /* 7. Die Wahl (Haukes Rat; gewählt wird im Abschlussfenster bei Telse) */
    { id: "zurueck", text: "Hauke die Übungswaffen zurückgeben", ereignis: { art: "antwort" }, nach: ["ole"], gruppe: "zurueck", bei: "hauke_morn", wo: "hauke_morn",
      log: "Die Plünderer sind fort. Gib Hauke seine Übungswaffen zurück – und überleg dir, welcher Weg deiner ist: Schwert, Bogen oder Stab." },
  ],
  /* Kiefer und Schiffsbeschläge gehören zur Insel (Integration: quest „ankerholm_gestrandet“) – erlaubt, solange die Aufgabe sie braucht */
  sperren: {
    sammeln: { kiefer: [{ wenn: NEU, text: "Eine gerade gewachsene Kiefer. Telse wird wissen, wofür man sie braucht." },
      { wenn: FERTIG, text: "Die Kiefern von Ankerholm haben genug gegeben." }, { wenn: { offen: ["telse_brack"] }, text: "Erst einmal zu Telse ans Feuer." }] },
    herstellen: { schiffsbeschlaege: [{ wenn: NEU, text: "Dafür fehlt dir noch der Auftrag." }, { wenn: FERTIG, text: "Die Seeschwalbe hat ihre Beschläge." },
      { wenn: { offen: ["mast"] }, text: "Erst der Mast, dann die Beschläge." }] },
  },
  dialoge: {
    telse_brack: {
      reden: [
        { wenn: { ...NEU, voraussetzungen: true }, zeilen: ["Telse zieht dich aus dem Wind ans Feuer. „Da bist du ja. Hab dich schon bei den Fischen gesehen.“",
          "Willkommen auf Ankerholm. Ein Stein mit einem Leuchtturm, mitten im Meer. Und wir sitzen drauf, mit einem Schiff ohne Mast."], antworten: ["annehmen"] },
        { wenn: L(["telse_brack"]), zeilen: ["Gut, du stehst. Das ist mehr, als ich vom Mast sagen kann."], antworten: ["telse_auftrag"] },
        { wenn: L(["mast"], ["kiefern"]), zeilen: ["Riecht nach Harz. Du warst im Hain."], antworten: ["staemme", "tschuess"] },
        { wenn: L(["kiefern"]), zeilen: ["Drei Kiefern aus dem Hain, gerade gewachsen. Mehr brauch ich nicht. Erstmal."], antworten: ["beil_neu", "tschuess"] },
        { wenn: { ...LAEUFT, alle: true }, zeilen: ["Der Mast steht, die Leute sind satt. Und du siehst aus, als wüsstest du jetzt, wohin.",
          "Gib mir die Beschläge, dann legen wir ab. Wir bringen dich zum Festland, in die Waldmark. Dort fangen alle an, die neu in die Splitterlande kommen. Von da an gehört die Welt dir: erkunde sie.",
          "Und in der Kiste da liegt Ausrüstung, die keiner mehr braucht. Such dir aus, was zu deinem Weg passt."], antworten: ["ablegen", "noch_nicht"] },
        { wenn: L(["zurueck"], ["mast"]), zeilen: ["Arvid sagt, ohne Beschläge hält mir der Mast keine halbe Stunde. Hilf ihm. Und dann hilf, wem du sonst begegnest. So geht das auf See."], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Die Segel stehen. Nimm dir aus der Kiste, was zu dir passt, dann geht es los."], antworten: ["tschuess"] },
        { zeilen: ["Was ist?"], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "annehmen", text: "Was ist passiert?", folge: [{ f: { start: true, erledige: ["telse_brack"], geben: [G("holzbeil_training", "Trainings-Holzbeil")],
          zeilen: ["Ein Splittersturm. Blaues Licht vom Himmel, wie Hagel. Hat den Mast in zwei Stücke gehauen, und das Riff hat den Rest gemacht.",
            "Keiner tot. Das ist was. Aber ohne Mast kommen wir hier nicht weg.", "Hier, ein Holzbeil. Im Hain stehen Kiefern. Fäll mir drei, gerade gewachsen, und bring sie her."] } }] },
        { id: "telse_auftrag", text: "Was soll ich tun?", folge: [{ f: { erledige: ["telse_brack"], geben: [G("holzbeil_training", "Trainings-Holzbeil")],
          zeilen: ["Ein neuer Mast. Hier, ein Holzbeil. Im Hain stehen Kiefern. Fäll mir drei und bring sie her."] } }] },
        { id: "beil_neu", text: "Ich habe kein Holzbeil mehr.", folge: [{ f: { geben: [G("holzbeil_training", "Trainings-Holzbeil")], zeilen: ["Hier ist noch eins. Halt es fest, das hier ist kein Laden."],
          nichtsZuGeben: ["Du hast doch eins. Sieh in deinen Rucksack."] } }] },
        { id: "staemme", text: "Hier sind drei Kiefernstämme.", folge: [{ f: { erledige: ["mast"], nehmen: [{ g: "stamm_kiefer", n: 3 }],
          zeilen: ["Telse wiegt einen Stamm in der Hand. „Gut. Gerade und zäh.“", "Aber ein Mast ohne Beschläge ist ein Baum mit Ehrgeiz. Arvid hat in den Felsen im Osten eine Schmiede gebaut. Geh ihm zur Hand."] } }] },
        { id: "ablegen", text: "Hier sind die Beschläge. Ich bin bereit, legen wir ab.", folge: [{ f: { abschluss: true, nehmen: [{ g: "schiffsbeschlaege" }],
          zeilen: ["Telse schlägt die Beschläge selbst an den Mast. „Alle Mann an Bord! Wir segeln! Und du: Nimm dir aus der Kiste, was zu dir passt.“",
            "Die Seeschwalbe gleitet vom Riff. Ankerholm wird klein, dann ist es nur noch ein Licht hinter euch.",
            "„Wir bringen dich geradewegs in die Waldmark. Sieh dich um, hilf, wo du kannst – die Splitterlande warten auf dich.“"] } }] },
        { id: "noch_nicht", text: "Noch nicht.", folge: [{ f: { zeilen: ["Dann beeil dich. Der Wind wartet nicht ewig."] } }] },
        { id: "tschuess", text: "Bis später.", folge: [{ f: { zeilen: ["Mhm."] } }] },
      ],
    },
    arvid_thorn: {
      reden: [
        { wenn: L(["erz"], ["mast"]), zeilen: ["Arvid sieht nicht auf. Er feilt an einer Schiene, die schon glatt ist.", "Telse schickt dich? Dann brauchen wir Beschläge. Kupfer. Hier wächst es aus dem Fels."], antworten: ["arvid_auftrag", "tschuess"] },
        { wenn: L(["beschlaege"], ["mast"]), zeilen: ["Das Kupfer ist weich. Man muss es nicht zwingen. Nur überreden."], antworten: ["arvid_auftrag", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["beschlaege"], verloren: "schiffsbeschlaege" }, zeilen: ["Die Beschläge sind weg? Dann eben noch einmal. Kupfer, Esse, Amboss. Du kennst den Weg."], antworten: ["arvid_auftrag", "tschuess"] }, /* Hotfix: verlorene Beschläge neu schmieden (Hammer und Treibholz fehlen sonst) */
        { wenn: { ...LAEUFT, erledigt: ["beschlaege"] }, zeilen: ["Ordentliche Arbeit. Telse wird es nicht sagen. Aber sie wird es merken."], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Der Mast hält. Ich hab nachgesehen. Zweimal."], antworten: ["tschuess"] },
        { zeilen: ["Arvid hämmert. Er hört dich nicht."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "arvid_auftrag", text: "Wie mache ich Beschläge?", folge: [{ f: { geben: [G("spitzhacke_training", "Trainings-Spitzhacke"), G("hammer", "Hammer"), { ...G("stamm_eiche", "Treibholz (Eichenstamm)"), gleich: "^stamm_(eiche|tanne|eibe|moorweide|kernbaum|weltenbaum)$" } /* nur Holz für die Esse (handwerk.ts HOLZ) – ein übriger Kiefernstamm zählt nicht, sonst kein Treibholz und kein Barren */],
          nichtsZuGeben: ["Du hast alles, was du brauchst. Erz von den grünen Adern, ein Scheit in die Esse, dann auf den Amboss."],
          zeilen: ["Erst das Erz. Ein Brocken von den grünen Adern da drüben reicht. Dann in die Esse damit, mit einem Scheit Treibholz. Daraus wird ein Barren.",
            "Den Barren auf den Amboss, mit dem Hammer hier. Dann hämmerst du ihn zu Beschlägen. Ich zeig's dir nicht, du siehst es ja."] } }] },
        { id: "tschuess", text: "Bis später.", folge: [{ f: { zeilen: ["Mhm."] } }] },
      ],
    },
    merle_haff: {
      reden: [
        { wenn: L(["fische"], ["beschlaege"]), zeilen: ["Merle winkt mit einem Holzlöffel. „Du! Ja, du! Hast du Hunger? Ich auch. Alle haben Hunger. Und ich hab nichts im Topf.“"], antworten: ["merle_auftrag", "tschuess"] },
        { wenn: L(["kosten"], ["braten"]), zeilen: ["Das riecht ja! Gib her, gib her. Ich muss doch probieren, ob's taugt."], antworten: ["kosten", "merle_auftrag", "tschuess"] }, /* Hotfix: beide Fische gegessen – Angel und Würmer gibt es wieder */
        { wenn: L(["braten"], ["fische"]), zeilen: ["Fisch beißt am liebsten früh. Oder spät. Oder dann, wenn du nicht hinsiehst."], antworten: ["merle_auftrag", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["kosten"] }, zeilen: ["Hast du Hauke schon getroffen? Der alte Mann am Leuchtfeuer? Er hat mir gewinkt. Ich glaub, er ist einsam."], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Iss was! Du bist ganz blass."], antworten: ["tschuess"] },
        { zeilen: ["Merle summt und rührt in einem leeren Topf."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "merle_auftrag", text: "Was brauchst du? (Angel und Würmer)", folge: [{ f: { geben: [G("angelrute", "Angelrute"), ...WUERMER(5)],
          zeilen: ["Fisch! Am Steg beißen Bachlinge. Hier, meine alte Angel, und Würmer. Zwei Fische, dann brätst du sie am Feuer.",
            "Und wenn einer schwarz wird: macht nichts, fang einen neuen. Das Meer ist voll."] } }] },
        { id: "kosten", text: "Hier, probier.", folge: [{ f: { erledige: ["kosten"], nehmen: [{ g: "fisch_bachling_gebraten" }],
          zeilen: ["Merle beißt ab, kaut, schließt die Augen.", "Gut! Salz fehlt. Aber gut! Den anderen behältst du. Wenn du verletzt bist, iss ihn. Essen heilt.",
            "Ach, und: Ich hab Licht am alten Leuchtfeuer gesehen. Oben im Norden. Da wohnt noch jemand."] } }] },
        { id: "tschuess", text: "Bis später.", folge: [{ f: { zeilen: ["Bis gleich!"] } }] },
      ],
    },
    hauke_morn: {
      reden: [
        { wenn: L(["puppe_nah"], ["kosten"]), zeilen: ["Ein alter Mann in einem Mantel der Wacht stützt sich auf einen Stock. „Besuch. Nach sieben Wintern. Und dann gleich ein ganzes Schiff.“",
          "Hauke Morn, Wacht von Ankerholm. Das Feuer hier hab ich am Brennen gehalten, damit keiner auf die Riffe läuft. Ihr seid trotzdem draufgelaufen."], antworten: ["hauke_auftrag", "tschuess"] },
        { wenn: L(["puppe_magie"], ["puppe_nah"]), zeilen: ["Drei Puppen, drei Wege. Rot für das Schwert, grün für den Bogen, blau für den Stab. Jede spürt nur ihre Art."], antworten: ["hauke_auftrag", "tschuess"] },
        { wenn: L(["ole"], ["puppe_magie"]), zeilen: ["Hörst du das? Rufe in der Bucht. Die Plünderer. Der Sturm hat Splitter auf die Insel geworfen, und die wollen sie haben.",
          "Ihr Anführer heißt Ole. Der Schwarze Ole. Er schlägt um sich, wenn man ihm zu nahe kommt. Dann tritt zurück."], antworten: ["hauke_auftrag", "tschuess"] }, /* Hotfix: verlorene Übungswaffen gibt er wieder aus (fehlt) */
        { wenn: L(["zurueck"], ["ole"]), zeilen: ["Der Schwarze Ole kommt nicht wieder. Das hab ich lange nicht gesehen.", "Du hast alle drei Wege versucht. Gib mir meine Übungswaffen zurück. Deine eigenen suchst du dir bei Telse aus."],
          antworten: ["zurueckgeben", "hauke_auftrag", "tschuess"] }, /* Hotfix: fehlt eine Übungswaffe, gibt er sie neu – sonst steckte „zurueckgeben“ fest */
        { wenn: { ...LAEUFT, erledigt: ["zurueck"] }, zeilen: ["Geh zur Seeschwalbe. Und grüß das Festland von mir. Vielleicht komm ich irgendwann nach."], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Das Feuer brennt noch."], antworten: ["tschuess"] },
        { zeilen: ["Hauke schaut aufs Meer."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "hauke_auftrag", text: "Kannst du mir zeigen, wie man kämpft?", folge: [{ f: { nichtsZuGeben: ["Du hast alles. Rot, grün, blau. Schwert, Bogen, Stab."],
          geben: [G("ritterschwert", "Trainingsschwert"), G("rundschild", "Trainingsschild"), G("jagdbogen", "Trainingsbogen"), G("hirtenstab", "Trainingsstab")],
          zeilen: ["Kämpfen? Hm. Die Splitterlande sind kein Ort für Leute, die es nicht können.",
            "Hier. Schwert und Schild, ein Bogen, ein Stab. Alles geliehen. Drüben auf dem Platz stehen drei Puppen: Erst das Schwert an die rote, dann der Bogen an die grüne, dann der Stab an die blaue."] } }] },
        { id: "zurueckgeben", text: "Hier sind deine Übungswaffen zurück.", folge: [{ f: { erledige: ["zurueck"], nehmen: UEBUNG,
          zeilen: ["Hauke nimmt Schwert, Schild, Bogen und Stab und hängt sie an die Wand, ordentlich, wie man es in der Wacht lernt.",
            "Welcher Weg ist deiner? Das Schwert: Wer vorne steht, schützt die anderen. Der Bogen: Wer weit sieht, sieht die Gefahr zuerst. Der Stab: Die Splitter singen für die, die zuhören.",
            "Telse hat eine Kiste an Bord, mit allem, was du für jeden Weg brauchst. Wähl dort. Und die anderen Wege laufen dir nicht weg – auf dem Festland verkaufen sie solche Sachen für ein paar Splitter."] } }] },
        { id: "tschuess", text: "Bis später.", folge: [{ f: { zeilen: ["Geh mit dem Wind."] } }] },
      ],
    },
  },
  glueckwunsch: "Gute Fahrt! Die Waldmark wartet – und mit ihr die ganzen Splitterlande.",
  belohnungText: "Belohnung: deine Ausrüstung zur Wahl (Schwert, Bogen oder Stab), kleine XP in allen gelernten Berufen und Kampfarten, 50 Splitter",
  belohnung: { xp: { staerke: 100, defense: 100, fernkampf: 100, magie: 100 }, berufe: { holzfaellerei: 100, bergbau: 100, schmieden: 100, fischen: 100, kochen: 100 }, splitter: 50, wahl: SAETZE },
  /* keine Questpunkte: Ankerholm ist nur wie eine Quest gebaut und zählt nirgends als Quest (Nutzer, 28.11.) */
};
