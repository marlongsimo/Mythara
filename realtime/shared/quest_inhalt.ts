import waldland from "./quest_waldland.json";
// Texte und Lohn für alle Quest-Importe, auch ohne das zentrale Register in quests.ts.
// Reihenfolge, Ereignisse und alte Belohnungen bleiben bei der jeweiligen Spielmechanik.
import inhalte from "./quest_inhalte.json";
import type { QuestDef } from "./questbau";

type Buch = Pick<QuestDef, "titel" | "ort" | "start" | "logNeu" | "logAbgabe" | "logFertig" |
  "logAngeboten" | "abschlussTitel" | "glueckwunsch" | "belohnungText" | "belohnung">;
type Inhalt = { buch: Buch; schritte: Record<string, { text: string; log: string }> };
const register: Record<string, Inhalt> = { ...inhalte, ...waldland };

export function questInhalt(id: string): Inhalt {
  const daten = register[id];
  if (!daten) throw new Error("Fehlender Questinhalt: " + id);
  return daten;
}
