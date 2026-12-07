/*
 * Riftmere – Schalter für Etappe 2 (Spezialangriff, Hände/Füße, Lichtergrotte, Skilling-Bosse; live geplant 30.12., auf das Wort des Nutzers).
 * Solange aus, ist von Etappe 2 im Spiel nichts zu sehen. Zum Testen schaltet der Server einzelne Teile über seine Umgebung ein
 * (SPEZIAL, HAENDE_FUESSE, LICHTERGROTTE, SKILLINGBOSSE = an/aus).
 */
export const ETAPPE2_AN = false;
/** Skilling-Bosse eigens: solange die Modelle des Nutzers fehlen, laufen sie mit Platzhaltern – live erst auf Freigabe */
export const SKILLINGBOSSE_AN = false;
/** Ein Teil der Etappe an? env: Wert der Server-Umgebung ("an"/"aus"/leer) */
export const etappe2An = (env?: string, standard = ETAPPE2_AN): boolean => (env === "an" ? true : env === "aus" ? false : standard);
