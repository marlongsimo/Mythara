/*
 * Mythara – die Läden am Marktplatz der Waldmark (23.11.2026). Eine Quelle für Server (Kauf prüfen) und Browser (Händler, Ladenfenster).
 * Drei Händler stehen hinter ihren Marktständen (Weltdaten waldmark.mjs: stand_1 rot, stand_2 blau, stand_3 grün; Fuß des Stands = Mitte seiner Südkante,
 * die Theke liegt 0–0,7 Felder nördlich davon). Der Händler steht südlich hinter der Theke und schaut nach Norden auf den Marktplatz, der Kunde davor. Bezahlt wird mit Splittern. Preise und Werte sind vorläufig (Balancing folgt).
 */
import ANGEBOTE from "./gegenstaende_angebote.json";
import { angeboteErgaenzen } from "./gegenstaende_angebote";
import { GEGENSTAENDE, NEUE_GEGENSTAENDE, Seltenheit, handelbar, type Daten } from "./gegenstaende";
import { H_QUESTS } from "./hochlande";
import TROEDLER_STANDORTE from "../welt/troedler_standorte.json";
import { NPC_ORTE, ortSetzen } from "./npc_orte";
import { anpassungAnwenden, type AnpassungsMeldung } from "./anpassung";
import ANP_LAEDEN from "./anpassung/laeden.json";

export type LadenId = "waffen" | "ruestung" | "traenke" | "handwerker" | "baeckerei" | "kornspeicher" | "obstwiesen" | "imme" | `troedler_${string}` | `haferstedt_${string}` | `netzbucht_${string}` | `sandquell_${string}` | `graufurt_${string}` | `steinhag_${string}` | `kontor_${string}` | `hochland_${string}` | `zunft_${string}` | `fahleweiten_${string}` | `kielmund_${string}` | `grauwacht_${string}` | `rotlehm_${string}` | `brunnenkreis_${string}` | `dornhag_${string}` | `tafelrast_${string}` | `weidenhain_${string}` | `rabenmoor_${string}` | `heidrast_${string}` | `pechtann_${string}` | `glutbrunn_${string}` | `moewenbucht_${string}` | `rotbucht_${string}` | `tonbrenn_${string}` | `schneerast_${string}` | `kraemer_${string}`;
export interface Ware { g: string; preis: number }
export interface Laden { id: LadenId; name: string; spruch: string; haendler: string; modell: string; /** Stelle des Händlers (Weltfelder) und Blickrichtung */ x: number; y: number; blick: [number, number]; /** wo der Kunde steht (vor der Theke, auf der Marktseite) */ vor: [number, number];
  gruss: string; tschuess: string; waren: Ware[]; /** Trödler (#88): kauft alles Handelbare zu TROEDLER_ANTEIL des Grundwerts (sonst kauft ein Händler nur, was er führt, zu ANKAUF_ANTEIL) */ troedler?: boolean; /** nur offen, wenn diese Quest so weit ist (sonst: zu) – Server und Browser prüfen gleich */ wenn?: { quest: string; phase: "fertig" };
  /** #171 Stadtstufen: nur offen, wenn dieser Quest-Schalter für den Spieler an ist (z. B. grauwacht_abtei, grauwacht_burg – shared/stadtstufen.ts); sonst zu */ schalter?: string; /** Text, solange zu */ zu?: string; /** die Figur steht schon in der Welt (spiel.json, leute3d.ts) – keine eigene Händlerfigur */ figurInWelt?: boolean; /** der Laden gehört zu dieser Questfigur (shared/quest*.ts): sie zeichnet die Quest, angetippt gibt es dazu „Laden ansehen“ */ questFigur?: string;
  /** #141: ein Bewohner ohne Laden – nur reden (keine Waren, kein Kartensymbol) */ nurReden?: boolean; /** #141: weitere Gesprächszeilen; angesprochen sagt die Figur zufällig eine davon oder den Gruß */ zeilen?: string[] }
/** Währung */
export const WAEHRUNG = "splitter";
/** Vorläufige Preise nach Seltenheit (Splitter) */
const PREIS: Partial<Record<Seltenheit, number>> = { anfaenger: 10, gewoehnlich: 350, selten: 800 };
const BIS_SELTEN: Seltenheit[] = ["anfaenger", "gewoehnlich", "selten"];
const nachSeltenheit = (a: string, b: string) => BIS_SELTEN.indexOf(GEGENSTAENDE[a].seltenheit) - BIS_SELTEN.indexOf(GEGENSTAENDE[b].seltenheit);
const ware = (g: string): Ware => ({ g, preis: PREIS[GEGENSTAENDE[g].seltenheit] || 999 });
/** Waffen: Schwert, Dolch, Zweihandschwert, Kurzbogen, Armbrust, Zauberstab – jede Seltenheit bis einschließlich „Selten“ */
const WAFFEN_ARTEN = ["Einhandschwert", "Dolch", "Zweihandschwert", "Kurzbogen", "Armbrust", "Stab"];
const istKurzbogen = (id: string) => GEGENSTAENDE[id].art === "Kurzbogen" || /kurzbogen/.test(id);
// Neue Waffen und Rüstungen nur dort anbieten, wo sie ausdrücklich eingetragen sind.
const grundbestand = Object.keys(GEGENSTAENDE).filter(id => !Object.prototype.hasOwnProperty.call(NEUE_GEGENSTAENDE, id));
const waffen = grundbestand.filter((id) => { const G = GEGENSTAENDE[id]; return !G.untauschbar /* Questbelohnungen (Waldsäbel) gibt es nicht zu kaufen */ && G.platz === "waffe" && BIS_SELTEN.includes(G.seltenheit) && (WAFFEN_ARTEN.includes(G.art) || istKurzbogen(id)) && !(G.art === "Bogen" && !istKurzbogen(id)); })
  .sort((a, b) => WAFFEN_ARTEN.indexOf(istKurzbogen(a) ? "Kurzbogen" : GEGENSTAENDE[a].art) - WAFFEN_ARTEN.indexOf(istKurzbogen(b) ? "Kurzbogen" : GEGENSTAENDE[b].art) || nachSeltenheit(a, b));
/** Rüstung: alles für Kopf, Brust, Beine und Nebenhand (Schilde) bis einschließlich „Selten“ */
const PLATZ_REIHE = ["kopf", "brust", "beine", "nebenhand"];
const ruestung = grundbestand.filter((id) => { const G = GEGENSTAENDE[id]; return !G.untauschbar && G.platz && G.platz !== "waffe" && BIS_SELTEN.includes(G.seltenheit); })
  .sort((a, b) => PLATZ_REIHE.indexOf(GEGENSTAENDE[a].platz!) - PLATZ_REIHE.indexOf(GEGENSTAENDE[b].platz!) || nachSeltenheit(a, b));
/** Händler-Staffel (Entscheidung des Nutzers, 27.11., Ausgabe 1): je weiter man kommt, desto höher die Stufe – nichts wird weggenommen.
 *  „Episch“ (Stufe 35) nur in Rotlehm (Ockerlande); Legendär und Mythisch nie im Laden (Handwerk und Drops). */
const EPISCH_PREIS = 3000;
const istLadenWaffe = (id: string) => { const G = GEGENSTAENDE[id]; return !G.untauschbar && G.platz === "waffe" && (WAFFEN_ARTEN.includes(G.art) || istKurzbogen(id)) && !(G.art === "Bogen" && !istKurzbogen(id)); };
const waffenEpisch = grundbestand.filter((id) => GEGENSTAENDE[id].seltenheit === "episch" && istLadenWaffe(id));
const ruestungEpisch = grundbestand.filter((id) => { const G = GEGENSTAENDE[id]; return !G.untauschbar && G.seltenheit === "episch" && G.platz && G.platz !== "waffe"; });
/** Diese Preise zählen nicht als Grundwert für den Trödler – sonst zahlte er für jedes geschmiedete epische Teil 1.500 statt 240 (Rotlehm kauft seine eigene Ware wie jeder Händler zu 80 % an) */
const OHNE_GRUNDWERT = new Set<Ware>();
const wareEpisch = (g: string): Ware => { const w = { g, preis: EPISCH_PREIS }; OHNE_GRUNDWERT.add(w); return w; };

