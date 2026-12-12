/*
 * Beute am Boden: liegen mehrere Gegenstände auf demselben Feld (Trainings-Set …), sitzen ihre Namensschilder sonst exakt übereinander.
 * schildStaffel gibt jedem Gegenstand eine Zusatzhöhe (0, 0,3, 0,6 …) nach seiner Reihenfolge auf dem Feld.
 * Teile eines Todeshaufens (h gesetzt) tragen ein gemeinsames Schild und werden nicht gestaffelt.
 */
export const STAFFEL_HOEHE = 0.3;
export function schildStaffel(liste: { i: number; x: number; y: number; h?: number }[]): Map<number, number> {
  const je = new Map<string, number>(), aus = new Map<number, number>();
  for (const d of liste) { if (d.h) { aus.set(d.i, 0); continue; } const k = Math.floor(d.x) + "_" + Math.floor(d.y), n = je.get(k) || 0; je.set(k, n + 1); aus.set(d.i, n * STAFFEL_HOEHE); }
  return aus; }
