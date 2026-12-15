/*
 * Riftmere – Kollision an Stationen (Entscheidung des Nutzers, nach Build 104): die Felder unter Werkstätten, Kochstellen, Bankschaltern und Bankkisten
 * sind im Gehraster des Servers gesperrt – genau so wie in der App (godot/skripte/skilling.gd station_sperren, gelaende.gd sperren):
 *  · Maße aus img/objekte3d/stationen_modelle.json (PR #473): nur die bodennahen Kollisionskästen (Unterkante ≤ 0,6 m), Mitte = Stelle der Station, nicht gedreht
 *  · gesperrt ist jedes Weltfeld von floor(x − b/2) bis floor(x + b/2) (beide Enden mit), ebenso in y
 *  · Stationen ohne Modell oder ohne bodennahen Kasten (Esse, Amboss, Brunnen …): ein Kasten 0,9 × 0,9
 *  · der Stehplatz (Punkt „nutzer“ bzw. „kunde“ des Modells, +z = Süden = +y) bleibt frei (Nutzer). Die App sperrt ihn bei Stellen mit krummen
 *    Koordinaten mit; der Server sperrt also höchstens, was die App auch sperrt – nie mehr (sonst würde ein Held, der in der App dort steht, zurückgesetzt).
 * Reine Rechnung ohne weitere Abhängigkeiten (karten.ts, handwerk.ts und bank.ts melden die Stellen an).
 */
import MODELLE from "../../img/objekte3d/stationen_modelle.json";

type Kasten = number[];
const M = (MODELLE as unknown as { modelle: Record<string, { stationen?: string[]; kollision?: Kasten[]; punkte?: Record<string, number[]> }> }).modelle;
/** Station → Kästen und Stehplatz (über das Feld „stationen“ der Modelle, wie die App: feuer → lagerfeuer) */
const KAESTEN: Record<string, Kasten[]> = {}, STEH: Record<string, number[] | undefined> = {};
for (const [name, m] of Object.entries(M)) for (const st of [name, ...(m.stationen || [])]) { KAESTEN[st] = m.kollision || []; STEH[st] = (m.punkte || {}).nutzer || (m.punkte || {}).kunde; }

/** Die Weltfelder [x, y] unter einer Station an der Stelle x/y (Weltfelder) */
export function stationsFelder(station: string, x: number, y: number): [number, number][] {
  const st = station === "feuer" ? "lagerfeuer" : station, kaesten = (KAESTEN[st] || []).filter((k) => !(k[1] > 0.6)), p = STEH[st];
  const rechtecke = kaesten.length ? kaesten.map((k) => [x + (k[0] + k[3]) / 2, y + (k[2] + k[5]) / 2, k[3] - k[0], k[5] - k[2]]) : [[x, y, 0.9, 0.9]];
  const aus = new Map<string, [number, number]>();
  for (const [mx, my, b, t] of rechtecke)
    for (let fy = Math.floor(my - t / 2); fy <= Math.floor(my + t / 2); fy++)
      for (let fx = Math.floor(mx - b / 2); fx <= Math.floor(mx + b / 2); fx++) aus.set(fx + "," + fy, [fx, fy]);
  if (p) aus.delete(Math.floor(x + p[0]) + "," + Math.floor(y + p[2]));   /* Stehplatz frei */
  return [...aus.values()];
}