export const LAEDEN: Record<LadenId, Laden> = {
  waffen: { id: "waffen", name: "Zur Scharfen Kante", spruch: "Spitz, schwer oder beides – wir haben's.", haendler: "Brann Hackebeil", modell: "npc.schmied", x: 6439.2, y: 6439.2, blick: [0, -1], vor: [6439.5, 6436.5],
    gruss: "Na, Abenteurer? Ein Held ohne ordentliche Waffe ist nur ein Wanderer mit Hoffnung.", tschuess: "Dann pass gut auf deine Finger auf. Und auf die der anderen.", waren: [...waffen.map(ware)] /* Holzfällerei: die ersten beiden Beile, die übrigen über das Handwerk */ },
  ruestung: { id: "ruestung", name: "Blech & Bänder", spruch: "Wir halten was aus. Du hoffentlich auch.", haendler: "Gerold Dickfell", modell: "npc.marktschreier", x: 6443.6, y: 6442.2, blick: [0, -1], vor: [6443.5, 6439.5],
    gruss: "Willkommen! Ein Loch im Wams ist schnell geflickt – ein Loch im Helden nicht.", tschuess: "Wie du meinst. Die Banditen freuen sich über jeden ohne Rüstung.", waren: ruestung.map(ware) },
  /* Der Handwerker lehnt vor der Schmiede (Figur aus den Weltdaten, waldmark.mjs „handwerker“): Werkzeug fürs Holzfällen, den Bergbau und den Amboss */
  handwerker: { id: "handwerker", name: "Werkzeug des Handwerkers", spruch: "Gutes Werkzeug ist die halbe Arbeit.", haendler: "Der Handwerker", modell: "npc.schmied", x: 6478.6, y: 6430.3, blick: [0, 1], vor: [6478.6, 6431.9], figurInWelt: true,
    gruss: "Gutes Werkzeug ist die halbe Arbeit. Was brauchst du?", tschuess: "Dann eben ein andermal. Pass auf deine Daumen auf.",
    waren: [ware("holzbeil_training"), ware("holzbeil_einfach"), ware("spitzhacke_training"), ware("spitzhacke_einfach"), ware("hammer"), { g: "messer", preis: 15 } /* #221 */, ware("angelrute"), { g: "krug", preis: 5 }] /* die besseren über das Handwerk; Angelrute und Krug fürs Fischen und Kochen (Phase 3b) */ },
  /* Die Bäckerei der Waldmark (Phase 2): Grete Korn verkauft Brot – erst, wenn die Mühle wieder mahlt (Quest A3 „Die Mühle steht still“) */
  baeckerei: { id: "baeckerei", name: "Gretes Backstube", spruch: "Frisch aus dem Ofen – solange das Mehl reicht.", haendler: "Grete Korn", modell: "npcfrau3d", x: 6439, y: 6449.1, blick: [0, 1], vor: [6439, 6450.5], figurInWelt: true,
    gruss: "Brot? Heute wieder, dank dir. Nimm, solange es warm ist.", tschuess: "Komm wieder, wenn der Magen knurrt.", waren: [{ g: "brot", preis: 8 }, { g: "mehl", preis: 3 }] /* Mehl für Brot und Eintopf (Phase 3b) */,
    wenn: { quest: "osthof_die_muehle_steht_still", phase: "fertig" }, zu: "Die Bäckerei hat geschlossen. Ohne Mehl backt Grete Korn nicht – die Mühle im Osthof steht still." },
  /* Phase 3c: Hanne Kalk verkauft Mehl aus dem Kornspeicher in Weidenhain – erst, wenn das Wehr wieder hält (B2, Schalter hanne_mehl); sie ist Questfigur (quest_b2.ts) */
  kornspeicher: { id: "kornspeicher", name: "Kornspeicher", spruch: "Mehl aus Weidenhain.", haendler: "Hanne Kalk", modell: "npcfrau3d", x: 6433.4, y: 6679.4, blick: [0, 1], vor: [6433.4, 6680.6], questFigur: "hanne",
    gruss: "Mehl? Endlich wieder. Nimm, so viel du tragen kannst.", tschuess: "Grüß Tebbe von mir.", waren: [{ g: "mehl", preis: 3 }],
    wenn: { quest: "weidenhain_wasser_auf_die_muehle", phase: "fertig" }, zu: "Der Kornspeicher ist leer. Ohne die Mühle gibt es kein Mehl." },
  /* Süden (#126, S2): Imme Sommer in Summweide verkauft Heiltränke, sobald ihr Bienenstock wieder steht (die Kräuter folgen mit der Kräuterkunde, #29) */
  imme: { id: "imme", name: "Immes Honigstand", spruch: "Was die Wiese gibt.", haendler: "Imme Sommer", modell: "npc.imkerin", x: 6419, y: 6907, blick: [0, 1], vor: [6419, 6908.5], questFigur: "imme",
    gruss: "Der Stock steht, die Bienen summen. Was darf es sein?", tschuess: "Pass auf die Schwärme am Rand auf.", waren: [{ g: "kleiner_heiltrank", preis: 35 }, { g: "heiltrank", preis: 150 }] /* Preise wie bei Mira */,
    wenn: { quest: "summweide_der_verschwundene_stock", phase: "fertig" }, zu: "Imme hat keine Zeit für Handel. Ihr Bienenstock ist verschwunden." },
  /* Phase 4: Gisbert Ast verkauft Äpfel in den Obstwiesen – erst nach B3 „Fallobst“; er ist Questfigur (quest_b3.ts) */
  obstwiesen: { id: "obstwiesen", name: "Gisberts Äpfel", spruch: "Äpfel aus den Obstwiesen.", haendler: "Gisbert Ast", modell: "npc.gisbert", x: 6562.5, y: 6691.5, blick: [1, 0], vor: [6563.7, 6691.5], questFigur: "gisbert",
    gruss: "Ein Apfel am Tag, sagt man. Ich sag: zwei. Zum ehrlichen Preis.", tschuess: "Grüß die Kisten vom Großvater, wenn du sie siehst.", waren: [{ g: "apfel", preis: 2 }],
    wenn: { quest: "obstwiesen_fallobst", phase: "fertig" }, zu: "Gisbert hat nichts zu verkaufen. Seine Kisten sind leer." },
  traenke: { id: "traenke", name: "Schluck auf!", spruch: "Tränke für jedes Wehwehchen.", haendler: "Mira Kräuterlieb", modell: "npc.kraeuterfrau", x: 6456, y: 6441, blick: [0, -1], vor: [6456.5, 6438.5],
    gruss: "Ach, du siehst blass aus, Kindchen. Ein Schlückchen gefällig?", tschuess: "Komm wieder, bevor's wehtut. Hinterher ist's teurer.", waren: [{ g: "kleiner_heiltrank", preis: 35 }, { g: "heiltrank", preis: 150 }, { g: "leeres_flaeschchen", preis: 2 }] /* Fläschchen zum Brauen (#133) */ },
};
/* Trödler (#88): je Standplatz der Welt (realtime/welt/troedler_standorte.json) ein Händler, der alles Handelbare zu 50 % des Grundwerts ankauft und nichts verkauft.
   Entscheidung des Nutzers: kein Trödler im Kreuzwald und im Osthof, der erste steht im Rabenmoor. Figuren npc.troedler (Karren) / npc.troedlerin (Bauchladen) folgen mit dem Figuren-Zweig. */
for (const t of (TROEDLER_STANDORTE as { standorte: { id: string; x: number; y: number; ort: string; variante: string }[] }).standorte) {
  const frau = t.variante === "bauchladen";
  LAEDEN[t.id as LadenId] = { id: t.id as LadenId, name: frau ? "Bauchladen" : "Trödelkarren", spruch: "Ich nehm alles – fast alles.", haendler: frau ? "Die Trödlerin" : "Der Trödler",
    modell: frau ? "npcfrau3d" : "npcmann3d", x: t.x, y: t.y, blick: [0, 1], vor: [t.x, t.y + 1.2], troedler: true, waren: [],
    gruss: frau ? "Na, was schleppst du da mit dir rum? Zeig her, ich mach dir einen Preis." : "Alles hat seinen Preis. Die Hälfte davon zahl ich dir.",
    tschuess: frau ? "Komm wieder, wenn der Rucksack drückt." : "Gute Wege. Und bring mir, was du nicht brauchst." }; }
/* D3 „Wels im Trüben“: Alma Furtner vor der Taverne „Zur Furt“ verkauft Welspastete, sobald D3 fertig ist (Schalter alma_pastete); sie ist Questfigur (quest_d3.ts) */
LAEDEN.graufurt_alma = { id: "graufurt_alma", name: "Zur Furt", spruch: "Welspastete nach Graufurter Art.", haendler: "Alma Furtner", modell: "npc.alma", x: 6700.5, y: 6542.5, blick: [0, 1], vor: [6700.5, 6543.8], questFigur: "alma",
  gruss: "Pastete? Frisch aus dem Ofen, mit Wels aus dem Fährhafen.", tschuess: "Komm wieder, wenn der Magen knurrt.", waren: [{ g: "welspastete", preis: 45 }, { g: "brot", preis: 8 }],
  wenn: { quest: "graufurt_wels_im_trueben", phase: "fertig" }, zu: "Alma hat nichts zu verkaufen. Ohne Wels keine Pastete." };
/* ───── #141: Haferstedt, Netzbucht und Sandquell (Welt #140, 6a116f04, welt/beleben_orte.json) – Bewohner, Läden nur mit vorhandenen Waren, kurze Zeilen.
   Stellen der Händler nach dem Vorschlag der Welt; Modelle vorerst aus dem Bestand (Figuren ordnet sie in #141 zu). ───── */
type Neu = Omit<Laden, "id" | "waren" | "blick" | "vor"> & { waren?: Ware[]; blick?: [number, number]; vor?: [number, number] };
const ort = (id: LadenId, L: Neu) => { const b = L.blick || [0, 1]; LAEDEN[id] = { ...L, id, waren: L.waren || [], blick: b, vor: L.vor || [L.x + b[0] * 1.3, L.y + b[1] * 1.3] }; };
const W = (g: string, preis: number): Ware => ({ g, preis });
/* Haferstedt, Marktflecken im Westen */
ort("haferstedt_taverne", { name: "Zum Haferkranz", spruch: "Eintopf, Brot und ein Platz am Feuer.", haendler: "Wilma Garbe", modell: "npc.marktfrau", x: 6211, y: 6972.5,
  gruss: "Komm rein, setz dich! Der Eintopf ist heiß, das Brot von heute früh.", tschuess: "Schlaf gut – oder kämpf gut, je nachdem.",
  zeilen: ["Am Markttag ist hier kein Stuhl frei. Heute hast du Glück.", "Den Herd darfst du benutzen, wenn du selbst kochen willst. Nur nicht anbrennen lassen."],
  waren: [W("brot", 8), W("bauerneintopf", 20), W("fischsuppe", 15), W("hasenbraten", 10), W("krug", 5)] });
ort("haferstedt_baecker", { name: "Laibs Backstube", spruch: "Brot aus Haferstedter Korn.", haendler: "Jost Laib", modell: "npc.bauer", x: 6235, y: 6979.4,
  gruss: "Frisch aus dem Ofen. Riech mal!", tschuess: "Bis morgen – dann ist es wieder warm.", zeilen: ["Das Mehl kommt von Mattes oben an der Mühle. Besseres findest du nirgends."],
  waren: [W("brot", 8), W("mehl", 3)] });
ort("haferstedt_schmiede", { name: "Esse am Markt", spruch: "Werkzeug, das hält.", haendler: "Frauke Esser", modell: "npc.schmiedin", x: 6203, y: 6996.5,
  gruss: "Ein Beil, eine Hacke, ein Hammer? Oder willst du selbst an die Esse? Nur zu.", tschuess: "Halt die Schneide sauber.", zeilen: ["Esse und Amboss stehen jedem offen, der einen Hammer mitbringt."],
  waren: [W("holzbeil_training", 10), W("holzbeil_einfach", 350), W("spitzhacke_training", 10), W("spitzhacke_einfach", 350), W("hammer", 10)] /* wie der Handwerker der Waldmark */ });
ort("haferstedt_muehle", { name: "Windmühle Haferstedt", spruch: "Mehl, frisch gemahlen.", haendler: "Mattes Mahler", modell: "npc.alter_bauer", x: 6245, y: 6951.5,
  gruss: "Solange der Wind weht, mahlt sie. Und hier weht er immer.", tschuess: "Grüß Jost von mir.", waren: [W("mehl", 3)] });
ort("haferstedt_allerlei", { name: "Allerlei vom Markt", spruch: "Von allem etwas.", haendler: "Ludger Krämer", modell: "npc.kaufmann", x: 6207, y: 6987.4, blick: [0, -1], vor: [6207, 6984.6],
  gruss: "Äpfel, Krüge, Angeln, Würmer – was suchst du?", tschuess: "Komm am Markttag wieder, dann hab ich mehr.", waren: [W("apfel", 2), W("krug", 5), W("angelrute", 10), W("wurm", 2), W("leeres_flaeschchen", 2)] });
ort("haferstedt_kraeuter", { name: "Kräuter und Tränke", spruch: "Für Wunden und Wehwehchen.", haendler: "Ilse Wermut", modell: "npc.kauffrau", x: 6223, y: 6987.4, blick: [0, -1], vor: [6223, 6984.6],
  gruss: "Siehst müde aus. Ein Schlückchen?", tschuess: "Pass auf dich auf.", waren: [W("kleiner_heiltrank", 35), W("heiltrank", 150), W("leeres_flaeschchen", 2)] });
ort("troedler_haferstedt", { name: "Trödelstand", spruch: "Ich nehm alles – fast alles.", haendler: "Der Trödler", modell: "npc.troedler", x: 6215, y: 6987.4, blick: [0, -1], vor: [6215, 6984.6], troedler: true,
  gruss: "Alles hat seinen Preis. Die Hälfte davon zahl ich dir.", tschuess: "Gute Wege. Und bring mir, was du nicht brauchst." });
ort("haferstedt_vogt", { name: "Marktvogt", spruch: "", haendler: "Reinhold Scheffel", modell: "npc.marktschreier", x: 6217, y: 6981.5, nurReden: true,
  gruss: "Willkommen in Haferstedt. Wer hier verkauft, zahlt Standgeld. Wer kauft, zahlt nur den Preis.", tschuess: "Gute Geschäfte.",
  zeilen: ["Zwischen Rabenmoor und der Küste gibt es keinen größeren Markt. Korn, Wolle, Fisch – alles kommt hierher.", "Die Fischer aus Netzbucht bringen jeden Markttag ihren Fang. Riecht man schon von Weitem.",
    "Die Kapelle oben am Hang ist älter als das Dorf. Sagt jedenfalls der Pfarrer."] });
/* Netzbucht, Fischerweiler an der Westküste */
ort("netzbucht_fischer", { name: "Treibs Räucherfisch", spruch: "Frisch, gebraten oder geräuchert.", haendler: "Hauke Treib", modell: "npc.fischer", x: 6134, y: 6933.5, blick: [1, 0],
  gruss: "Hering aus der Bucht, Aal von den Klippen. Was darf's sein?", tschuess: "Wind von achtern!", zeilen: ["Die Räucherhütte und das Feuer darfst du benutzen. Holz bringst du selbst mit."],
  waren: [W("fisch_hering_roh", 4), W("fisch_hering_gebraten", 8), W("raeucherhering", 14), W("fisch_seeaal_gebraten", 10), W("aalsuppe", 30)] });
