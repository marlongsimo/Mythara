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
  /** neu einteilen: die Zellen-Arrays bleiben (Länge 0) statt je Schritt neu angelegt zu werden; leere Zellen fallen alle 200 Schritte weg */
  bauen(arr: T[], tick: number): void { this.arr = arr; this.n = arr.length; const putzen = tick % 200 === 0 && tick !== this.tick; this.tick = tick;
    for (const [k, z] of this.zellen) { if (putzen && !z.length) this.zellen.delete(k); else z.length = 0; }
    for (let i = 0; i < arr.length; i++) { const w = arr[i], k = Raster.schluessel(Math.floor(w.x / ZELLE), Math.floor(w.y / ZELLE)); const z = this.zellen.get(k); if (z) z.push(i); else this.zellen.set(k, [i]); } }
  private idx = new Int32Array(1024);
  /** alle Einträge im Rechteck (x ± r, y ± r) plus RAND, die ok erfüllen – in der Reihenfolge des Arrays (ein einziges neues Array je Abfrage, der Indexpuffer wird wiederverwendet) */
  um(x: number, y: number, r: number, ok?: (w: T) => boolean): T[] { const R = r + RAND, x0 = Math.floor((x - R) / ZELLE), x1 = Math.floor((x + R) / ZELLE), y0 = Math.floor((y - R) / ZELLE), y1 = Math.floor((y + R) / ZELLE);
    let n = 0; for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) { const z = this.zellen.get(Raster.schluessel(cx, cy)); if (!z) continue;
      if (n + z.length > this.idx.length) { const g = new Int32Array(Math.max(this.idx.length * 2, n + z.length)); g.set(this.idx.subarray(0, n)); this.idx = g; } for (const i of z) this.idx[n++] = i; }
    const v = this.idx.subarray(0, n); v.sort(); const aus: T[] = []; for (let i = 0; i < n; i++) { const w = this.arr[v[i]]; if (!ok || ok(w)) aus.push(w); } return aus; }
}
