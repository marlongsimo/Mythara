/*
 * Riftmere – Quest H4 „Die Hüter der Hochlande“ (Phase 11, Boss-Quest), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-11.md (Block H, #161; Entscheidung des Nutzers 27.11.: eine Quest für alle drei Hüter, Reihenfolge frei).
 * Bergvögtin Hilde Erzgrund: Drei alte Hüter halten die Hochlande in Atem. Jeder Hüter ist ein eigener Strang, die drei Stränge in beliebiger Reihenfolge:
 *  – Grumhold (uralter Bergtroll) in der Trollhalle im Bergwerk (Instanz trollhalle, shared/bosse.ts): Steiger Wendel zeigt den Weg (nach H3), Grumhold allein besiegen,
 *    in der Halle den Splitterkern finden; QUER: Mutter Hedda erkennt ihn (Haken für die Rissgrube).
 *  – Die Sturmschwinge (Riesenadler) im Horst auf dem Grauhorn (Instanz horst_grauhorn): drei Sturmfedern am Aufstieg finden, sie im Horst besiegen.
 *  – Die Frostwitwe (Eismagierin) in der Eishöhle am Hochpass (Instanz eishoehle_hochpass): die Eisrunen am Pass lesen, der Einsiedler vom Spiegelsee deutet sie, sie besiegen.
 * Boss-Regel (#116): vor der Quest ist die Kammer leer; in der Quest kämpft man allein gegen eine schwächere Fassung (eigene Instanz, Schalter *_halle/_horst/_hoehle);
 * nach der Quest (Schalter *_danach) die starke Fassung, öffentlich oder als eigene Instanz – jeder Hüter droppt seinen Rüstungssatz der Stufe 70 (1 : 75 je Sieg).
 * Lohn: Stärke, Fernkampf, Magie, Defense je 4.000 XP, 2.000 Splitter, 4 Questpunkte.
 * Bausteine (Systeme 8f50070c, shared/hochlande.ts, shared/bosse.ts HUETER): die drei Hüter mit Instanzen und Schaltern. Die Räume für Sturmschwinge und Frostwitwe baut die Welt (#162).
 * Die Eisrunen schreibt man ab (eisrunen_abschrift, Systeme); den Splitterkern lässt man liegen – Hedda hört davon.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";
import { HILDE, WENDEL, HEDDA, EINSIEDLER, BRUN, GRAUHORN, HOCHPASS, TROLLHALLE } from "./quest_h_orte";
import { H_QUESTS, H_SCHALTER } from "./hochlande";
import { H1 } from "./quest_h1";
import { H3 } from "./quest_h3";

export const H4 = H_QUESTS.h4;
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
const FEDERN = ["feder_1", "feder_2", "feder_3"];
const HUETER = ["grumhold", "sturmschwinge", "frostwitwe"];

const { buch } = questInhalt(H4);
export const QUEST_H4: QuestDef = {
  id: H4, ...buch,
  geber: "bergvoegtin",
  figuren: [HILDE, WENDEL, HEDDA, EINSIEDLER, BRUN],
  ...questAblauf(H4),
  objekte: [
    { id: "h4_kern", name: "Leuchten im Boden", x: TROLLHALLE[0], y: TROLLHALLE[1], modell: "stelle", tat: "untersuchen", tatText: "Das Leuchten ansehen", weit: 3,
      text: "Ein Stein im Fels, so groß wie eine Faust, durchscheinend grün. Er pocht, langsam, wie ein Herz, das schläft. Er lässt sich nicht lösen – und du willst ihn auch nicht anfassen.", schon: "Den Splitterkern hast du gesehen.",
      sonst: [{ wenn: NEU, text: "Hier liegt nur Geröll." }, { wenn: FERTIG, text: "Wo der Kern lag, ist nur noch eine Mulde im Fels." }, { wenn: { offen: ["grumhold"] }, text: "Grumhold liegt darauf. Noch." }] },
    ...FEDERN.map((id, i) => ({ id: "h4_" + id, name: "Sturmfeder", x: GRAUHORN.federn[i][0], y: GRAUHORN.federn[i][1], modell: "stelle", tat: "aufheben" as const, tatText: "Die Feder ansehen", weit: 2.5,
      text: ["Eine Feder, länger als dein Arm. Sie zeigt bergauf.", "Noch eine, im Geröll verkeilt. Der Wind zerrt an ihr.", "Die dritte, auf einem Felsen, als hätte jemand sie dorthin gelegt. Darüber nur noch der Gipfel."][i] + " ({n:federn})",
      schon: "Die Feder hast du gesehen.", sonst: [{ wenn: NEU, text: "Eine große graue Feder. Irgendein Vogel." }, { wenn: FERTIG, text: "Eine Feder der Sturmschwinge, vom Wind verweht." }] })),
    { id: "h4_runen", name: "Eisrunen", x: HOCHPASS.runen[0], y: HOCHPASS.runen[1], modell: "stelle", tat: "untersuchen", tatText: "Die Runen abschreiben", weit: 2.5,
      geben: [{ g: "eisrunen_abschrift" }],
      text: "Zeichen, tief ins blaue Eis geritzt, älter als die Passwacht. Du schreibst sie ab, so gut es mit klammen Fingern geht.", schon: "Die Runen hast du abgeschrieben.",
      sonst: [{ wenn: NEU, text: "Kratzer im Eis. Oder Zeichen?" }, { wenn: FERTIG, text: "Die Runen sind noch da. Lesen kannst du sie jetzt." }] },
  ],
  /* Boss-Regel #116: in der Quest allein und schwächer (Kammer als eigene Instanz), danach die starke Fassung */
  schalter: {
    [H_SCHALTER.grumhold]: { phase: ["laeuft"], erledigt: ["weg"], offen: ["grumhold"] }, [H_SCHALTER.grumholdDanach]: FERTIG,
    [H_SCHALTER.sturmschwinge]: { phase: ["laeuft"], erledigt: FEDERN, offen: ["sturmschwinge"] }, [H_SCHALTER.sturmschwingeDanach]: FERTIG,
    [H_SCHALTER.frostwitwe]: { phase: ["laeuft"], erledigt: ["einsiedler"], offen: ["frostwitwe"] }, [H_SCHALTER.frostwitweDanach]: FERTIG,
  },
  punkte: 4,
};