ort("netzbucht_netze", { name: "Netze und Leinen", spruch: "Was der Fischer braucht.", haendler: "Gesa Knoten", modell: "npc.hafen_frau", x: 6148, y: 6930.5, blick: [-1, 0],
  gruss: "Jedes Loch im Netz ist ein Fisch, der davonschwimmt. Brauchst du eine Angel?", tschuess: "Und lass dir nichts durch die Maschen gehen.",
  zeilen: ["Drei Katen, eine Räucherhütte und die Bucht. Mehr braucht Netzbucht nicht."], waren: [W("angelrute", 10), W("wurm", 2), W("krug", 5)] });
/* Sandquell, Oasenort in den Glutsanden */
ort("sandquell_herberge", { name: "Herberge Zur kühlen Quelle", spruch: "Schatten, Wasser, ein Bett.", haendler: "Omid Karr", modell: "npc.glutbrunn_mann", x: 7372, y: 6727.4,
  gruss: "Komm aus der Sonne! Wasser gibt es umsonst, das Essen nicht.", tschuess: "Trink, bevor du gehst. Die Dünen verzeihen nichts.",
  zeilen: ["Die Karawanen bleiben zwei Nächte, dann ziehen sie weiter – zur Salzpfanne oder zum Nordstrand."],
  waren: [W("brot", 8), W("krug_wasser", 2), W("fisch_glutwels_gebraten", 40), W("wildbretbraten", 20)] });
ort("sandquell_markt", { name: "Wüstenmarkt", spruch: "Was die Karawanen bringen.", haendler: "Tarek Salzer", modell: "npc.kaufmann", x: 7378, y: 6753.4,
  gruss: "Tränke gegen die Hitze, Fläschchen, Äpfel aus dem Westen. Teuer? Sie sind weit gereist.", tschuess: "Möge der Wind dir den Rücken kühlen.",
  waren: [W("kleiner_heiltrank", 40), W("heiltrank", 170), W("leeres_flaeschchen", 3), W("apfel", 3), W("krug", 6)] });
ort("troedler_sandquell", { questFigur: "ruben", name: "Karawanenlager", spruch: "Wir kaufen, was sich tragen lässt.", haendler: "Karawanenmeister Ruben Weit", modell: "npc.karawane", x: 7370, y: 6759.6, troedler: true,
  gruss: "Alles, was sich auf ein Tier packen lässt, nehme ich. Zum halben Preis – die Reise ist lang.", tschuess: "Wir ziehen morgen weiter. Vielleicht.",
  zeilen: ["Glutbrunn, die Salzpfanne, der Nordstrand – ohne Sandquell kommt keine Karawane durch."] });
ort("sandquell_quelle", { questFigur: "ayla", name: "Quellwächterin", spruch: "", haendler: "Ayla Dünenruh", modell: "npc.glutbrunn_frau", x: 7386, y: 6745, nurReden: true,
  gruss: "Die Quelle gehört niemandem. Darum wache ich über sie.", tschuess: "Geh mit Wasser.",
  zeilen: ["Seit hundert Jahren ist sie nicht versiegt. Wer Sand hineinwirft, bekommt es mit mir zu tun.", "Nachts hört man die Dünen singen. Das ist nur der Wind. Meistens."] });
/* ───── Phase 11 (doku/konzepte/phase-11.md): die Hochlande – Steinhag, Erzberg, Passwacht, Hohe Alm, Einsiedelei. Plätze der Welt (welt/hochlande_orte.json),
   Modelle nach der Zuordnung von Figuren (#148). Läden nur mit vorhandenen Waren; die Läden in Steinhag öffnen erst nach H1 (Entscheidung des Nutzers, 27.11.: unten), die Bank immer. ───── */
/* Steinhag, Bergstadt am See */
ort("steinhag_taverne", { name: "Zum Grubenlicht", spruch: "Warm, laut und voller Bergleute.", haendler: "Ruprecht Talg", modell: "npc.alter_bauer", x: 7010, y: 5879.8,
  gruss: "Setz dich zu den Kumpeln! Eintopf, Braten, Bier – such dir was aus.", tschuess: "Glück auf!",
  zeilen: ["Seit die Trolle auf den Wegen sind, kommen keine Erzwagen mehr durch. Das Bier geht trotzdem weg.", "Herd und Kessel stehen jedem offen, der selbst kochen kann."],
  waren: [W("brot", 8), W("bauerneintopf", 20), W("wildbretbraten", 20), W("fischsuppe", 15), W("krug", 5)] });
ort("steinhag_schmiede", { name: "Hammer und Stollen", spruch: "Werkzeug für Berg und Wald.", haendler: "Konrad Hauer", modell: "npc.schmied", x: 7006, y: 5917.6,
  gruss: "Eine Hacke, die durch Sterneisen geht? Die schmiedest du selbst. Für den Anfang hab ich das hier.", tschuess: "Glück auf – und pass auf die Trolle auf.",
  zeilen: ["Esse und Amboss stehen dir offen. Hammer nicht vergessen."], waren: [W("holzbeil_training", 10), W("holzbeil_einfach", 350), W("spitzhacke_training", 10), W("spitzhacke_einfach", 350), W("hammer", 10)] });
ort("steinhag_allerlei", { name: "Bergmarkt", spruch: "Was man in den Bergen braucht.", haendler: "Jakob Kiesel", modell: "npc.haendler_sued", x: 6982, y: 5897.4, blick: [0, -1], vor: [6982, 5894.6],
  gruss: "Krüge, Angeln, Würmer, Äpfel aus dem Tal – alles den Pass herauf getragen.", tschuess: "Komm wieder, wenn die Wagen fahren.", waren: [W("apfel", 3), W("krug", 6), W("angelrute", 10), W("wurm", 2), W("leeres_flaeschchen", 2)] });
ort("steinhag_kraeuter", { name: "Bergkräuter und Tränke", spruch: "Gegen Kälte und Wunden.", haendler: "Edda Moos", modell: "npc.kauffrau", x: 6998, y: 5897.4, blick: [0, -1], vor: [6998, 5894.6],
  gruss: "Oben am Pass wird's kalt. Ein Trank wärmt – von innen.", tschuess: "Bleib warm.", waren: [W("kleiner_heiltrank", 35), W("heiltrank", 150), W("leeres_flaeschchen", 2)] });
ort("troedler_steinhag", { name: "Trödelstand", spruch: "Ich nehm alles – fast alles.", haendler: "Die Trödlerin", modell: "npc.troedlerin", x: 6974, y: 5894, blick: [1, 0], troedler: true,
  gruss: "Was die Bergleute nicht brauchen, kauf ich. Und was du nicht brauchst, auch.", tschuess: "Komm wieder, wenn der Rucksack drückt." });
ort("steinhag_vogt", { questFigur: "bergvoegtin", name: "Bergvögtin", spruch: "", haendler: "Hilde Erzgrund", modell: "npc.kauffrau", x: 6991, y: 5880, nurReden: true,
  gruss: "Willkommen in Steinhag. Wir haben Erz, Holz und Fisch – und seit Wochen zu viele Trolle.", tschuess: "Glück auf.",
  zeilen: ["Die Passwacht hält kaum noch. Wenn du nach Norden willst, sprich mit den Wächtern am Hochpass.", "Das Bergwerk am Erzberg ist das älteste der Splitterlande. Was unten liegt, weiß keiner so genau."] });
/* #167 Hauptstadt Steinhag (Welt 72658709, welt/hochlande_orte.json → hauptstadt.laeden): fünf Ladenhäuser an der Hauptgasse und zwei Marktstände im Zunftviertel –
   nur vorhandene Waren (Konzept hauptstaedte.md: Waffen, Rüstung, Lebensmittel, Stoffe, Fisch, Zunftbedarf) */
ort("steinhag_waffen", { name: "Grauhorn-Klingen", spruch: "Stahl aus dem Berg.", haendler: "Wulf Klingenberg", modell: "npc.schmied", x: 6945, y: 5900.2,
  gruss: "Was die Trolle aufhält, hängt hier an der Wand. Such dir was aus.", tschuess: "Schlag zuerst.", waren: waffen.map(ware) });
ort("steinhag_ruestung", { name: "Bergwacht-Harnische", spruch: "Hält Steinschlag und Trollfaust.", haendler: "Irmgard Schiefer", modell: "npc.schmiedin", x: 6953, y: 5900.2,
  gruss: "Oben am Pass zählt jede Platte. Probier an, was dir passt.", tschuess: "Bleib heil.", waren: ruestung.map(ware) });
ort("steinhag_backstube", { name: "Steinhager Backstube", spruch: "Brot für die Schicht.", haendler: "Marthe Laib", modell: "npc.bauer", x: 6962, y: 5900.2,
  gruss: "Frisch aus dem Ofen – die Kumpel holen's vor der Schicht.", tschuess: "Glück auf.", waren: [W("brot", 8), W("mehl", 3), W("apfel", 3)] });
ort("steinhag_seefisch", { name: "Fisch vom Steinhagsee", spruch: "Gebraten, solange er warm ist.", haendler: "Henning Stegner", modell: "npc.fischer", x: 7017, y: 5900.2,
  gruss: "Barsch und Bachling, heute früh gefangen. Den Rest holst du dir selbst am Steg.", tschuess: "Petri Heil.",
  waren: [W("fisch_bachling_gebraten", 6), W("fisch_muehlbarsch_gebraten", 9), W("fischsuppe", 15)] });
ort("steinhag_stoffe", { name: "Tuch und Leder", spruch: "Warm durch den Bergwinter.", haendler: "Agathe Webel", modell: "npc.kauffrau", x: 7026, y: 5900.2,
  gruss: "Grobes Tuch, raues Leder, Garn – für alles Feinere musst du selbst ran.", tschuess: "Bleib warm.", waren: [W("garn", 4), W("stoff_grob", 6), W("leder_rau", 8)] });
ort("steinhag_zunftbedarf", { name: "Zunftbedarf", spruch: "Was Bergleute und Schmiede brauchen.", haendler: "Sepp Gezähe", modell: "npc.bergmann", x: 7049, y: 5906.6, blick: [0, -1], vor: [7049, 5903.4],
  gruss: "Hacke, Hammer, Beil – das Grobe hab ich. Das Feine schmiedest du drüben in der Zunft.", tschuess: "Glück auf!",
  waren: [W("spitzhacke_training", 10), W("spitzhacke_einfach", 350), W("hammer", 10), W("holzbeil_einfach", 350)] });
ort("steinhag_grubenproviant", { name: "Grubenproviant", spruch: "Vor der Schicht was Warmes.", haendler: "Rosl Henkel", modell: "npc.bergfrau", x: 7057, y: 5906.6, blick: [0, -1], vor: [7057, 5903.4],
  gruss: "Eintopf im Henkelmann, Brot und ein Krug – mehr braucht keiner da unten.", tschuess: "Komm heil wieder rauf.", waren: [W("bauerneintopf", 20), W("brot", 8), W("krug", 5)] });
/* Wachen und Burg (Plätze der Welt, hochlande_orte.json → npc): Torwachen, Burgvogt, Burgwachen, Zunftmeisterin und die Wache am Zunftstollen */
for (const [id, wo, x, y, b] of [["steinhag_torwache_west", "Westtor", 6933, 5898, [-1, 0]], ["steinhag_torwache_ost", "Osttor", 7077, 5898, [1, 0]], ["steinhag_torwache_nordwest", "Nordwesttor", 6940.5, 5823, [0, -1]]] as [LadenId, string, number, number, [number, number]][])
  ort(id, { name: "Torwache", spruch: "", haendler: `Torwache am ${wo}`, modell: "stadtwache3d", x, y, blick: b, nurReden: true,
    gruss: "Steinhag. Wer in Frieden kommt, geht durch. Wer nicht – der kommt nicht weit.", tschuess: "Glück auf.", zeilen: ["Drei Tore, drei Wachen. Und auf der Mauer sehen wir weiter als du denkst."] });
