/*
 * Riftmere – Holzfällen und Bergbau nur von den vier angrenzenden Feldern (#214): Nord, Ost, Süd, West – nicht über Eck, nicht aus zwei Feldern Abstand.
 * Gilt im Server (Reichweitenprüfung, sammeln.ts mit nurNebenan) und im Client (Standplatz beim Hingehen, welt3d/sammeln3d.ts).
 * Felder: ganzzahliger Teil der Weltkoordinaten (Bäume und Adern stehen auf Feldmitten x.5).
 */
/** Die vier Nachbarfelder (Mitten) eines Ziels */
export function nachbarfelder(zx: number, zy: number): [number, number][] {
  const fx = Math.floor(zx), fy = Math.floor(zy);
  return [[fx + 0.5, fy - 0.5], [fx + 1.5, fy + 0.5], [fx + 0.5, fy + 1.5], [fx - 0.5, fy + 0.5]];
}
/** Steht der Spieler (Weltkoordinaten) auf einem der vier Felder direkt neben dem Ziel? */
export function nebenan(px: number, py: number, zx: number, zy: number): boolean {
  return Math.abs(Math.floor(px) - Math.floor(zx)) + Math.abs(Math.floor(py) - Math.floor(zy)) === 1;
}
