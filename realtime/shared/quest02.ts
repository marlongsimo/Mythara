/*
 * Riftmere – Quest 02 „Der stille Rain“ (Osthof), als Daten für den Quest-Baukasten (shared/questbau.ts, Fahrplan Phase 1b, 26.11.2026).
 * Grundlage: Questdesign „Der stille Rain“ (23.11.2026). Brida Wegner (Wegwartin in der Waldmark), Odo Kern und Wenzel (Hofjunge) im Osthof.
 * Mooshocker: 40 LP, passiv, Trainingsgegner (config.ts).
 *
 * Schritte (Bit i = schritte[i]): odo · zaun1–3 · rute1–4 · abgabe · beobachten · kampf (Zähler 0–3).
 * Ältere Stände (bis 26.11.2026: "angenommen", "spuren_Z_R", "abgabe", "beobachten", "kampf_N", "bereit") übersetzt alt() beim Laden.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, QuestObjekt, Sperre, Bed } from "./questbau";

export const Q2 = "osthof_der_stille_rain";
/** Der Moosrain (Mitte, Weltfelder) und wie nah man zum Untersuchen der Mooshocker sein muss */
export const MOOSRAIN: [number, number] = [6578, 6411];
export const MOOSRAIN_WEIT = 22;
/* die dritte Bruchstelle verrät, wohin die Spuren führen */
const SPUREN_TEXT = " Die Spuren führen zum Moosrain. Die Tiere sind nicht auf Beute aus – sie suchen feuchte, geschützte Stellen.";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] };
const zaunSonst: Sperre[] = [{ wenn: FERTIG, text: "Die Stelle ist mit Weidenruten notdürftig geflickt." }, { wenn: { erledigt: ["abgabe"] }, text: "Die Stelle ist mit Weidenruten notdürftig geflickt." },
  { wenn: NEU, text: "Ein beschädigter Zaunpfahl. Odo Kern am Hofrain weiß vielleicht mehr darüber." }, { wenn: { offen: ["odo"] }, text: "Ein beschädigter Zaunpfahl. Odo Kern am Hofrain weiß vielleicht mehr darüber." }];
const rutenSonst: Sperre[] = [{ wenn: FERTIG, text: "Hier liegen keine brauchbaren Ruten mehr." }, { wenn: { erledigt: ["abgabe"] }, text: "Hier liegen keine brauchbaren Ruten mehr." },
  { wenn: NEU, text: "Ein paar Weidenruten am Wegrand." }, { wenn: { offen: ["odo"] }, text: "Ein paar Weidenruten am Wegrand." }];
const HEIL: Bed[] = [FERTIG, { erledigt: ["abgabe"] }];
const zaun = (id: string, name: string, x: number, y: number, text: string): QuestObjekt => ({ id, name, x, y, modell: "zaun", tat: "untersuchen", weit: 3.2, heil: HEIL,
  text: `${text} ({n:zaun})`, schon: "Diese Stelle hast du dir schon angesehen.", sonst: zaunSonst });
const rute = (id: string, x: number, y: number): QuestObjekt => ({ id, name: "Weidenruten", x, y, modell: "ruten", tat: "aufheben", weit: 3.2,
  text: "Du bindest das Bündel Weidenruten zusammen ({n:ruten}).", schon: "Diese Ruten hast du schon.", sonst: rutenSonst });

/** Stände aus der Zeit vor dem Baukasten (Bits: odo 0, zaun 1–3, ruten 4–7, abgabe 8, beobachten 9, kampf 10) */
function alt(s: string): string | null {
  if (s === "angenommen") return "auftrag_0";
  const m = /^spuren_([0-7])_([0-9]|1[0-5])$/.exec(s); if (m) return `auftrag_${1 | (Number(m[1]) << 1) | (Number(m[2]) << 4)}`;
  if (s === "abgabe") return "auftrag_255"; if (s === "beobachten") return "auftrag_511";
  const k = /^kampf_([0-2])$/.exec(s); if (k) return `auftrag_1023` + (Number(k[1]) ? `_${k[1]}` : "");
  if (s === "bereit") return "auftrag_2047_3"; return null; }
const { buch } = questInhalt(Q2);
export const QUEST2: QuestDef = {
  id: Q2, ...buch,
  geber: "brida", abgabe: "odo",
  figuren: [
    /* Wegposten am Südausgang der Waldmark (der Weg führt durch den Kreuzwald zum Osthof) */
    { id: "brida", name: "Brida Wegner", modell: "npcfrau3d", x: 6452.5, y: 6462.5, blick: [-1, 0] },
    /* Hofrain: am Westende der Zaunreihe vor dem großen Feld im Südosten des Osthofs */
    { id: "odo", name: "Odo Kern", modell: "npc.alter_bauer", x: 6546.5, y: 6441.5, blick: [0, -1] },
    { id: "wenzel", name: "Wenzel", modell: "npc.junge", x: 6544.5, y: 6443.5, blick: [1, 0] },
  ],
  ...questAblauf(Q2),
  objekte: [
    /* drei Bruchstellen auf dem Weg vom Hofrain zum Moosrain, vier Rutenbündel am Feldweg */
    zaun("zaun1", "Bruchstelle am Weg", 6556.5, 6428.5, "Der Pfahl ist nicht sauber gebrochen. Er wurde samt Wurzel aus dem Boden gedrückt. Am Holz klebt feuchtes Moos – etwas Schweres hat sich dagegengelehnt."),
    zaun("zaun2", "Bruchstelle bei den Steinen", 6562.5, 6416.5, "Zwischen zwei Steinen liegt ein breiter, runder Abdruck. Die Kante ist glatt gerieben – die Kreatur bewegt sich bodennah und nimmt immer wieder dieselbe Strecke."),
    zaun("zaun3", "Bruchstelle am Feldrand", 6560.5, 6409.5, "Im Gras liegt ein zusammengedrücktes Moospolster, daneben kurze Schleifspuren. Hier hat etwas geruht und seinen Panzer an der rauen Fläche gerieben." + SPUREN_TEXT),
    rute("rute1", 6543.5, 6437.5), rute("rute2", 6551.5, 6435.5), rute("rute3", 6559.5, 6431.5), rute("rute4", 6566.5, 6426.5),
  ],
  /* #81: wer den Rain befriedet hat, den greifen die Mooshocker danach an (MonsterDef.aggressivNach in shared/config.ts) */
  schalter: { moosrain_wach: FERTIG },
  punkte: 1,
  alt,
};
