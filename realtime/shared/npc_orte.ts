/*
 * Riftmere – Positionen der Händler und Quest-Figuren aus realtime/welt/npc_orte.json (Leitstelle 15.12.: die Werkstatt verschiebt NPCs).
 * Die Datei ist die Quelle: laeden.ts und quests.ts übernehmen Stelle (x, y), Blickrichtung (blick) und beim Händler die Kundenstelle (vor) beim Laden.
 * Was in der Datei fehlt, behält die Stelle aus dem Code. Trödler stehen weiter in troedler_standorte.json.
 */
import ORTE from "../welt/npc_orte.json";

export interface NpcOrt { x: number; y: number; blick: [number, number]; /** nur Händler: wo der Kunde steht */ vor?: [number, number] }
export const NPC_ORTE = ORTE as unknown as { laeden: Record<string, NpcOrt>; figuren: Record<string, NpcOrt> };

const zahl = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const paar = (p: unknown): p is [number, number] => Array.isArray(p) && p.length === 2 && zahl(p[0]) && zahl(p[1]);
/** Ist der Eintrag brauchbar? (Zahlen, Blickrichtung und – bei Händlern – Kundenstelle als Paar) */
export const ortGueltig = (o: unknown, haendler = false): o is NpcOrt => Boolean(o && typeof o === "object") && zahl((o as NpcOrt).x) && zahl((o as NpcOrt).y) && paar((o as NpcOrt).blick) && (!haendler || paar((o as NpcOrt).vor));

/** Stelle aus der Datei auf ein Objekt mit x, y, blick (und vor) übertragen – ungültige Einträge bleiben unbeachtet */
export function ortSetzen(ziel: { x: number; y: number; blick: [number, number]; vor?: [number, number] }, o: NpcOrt | undefined, haendler = false): void {
  if (!ortGueltig(o, haendler)) return; ziel.x = o.x; ziel.y = o.y; ziel.blick = [o.blick[0], o.blick[1]]; if (haendler && o.vor) ziel.vor = [o.vor[0], o.vor[1]]; }
