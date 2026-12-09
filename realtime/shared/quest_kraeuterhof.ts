/*
 * Riftmere – Nebenquest „Der Kräuterhof“ (Phase 10), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-10.md. Zweite Kräuterkunde-Quest: Kräuterbäuerin Frieda Saat im Küstenwald will Ringelblumen und Moorglöckchen züchten.
 * QUER: Moorglöckchen-Ableger von Mutter Hedda (Rabenmoor). Beide Beete anlegen, aus der ersten Ernte zwei Heiltränke brauen.
 *
 * Seit dem Questumbau (09.12., doku/quests/questpruefung.html) gehört „Der verschwundene Stock“ (früher summweide_der_verschwundene_stock, S2) dazu:
 * Die Ringelblumensamen kommen jetzt von Imkerin Imme Sommer in Summweide – erst ihren Bienenstock finden (dem Summen folgen, aufrichten),
 * sechs Ringelblumen pflücken, drei davon zu Mira Kräuterlieb in die Waldmark, drei zu Imme; dafür gibt sie die Samen. Danach verkauft Imme Heiltränke
 * (LAEDEN.imme hängt an summweide_der_verschwundene_stock „fertig“ – das gilt, sobald die Schritte des alten Teils erledigt sind, Umrechnung #307).
 * Lohn: Kräuterkunde 2.900 XP, 350 Splitter, 1 kleiner Heiltrank, 2 Questpunkte; danach wachsen auf dem Kräuterhof Ringelblume und Moorglöckchen
 * (Schalter kraeuterhof_beete, Krautstellen ffb6891f).
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Kräuterkunde #133, Gegenstände 45601e5b).
 */
import type { QuestDef, Bed } from "./questbau";
import { MIRA as MIRA_Q } from "./quest_mira";
import { MIRA, HEDDA, KRAEUTERHOF } from "./quest_g_orte";
import { SUMMWEIDE, IMME } from "./quest_s_orte";

export const KRAEUTERHOF_ID = "kueste_der_kraeuterhof";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
const HILFE = ["Ringelblumen-Samen hat Imme in Summweide, südlich von Weidenhain. Aber sie sucht einen Bienenstock, den der Sturm fortgetragen hat. Hilf ihr erst.",
  "Moorglöckchen wachsen nur, wo's nass ist. Mutter Hedda im Rabenmoor hat Ableger – wenn sie dich mag.",
  "Dann in die Beete, westlich vom Hof, ein kurzes Stück den Pfad entlang. Und aus der ersten Ernte zwei Heiltränke, am Kessel hier. Dann weiß ich, dass es taugt."];
/* früher „Der verschwundene Stock“ (S2) */
const SUMMEN = ["summen_1", "summen_2", "summen_3"];
const HILFE_IMME = ["Hör hin. Die Damen summen, wo ihr Stock liegt. Erst leise, dann lauter. Drei Mal bleibst du stehen und lauschst.",
  "Den Stock richtest du auf. Vorsichtig. Sie sind beleidigt.", "Dann Ringelblumen, sechs, vorsichtig mit der Hand gepflückt. Drei für mich, drei für Mira in der Waldmark – sie wartet seit dem Frühjahr.",
  "Und für die drei kriegst du Samen. Für Frieda."];
const SAMEN = { g: "ringelblumensamen", name: "ein Tütchen Ringelblumensamen" };