ort("steinhag_burgvogt", { name: "Burgvogt", spruch: "", haendler: "Burgvogt Eberhard", modell: "stadtwache3d", x: 7060, y: 5832.2 /* Thronsaal der Vogtsburg, auf dem Podest vor dem Thron (Nutzer 16.12., Welt #609) */, nurReden: true,
  gruss: "Die Vogtsburg steht seit dem ersten Splitter. Solange sie steht, steht Steinhag.", tschuess: "Geh mit den Steinen.", zeilen: ["Die Bergvögtin regiert die Stadt. Ich halte die Burg. So ist es abgemacht."] });
ort("steinhag_burgwache_1", { name: "Burgwache", spruch: "", haendler: "Burgwache Hagen", modell: "stadtwache3d", x: 7050.5, y: 5857.5, nurReden: true, /* vor dem Burgtor (Welts Platz 5856 liegt im Mauerfuß) */
  gruss: "Weiter. Hier gibt's nichts zu sehen.", tschuess: "Weiter.", zeilen: ["Der Bergfried hat noch nie gebrannt. Wir wollen, dass das so bleibt."] });
ort("steinhag_burgwache_2", { name: "Burgwache", spruch: "", haendler: "Burgwache Ute", modell: "stadtwache3d", x: 7055.5, y: 5857.5, nurReden: true,
  gruss: "Der Burgplatz ist offen. Der Bergfried nicht.", tschuess: "Weiter.", zeilen: ["Von oben sieht man den ganzen See. Und die Trolle am Pass."] });
ort("steinhag_zunftmeisterin", { name: "Zunftmeisterin", spruch: "", haendler: "Zunftmeisterin Walburga", modell: "npc.bergfrau", x: 7060, y: 5943.5, nurReden: true, /* Welt c29d415b: vor dem Hof der Zunftschmiede, beim Abstieg */
  gruss: "Die Zunft nimmt nur Meister. Bergbau oder Schmieden auf Stufe 60 – dann stehen dir Stollen und Essen offen.", tschuess: "Glück auf.",
  zeilen: ["Unten im Stollen liegt alles von Eisen bis Ureisen, dicht beieinander. Dazu Schmelzofen und Bankkiste – kurze Wege.", "Vier Essen, zwei Ambosse. Wer hier schmiedet, verliert keine Zeit."] });
ort("steinhag_stollenwache", { name: "Zunftwache", spruch: "", haendler: "Zunftwächter Gero", modell: "stadtwache3d", x: 7063, y: 5945.5, blick: [1, 0], nurReden: true, questFigur: "zunftwache",
  gruss: "Der Stollen der Bergmannszunft. Nur für Meister – Bergbau ab Stufe 60.", tschuess: "Glück auf.", zeilen: ["Ich frag nicht nach dem Namen. Ich frag nach der Hacke – und wie lange du sie schon schwingst."] });
/* #168 Zunfthäuser (Welt c29d415b): am Tor jeder Zunft eine Wache (sagt, ab welcher Stufe es offen ist), dazu die Meister der Zunftschmiede und der Fischerzunft */
for (const [id, zunft, wer, x, y, b, gruss] of [
  ["zunft_wache_holzfaellerhof", "Holzfällerhof", "Hofwächter Raimund", 6397.5, 7007.4, [0, 1], "Der Hain gehört der Zunft. Holzfällerei ab Stufe 60 – dann zeig ich dir die Kernbäume."],
  ["zunft_wache_kochzunft", "Kochzunft", "Küchenwächterin Rieke", 6228, 6965.5, [-1, 0], "In die Zunftküche kommt nur, wer Kochen auf Stufe 60 hat. Sonst verbrennt hier zu viel."],
  ["zunft_wache_kraeutergarten", "Kräutergarten der Heilkundigen", "Gärtnerin Lene", 6459.5, 6439.5, [-1, 0], "Die Beete der Heilkundigen. Kräuterkunde ab Stufe 60 – vorher trampelst du mir nur den Eisenhut platt."],
  ["zunft_wache_fischerzunft", "Fischerzunft", "Stegwächter Hinnerk", 6403.5, 7354.5, [1, 0], "Der Steg gehört der Fischerzunft. Fischen ab Stufe 60, dann darfst du an die Aale."],
  ["zunft_wache_zunftschmiede", "Zunftschmiede", "Torwächter Gunther", 7055, 5937.6, [0, 1], "Der Hof der Zunftschmiede. Schmieden ab Stufe 60 – dann stehen dir vier Essen offen."],
] as [LadenId, string, string, number, number, [number, number], string][])
  ort(id, { name: "Zunftwache", spruch: "", haendler: wer, modell: "stadtwache3d", x, y, blick: b, nurReden: true, gruss, tschuess: "Komm wieder, wenn du so weit bist.",
    zeilen: [`Ich stehe am Tor der ${zunft}. Wer drin ist, hat kurze Wege: Bankkiste, Stationen, alles dicht beieinander.`] });
ort("zunft_meisterschmied", { name: "Meisterschmied", spruch: "", haendler: "Meisterschmied Eckhart", modell: "npc.schmied", x: 7062, y: 5930.8, nurReden: true,
  gruss: "Vier Essen, zwei Ambosse – und keiner wartet auf den anderen. So schmiedet ein Meister.", tschuess: "Glück auf.", zeilen: ["Der Brennofen dort hinten macht Tiegel und Formen. Er schmilzt genauso gut wie die Esse."] });
ort("zunft_meisterfischer", { name: "Meisterfischer", spruch: "", haendler: "Meisterfischer Klaas", modell: "npc.fischer", x: 6390.5, y: 7352, nurReden: true,
  gruss: "Sechs Fangstellen, eine Räucherhütte, die Bankkiste am Ende des Stegs. Mehr braucht ein Fischer nicht.", tschuess: "Wind von achtern!", zeilen: ["Die Aale beißen am besten, wenn die Flut kommt. Frag nicht, warum."] });
/* ───── #174 Hauptstadt Kielmund (Welt 7a15f6624, welt/kielmund_orte.json): zehn Ladenplätze – drei Stände am Kai, drei Marktstände im Kaufmannsviertel,
   vier Ladenhäuser; nur vorhandene Waren (Konzept hauptstaedte.md: dazu Fischhändler, Schiffsbedarf, Gewürze). Stände: Händler dahinter, Kunde davor (3,2 Felder). ───── */
const stand = (x: number, y: number) => ({ x, y, blick: [0, -1] as [number, number], vor: [x, y - 3.2] as [number, number] });
ort("kielmund_fischmarkt", { questFigur: "wiebke_hering", name: "Fang vom Kai", spruch: "Was heute Nacht ins Netz ging.", haendler: "Anke Hering", modell: "npc.hafen_frau", ...stand(6404, 7309.2),
  gruss: "Hering, Barsch, Aal – frischer kriegst du's nur, wenn du selbst rausfährst.", tschuess: "Wind von achtern!",
  waren: [W("fisch_hering_roh", 4), W("fisch_hering_gebraten", 8), W("fisch_klippenbarsch_gebraten", 11), W("fisch_seeaal_gebraten", 14)] });
ort("kielmund_schiffsbedarf", { name: "Tau und Teer", spruch: "Was ein Fischer braucht.", haendler: "Klaas Knoten", modell: "npc.hafen_mann", ...stand(6412.5, 7323.2),
  gruss: "Ruten, Reusen, Würmer, Krüge. Netze flick ich dir auch – gegen Bezahlung.", tschuess: "Immer eine Handbreit Wasser unterm Kiel.",
  waren: [W("angelrute", 10), W("reuse", 40), W("wurm", 2), W("krug", 5), W("garn", 4)] });
ort("kielmund_rauchfang", { name: "Rauchfang", spruch: "Geräuchert hält länger.", haendler: "Hinrich Rauch", modell: "npc.fischer", ...stand(6400.5, 7343.2), vor: [6402.5, 7343.5] /* vor dem Stand steht ein Lagerhaus – der Kunde kommt von der Seite */,
  gruss: "Räucherhering für die lange Fahrt, Aalsuppe für den kalten Abend.", tschuess: "Lass dir's schmecken.", waren: [W("raeucherhering", 14), W("aalsuppe", 30)] });
ort("kielmund_gewuerze", { questFigur: "samira", name: "Salz und Gewürz", spruch: "Aus den Glutsanden und von weiter her.", haendler: "Samira Pfeffer", modell: "npc.kauffrau", ...stand(6440, 7307.2),
  gruss: "Salz aus der Salzpfanne, Mehl aus Haferstedt, Äpfel aus dem Tal. Was darf's sein?", tschuess: "Beehr mich bald wieder.", waren: [W("salz", 6), W("mehl", 3), W("apfel", 3)] });
ort("kielmund_waffen", { name: "Klingen der Küste", spruch: "Scharf wie der Wind auf der Mole.", haendler: "Jorge Säbel", modell: "npc.schmied", ...stand(6476, 7307.2),
  gruss: "Für Räuber am Strand und Schlimmeres in den Klippen. Such dir was aus.", tschuess: "Schlag zuerst.", waren: waffen.map(ware) });
ort("kielmund_ruestung", { name: "Panzer und Planken", spruch: "Hält Salzwasser und Säbel.", haendler: "Greta Niet", modell: "npc.schmiedin", ...stand(6488, 7307.2),
  gruss: "Rüstung, die nicht rostet – fast nicht. Probier an.", tschuess: "Bleib heil.", waren: ruestung.map(ware) });
ort("kielmund_werkzeug", { name: "Werkzeug vom Hafen", spruch: "Gut geschmiedet, gut geölt.", haendler: "Ole Hammer", modell: "npc.hafen_mann", x: 6407, y: 7359.2,
  gruss: "Beil, Hacke, Hammer. Für das Feine geh in die Werkstatt am Markt.", tschuess: "Glück zu.",
  waren: [W("holzbeil_training", 10), W("holzbeil_einfach", 350), W("spitzhacke_training", 10), W("spitzhacke_einfach", 350), W("hammer", 10)] });
ort("troedler_kielmund", { name: "Strandgut", spruch: "Ich nehm alles – fast alles.", haendler: "Der Trödler vom Kai", modell: "npc.troedler", x: 6412, y: 7358.2, troedler: true,
  gruss: "Was das Meer anspült und die Leute nicht mehr brauchen – ich kauf's.", tschuess: "Komm wieder, wenn der Rucksack drückt." });
ort("kielmund_traenke", { name: "Salbe und Sud", spruch: "Gegen Salzwunden und Seekrankheit.", haendler: "Imke Salbei", modell: "npc.kraeuterfrau", x: 6424, y: 7276.2,
  gruss: "Ein Heiltrank vor der Fahrt hat noch keinem geschadet.", tschuess: "Gute Besserung – falls nötig.", waren: [W("kleiner_heiltrank", 35), W("heiltrank", 150), W("leeres_flaeschchen", 2)] });
ort("kielmund_baecker", { questFigur: "hanne_kombuese", name: "Kombüse", spruch: "Brot und Suppe für die Mannschaft.", haendler: "Gesche", modell: "npc.baecker", x: 6454, y: 7372.2,
  gruss: "Schiffszwieback hab ich keinen – aber Brot und Fischsuppe, frisch.", tschuess: "Mahlzeit!", waren: [W("brot", 8), W("mehl", 3), W("fischsuppe", 15)] });
