/*
 * #212 Filmmodus: Ausrüstung nur zur Ansicht (Platz → Gegenstand, null = leer). Überdeckt nur die Darstellung des eigenen Helden
 * (inventar.ts angelegteEbenen) – nie Inventar, Kampfwerte oder Server. Eigenes Modul, damit film.ts ohne Browser-Speicher prüfbar bleibt.
 */
import { GEGENSTAENDE } from "../../shared/gegenstaende";
let ansicht: Record<string, string | null> | null = null;
/** Setzen (nur gültige Gegenstände für ihren Platz); null = wieder die echte Ausrüstung. Zurück: was gilt */
export function filmAnsichtSetzen(a: Record<string, string | null> | null): Record<string, string | null> | null {
  if (!a || typeof a !== "object") { ansicht = null; return null; } const ok: Record<string, string | null> = {};
  for (const [platz, g] of Object.entries(a)) { if (g === null) { ok[platz] = null; continue; } const G = typeof g === "string" ? GEGENSTAENDE[g] : undefined; if (G && G.platz === platz) ok[platz] = g; }
  ansicht = Object.keys(ok).length ? ok : null; return ansicht ? { ...ansicht } : null; }
/** Die angelegte Ausrüstung mit der Film-Ansicht darüber */
export function mitFilmAnsicht<T extends Record<string, string | null | undefined>>(angelegt: T): Record<string, string | null | undefined> { return ansicht ? { ...angelegt, ...ansicht } : angelegt; }
