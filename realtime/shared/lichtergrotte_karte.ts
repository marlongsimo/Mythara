/*
 * Riftmere – Karte der Lichtergrotte (Konzept lichtergrotte.md, Abschnitt 3.1; Raum in der Spielwelt: doku/konzepte/lichtergrotte-raum.md).
 * 26 × 20 Felder; der Raum liegt als Region „lichtergrotte“ in den Weltfeldern (Welt-Rolle, werkzeug/welt/lichtergrotte.py): Weltstelle = Raumstelle + GROTTE_URSPRUNG.
 * Felder zählen von 0; Feld (i, j) deckt [i, i+1) ab, seine Mitte ist (i+0,5 | j+0,5). Alle Stellen unten sind Feldwerte (Mitte des Feldes = ganze Zahl + 0,5 abgezogen).
 * Wasser ist nicht begehbar. Server und Browser benutzen dieselbe Karte.
 */
export const GROTTE_B = 26, GROTTE_H = 20;
/** Weltstelle der oberen linken Ecke des Raums (Region 12320|9600, Raum ab Feld 3|4) */
export const GROTTE_URSPRUNG: [number, number] = [12323, 9604];
/** Weltstelle der Ankunft (im Gang vor der Halle) und des Ausgangs; Eingang aus der Welt (Grottenmund im Rabenmoor) */
export const GROTTE_ANKUNFT: [number, number] = [12336, 9621], GROTTE_AUSGANG: [number, number] = [12336, 9629.6], GROTTE_MUND: [number, number] = [6375, 6727.2];
/** Weltstelle -> Feldstelle (Mitte eines Feldes = ganze Zahl) und zurück */
export const grotteAusWelt = (wx: number, wy: number): [number, number] => [wx - GROTTE_URSPRUNG[0] - 0.5, wy - GROTTE_URSPRUNG[1] - 0.5];
export const grotteInWelt = (x: number, y: number): [number, number] => [x + GROTTE_URSPRUNG[0] + 0.5, y + GROTTE_URSPRUNG[1] + 0.5];
/** Liegt eine Weltstelle in der Region der Grotte (Raum und Gang)? */
export const imGrottenFeld = (wx: number, wy: number): boolean => wx >= 12320 && wx < 12352 && wy >= 9600 && wy < 9632;
/** Wasserbecken als Ellipsen: Mitte x, y und Halbachsen */
export const GROTTE_WASSER: { x: number; y: number; rx: number; ry: number }[] = [{ x: 12.5, y: 5.5, rx: 6, ry: 3.2 }];
const imWasser = (x: number, y: number): boolean => GROTTE_WASSER.some((w) => ((x - w.x) / w.rx) ** 2 + ((y - w.y) / w.ry) ** 2 <= 1);
/** Kann man dieses Feld betreten? (innerhalb der Wände, nicht im Wasser) */
export const grotteBegehbar = (x: number, y: number): boolean => { const px = x + 0.5, py = y + 0.5; return x >= 0 && y >= 0 && x <= GROTTE_B - 1 && y <= GROTTE_H - 1 && Math.min(px, GROTTE_B - px) + Math.min(py, GROTTE_H - py) >= 3.2 && !imWasser(x, y); }; /* Ecken sind abgeschrägt wie im Weltraum (lichtergrotte.py) */
export const GROTTE_KARTE = {
  eingang: [12.5, 16.5] as [number, number],
  laternen: [[2.3, 3], [22.7, 3], [2.3, 14.5], [22.7, 14.5], [12.5, 17.8]] as [number, number][],
  steine: [[12.5, 1.3], [5, 6], [20, 6], [12.5, 12]] as [number, number][],
};
/** Quellen der Seelenlichter: Felder am Ufer der Becken (begehbar, dicht am Wasser) */
export const GROTTE_QUELLEN: [number, number][] = (() => {
  const r: [number, number][] = [];
  for (const w of GROTTE_WASSER) for (let a = 0; a < 360; a += 30) { const x = Math.round(w.x + (w.rx + 1.2) * Math.cos((a * Math.PI) / 180)), y = Math.round(w.y + (w.ry + 1.2) * Math.sin((a * Math.PI) / 180));
    if (grotteBegehbar(x, y) && !r.some(([qx, qy]) => qx === x && qy === y)) r.push([x, y]); }
  return r; })();
/** Ein Schritt (höchstens 1 Feld in x und y) auf ein Ziel zu, auf dem kürzesten begehbaren Weg (Breitensuche, 8 Richtungen, nicht schräg um eine Wasserecke); ist das Ziel nicht erreichbar, läuft er zum nächstgelegenen erreichbaren Feld */
export function grotteSchrittZu(x: number, y: number, zx: number, zy: number): [number, number] {
  if (x === zx && y === zy) return [x, y];
  const W = GROTTE_B, K = (a: number, b: number) => b * W + a, vor = new Map<number, number>([[K(x, y), -1]]), q: [number, number][] = [[x, y]];
  let best: [number, number] = [x, y], bestD = Math.hypot(zx - x, zy - y);
  for (let i = 0; i < q.length; i++) { const [cx, cy] = q[i], d = Math.hypot(zx - cx, zy - cy); if (d < bestD) { bestD = d; best = [cx, cy]; } if (cx === zx && cy === zy) { best = [cx, cy]; break; }
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { if (!dx && !dy) continue; const nx = cx + dx, ny = cy + dy; if (!grotteBegehbar(nx, ny) || vor.has(K(nx, ny))) continue;
      if (dx && dy && (!grotteBegehbar(cx + dx, cy) || !grotteBegehbar(cx, cy + dy))) continue; vor.set(K(nx, ny), K(cx, cy)); q.push([nx, ny]); } }
  let k = K(best[0], best[1]); if (k === K(x, y)) return [x, y];
  while (vor.get(k) !== K(x, y) && (vor.get(k) as number) >= 0) k = vor.get(k) as number;
  return [k % W, Math.floor(k / W)]; }