/* Wachen, Wahrzeichen und Hafenleben (Plätze der Welt, kielmund_orte.json → npc) */
ort("kielmund_torwache_nord", { name: "Torwache", spruch: "", haendler: "Torwache am Nordtor", modell: "stadtwache3d", x: 6448.5, y: 7265, blick: [0, -1], nurReden: true,
  gruss: "Kielmund. Die Südstraße endet hier – das Meer fängt an.", tschuess: "Gute Reise.", zeilen: ["Wer hier hereinkommt, riecht zuerst den Hafen. Man gewöhnt sich dran."] });
ort("kielmund_torwache_bruecke", { name: "Torwache", spruch: "", haendler: "Torwache am Brückentor", modell: "stadtwache3d", x: 6396, y: 7304, blick: [-1, 0], nurReden: true,
  gruss: "Über die Kielbrücke kommt alles: Fisch, Salz, Gesindel.", tschuess: "Gute Reise.", zeilen: ["Nachts ziehen wir die Brücke nicht hoch. Aber wir schauen genau hin."] });
ort("kielmund_leuchtturmwaerter", { name: "Leuchtturmwärter", spruch: "", haendler: "Leuchtturmwärter Tamme", modell: "npc.moewen_fischer", x: 6351.1, y: 7336.5, nurReden: true,
  gruss: "Das Feuer brennt, seit es Kielmund gibt. Ich sorge dafür, dass das so bleibt.", tschuess: "Halt Kurs.", zeilen: ["Bei Sturm sieht man das Licht bis zu den Klippenhöhlen. Und manchmal Schiffe, die keiner kennt."] });
ort("kielmund_priesterin", { questFigur: "maren", name: "Priesterin", spruch: "", haendler: "Schwester Maren", modell: "npc.nonne", x: 6475.5, y: 7278, nurReden: true,
  gruss: "Der Tempel ist für alle offen, die vom Meer heimkehren – und für die, die warten.", tschuess: "Mögen die Wellen dich tragen.", zeilen: ["Für jedes Schiff, das nicht zurückkam, brennt eine Kerze."] });
ort("kielmund_marktrufer", { name: "Marktrufer", spruch: "", haendler: "Marktrufer Pit", modell: "npc.marktschreier", x: 6428.5, y: 7316.5, nurReden: true,
  gruss: "Frischer Fisch am Kai! Salz und Gewürz am Markt! Klingen und Panzer bei den Ständen!", tschuess: "Kauft, Leute, kauft!", zeilen: ["Zwei Banken hat Kielmund – eine bei den Kaufleuten, eine am Hafen. Mehr Gold als Fisch, sagen manche."] });
ort("kielmund_matrose_mole", { name: "Matrose", spruch: "", haendler: "Matrose Jan", modell: "npc.hafen_mann", x: 6382, y: 7334, nurReden: true,
  gruss: "Drei Wochen auf See, und dann gibt's hier nicht mal ordentliches Bier.", tschuess: "Ahoi.", zeilen: ["Hinter den Klippen liegt ein Wrack. Keiner fährt freiwillig dorthin."] });
ort("kielmund_matrosin_kai", { name: "Matrosin", spruch: "", haendler: "Matrosin Fenja", modell: "npc.hafen_frau", x: 6390, y: 7312, nurReden: true,
  gruss: "Wir laufen mit der Flut aus. Bis dahin: Taue spleißen.", tschuess: "Ahoi.", zeilen: ["Die Fischerzunft hat ihren eigenen Steg. Da kommt nur rein, wer was vom Fischen versteht."] });
ort("kielmund_fischfrau", { name: "Fischfrau", spruch: "", haendler: "Fischfrau Gesine", modell: "npc.moewen_fischerin", x: 6426, y: 7321, nurReden: true,
  gruss: "Am Fischmarkt wird geschrien, nicht geflüstert!", tschuess: "Komm morgen wieder, dann ist's frischer.", zeilen: ["Die Möwen klauen mehr als die Diebe. Und sie sind schneller."] });
/* ───── Fahle Weiten (#171, Welt e5c7f6f1): Marktstände der Dörfer an den Plätzen aus welt/fahleweiten_orte.json → laeden. Nur vorhandene Waren. ───── */
ort("fahleweiten_huegelgrund", { name: "Hügelgrunder Markt", spruch: "Was das Land hergibt.", haendler: "Gerda Furch", modell: "npc.marktfrau", x: 6163, y: 5810.7, blick: [0, -1],
  gruss: "Brot vom Ofen, Äpfel vom Hang. Und wer weiter will: ein Trank für unterwegs.", tschuess: "Komm gut über die Weiten.",
  waren: [W("brot", 8), W("apfel", 3), W("krug", 5), W("kleiner_heiltrank", 40), W("leeres_flaeschchen", 2)] });
ort("fahleweiten_kohlstatt", { name: "Köhlerstand", spruch: "Beile und Rauch.", haendler: "Marthe Glut", modell: "npc.kauffrau", x: 6415, y: 5882.2, blick: [0, -1],
  gruss: "Hier riecht alles nach Meiler. Ein Beil? Die Bäume ringsum warten.", tschuess: "Und lass das Feuer nicht ausgehen.",
  waren: [W("holzbeil_training", 10), W("holzbeil_einfach", 350), W("brot", 8), W("krug", 5)] });
ort("fahleweiten_brechstein", { name: "Steinbrecherbedarf", spruch: "Hacken für den Grauen Fels.", haendler: "Bertold Spalt", modell: "npc.bergmann", x: 6657.5, y: 5949.7, blick: [0, -1],
  gruss: "Der Graue Fels gibt Kupfer und Eisen – wer eine Hacke hat.", tschuess: "Glück auf!",
  waren: [W("spitzhacke_training", 10), W("spitzhacke_einfach", 350), W("hammer", 10), W("brot", 8)] });
ort("fahleweiten_wollhag", { name: "Wollhager Hofladen", spruch: "Milch und Käse von der Heide.", haendler: "Hilla Schur", modell: "npc.sennerin", x: 6567, y: 5740.2, blick: [0, -1],
  gruss: "Die Schafe geben Wolle, die Ziegen Milch – und aus der Milch wird Käse. Probier!", tschuess: "Grüß mir die Grauwacht.",
  waren: [W("ziegenmilch", 6), W("kaeselaib", 45), W("brot", 8)] });
ort("fahleweiten_reifbach", { name: "Reifbacher Räucherei", spruch: "Räucherfisch und Angelzeug.", haendler: "Fischer Arno", modell: "npc.fischer", x: 6427, y: 5731.2, blick: [0, -1],
  gruss: "Bachling aus dem Bach, Hering aus der Bucht – und alles, womit man sie fängt.", tschuess: "Petri Heil!",
  waren: [W("angelrute", 10), W("wurm", 2), W("raeucherhering", 14), W("fisch_muehlbarsch_gebraten", 9)] });
ort("fahleweiten_weiherhof", { name: "Am Weiher", spruch: "Fisch und Angeln.", haendler: "Jost Reuse", modell: "npc.fischer", x: 6337, y: 5835.7, blick: [0, -1],
  gruss: "Hecht am Steg, Barsch am Ostufer, und im Süden liegt ein alter Wels. Angel und Würmer hab ich da.", tschuess: "Petri Heil!",
  waren: [W("angelrute", 10), W("wurm", 2), W("fisch_muehlbarsch_gebraten", 9), W("fisch_moorhecht_gebraten", 12), W("fisch_wels_gebraten", 25)] });
/* ───── #171 Grauwacht (Welt e5c7f6f1, welt/fahleweiten_orte.json → grauwacht.laeden): Läden je Stadtstufe (Laden.schalter, Systeme 90b8da3da,
   Zuordnung der Leitstelle): mit der Abtei Stand 1, Stand 2 und die Taverne; mit der Burg Waffenstand, Stand 3, Stand 4, Gerberei, Tischlerei, Weberei. Die Bank ist immer offen. ───── */
const ABTEI = { schalter: "grauwacht_abtei", zu: "Der Stand ist leer. Erst wenn die Abtei wieder lebt, kommen Händler nach Grauwacht." };
const BURG = { schalter: "grauwacht_burg", zu: "Hier ist noch zu. Erst wenn die Burg wieder besetzt ist, wagen sich mehr Händler her." };
ort("grauwacht_stand_1", { ...ABTEI, name: "Brot der Abtei", spruch: "Gebacken im Klosterofen.", haendler: "Bruder Anselm", modell: "npc.bauer", x: 6702, y: 5746.4,
  gruss: "Die Brüder backen wieder. Brot und Äpfel aus dem Klostergarten.", tschuess: "Geh in Frieden.", waren: [W("brot", 8), W("apfel", 3), W("mehl", 3)] });
ort("grauwacht_stand_2", { ...ABTEI, name: "Kräuter der Abtei", spruch: "Heilendes aus dem Klostergarten.", haendler: "Schwester Hiltrud", modell: "npc.kraeuterfrau", x: 6710, y: 5746.4,
  gruss: "Ein Trank für die Wunden? Die Abtei hat immer welche vorrätig.", tschuess: "Bleib heil.", waren: [W("kleiner_heiltrank", 40), W("heiltrank", 170), W("leeres_flaeschchen", 2)] });
ort("grauwacht_taverne", { ...ABTEI, name: "Zur grauen Glocke", spruch: "Warm, laut und endlich wieder offen.", haendler: "Wirtin Gerlinde", modell: "npc.marktfrau", x: 6729, y: 5752.4,
  gruss: "Seit die Glocke wieder läutet, kommen die Leute zurück. Setz dich, iss was.", tschuess: "Komm gut nach Hause.",
  waren: [W("brot", 8), W("bauerneintopf", 20), W("wildbretbraten", 20), W("krug", 5)] });
ort("grauwacht_waffen", { ...BURG, name: "Waffen der Burgwacht", spruch: "Stahl für die Fahlen Weiten.", haendler: "Waffenmeister Roderich", modell: "npc.schmied", x: 6710.5, y: 5754.4,
  gruss: "Die Burg ist wieder besetzt – und die Wacht braucht Klingen. Du auch?", tschuess: "Schlag zuerst.", waren: waffen.map(ware) });
ort("grauwacht_stand_3", { ...BURG, name: "Harnische der Wacht", spruch: "Hält Wolf und Räuber ab.", haendler: "Plattnerin Odila", modell: "npc.schmiedin", x: 6697.5, y: 5756.2, blick: [0, -1],
  gruss: "Leder für die Weiten, Platten für die Mauer. Probier an.", tschuess: "Bleib heil.", waren: ruestung.map(ware) });
ort("grauwacht_stand_4", { ...BURG, name: "Werkzeug und Gerät", spruch: "Beil, Hacke, Hammer.", haendler: "Gerold Eisen", modell: "npc.kaufmann", x: 6714.5, y: 5757.7, blick: [0, -1],
  gruss: "Wer die Weiten bewirtschaften will, braucht gutes Gerät.", tschuess: "Gib auf die Schneide acht.",
  waren: [W("holzbeil_training", 10), W("holzbeil_einfach", 350), W("spitzhacke_training", 10), W("spitzhacke_einfach", 350), W("hammer", 10)] });
ort("grauwacht_gerberei", { ...BURG, name: "Gerberei", spruch: "Leder aus den Fahlen Weiten.", haendler: "Gerber Wido", modell: "npc.bauer", x: 6722, y: 5798.2, blick: [0, 1],
  gruss: "Raues Leder, frisch gegerbt. Riecht streng, hält aber.", tschuess: "Und wasch dir die Hände.", waren: [W("leder_rau", 8)] });
