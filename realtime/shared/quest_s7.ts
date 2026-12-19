/*
 * Riftmere – Quest S7 „Licht am Kreuzstein“ (Süden, Block S), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/sueden.md. Pilgerin Odila an der Wegkapelle am Kreuzstein: Die Kapelle ist dunkel, seit ihr Licht erlosch.
 * Drei Wiesenlichter einfangen (Splitterbinden 10), QUER: Agnes in Weidenhain gibt den Segen, die Kapelle weihen → Heilstelle (Schalter kreuzstein_heil, wie die Kapelle in A2).
 * Lohn: Splitterbinden 400 XP, 3 Seelenlichter, 60 Splitter, 1 Questpunkt.
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Einbau Süden #126, Anschlüsse #134). Stellen aus der Welt (#120). Liste: doku/quests/s-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";
import { KREUZSTEIN, ODILA, AGNES } from "./quest_s_orte";

export const S7 = "kreuzstein_licht_am_kreuzstein";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };

const { buch } = questInhalt(S7);
export const QUEST_S7: QuestDef = {
  id: S7, ...buch,
  geber: "odila",
  figuren: [ODILA, AGNES],
  ...questAblauf(S7),
  objekte: [
    { id: "s7_schale", name: "Schale am Kreuzstein", x: KREUZSTEIN.stein[0], y: KREUZSTEIN.stein[1], modell: "stelle", tat: "benutzen", tatText: "Die Lichter hineinlegen", weit: 3,
      braucht: { wenn: { anzahl: { g: "seelenlicht", min: 3 } }, text: "Eine leere Steinschale. Drei Seelenlichter passen hinein." }, nehmen: [{ g: "seelenlicht", n: 3 }],
      text: "Die Lichter sinken in die Schale – und steigen wieder, langsam, bis unter das Dach. Die Kapelle atmet auf.",
      schon: "Die Lichter schweben unter dem Dach.", sonst: [{ wenn: NEU, text: "Eine leere Steinschale." }, { wenn: FERTIG, text: "Die Lichter schweben unter dem Dach." },
        { wenn: { offen: ["segen"] }, text: "Ohne Segen halten die Lichter nicht. Agnes in Weidenhain." }] },
  ],
  schalter: { kreuzstein_heil: FERTIG },
  punkte: 1,
};
