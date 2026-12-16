/*
 * Riftmere – die Lichtergrotte (Etappe 2, 30.12.; Konzept doku/konzepte/splitterbinden-minispiel.md): Liam der Weise, der Lichterhüter vor der Grotte
 * am Rand des Rabenmoors. Nur Daten: was Liam sagt. Systeme baut Grotte, Durchgang, Laden und Lichtkiste und bindet diese Texte ein; Platz von Welt.
 * Lore (KANON „Lore-Kern“): Seelenlichter sind Seelen, die nach dem Zerbrechen des Seelensterns keinen Weg nach Hause fanden. In der Grotte sammeln sie sich;
 * wer sie bindet und in die Laternen bringt, gibt ihnen ein Stück Ruhe. Splitterbinden ist Erlösung, nicht Raub.
 * Liam: alt, freundlich, langsam, spricht leise wie in einer Kirche; sagt „Kind“ zu jedem; lacht über sich selbst. Hütet die Grotte seit dem Himmelsriss.
 * Platzhalter (setzt die Schnittstelle ein): {eintritt} = Preis (z. B. „15 Splitter“), {marken} = gewonnene Lichtmarken, {laternen} = brennende Laternen am Ende.
 */

/** Was Liam sagt (je Liste eine Zeile zufällig oder der Reihe nach) */
export interface LichterhueterTexte {
  /** beim Ansprechen */ gruss: string[];
  /** „Wie funktioniert die Grotte?“: die drei Schritte in wenigen Sätzen */ erklaerung: string[];
  /** „Was ist das hier?“: Lore über die Lichter und den Seelenstern */ lore: string[];
  /** vor dem Eintritt, Rückfrage ({eintritt}) */ eintritt: string[];
  /** zu wenig Splitter für den Eintritt */ zuArm: string[];
  /** nach einem gelungenen Durchgang ({marken}, {laternen}) */ erfolg: string[];
  /** wenn alle Laternen erloschen sind (man steht wieder draußen) */ verloren: string[];
  /** beim Öffnen des Ladens (Lichtmarken eintauschen) */ laden: string[];
  /** an der Lichtkiste (Lootchance einlösen) */ kiste: string[];
  /** zur Kiste ohne Lootchance */ kisteLeer: string[];
  /** Abschied */ tschuess: string[];
}

export const LICHTERHUETER = {
  figur: { id: "lichterhueter_liam", name: "Liam der Weise", modell: "npc.liam" },
  texte: {
    gruss: ["Leise, Kind. Hier drin schlafen welche. Nicht alle tief.",
      "Ah, Besuch. Die Lichter merken es schon – siehst du, wie sie flackern?",
      "Willkommen an der Grotte. Ich bin Liam. Die Leute sagen ‚der Weise‘. Ich sag, ich bin nur alt genug, um zuzuhören."],
    erklaerung: ["Drinnen entstehen Lichter über dem Wasser. Sammel sie ein, bevor sie verlöschen – sie warten nicht lange.",
      "Dann zum Bindestein, der gerade leuchtet. Bleib dort stehen, und die Lichter werden zu Kristallen. Der Stein wandert, also halt die Augen offen.",
      "Die Kristalle bringst du zu den Laternen. Jede Laterne wird langsam dunkel; ein Kristall macht sie wieder hell. Und wenn ein Irrwisch an einer zehrt: schlag nach ihm, dann flieht er.",
      "Brennt am Ende noch eine Laterne, war es ein guter Durchgang. Dann gibt es Lichtmarken, und an der Kiste hier draußen vielleicht noch mehr."],
    lore: ["Als der Seelenstern zerbrach, verloren die Toten ihren Weg nach Hause. Manche irren seither übers Moor. Die Müdesten finden hierher.",
      "Wer ein Licht bindet, nimmt ihm nichts. Er trägt es ein Stück weiter. In die Laterne, in den Wegstein, in eine Klinge – jeder Schritt bringt es näher an die Ruhe.",
      "Ich hüte die Grotte seit der Nacht, als der Himmel riss. Damals war ich jung und dumm. Jetzt bin ich nur noch alt."],
    eintritt: ["{eintritt}, Kind, für das Öl der Laternen. Willst du hinein?"],
    zuArm: ["Die Laternen brennen nicht umsonst. Komm wieder, wenn du {eintritt} hast."],
    erfolg: ["{laternen} Laternen brennen noch. Hörst du es? Das ist Stille, die gute Art. Hier, {marken} Lichtmarken.",
      "Gut gemacht. Die Lichter sind ruhiger als vorhin. Nimm deine {marken} Marken – und vergiss die Kiste nicht."],
    verloren: ["Alle Laternen aus … Komm her, setz dich einen Augenblick. Das passiert jedem. Die Lichter sind nicht böse, nur verloren. Versuch es wieder, wenn du bereit bist.",
      "Dunkel geworden da drin, was? Mir ging es beim ersten Mal genauso. Die Erfahrung behältst du – die Marken leider nicht."],
    laden: ["Handschuhe, Schuhe, ein paar Lichter für den Wegstein. Alles für Marken, nichts für Splitter. Die Grotte nimmt nur, was sie selbst gegeben hat."],
    kiste: ["Die Kiste weiß, was du kannst – sie gibt dir, was du selbst aus der Erde holen würdest. Mal mehr, mal weniger. Mach auf."],
    kisteLeer: ["Die Kiste bleibt zu, Kind. Erst ein guter Durchgang, dann öffnet sie sich."],
    tschuess: ["Geh behutsam.", "Die Lichter grüßen dich. Auf ihre Art."],
  } satisfies LichterhueterTexte,
};