ort("grauwacht_tischlerei", { ...BURG, name: "Tischlerei", spruch: "Holz in Form gebracht.", haendler: "Tischler Benno", modell: "npc.alter_bauer", x: 6731, y: 5798.2, blick: [0, 1],
  gruss: "Bretter schneidest du selbst. Ein Beil und einen Krug hab ich für dich.", tschuess: "Und immer gerade sägen.", waren: [W("holzbeil_training", 10), W("holzbeil_einfach", 350), W("krug", 5)] });
ort("grauwacht_weberei", { ...BURG, name: "Weberei", spruch: "Garn und Tuch.", haendler: "Weberin Adelheid", modell: "npc.kauffrau", x: 6740, y: 5798.2, blick: [0, 1],
  gruss: "Wolle aus Wollhag, gesponnen und gewebt. Was brauchst du?", tschuess: "Bleib warm.", waren: [W("garn", 4), W("stoff_grob", 6)] });
/* ───── Ockerlande (Welt 67d60003/8afc1d43, welt/ockerlande_orte.json → laeden): Rotlehm am Ockerstrom (Markt, Karawanenhof, Taverne) und der Rastplatz Brunnenkreis. Nur vorhandene Waren. ───── */
ort("rotlehm_stand_1", { name: "Früchte der Ockerlande", spruch: "Was am Strom wächst.", haendler: "Amara Lehm", modell: "npc.marktfrau", x: 6823.5, y: 7335.2, blick: [0, -1],
  gruss: "Äpfel vom Strom, Brot aus dem Lehmofen. Mehr braucht man hier draußen nicht.", tschuess: "Trink genug, Fremder.", waren: [W("apfel", 3), W("brot", 8), W("mehl", 3)] });
ort("rotlehm_stand_2", { name: "Heiltränke", spruch: "Gegen Hitze und Wunden.", haendler: "Nabila Salbe", modell: "npc.kraeuterfrau", x: 6835.5, y: 7335.2, blick: [0, -1],
  gruss: "In den Ockerlanden heilt nichts von allein. Ein Trank hilft.", tschuess: "Bleib im Schatten.", waren: [W("kleiner_heiltrank", 40), W("heiltrank", 170), W("leeres_flaeschchen", 2)] });
ort("rotlehm_waffen", { name: "Klingen von Rotlehm", spruch: "Geschmiedet im roten Lehm.", haendler: "Tariq Schmied", modell: "npc.schmied", x: 6824.5, y: 7349.2, blick: [0, -1],
  gruss: "Die Karawanen brauchen Schutz – und du eine Klinge.", tschuess: "Schlag zuerst.", waren: [...waffen.map(ware), ...waffenEpisch.map(wareEpisch)] });
ort("rotlehm_ruestung", { name: "Leder und Platten", spruch: "Hält Sonne und Säbel ab.", haendler: "Zahra Niet", modell: "npc.schmiedin", x: 6836.5, y: 7350.7, blick: [0, -1],
  gruss: "Leichtes Leder für die Hitze, Platten für die Mutigen.", tschuess: "Bleib heil.", waren: [...ruestung.map(ware), ...ruestungEpisch.map(wareEpisch)] });
ort("rotlehm_karawanenhof_1", { name: "Salz und Vorrat", spruch: "Was die Karawanen brauchen.", haendler: "Karim Salz", modell: "npc.glutbrunn_mann", x: 6786, y: 7309.2, blick: [0, -1],
  gruss: "Salz, Mehl, Wasserkrüge – ohne das zieht keine Karawane los.", tschuess: "Gute Reise.", waren: [W("salz", 6), W("mehl", 3), W("krug_wasser", 2), W("krug", 5)] });
ort("troedler_rotlehm", { name: "Karawanentausch", spruch: "Wir nehmen, was sich tragen lässt.", haendler: "Händlerin Leyla", modell: "npc.karawane", x: 6806, y: 7309.2, blick: [0, -1], troedler: true,
  gruss: "Alles, was aufs Kamel passt, kaufe ich. Zum halben Preis – der Weg ist weit.", tschuess: "Möge der Wind dir den Rücken kühlen." });
ort("rotlehm_taverne", { name: "Zum roten Krug", spruch: "Kühl im Schatten der Lehmmauern.", haendler: "Wirt Omar", modell: "npc.glutbrunn_mann", x: 6817.5, y: 7331.4, blick: [0, 1],
  gruss: "Setz dich aus der Sonne! Wels aus dem Strom, Eintopf, kühles Wasser.", tschuess: "Komm wieder, wenn der Staub dich durstig macht.",
  waren: [W("brot", 8), W("bauerneintopf", 20), W("fisch_wels_gebraten", 25), W("krug_wasser", 2)] });
ort("brunnenkreis_stand", { name: "Wasser und Proviant", spruch: "Die letzte Quelle vor den Tafelbergen.", haendler: "Händlerin Selin", modell: "npc.glutbrunn_frau", x: 7065, y: 7189.2, blick: [0, -1],
  gruss: "Füll deine Krüge, Wanderer. Bis zur nächsten Quelle ist es weit.", tschuess: "Trink, bevor du gehst.", waren: [W("krug_wasser", 2), W("krug", 5), W("brot", 8), W("apfel", 3)] });
ort("dornhag_stand", { name: "Hof von Dornhag", spruch: "Milch und Käse aus den Ockerlanden.", haendler: "Bäuerin Naila", modell: "npc.sennerin", x: 7293, y: 7412.2, blick: [0, -1],
  gruss: "Die Ziegen geben wenig, aber gute Milch. Und Käse, der die Hitze aushält.", tschuess: "Trink genug, Fremder.", waren: [W("ziegenmilch", 6), W("kaeselaib", 45), W("brot", 8)] });
ort("tafelrast_stand", { name: "Rast unter den Tafelbergen", spruch: "Werkzeug und Proviant.", haendler: "Händler Jasim", modell: "npc.kaufmann", x: 7484, y: 7524.2, blick: [0, -1],
  gruss: "Wer zu den Tafelbergen will, braucht Hacke, Wasser und Brot. Alles da.", tschuess: "Mögen die Felsen dir gnädig sein.",
  waren: [W("spitzhacke_training", 10), W("spitzhacke_einfach", 350), W("holzbeil_training", 10), W("krug_wasser", 2), W("brot", 8)] });
/* ───── Händler je Ortschaft (Bestandsaufnahme 02.12., Entscheidung des Nutzers 02.12.): Dörfer und Städte, die bisher nur einen Trödler oder gar keinen Laden hatten.
   Sofort offen (keine Quest, kein Schalter); Brot, Mehl und Äpfel dürfen hier verkauft werden. Nur vorhandene Waren zu Preisen, die es schon gibt (der Grundwert der Trödler bleibt gleich).
   Händler 1,2 Felder südlich hinter dem Stand der Welt, Blick nach Norden, Kunde davor (stand(), wie in Kielmund). ───── */
/* Weidenhain: Stand marktstand_5 (6428.5|6688), marktstand_4 gehört zum Bankschalter */
ort("weidenhain_kraemer", { name: "Lottes Krämerkiste", spruch: "Was man im Dorf so braucht.", haendler: "Lotte Wehr", modell: "npc.marktfrau", ...stand(6428.5, 6689.2),
  gruss: "Braten, Fisch, ein Krug, eine Angel – und ein Trank, falls dich die Mooshocker erwischt haben.", tschuess: "Grüß mir die Weiden.",
  waren: [W("hasenbraten", 10), W("fisch_bachling_gebraten", 6), W("krug", 5), W("angelrute", 10), W("wurm", 2), W("messer", 15), W("kleiner_heiltrank", 35)] });
/* Rabenmoor: Stand marktstand_15 (6329.5|6705) beim Dorfbrunnen; für den Moorhecht braucht man eine Reuse (fischen.ts) */
ort("rabenmoor_kraemer", { name: "Moorkram", spruch: "Was das Moor nicht schluckt.", haendler: "Okke Torfstich", modell: "npc.alter_bauer", ...stand(6329.5, 6706.2),
  gruss: "Hecht vom Spieß, Reusen, Würmer. Und ein Trank, falls dir ein Irrlicht zu nahe kommt.", tschuess: "Bleib auf den Bohlen.",
  waren: [W("fisch_moorhecht_gebraten", 12), W("reuse", 40), W("angelrute", 10), W("wurm", 2), W("krug", 5), W("kleiner_heiltrank", 35), W("leeres_flaeschchen", 2)] });
/* Graufurt: Markt am Fährhafen, Stand marktstand_173 (6698.5|6517.5); die übrigen vier Stände bleiben frei */
ort("graufurt_furtmarkt", { name: "Am Furtmarkt", spruch: "Was über die Furt kommt.", haendler: "Bertram Ufer", modell: "npc.kaufmann", ...stand(6698.5, 6518.7),
  gruss: "Brot, Wels vom Fährhafen, Tränke für die Straße nach Norden. Was darf's sein?", tschuess: "Gute Überfahrt.",
  waren: [W("brot", 8), W("fisch_wels_gebraten", 25), W("krug", 5), W("angelrute", 10), W("wurm", 2), W("kleiner_heiltrank", 35), W("heiltrank", 150), W("leeres_flaeschchen", 2)] });
/* Heidrast: Platz vorläufig, Stand folgt von Welt (Anhaltspunkt ~6588|5875, westlich des Brunnens zwischen den Katen) */
ort("heidrast_dorfladen", { name: "Almuts Dorfladen", spruch: "Brot und Trank für die Weiten.", haendler: "Almut Heidkamp", modell: "npc.kauffrau", ...stand(6588.5, 5875.7), /* Stand von Welt: heidrast_laden 6588.5|5874.5 */
  gruss: "Wer durch die Weiten zieht, braucht Brot im Bündel und einen Trank am Gürtel.", tschuess: "Komm heil über die Heide.",
  waren: [W("brot", 8), W("apfel", 3), W("bauerneintopf", 20), W("krug", 5), W("kleiner_heiltrank", 40), W("heiltrank", 170), W("leeres_flaeschchen", 2), W("hammer", 10)] });
/* Pechtann: Stand pechtann_laden (6467|6092), Platz der Welt haendlerin_pechtann. Pech, Fackeln, Pfeile und Felle gibt es als Ware nicht – deshalb Jagd-, Holz- und Proviantbedarf */
ort("pechtann_laden", { name: "Harz und Horn", spruch: "Für Jäger und Pechsieder.", haendler: "Wigbert Sud", modell: "npc.bauer", ...stand(6467, 6093.2),
  gruss: "Ein Bogen für die Keiler, ein Beil für die Tannen, ein Braten für den Abend.", tschuess: "Und komm dem Pechkessel nicht zu nah.",
  waren: [W("jagdbogen", 10), W("mondkurzbogen_gewoehnlich", 350), W("holzbeil_training", 10), W("holzbeil_einfach", 350), W("messer", 15), W("wildbretbraten", 20), W("brot", 8), W("kleiner_heiltrank", 40)] });
/* Glutbrunn: Stand glutbrunn_stand_1 (7134|6941), Platz der Welt haendler_markt_1 (glutsande_orte.json); für den Glutwels braucht man eine Reuse */
ort("glutbrunn_basar", { name: "Basar am Brunnen", spruch: "Wasser, Brot und was die Karawanen bringen.", haendler: "Rafiq Sandweh", modell: "npc.glutbrunn_mann", ...stand(7134, 6942.6),
  gruss: "Wasser zuerst, Fremder. Dann reden wir über Brot, Braten und Tränke.", tschuess: "Möge der Brunnen nie versiegen.",
  waren: [W("krug_wasser", 2), W("krug", 6), W("brot", 8), W("wildbretbraten", 20), W("reuse", 40), W("kleiner_heiltrank", 40), W("heiltrank", 170), W("leeres_flaeschchen", 3)] });
