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
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";
import { MIRA as MIRA_Q } from "./quest_mira";
import { MIRA, HEDDA, KRAEUTERHOF } from "./quest_g_orte";
import { SUMMWEIDE, IMME } from "./quest_s_orte";

export const KRAEUTERHOF_ID = "kueste_der_kraeuterhof";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
/* früher „Der verschwundene Stock“ (S2) */
const SUMMEN = ["summen_1", "summen_2", "summen_3"];

const { buch } = questInhalt(KRAEUTERHOF_ID);
export const QUEST_KRAEUTERHOF: QuestDef = {
  id: KRAEUTERHOF_ID, ...buch,
  geber: "frieda",
  figuren: [
    { id: "frieda", name: "Frieda Saat", modell: "npcfrau3d", x: KRAEUTERHOF.baeuerin[0], y: KRAEUTERHOF.baeuerin[1], blick: [0, 1] },
    { id: "mira", name: "Mira Kräuterlieb", modell: "npc.kraeuterfrau", x: MIRA[0], y: MIRA[1], blick: [0, -1] },
    { id: "hedda", name: "Mutter Hedda", modell: "npc.hedda", x: HEDDA[0], y: HEDDA[1], blick: [1, 0] },
    IMME,
  ],
  ...questAblauf(KRAEUTERHOF_ID),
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
  schalter: { kraeuterhof_beete: FERTIG },
  punkte: 2,
  /* Questprüfung 09.12. (#307): „summweide_der_verschwundene_stock“ ist hier aufgegangen – alte Stände rechnet der Motor beim Login um; „(abgabe)“ = die alte Abgabe von A, gesetzt, wenn A fertig war */
  nimmtAuf: [{ id: "summweide_der_verschwundene_stock", punkte: 1, schritte: [{ alt: "summen_1", neu: "summen_1" }, { alt: "summen_2", neu: "summen_2" }, { alt: "summen_3", neu: "summen_3" }, { alt: "stock", neu: "stock" }, { alt: "blumen", neu: "blumen", anzahl: 6 }, { alt: "mira", neu: "mira" }, { alt: "(abgabe)", neu: "imme" }] }],
  belohnungAlt: { berufe: { kraeuterkunde: 2500 }, splitter: 300 },
};