/* ══════════════ Einführung „Was die Lichter wissen“ (Agnes an der Linde → Liam → ein Durchgang → Liam), Etappe 2 ══════════════ */
import type { QuestDef, Bed, QuestFigur } from "./questbau";
import { B1_ID } from "./wegstein";
/** Liams Platz vor der Grotte: PLATZHALTER, bis Welt die Grotte baut (Rand des Rabenmoors) */
export const LIAM_PLATZ: [number, number] = [6378.0, 6728.6];
const LIAM: QuestFigur = { id: LICHTERHUETER.figur.id, name: LICHTERHUETER.figur.name, modell: LICHTERHUETER.figur.modell, x: LIAM_PLATZ[0], y: LIAM_PLATZ[1], blick: [-1, 0] };
const AGNES: QuestFigur = { id: "agnes", name: "Agnes", modell: "npc.agnes", x: 6450.5, y: 6681.6, blick: [-1, 0] }; /* wie in quest_b1.ts */
const N: Bed = { phase: ["neu"] }, F: Bed = { phase: ["fertig"] }, L: Bed = { phase: ["laeuft"] };
export const LICHTER_WISSEN = "rabenmoor_was_die_lichter_wissen";
export const QUEST_LICHTER_WISSEN: QuestDef = {
  id: LICHTER_WISSEN, titel: "Was die Lichter wissen", ort: "Weidenhain · Lichtergrotte", start: "Sprich mit Agnes an der Linde in Weidenhain.",
  logNeu: "Agnes an der Linde erzählt von einer Grotte im Rabenmoor, in der sich die Seelenlichter sammeln.",
  logAngeboten: "Agnes will dich zu Liam dem Weisen an der Lichtergrotte schicken.",
  logAbgabe: "Die Laternen der Grotte brennen noch. Erzähl es Liam.",
  logFertig: "Du kennst jetzt die Lichtergrotte. Liam tauscht dort Lichtmarken gegen Handschuhe, Schuhe und Seelenlichter.",
  geber: "agnes", abgabe: LICHTERHUETER.figur.id,
  figuren: [AGNES, LIAM],
  voraussetzungen: [{ text: "„Der Wegstein“ abgeschlossen", wenn: { quest: { id: B1_ID, phase: ["fertig"] } } }],
  schritte: [
    { id: "liam", text: "Liam den Weisen an der Lichtergrotte finden", ereignis: { art: "antwort" }, bei: LICHTERHUETER.figur.id, wo: LIAM_PLATZ,
      log: "Agnes schickt dich zur Lichtergrotte am Rand des Rabenmoors. Dort hütet Liam der Weise die Lichter." },
    { id: "betreten", text: "Die Lichtergrotte betreten", ereignis: { art: "grotte_betreten" }, nach: ["liam"], wo: LIAM_PLATZ,
      log: "Zahl Liam den Eintritt und geh in die Grotte." },
    { id: "durchgang", text: "Einen Durchgang bestehen", ereignis: { art: "grotte_erfolg" }, nach: ["betreten"], wo: LIAM_PLATZ,
      log: "Sammel die Lichter, binde sie am leuchtenden Stein und bring die Kristalle zu den Laternen. Am Ende muss noch eine Laterne brennen." },
  ],
  dialoge: {
    agnes: {
      reden: [
        { wenn: { ...N, voraussetzungen: true }, zeilen: ["Du hast der Linde einen Stein gegeben. Jetzt will ich dir etwas zeigen, das älter ist als sie.",
          "Am Rand des Rabenmoors liegt eine Grotte. Dort sammeln sich die Seelenlichter, die keinen Weg nach Hause finden. Ein alter Freund hütet sie: Liam."], antworten: ["annehmen", "spaeter"] },
        { wenn: L, zeilen: ["Liam wartet an der Grotte. Sag ihm, Agnes schickt dich – dann ist er freundlicher. Ein bisschen."], antworten: ["tschuess"] },
        { wenn: F, zeilen: ["Liam sagt, die Lichter mögen dich. Das sagt er nicht über jeden."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "annehmen", text: "Ich gehe zu Liam. (Quest annehmen)", folge: [{ f: { start: true,
          zeilen: ["Gut. Du hast gelernt, Splitter zu binden. Dort lernst du, was du damit tust: Du trägst eine Seele ein Stück weiter. Vergiss das nie."] } }] },
        { id: "spaeter", text: "Später.", folge: [{ f: { anbieten: true, zeilen: ["Die Lichter warten. Sie haben nichts anderes zu tun."] } }] },
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: ["Die Linde grüßt dich."] } }] },
      ],
    },
    [LICHTERHUETER.figur.id]: {
      reden: [
        { wenn: { ...L, offen: ["liam"] }, zeilen: ["Agnes schickt dich? Dann bist du keiner, der nur Marken will. Gut.", LICHTERHUETER.texte.erklaerung[0], LICHTERHUETER.texte.erklaerung[1]], antworten: ["verstanden"] },
        { wenn: { ...L, alle: true }, zeilen: ["Du bist wieder draußen, und drinnen brennt noch Licht. Erzähl."], antworten: ["fertig"] },
        { wenn: L, zeilen: [LICHTERHUETER.texte.erklaerung[2], LICHTERHUETER.texte.erklaerung[3]], antworten: ["grotte", "tschuess"] },
        { zeilen: [LICHTERHUETER.texte.gruss[2]], antworten: ["grotte", "tschuess"] },
      ],
      optionen: [
        { id: "grotte", text: "Ich möchte zur Grotte (Eintritt, Kiste, Laden).", folge: [{ f: { oeffne: "grotte", zeilen: [LICHTERHUETER.texte.laden[0]] } }] },
        { id: "verstanden", text: "Ich bin bereit.", folge: [{ f: { erledige: ["liam"], zeilen: ["Dann geh. Und hör auf das Wasser – es sagt dir, wo das nächste Licht entsteht."] } }] },
        { id: "fertig", text: "Die Laternen brennen noch. Die Lichter sind ruhiger.", folge: [{ f: { abschluss: true,
          zeilen: ["Liam schließt die Augen und lauscht. Dann lächelt er.", LICHTERHUETER.texte.lore[1], "Hier, deine ersten Marken. Komm wieder, so oft du magst."] } }] },
        { id: "tschuess", text: "Bis später.", folge: [{ f: { zeilen: [LICHTERHUETER.texte.tschuess[0]] } }] },
      ],
    },
  },
  glueckwunsch: "Die Lichter sind ein Stück näher an der Ruhe – wegen dir.",
  belohnungText: "Belohnung: 20 Lichtmarken, Splitterbinden 600 XP",
  belohnung: { berufe: { splitterbinden: 600 }, gegenstaende: [{ g: "lichtmarke", n: 20 }] },
  punkte: 1,
};