/* Möwenbucht: Platz vorläufig, Stand folgt von Welt (Anhaltspunkt ~6209|7162, bei der Räucherhütte 6214.5|7166.6) */
ort("moewenbucht_raeucherkate", { name: "Swantjes Räucherkate", spruch: "Hering, frisch aus dem Rauch.", haendler: "Swantje Reep", modell: "npc.moewen_fischerin", ...stand(6209.5, 7163.7), /* Stand von Welt: moewenbucht_laden 6209.5|7162.5 */
  gruss: "Gebraten, geräuchert oder als Suppe – Hering gibt's hier jeden Tag.", tschuess: "Wind von achtern!",
  waren: [W("fisch_hering_gebraten", 8), W("raeucherhering", 14), W("fischsuppe", 15), W("angelrute", 10), W("wurm", 2), W("krug", 5), W("kleiner_heiltrank", 35)] });
/* Rotbucht: Stand rotbucht_stand_1 (Platz der Welt haendler_rotbucht_1, „Salz, Fisch und Seemannsbedarf“) */
ort("rotbucht_salz", { name: "Salz und Segel", spruch: "Was Fischer und Seeleute brauchen.", haendler: "Soraya Salzwind", modell: "npc.glutbrunn_frau", ...stand(7837.5, 7397.2), vor: [7835.5, 7397.2] /* vor dem Stand ist kein Platz (Theke 3 Felder tief) – der Kunde kommt von der Seite */,
  gruss: "Salz aus der Pfanne, Hering und Barsch aus der Bucht, Reusen für die Klippen.", tschuess: "Immer eine Handbreit Wasser unterm Kiel.",
  waren: [W("salz", 6), W("fisch_hering_gebraten", 8), W("fisch_klippenbarsch_gebraten", 11), W("raeucherhering", 14), W("angelrute", 10), W("reuse", 40), W("wurm", 2), W("krug_wasser", 2)] });
/* Tonbrenn: Stand tonbrenn_stand (Platz der Welt haendler_tonbrenn, „Töpferwaren, Krüge, Ziegel“) – die Töpferin steht daneben */
ort("tonbrenn_krueger", { name: "Krüge aus Tonbrenn", spruch: "Gebrannt im eigenen Ofen.", haendler: "Dilara Brenner", modell: "npc.kauffrau", ...stand(7466.5, 7217.7), vor: [7464.5, 7217.7] /* wie in Rotbucht: der Kunde kommt von der Seite */,
  gruss: "Krüge, Fläschchen, alles aus unserem Ton. Und Wasser gleich dazu, wenn du willst.", tschuess: "Lass sie nicht fallen.",
  waren: [W("krug", 6), W("krug_wasser", 2), W("leeres_flaeschchen", 3), W("brot", 8), W("apfel", 3), W("kleiner_heiltrank", 40)] });
/* Schneerast: Stand schneerast_stand (Platz der Welt haendler_schneerast). Pelze und Laternen gibt es als Ware nicht – nur Proviant und Tränke */
ort("schneerast_stube", { name: "Warme Stube", spruch: "Was Warmes gegen den Frost.", haendler: "Kasim Fellner", modell: "npc.glutbrunn_mann", ...stand(7307.5, 7718.2),
  gruss: "Komm näher ans Feuer. Eintopf, Braten, Brot – und ein Trank, falls der Frost schon gebissen hat.", tschuess: "Bleib warm da draußen.",
  waren: [W("brot", 8), W("bauerneintopf", 20), W("wildbretbraten", 20), W("krug_wasser", 2), W("kleiner_heiltrank", 40), W("heiltrank", 170)] });
/* Krämer in den Hauptstädten (Entscheidung des Nutzers 02.12.): wo es nur Fachläden gibt oder der allgemeine Laden erst nach einer Quest öffnet. Immer offen.
   Ids mit kraemer_, damit die Zählungen der Stadt-Tests nach Präfix (hochlande-leben) unberührt bleiben. */
/* Steinhag: freier Stand steinhag_stand_2 (6990|5896) zwischen Bergmarkt und Bergkräutern – anders als die übrigen Läden der Stadt nicht erst nach H1 */
ort("kraemer_steinhag", { name: "Krämerei am Markt", spruch: "Das Nötigste, auch wenn der Pass zu ist.", haendler: "Ottilie Gries", modell: "npc.bergfrau", ...stand(6990, 5897.4),
  gruss: "Viel ist es nicht, solange keine Wagen kommen. Aber Brot, ein Krug und ein Trank sind immer da.", tschuess: "Glück auf.",
  waren: [W("brot", 8), W("apfel", 3), W("wildbretbraten", 20), W("krug", 5), W("hammer", 10), W("kleiner_heiltrank", 35), W("heiltrank", 150), W("leeres_flaeschchen", 2)] });
/* Kielmund: freier Stand fischmarkt_2 (6429|7321) am Fischmarkt */
ort("kraemer_kielmund", { name: "Krämerei am Fischmarkt", spruch: "Von allem etwas.", haendler: "Momme Tauber", modell: "npc.hafen_mann", ...stand(6429, 7322.2),
  gruss: "Brot, Räucherfisch, Krüge, Angeln – und ein Trank für die Fahrt. Was fehlt dir?", tschuess: "Ahoi.",
  waren: [W("brot", 8), W("raeucherhering", 14), W("apfel", 3), W("krug", 5), W("angelrute", 10), W("hammer", 10), W("kleiner_heiltrank", 35), W("leeres_flaeschchen", 2)] });
/* Krämer an den Ständen, die Welt am 02.12. aufgestellt hat (welt/marktstaende.json; Händler Stand + 1,2, Blick nach Norden) */
ort("kraemer_waldmark", { name: "Kram am Brunnen", spruch: "Brot, Krug und Angel – das Nötigste.", haendler: "Almar Kruse", modell: "npc.kaufmann", ...stand(6434.5, 6441.7),
  gruss: "Bevor du loszieht: Brot, ein Krug Wasser, eine Angel? Ich hab von allem ein bisschen.", tschuess: "Gute Wege.",
  waren: [W("brot", 8), W("apfel", 2), W("hasenbraten", 10), W("krug", 5), W("angelrute", 10), W("wurm", 2), W("messer", 15), W("kleiner_heiltrank", 35)] });
ort("kraemer_grauwacht", { name: "Krämerei unter der Burg", spruch: "Was die Wacht so braucht.", haendler: "Reinhild Schüttel", modell: "npc.kauffrau", ...stand(6716.5, 5745.7),
  gruss: "Die Burg kauft bei mir, und du darfst auch. Brot, Krüge, Tränke – sag an.", tschuess: "Halt die Wacht.",
  waren: [W("brot", 8), W("wildbretbraten", 20), W("krug", 6), W("krug_wasser", 2), W("hammer", 10), W("kleiner_heiltrank", 40), W("heiltrank", 170), W("leeres_flaeschchen", 3)] });
ort("kraemer_rotlehm", { name: "Nadims Vorratszelt", spruch: "Wasser, Brot und Schatten.", haendler: "Nadim Ockerweg", modell: "npc.haendler_sued", ...stand(6827.5, 7348.7),
  gruss: "Die Sonne fragt nicht, ob du vorbereitet bist. Ich schon.", tschuess: "Möge der Brunnen voll sein.",
  waren: [W("krug_wasser", 2), W("krug", 6), W("brot", 8), W("apfel", 3), W("wildbretbraten", 20), W("kleiner_heiltrank", 40), W("heiltrank", 170), W("leeres_flaeschchen", 3)] });
/* Rotbucht: Stand rotbucht_stand_2 (Platz der Welt haendler_rotbucht_2, „Töpferwaren und Tuch“ – Tuch weggelassen, es würde das Handwerk entwerten) */
ort("kraemer_rotbucht", { name: "Krug und Kram", spruch: "Krüge, Brot und Tränke.", haendler: "Basim Krug", modell: "npc.haendler_sued", ...stand(7847, 7396.2),
  gruss: "Krüge aus Tonbrenn, Brot, Äpfel, Tränke. Und einen Hammer, falls dein Boot leckt.", tschuess: "Möge der Wind dir den Rücken kühlen.",
  waren: [W("krug", 6), W("krug_wasser", 2), W("brot", 8), W("apfel", 3), W("hammer", 10), W("kleiner_heiltrank", 40), W("heiltrank", 170), W("leeres_flaeschchen", 3)] });
/* #160: die Läden in Steinhag öffnen erst nach H1 „Über den Pass“ (Entscheidung des Nutzers, 27.11.) – die Bank (shared/bank.ts) und die Bergvögtin bleiben immer da */
/* Ring der Waage (Nutzer 16.12.): bei den Schreiberinnen der Handelskontore (Figuren von Welt, npc_orte.json „kontor_haendler“), nur mit Etappe 1 (Schalter etappe1_schmuck) */
for (const [id, h, o] of [["kontor_sandwaage", "Samira", "sandwaage_schreiberin"], ["kontor_steinhag", "Schreiberin", "steinhag_schreiberin"]] as [LadenId, string, string][]) {
  const K = (NPC_ORTE as unknown as { kontor_haendler?: Record<string, { x: number; y: number; blick?: [number, number]; vor?: [number, number]; name?: string }> }).kontor_haendler?.[o]; if (!K) continue;
  ort(id, { name: "Handelskontor", spruch: "", haendler: K.name || h, modell: "npc.haendler_sued", x: K.x, y: K.y, blick: K.blick, vor: K.vor, figurInWelt: true, schalter: "etappe1_schmuck", zu: "Hier gibt es noch nichts zu kaufen.",
    gruss: "Wer viel handelt, reist viel. Mit diesem Ring bist du schneller wieder hier.", tschuess: "Gute Geschäfte.", waren: [W("ring_waage", 2500)] }); }
export const STEINHAG_LAEDEN: LadenId[] = ["steinhag_taverne", "steinhag_schmiede", "steinhag_allerlei", "steinhag_kraeuter", "troedler_steinhag",
  "steinhag_waffen", "steinhag_ruestung", "steinhag_backstube", "steinhag_seefisch", "steinhag_stoffe", "steinhag_zunftbedarf", "steinhag_grubenproviant"];
for (const id of STEINHAG_LAEDEN) Object.assign(LAEDEN[id], { wenn: { quest: H_QUESTS.h1, phase: "fertig" as const },
  zu: "Die Läden sind zu. Seit die Trolle auf den Wegen sind, kommt keine Ware über den Pass – die Bergvögtin sucht jemanden, der hilft." });
/* Bergwerk am Erzberg, Passwacht am Hochpass, Hohe Alm, Einsiedelei am Spiegelsee, Brücke zur Furt */
ort("hochland_steiger", { questFigur: "wendel", name: "Steiger", spruch: "", haendler: "Steiger Wendel", modell: "npc.bergmann", x: 7124, y: 5811, blick: [1, 0], nurReden: true,
  gruss: "Glück auf! Unten liegt Sterneisen, Splittereisen – und ganz tief Ureisen. Wenn du Mut hast.", tschuess: "Glück auf.",
  zeilen: ["In der großen Halle haben wir Knochen gefunden. Zu groß für einen Menschen. Seitdem geht keiner mehr allein runter."] });
ort("hochland_bergmann", { name: "Bergmann", spruch: "", haendler: "Bergmann Lutz", modell: "npc.bergmann2", x: 7131, y: 5812, blick: [-1, 0], nurReden: true,
  gruss: "Die Lore? Die schiebt sich nicht von allein. Hilf mit oder geh aus dem Weg.", tschuess: "Glück auf.", zeilen: ["Das Licht am Helm geht aus, wenn's unten zieht. Dann heißt es: rauf, und zwar schnell."] });
