/*
 * Riftmere – Schalter für Etappe 1 (Lagerscheine, Splitternetz, Amulett und Ring; live erst auf das Wort des Nutzers, geplant 14.12.).
 * Solange aus, ist von Etappe 1 im Spiel nichts zu sehen: keine Scheine, die alten Wegstein-Ziele, keine Plätze für Hals und Ring.
 * Zum Testen schaltet der Server einzelne Teile über seine Umgebung ein (LAGERSCHEIN, SPLITTERNETZ, SCHMUCK = an/aus).
 */
export const ETAPPE1_AN = false;
/** Ein Teil der Etappe an? env: Wert der Server-Umgebung ("an"/"aus"/leer) */
export const etappe1An = (env?: string): boolean => (env === "an" ? true : env === "aus" ? false : ETAPPE1_AN);
