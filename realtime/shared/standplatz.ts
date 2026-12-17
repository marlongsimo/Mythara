/*
 * Riftmere – Standplatz vor Stationen, Figuren und Schaltern (Auftrag des Nutzers 17.12., „Server statt App-Code“, Teil 2).
 * Der Server wählt, wo der Held steht: ein freies Feld nahe am Ziel, von dem aus das Ziel erreichbar ist (werkstattErreichbar: ein paar Schritte
 * über freie Felder, nicht durch Wände) und in freier Sicht liegt (schalterSicht) – also im Raum, nicht hinter der Werkbank-Rückwand.
 * Unter den passenden Feldern nimmt er das, das dem Helden am nächsten liegt (kein Umweg um die Station herum).
 */
import { versperrt, werkstattErreichbar } from "./handwerk";
import { schalterSicht } from "./bank";

export interface StandZiel { x: number; y: number; /** Stehbereich aus der Welt (#64): dann ein Feld darin */ bereich?: [number, number, number, number]; /** fester Stehplatz (npc_orte „vor“, Laden „vor“) – wird genommen, wenn er passt */ vor?: [number, number] }
/** Abstand vom Ziel (Felder): mindestens/höchstens */
export const STAND_MIN = 0.9, STAND_MAX = 2.6;
const passt = (x: number, y: number, Z: StandZiel): boolean => !versperrt(Math.floor(x), Math.floor(y)) && werkstattErreichbar(x, y, Z) && schalterSicht(x, y, Z);

/** Standplatz für ziel, vom Helden bei (hx, hy) aus gesehen. null: kein passendes Feld (das Ziel liegt eingemauert) */
export function standplatz(Z: StandZiel, hx: number, hy: number): { x: number; y: number } | null {
  if (Z.vor && passt(Z.vor[0], Z.vor[1], Z)) return { x: Z.vor[0], y: Z.vor[1] };
  let best: { x: number; y: number } | null = null, bestD = Infinity;
  if (Z.bereich) { const [x0, y0, x1, y1] = Z.bereich;
    for (let j = Math.floor(y0); j <= Math.floor(y1); j++) for (let i = Math.floor(x0); i <= Math.floor(x1); i++) { const x = i + 0.5, y = j + 0.5;
      if (x < x0 || x > x1 || y < y0 || y > y1 || versperrt(i, j)) continue; const d = Math.hypot(x - hx, y - hy); if (d < bestD) { bestD = d; best = { x, y }; } }
    return best; }
  const r = Math.ceil(STAND_MAX);
  for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { const x = Math.floor(Z.x) + di + 0.5, y = Math.floor(Z.y) + dj + 0.5, a = Math.hypot(x - Z.x, y - Z.y);
    if (a < STAND_MIN || a > STAND_MAX || !passt(x, y, Z)) continue; const d = Math.hypot(x - hx, y - hy) + a * 0.25 /* lieber nah am Ziel */; if (d < bestD) { bestD = d; best = { x, y }; } }
  return best; }
