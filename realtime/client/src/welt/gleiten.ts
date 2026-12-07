/*
 * Riftmere – Gleiten im OSRS-Takt (Abnahme des Nutzers 07.12.: „Laufen sieht abgehackt aus“).
 * Bisher glitt eine Figur in genau einem Tick zum neuen Feld. Kam der nächste Zustand auch nur etwas später (Netz-Jitter), stand sie kurz,
 * die Laufbewegung sprang auf „ruhe“ und startete am nächsten Feld neu – das Ruckeln.
 * Jetzt: jede Strecke dauert GLEIT Ticks (etwas länger als ein Tick) und beginnt dort, wo die Figur gerade steht. Beim gleichmäßigen Laufen
 * ergibt das dieselbe Geschwindigkeit (1 Feld je Tick) mit einem kleinen Rückstand (GLEIT − 1 Felder) – dieser Rückstand ist der Puffer gegen Jitter.
 * Und: eine Figur „läuft“, solange sie sich in den letzten LAUF_NACH Ticks bewegt hat – kein Wechsel auf „ruhe“ zwischen zwei Feldern.
 */
/** Dauer einer Strecke in Ticks (1,25: bis zu 125 ms Verspätung je Zustand bei 0,5 s ohne Halt) */
export const GLEIT = 1.25;
/** so lange (in Ticks seit der letzten neuen Stelle) gilt eine Figur noch als laufend */
export const LAUF_NACH = 1.6;
/** Stelle auf der Strecke von (x0, y0) nach (zx, zy), begonnen bei t0 (ms), Tick-Abstand takt (ms) */
export function gleiten(x0: number, y0: number, zx: number, zy: number, t0: number, jetzt: number, takt: number): [number, number] {
  const a = Math.max(0, Math.min(1, (jetzt - t0) / (takt * GLEIT))); return [x0 + (zx - x0) * a, y0 + (zy - y0) * a]; }
/** Läuft die Figur noch? (Rest der Strecke oder eben erst eine neue Stelle bekommen) */
export const laeuftNoch = (rest: number, t0: number | undefined, jetzt: number, takt: number): boolean => rest > 0.03 || (t0 !== undefined && jetzt - t0 < takt * LAUF_NACH);