ort("hochland_bergfrau", { name: "Bergfrau", spruch: "", haendler: "Bergfrau Gesche", modell: "npc.bergfrau", x: 7116, y: 5821.5, nurReden: true,
  gruss: "Zwanzig Jahre unter Tage. Die Berge reden, wenn man zuhört.", tschuess: "Glück auf.", zeilen: ["Kupfer und Eisen gibt's hier vorn am Eingang. Für das Gute musst du tiefer."] });
ort("hochland_passwaechterin", { questFigur: "brun", name: "Passwächterin", spruch: "", haendler: "Wächterin Brun", modell: "npcfrau3d", x: 6964, y: 5608.5, nurReden: true,
  gruss: "Halt. Hinter dem Pass beginnt die Kälte. Wer weitergeht, tut es auf eigene Gefahr.", tschuess: "Bleib auf dem Weg.",
  zeilen: ["Das Feuer brennt Tag und Nacht. Wärm dich, bevor du weitergehst."] });
ort("hochland_passwaechter", { questFigur: "ansgar", name: "Passwächter", spruch: "", haendler: "Wächter Ansgar", modell: "npc.passwaechter", x: 6955, y: 5607.6, nurReden: true,
  gruss: "Drei von uns, und der Pass ist breit. Die Trolle wissen das.", tschuess: "Mögen die Steine stillhalten.", zeilen: ["Die Schranke hält niemanden auf. Sie ist für die Ordnung."] });
ort("hochland_sennerin", { questFigur: "afra", name: "Sennerin", spruch: "", haendler: "Sennerin Afra", modell: "npc.sennerin", x: 7199.5, y: 6001.5,
  gruss: "Grüß dich! Frische Milch, Käse im Rad – aber erst, wenn die Ziegen wieder da sind.", tschuess: "Pfiat di.", zeilen: ["Der Kessel ist für den Käse. Wenn du was kochen willst – bitte, aber mach ihn sauber."],
  /* #118: Afras Laden öffnet nach H2 „Käse für die Passwacht“ */ waren: [W("ziegenmilch", 6), W("kaeselaib", 45)], wenn: { quest: H_QUESTS.h2, phase: "fertig" },
  zu: "Afra hat nichts zu verkaufen. Die Ziegen sind weg, und ohne Milch gibt es keinen Käse." });
ort("hochland_senn", { name: "Senn", spruch: "", haendler: "Senn Bartl", modell: "npc.hirte1", x: 7185, y: 6002.4, nurReden: true,
  gruss: "Hier oben ist die Luft so dünn, dass man die Gedanken hört.", tschuess: "Pfiat di.", zeilen: ["Die Murmeltiere pfeifen, wenn ein Adler kommt. Hör auf sie."] });
ort("hochland_einsiedler", { questFigur: "einsiedler", name: "Einsiedler", spruch: "", haendler: "Der Einsiedler", modell: "npc.hirte2", x: 7341, y: 5665.4, nurReden: true,
  gruss: "Ah, ein Wanderer. Setz dich. Der See erzählt dir mehr als ich.", tschuess: "Geh mit den Steinen.",
  zeilen: ["Ich schreibe die Geschichte der Hochlande auf. Sie ist älter als die Splitter.", "Am Grauhorn stehen Steinmänner. Jeder erzählt von einem, der nicht zurückkam."] });
ort("hochland_furtwache", { questFigur: "furtwache", name: "Wache an der Furt", spruch: "", haendler: "Wache Ewald", modell: "stadtwache3d", x: 6725, y: 5763, blick: [1, 0], nurReden: true,
  gruss: "Die Brücke trägt. Drüben beginnen die Hochlande – und die Trolle.", tschuess: "Pass auf dich auf.", zeilen: ["Früher kamen hier jeden Tag Erzwagen aus Steinhag. Seit Wochen keiner mehr."] });
/* Quests 99ce952fe: die Wache am Holzfällerhof ist Questfigur (sonst stünde sie doppelt) */
Object.assign(LAEDEN.zunft_wache_holzfaellerhof, { questFigur: "hofwaechter_jost" });
angeboteErgaenzen(ANGEBOTE, LAEDEN, NEUE_GEGENSTAENDE);
export const LADEN_LISTE = Object.values(LAEDEN);
/** Ist der Laden für diesen Spieler offen? stand: Stand einer Quest */
/** schalter: prüft einen Quest-Schalter (Server: quests.schalter, Browser: schalterAn) – ohne ihn bleibt ein Laden mit schalter zu */
export const ladenOffen = (L: Laden, stand: (id: string) => string, schalter?: (id: string) => boolean): boolean =>
  (!L.wenn || stand(L.wenn.quest) === L.wenn.phase) && (!L.schalter || Boolean(schalter && schalter(L.schalter)));
/** Symbol je Laden (Minikarte und Karte) */
export const LADEN_ZEICHEN: Record<string, string> = { fahleweiten_reifbach: "🎣", dornhag_stand: "🧀", tafelrast_stand: "⛏️", rotlehm_stand_1: "🍎", rotlehm_stand_2: "🧪", rotlehm_waffen: "⚔️", rotlehm_ruestung: "🛡️", rotlehm_karawanenhof_1: "🧂", rotlehm_taverne: "🍲", brunnenkreis_stand: "💧", grauwacht_stand_1: "🍞", grauwacht_stand_2: "🧪", grauwacht_taverne: "🍲", grauwacht_waffen: "⚔️", grauwacht_stand_3: "🛡️", grauwacht_stand_4: "🔨", grauwacht_gerberei: "🧶", grauwacht_tischlerei: "🪚", grauwacht_weberei: "🧵", fahleweiten_huegelgrund: "🧺", fahleweiten_kohlstatt: "🪓", fahleweiten_brechstein: "⛏️", fahleweiten_wollhag: "🧀", fahleweiten_weiherhof: "🎣", waffen: "⚔️", ruestung: "🛡️", traenke: "🧪", handwerker: "🔨", baeckerei: "🍞", kornspeicher: "🌾", obstwiesen: "🍎", imme: "🍯",
  haferstedt_taverne: "🍲", haferstedt_baecker: "🍞", haferstedt_schmiede: "🔨", haferstedt_muehle: "🌾", haferstedt_allerlei: "🧺", haferstedt_kraeuter: "🧪", netzbucht_fischer: "🐟", netzbucht_netze: "🎣", sandquell_herberge: "🍲", sandquell_markt: "🧺", graufurt_alma: "🥧", steinhag_taverne: "🍲", kielmund_fischmarkt: "🐟", kielmund_schiffsbedarf: "🎣", kielmund_rauchfang: "🐟", kielmund_gewuerze: "🧂", kielmund_waffen: "⚔️", kielmund_ruestung: "🛡️", kielmund_werkzeug: "🔨", kielmund_traenke: "🧪", kielmund_baecker: "🍞", steinhag_waffen: "⚔️", steinhag_ruestung: "🛡️", steinhag_backstube: "🍞", steinhag_seefisch: "🐟", steinhag_stoffe: "🧵", steinhag_zunftbedarf: "🔨", steinhag_grubenproviant: "🍲", steinhag_schmiede: "🔨", steinhag_allerlei: "🧺", steinhag_kraeuter: "🧪",
  weidenhain_kraemer: "🧺", rabenmoor_kraemer: "🧺", graufurt_furtmarkt: "🧺", heidrast_dorfladen: "🧺", pechtann_laden: "🏹", glutbrunn_basar: "🧺", moewenbucht_raeucherkate: "🐟", rotbucht_salz: "🧂", tonbrenn_krueger: "🏺", schneerast_stube: "🍲", kraemer_steinhag: "🧺", kraemer_waldmark: "🧺", kraemer_grauwacht: "🧺", kraemer_rotlehm: "🧺", kraemer_kielmund: "🧺", kraemer_rotbucht: "🧺" };
for (const L of LADEN_LISTE) if (L.troedler) LADEN_ZEICHEN[L.id] = "🪙"; /* Trödler (#88) */
/* ───── An Händler verkaufen (#87) und Trödler (#88) ───── */
/** Ein Händler zahlt für seine eigenen Waren so viel von seinem Preis; der Trödler so viel vom Grundwert */
export const ANKAUF_ANTEIL = 0.8, TROEDLER_ANTEIL = 0.5;
/** Grundwert eines Gegenstands: der höchste Ladenpreis, sonst GegenstandDef.wert (sonst keiner – dann kauft auch der Trödler nicht) */
export function grundwert(g: string): number | null { let p = 0; for (const L of Object.values(LAEDEN)) for (const w of L.waren) if (w.g === g && !OHNE_GRUNDWERT.has(w)) p = Math.max(p, w.preis);
  if (p > 0) return p; const G = GEGENSTAENDE[g]; return G && G.wert && G.wert > 0 ? G.wert : G ? standardWert(G) : null; }
/** Trödler (#88): Grundwert nach Seltenheit für alles ohne Ladenpreis und ohne eigenen wert – Rohstoffe, Fische, Essen, Werkzeug, Ausrüstung (×4), Abfall 1.
 *  Questgegenstände, Zierde, Sammelstücke, Währung und Splitterbinden-Dinge haben keinen – die kauft niemand. */
const WERT_JE_STUFE: Record<string, number> = { anfaenger: 2, gewoehnlich: 5, selten: 25, episch: 120, legendaer: 500, mythisch: 2000, set: 300 };
const OHNE_WERT = new Set(["Questgegenstand", "Zierde", "Sammelstück", "Währung", "Splitterbinden"]);
function standardWert(G: { art: string; seltenheit: string; platz?: string }): number | null {
  if (OHNE_WERT.has(G.art)) return null; if (G.art === "Abfall") return 1; const w = WERT_JE_STUFE[G.seltenheit]; return w ? w * (G.platz ? 4 : 1) : null; }
/** Was dieser Händler für ein Stück zahlt (Splitter, mindestens 1) – null: kauft er nicht (nicht geführt, kein Grundwert, nicht handelbar: Quest, gebunden, geladen „(s)“, Splitter selbst) */
export function ankaufPreis(L: Laden, g: string, d?: Daten): number | null { if (g === WAEHRUNG || !handelbar(g, d)) return null;
  if (L.troedler) { const w = grundwert(g); return w === null ? null : deckeln(g, Math.max(1, Math.floor(w * TROEDLER_ANTEIL))); }
  const w = L.waren.find((x) => x.g === g); return w ? deckeln(g, Math.max(1, Math.floor(w.preis * ANKAUF_ANTEIL))) : null; }
/** Sicherheit 16.12. (Laden-Kreislauf): kein Händler zahlt mehr, als derselbe Gegenstand im billigsten Laden kostet – sonst bringt Kaufen und Verkaufen endlos Splitter */
let billigst: Map<string, number> | null = null;
export function billigsterPreis(g: string): number | undefined { if (!billigst) { billigst = new Map();
  for (const L of Object.values(LAEDEN)) if (!L.troedler) for (const w of L.waren) if (w.preis > 0 && !(billigst.get(w.g)! <= w.preis)) billigst.set(w.g, w.preis); }
  return billigst.get(g); }
const deckeln = (g: string, p: number): number => { const b = billigsterPreis(g); return b === undefined ? p : Math.min(p, b); };
/** So nah muss man stehen, um zu kaufen (Felder vom Händler) */
export const KAUF_WEIT = 4;
/* Positionen aus realtime/welt/npc_orte.json (Leitstelle 15.12., Werkstatt): Stelle, Blickrichtung und Kundenstelle je Händler */
for (const L of Object.values(LAEDEN)) ortSetzen(L, NPC_ORTE.laeden[L.id], true);
/** Werkstatt-Anpassungen der Ladenpreise (shared/anpassung.ts, 18.12.) – Meldungen fürs Server-Log */
export const ANPASSUNG_MELDUNGEN_LAEDEN: AnpassungsMeldung[] = anpassungAnwenden("laeden", ANP_LAEDEN, LAEDEN as unknown as Record<string, unknown>);
