/*
 * Riftmere – sichtbare Ausrüstung der Mitspieler (Wort des Nutzers 11.12.: „Ja am besten heute live“).
 * Die „namen“-Meldung trägt je Held ein Feld ang: die angelegten Gegenstände der sichtbaren Plätze (Gegenstands-IDs).
 * Hals und Ring sieht man nicht und bleiben weg. Neu gemeldet wird im Spieltakt, nur wenn sich etwas geändert hat (angSchluessel).
 * Ältere Browser ignorieren das Feld.
 */
import type { Platz } from "../../shared/gegenstaende";
/** Sichtbare Plätze in fester Reihenfolge (Schild = nebenhand) */
export const SICHTBARE_PLAETZE: readonly Platz[] = ["kopf", "brust", "beine", "haende", "fuesse", "waffe", "nebenhand"];
/** Nur die sichtbaren, belegten Plätze */
export function sichtbarAngelegt(angelegt: Partial<Record<Platz, string>> | undefined): Partial<Record<Platz, string>> {
  const aus: Partial<Record<Platz, string>> = {}; if (!angelegt) return aus;
  for (const p of SICHTBARE_PLAETZE) { const g = angelegt[p]; if (typeof g === "string" && g) aus[p] = g; }
  return aus; }
/** Kurzer Schlüssel zum Vergleichen (nur Änderungen melden) */
export const angSchluessel = (ang: Partial<Record<Platz, string>>): string => SICHTBARE_PLAETZE.map((p) => ang[p] || "").join("|");