export const QUEST_KRAEUTERHOF: QuestDef = {
  id: KRAEUTERHOF_ID, titel: "Der Kräuterhof", ort: "Smaragdküste · Summweide · Waldmark · Rabenmoor", start: "Sprich mit der Kräuterbäuerin Frieda Saat auf dem Kräuterhof im Küstenwald.",
  logNeu: "Auf dem Kräuterhof im Küstenwald liegen zwei Beete brach. Die Bäuerin kniet davor und schüttelt den Kopf.",
  logAngeboten: "Frieda Saat auf dem Kräuterhof sucht Samen und Ableger für ihre Beete.",
  logAbgabe: "Bring Frieda Saat die zwei Heiltränke aus der ersten Ernte.",
  logFertig: "Auf dem Kräuterhof im Küstenwald blühen Ringelblumen und Moorglöckchen – mitten an der Küste, wo sie eigentlich nicht wachsen. In Summweide summt Immes zwölfter Stock, und sie verkauft dir Heiltränke.",
  geber: "frieda",
  figuren: [
    { id: "frieda", name: "Frieda Saat", modell: "npcfrau3d", x: KRAEUTERHOF.baeuerin[0], y: KRAEUTERHOF.baeuerin[1], blick: [0, 1] },
    { id: "mira", name: "Mira Kräuterlieb", modell: "npc.kraeuterfrau", x: MIRA[0], y: MIRA[1], blick: [0, -1] },
    { id: "hedda", name: "Mutter Hedda", modell: "npc.hedda", x: HEDDA[0], y: HEDDA[1], blick: [1, 0] },
    IMME,
  ],
  voraussetzungen: [
    { text: "„Miras Rezeptbuch“ abgeschlossen", wenn: { quest: { id: MIRA_Q, phase: ["fertig"] } } },
    { text: "Kräuterkunde 20", wenn: { skill: { k: "kraeuterkunde", min: 20 } } },
  ],
  schritte: [
    { id: "samen", text: "Ringelblumensamen von Imme holen", ereignis: { art: "antwort" }, bei: "imme", gruppe: "saat" /* gibt Imme erst nach ihren Ringelblumen (Schritt imme, Gespräch) */,
      log: "Imme gibt dir Ringelblumensamen für Frieda. Moorglöckchen-Ableger hat Hedda im Rabenmoor ({n:saat})." },
    { id: "ableger", text: "Moorglöckchen-Ableger von Hedda holen", ereignis: { art: "antwort" }, bei: "hedda", gruppe: "saat",
      log: "Hol Moorglöckchen-Ableger bei Hedda im Rabenmoor. Die Ringelblumensamen hat Imme in Summweide ({n:saat})." },
    { id: "beet_1", text: "Die zwei Beete anlegen", ereignis: { art: "objekt", id: "kh_beet_1" }, nach: ["samen"], gruppe: "beete", wo: KRAEUTERHOF.beet_1,
      log: "Leg westlich vom Kräuterhof die zwei Beete an – Ringelblume und Moorglöckchen ({n:beete})." },
    { id: "beet_2", text: "Die zwei Beete anlegen", ereignis: { art: "objekt", id: "kh_beet_2" }, nach: ["ableger"], gruppe: "beete", wo: KRAEUTERHOF.beet_2,
      log: "Leg westlich vom Kräuterhof die zwei Beete an – Ringelblume und Moorglöckchen ({n:beete})." },
    { id: "traenke", text: "Zwei Heiltränke aus der ersten Ernte brauen", ereignis: { art: "herstellen", rezept: "brauen_heiltrank" }, anzahl: 2, nach: ["beet_1", "beet_2"], wo: KRAEUTERHOF.kessel,
      log: "Brau am Kessel des Kräuterhofs zwei Heiltränke ({n:traenke}) – Ringelblume aus dem neuen Beet und Wegerich." },
    /* früher „Der verschwundene Stock“ (summweide_der_verschwundene_stock), hinten angehängt (Umrechnung #307) */
    ...SUMMEN.map((id, i) => ({ id, text: "Dem Summen folgen", ereignis: { art: "objekt" as const, id: "s2_" + id }, gruppe: "summen", wo: SUMMWEIDE.summen[i],
      log: "Die Ringelblumensamen hat Imme Sommer in Summweide – aber ihr fehlt ein Bienenstock. Folg dem Summen über die Wiese ({n:summen})." })),
    { id: "stock", text: "Den Bienenstock aufrichten", ereignis: { art: "objekt", id: "s2_stock" }, nach: SUMMEN, wo: SUMMWEIDE.stock,
      log: "Am Ende des Summens liegt der Bienenstock im Gras. Richte ihn auf." },
    { id: "blumen", text: "Sechs Ringelblumen pflücken", ereignis: { art: "sammeln", ziel: "ringelblume" }, anzahl: 6, nach: ["stock"], wo: SUMMWEIDE.wiese,
      log: "Pflück auf der Wiese von Summweide sechs Ringelblumen ({n:blumen})." },
    { id: "mira", text: "Mira drei Ringelblumen bringen", ereignis: { art: "antwort" }, nach: ["blumen"], bei: "mira", wo: "mira",
      log: "Bring drei Ringelblumen zu Mira Kräuterlieb in der Waldmark." },
    { id: "imme", text: "Imme drei Ringelblumen bringen", ereignis: { art: "antwort" }, nach: ["mira"], bei: "imme", wo: "imme",
      log: "Bring Imme Sommer in Summweide die drei übrigen Ringelblumen." },
  ],
  objekte: [
    { id: "kh_beet_1", name: "Brachbeet", x: KRAEUTERHOF.beet_1[0], y: KRAEUTERHOF.beet_1[1], modell: "stelle", tat: "benutzen", tatText: "Die Samen säen", weit: 2.5,
      braucht: { wenn: { hat: "ringelblumensamen" }, text: "Ein Beet, frisch umgegraben. Es fehlen Samen." }, nehmen: [{ g: "ringelblumensamen" }],
      text: "Du drückst die Samen in die feuchte Küstenerde. Frieda gießt hinterher und murmelt etwas, das wie ein Gebet klingt ({n:beete}).",
      schon: "Das Ringelblumenbeet grünt.", sonst: [{ wenn: NEU, text: "Ein brachliegendes Beet." }, { wenn: FERTIG, text: "Ringelblumen, gelb wie Butter." }] },
    { id: "kh_beet_2", name: "Nasses Beet", x: KRAEUTERHOF.beet_2[0], y: KRAEUTERHOF.beet_2[1], modell: "stelle", tat: "benutzen", tatText: "Die Ableger setzen", weit: 2.5,
      braucht: { wenn: { hat: "moorgloeckchen_ableger" }, text: "Ein Beet, das Frieda mit Moorerde gefüllt hat. Es fehlen Ableger." }, nehmen: [{ g: "moorgloeckchen_ableger" }],
      text: "Die Ableger aus dem Moor sinken in die nasse Erde, als wären sie zu Hause. Frieda staunt ({n:beete}).",
      schon: "Die Moorglöckchen läuten leise, wenn Wind geht.", sonst: [{ wenn: NEU, text: "Ein Beet mit schwarzer Moorerde." }, { wenn: FERTIG, text: "Moorglöckchen, mitten an der Küste." }] },
    ...SUMMEN.map((id, i) => ({ id: "s2_" + id, name: "Summen im Gras", x: SUMMWEIDE.summen[i][0], y: SUMMWEIDE.summen[i][1], modell: "stelle", tat: "untersuchen" as const, tatText: "Lauschen", weit: 3,
      text: ["Ein leises Summen, irgendwo im Klee. Weiter nach Osten ({n:summen}).", "Lauter jetzt. Eine Biene setzt sich auf deinen Ärmel und fliegt voraus ({n:summen}).",
        "Hier summt es, als hätte die Wiese Fieber. Da vorn, im hohen Gras ({n:summen})."][i],
      schon: "Bienen, auf dem Weg nach Hause.", sonst: [{ wenn: NEU, text: "Klee und Bienen." }, { wenn: FERTIG, text: "Klee und Bienen." }] })),
    { id: "s2_stock", name: "Umgestürzter Bienenstock", x: SUMMWEIDE.stock[0], y: SUMMWEIDE.stock[1], modell: "stelle", tat: "benutzen", tatText: "Den Stock aufrichten", weit: 3,
      text: "Du stellst den Stock auf. Ein Brummen, beleidigt und laut. Dann fliegen sie, eine nach der anderen, zurück zu den anderen Stöcken.",
      schon: "Der Stock steht wieder.", sonst: [{ wenn: NEU, text: "Ein Bienenstock liegt im Gras." }, { wenn: FERTIG, text: "Der Stock steht wieder." },
        { wenn: { offen: ["stock"] }, text: "Hohes Gras. Irgendwo summt es." }] },
  ],
  /* Frieda: Kräuterbäuerin, geduldig, redet mit Pflanzen. Mira: munter, plappert. Hedda: spöttisch, „Kind“. Imme: sanft, summt beim Reden, nennt die Bienen „die Damen“. */
  dialoge: {
    frieda: {
      reden: [
        { wenn: { ...NEU, voraussetzungen: true }, zeilen: ["Zwei Beete. Und nichts drin. Die Küste ist zu salzig für alles, was ich kenne.", "Aber Mira sagt, Ringelblumen halten alles aus. Und Hedda sagt, Moorglöckchen auch. Wenn man sie fragt."], antworten: ["annehmen", "spaeter"] },
        { wenn: NEU, zeilen: ["Kräuter? Noch nicht. Bald."], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Sie wachsen! Beide! Ich red jeden Morgen mit ihnen. Sie antworten nicht, aber sie wachsen."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, alle: true, anzahl: { g: "heiltrank", min: 2 } }, zeilen: ["Aus meinen Beeten? Zeig her."], antworten: ["abgeben"] },
        { wenn: { ...LAEUFT, alle: true }, zeilen: ["Gebraut hast du? Und wo sind sie?"], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["beet_1", "beet_2"] }, zeilen: ["Beide Beete! Jetzt brau mir zwei Heiltränke aus der ersten Ernte. Dann weiß ich, dass es taugt."], antworten: ["hilfe", "tschuess"] },
        { zeilen: ["Samen von Imme, Ableger von Hedda. Dann in die Beete."], antworten: ["hilfe", "tschuess"] },
      ],
      optionen: [
        { id: "annehmen", text: "Ich hole Samen und Ableger. (Quest annehmen)", folge: [{ f: { start: true, zeilen: ["Wirklich? Ringelblumensamen hat Imme Sommer in Summweide, bei den Bienen. Ableger hat Hedda im Rabenmoor.",
          "Grüß beide von mir. Hedda wird so tun, als kennt sie mich nicht. Und Imme hat bestimmt wieder Ärger mit ihren Damen."] } }] },
        { id: "spaeter", text: "Jetzt nicht.", folge: [{ f: { anbieten: true, zeilen: ["Die Beete warten. Sie sind geduldig. Ich weniger."] } }] },
        { id: "hilfe", text: "Wie war das noch?", folge: [{ f: { weiter: true, zeilen: HILFE } }] },
        { id: "abgeben", text: "Die zwei Heiltränke geben.", wenn: { anzahl: { g: "heiltrank", min: 2 } }, folge: [{ f: { abschluss: true, nehmen: [{ g: "heiltrank", n: 2 }],
          zeilen: ["Frieda riecht an der Flasche, dann trinkt sie einen Schluck. Sie lächelt.", "Ringelblume von der Küste. Wer hätte das gedacht. Komm wieder, wann du willst – nimm dir, was blüht."] } }] },
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: ["Wachs gut!"] } }] },
      ],
    },
    imme: {
      reden: [
        { wenn: { erledigt: ["samen"] }, zeilen: ["Zwölf. Zwölf! Jeden Morgen zähle ich und lächle.", "Brauchst du etwas? Heiltränke, mit Honig. Für dich zum guten Preis."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["imme"] }, zeilen: ["Die Samen für Frieda. Ich hab sie dir doch …? Nein? Mmm."], antworten: ["samen_nehmen", "tschuess"] },
        { wenn: NEU, zeilen: ["Leise, bitte. Die Damen schlafen."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["mira"], anzahl: { g: "ringelblume", min: 3 } }, zeilen: ["Mira hat ihre? Gut. Riecht nach Sommer. Gib her."], antworten: ["abgeben", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["mira"] }, zeilen: ["Mira hat ihre? Gut. Und meine drei?"], antworten: ["i_hilfe", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["blumen"] }, zeilen: ["Sechs! Drei davon zu Mira, in die Waldmark. Sie macht daraus etwas, das selbst mich gesund hält."], antworten: ["i_hilfe", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["stock"] }, zeilen: ["Sie sind zurück. Ich hab's gehört.", "Jetzt Ringelblumen. Sechs Stück. Die Damen mögen die gelben."], antworten: ["i_hilfe", "tschuess"] },
        { wenn: LAEUFT, zeilen: ["Mmm. Elf. Zwölf. …Elf.", "Frieda will Samen? Die kriegt sie. Aber erst die Damen. Der Sturm vorgestern hat mir einen Stock fortgetragen.",
          "Folg dem Summen. Die Damen wissen, wo sie hingehören – sie finden nur den Weg nicht zurück."], antworten: ["i_hilfe", "tschuess"] },
        { zeilen: ["Mmm. Summ schön."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "i_hilfe", text: "Wie war das noch?", folge: [{ f: { weiter: true, zeilen: HILFE_IMME } }] },
        { id: "abgeben", text: "Die Ringelblumen geben.", wenn: { anzahl: { g: "ringelblume", min: 3 } }, folge: [{ f: { erledige: ["imme", "samen"], nehmen: [{ g: "ringelblume", n: 3 }], geben: [SAMEN],
          zeilen: ["Imme legt die Blüten in einen Korb. Eine Biene landet darauf, sofort.", "Siehst du. Sie danken dir auch. Hier – Samen für Frieda. Von meiner Wiese. Die Damen haben sie selbst bestäubt."] } }] },
        { id: "samen_nehmen", text: "Die Samen für Frieda.", folge: [{ f: { erledige: ["samen"], geben: [SAMEN], zeilen: ["Hier. Von meiner Wiese. Grüß Frieda."] } }] },
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: ["Mmm. Summ schön."] } }] },
      ],
    },
    mira: {
      reden: [
        { wenn: { ...LAEUFT, erledigt: ["blumen"], offen: ["mira"], anzahl: { g: "ringelblume", min: 3 } }, zeilen: ["Riecht das nach … Summweide? Ringelblumen? Für mich?"], antworten: ["blumen_mira", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["blumen"], offen: ["mira"] }, zeilen: ["Imme schickt dich? Und die Ringelblumen? Drei brauche ich."], antworten: ["tschuess"] },
        { zeilen: ["Bleib gesund! Und wenn nicht – du weißt, wo du mich findest."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "blumen_mira", text: "Drei Ringelblumen aus Summweide geben.", wenn: { anzahl: { g: "ringelblume", min: 3 } }, folge: [{ f: { erledige: ["mira"], nehmen: [{ g: "ringelblume", n: 3 }],
          zeilen: ["Mira riecht daran und schließt die Augen. „Die aus Summweide sind die besten. Die Bienen wissen das.“", "Frieda an der Küste? Grüß sie! Sie soll mir schreiben, sie schreibt nie.", "Und jetzt zurück zu Imme – sie zählt sonst wieder."] } }] },
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: ["Bleib gesund!"] } }] },
      ],
    },
    hedda: {
      reden: [
        { wenn: { ...LAEUFT, offen: ["ableger"] }, zeilen: ["Frieda Saat. Hm. Die hat mir vor dreißig Jahren eine Brennnessel ins Bett gelegt.", "…Ableger will sie? Für die Küste? Die werden ertrinken. Im Salz."], antworten: ["ableger_bitten", "tschuess"] },
        { zeilen: ["Na, Kind? Krank oder neugierig? Beides kostet."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "ableger_bitten", text: "Bitte. Sie hat ein Beet mit Moorerde gefüllt.", folge: [{ f: { erledige: ["ableger"], geben: [{ g: "moorgloeckchen_ableger", name: "Moorglöckchen-Ableger" }],
          zeilen: ["Moorerde? An der Küste? …Die alte Närrin.", "Hier. Drei Ableger, in nassem Moos. Und sag ihr, das mit der Brennnessel hab ich nicht vergessen."] } }] },
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: ["Geh mit trockenen Füßen."] } }] },
      ],
    },
  },
  schalter: { kraeuterhof_beete: FERTIG },
  glueckwunsch: "Die Beete blühen, der Kessel dampft, die Damen in Summweide summen. Der Kräuterhof lebt wieder.",
  belohnungText: "Belohnung: Kräuterkunde 2.900 XP, 350 Splitter, 1 kleiner Heiltrank · danach: auf dem Kräuterhof wachsen Ringelblume und Moorglöckchen, Imme verkauft Heiltränke",
  belohnung: { berufe: { kraeuterkunde: 2900 }, splitter: 350, gegenstaende: [{ g: "kleiner_heiltrank" }] },
  punkte: 2,
  /* Questprüfung 09.12. (#307): „summweide_der_verschwundene_stock“ ist hier aufgegangen – alte Stände rechnet der Motor beim Login um; „(abgabe)“ = die alte Abgabe von A, gesetzt, wenn A fertig war */
  nimmtAuf: [{ id: "summweide_der_verschwundene_stock", punkte: 1, schritte: [{ alt: "summen_1", neu: "summen_1" }, { alt: "summen_2", neu: "summen_2" }, { alt: "summen_3", neu: "summen_3" }, { alt: "stock", neu: "stock" }, { alt: "blumen", neu: "blumen", anzahl: 6 }, { alt: "mira", neu: "mira" }, { alt: "(abgabe)", neu: "imme" }] }],
  belohnungAlt: { berufe: { kraeuterkunde: 2500 }, splitter: 300 },
};
