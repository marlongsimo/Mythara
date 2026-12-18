/*
 * Riftmere – Bindestein: welche „Waffe laden“-Rezepte das Fenster zeigt (Leitstelle 02.12.: am Waldsäbel stand „Level 1“).
 * Die Lade-Rezepte gibt es je Seltenheit (selten 20, episch 35, legendär 45, mythisch 65, Stufe 70); alle zeigten das Bild der angelegten Waffe –
 * neben „Waffe entladen“ (Level 1) in derselben Gruppe. Jetzt: nur das Lade-Rezept, das zur angelegten Waffe passt (wie der Server prüft,
 * server/src/handwerk.ts), Entladen unter eigener Überschrift. Ohne angelegte Waffe bleiben alle sichtbar (zum Nachsehen der Stufen).
 */
import { GEGENSTAENDE } from "../../../shared/gegenstaende";

interface LadeRezept { ergebnis: string; fuer?: string; gruppe: string }
/** Passt dieses Rezept zur angelegten Waffe (Kennung oder leer)? Nur „ladung:@waffe“ wird gefiltert. */
export function ladeRezeptPasst(r: LadeRezept, waffe: string | null | undefined): boolean {
  if (r.ergebnis !== "ladung:@waffe" || !waffe) return true; const G = GEGENSTAENDE[waffe] as { seltenheit?: string; passiv?: unknown } | undefined; if (!G) return true;
  return G.passiv ? r.fuer === "stufe70" : r.fuer === G.seltenheit; }
/** Überschrift im Fenster: Entladen eigens, damit es nicht wie ein Lade-Rezept der Stufe 1 aussieht */
export const anzeigeGruppe = (r: LadeRezept): string => (r.ergebnis === "entladen:@waffe" ? "Waffe entladen" : r.gruppe);
