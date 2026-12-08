/*
 * Riftmere – Karte der Lichtergrotte (Konzept lichtergrotte.md, Abschnitt 3.1; Skizze doku/konzepte/lichtergrotte/grotte-skizze.png).
 * 26 × 20 Felder im Raum der Grotte (eigene Koordinaten, nicht Weltfelder). Wasser ist nicht begehbar. Server und Browser benutzen dieselbe Karte.
 */
export const GROTTE_B = 26, GROTTE_H = 20;
/** Wasserbecken als Ellipsen: Mitte x, y und Halbachsen */
export const GROTTE_WASSER: { x: number; y: number; rx: number; ry: number }[] = [{ x: 13, y: 10, rx: 6, ry: 3.4 }, { x: 5.5, y: 8, rx: 2.6, ry: 2 }, { x: 21.5, y: 12, rx: 2.4, ry: 1.8 }];
const imWasser = (x: number, y: number): boolean => GROTTE_WASSER.some((w) => ((x - w.x) / w.rx) ** 2 + ((y - w.y) / w.ry) ** 2 <= 1);
/** Kann man dieses Feld betreten? (innerhalb der Wände, nicht im Wasser) */
export const grotteBegehbar = (x: number, y: number): boolean => x >= 1 && y >= 1 && x <= GROTTE_B - 2 && y <= GROTTE_H - 2 && !imWasser(x, y);
export const GROTTE_KARTE = {
  eingang: [13, 18] as [number, number],
  laternen: [[5, 3], [9, 2], [13, 2], [17, 2], [21, 3]] as [number, number][],
  steine: [[3, 15], [22, 6], [3, 3], [23, 16]] as [number, number][],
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
