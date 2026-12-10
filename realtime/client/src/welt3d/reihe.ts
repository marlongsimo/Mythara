/*
 * Zaun und Palisade (Reihen): Drehung um die Hochachse in Bogenmaß (three.js, ry).
 * Steht in den Weltdaten eine Drehung (dreh ≠ 0, #148), gilt nur sie – dieselbe Angabe nimmt auch das Gehraster (Kollision).
 * Ohne Drehung richtet sich das Stück nach Nachbarn aus, die genau in einer Reihe stehen (waagerecht oder senkrecht, höchstens 2,6 Felder).
 * Hotfix 10.12.: vorher wurde beides verrechnet – eine senkrechte Reihe mit dreh 90 stand dadurch quer (Ortsmauern aus waelle.py).
 */
export function reiheDrehung(x: number, y: number, dr: number, reihen: ReadonlyArray<readonly [unknown, number, number, ...unknown[]]>): number {
  if (dr) return -(dr * Math.PI) / 180; /* im Uhrzeigersinn von oben */
  let waag = 99, senk = 99;
  for (const [, x2, y2] of reihen) { const ax = Math.abs(x2 - x), ay = Math.abs(y2 - y); if (ax + ay < 0.1) continue; if (ay < 0.3 && ax < 2.6) waag = Math.min(waag, ax); if (ax < 0.3 && ay < 2.6) senk = Math.min(senk, ay); }
  return senk < waag ? Math.PI / 2 : 0;
}
