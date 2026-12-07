/*
 * Riftmere – räumliches Raster für die Kampfwelt (#244, Last: feinde/naechsterGegner/imKampf liefen linear über alle ~2.900 Wesen).
 * Einmal je Schritt (lazy beim ersten Zugriff) gebaut: Zellen von ZELLE Feldern, je Zelle die Indizes in sim.wesen.
 * Abfragen liefern eine Obermenge (Rechteck um den Mittelpunkt plus RAND für Bewegung innerhalb des Schritts), in der Reihenfolge von sim.wesen –
 * die Aufrufer prüfen den genauen Abstand wie bisher, das Ergebnis bleibt also gleich.
 */
export const ZELLE = 8, RAND = 4;
interface Ort { x: number; y: number }
export class Raster<T extends Ort> {
  private zellen = new Map<number, number[]>(); private arr: T[] = []; n = -1; tick = -1;
  private static schluessel(cx: number, cy: number): number { return (cx + 32768) * 65536 + (cy + 32768); }
  /** gültig für dieses Feld (gleiches Array, gleiche Länge) in diesem Schritt? */
  gueltig(arr: T[], tick: number): boolean { return this.arr === arr && this.n === arr.length && this.tick === tick; }
  bauen(arr: T[], tick: number): void { this.zellen.clear(); this.arr = arr; this.n = arr.length; this.tick = tick;
    for (let i = 0; i < arr.length; i++) { const w = arr[i], k = Raster.schluessel(Math.floor(w.x / ZELLE), Math.floor(w.y / ZELLE)); const z = this.zellen.get(k); if (z) z.push(i); else this.zellen.set(k, [i]); } }
  /** alle Einträge im Rechteck (x ± r, y ± r) plus RAND, in der Reihenfolge des Arrays */
  um(x: number, y: number, r: number): T[] { const R = r + RAND, x0 = Math.floor((x - R) / ZELLE), x1 = Math.floor((x + R) / ZELLE), y0 = Math.floor((y - R) / ZELLE), y1 = Math.floor((y + R) / ZELLE);
    const idx: number[] = []; for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) { const z = this.zellen.get(Raster.schluessel(cx, cy)); if (z) for (const i of z) idx.push(i); }
    idx.sort((a, b) => a - b); const aus: T[] = new Array(idx.length); for (let i = 0; i < idx.length; i++) aus[i] = this.arr[idx[i]]; return aus; }
}
